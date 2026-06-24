const pool = require('../db/pool');
const { getRedis } = require('../db/redis');
const { AppError } = require('../utils/errors');
const { userHasProjectAccess, invalidateProjectCacheForProject } = require('./projectService');
const { generateTaskSummary } = require('./aiService');

async function createTask(userId, projectId, data) {
  const hasAccess = await userHasProjectAccess(userId, projectId);
  if (!hasAccess) throw new AppError('Project not found', 404);

  const { title, description, priority, assignee_id, due_date } = data;
  const result = await pool.query(
    `INSERT INTO tasks (project_id, title, description, priority, assignee_id, created_by, due_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [projectId, title, description || null, priority || 'medium', assignee_id || null, userId, due_date || null]
  );

  const task = result.rows[0];
  task.assignee = await getAssigneeInfo(task.assignee_id);
  await invalidateProjectCacheForProject(projectId);
  return task;
}

async function getTasksByProject(userId, projectId, filters = {}) {
  const hasAccess = await userHasProjectAccess(userId, projectId);
  if (!hasAccess) throw new AppError('Project not found', 404);

  let query = `
    SELECT t.*, u.name as assignee_name, u.email as assignee_email,
           c.name as created_by_name
    FROM tasks t
    LEFT JOIN users u ON u.id = t.assignee_id
    JOIN users c ON c.id = t.created_by
    WHERE t.project_id = $1`;
  const params = [projectId];
  let paramIndex = 2;

  if (filters.status) {
    query += ` AND t.status = $${paramIndex++}`;
    params.push(filters.status);
  }
  if (filters.assignee_id) {
    query += ` AND t.assignee_id = $${paramIndex++}`;
    params.push(filters.assignee_id);
  }
  if (filters.priority) {
    query += ` AND t.priority = $${paramIndex++}`;
    params.push(filters.priority);
  }

  query += ' ORDER BY CASE t.priority WHEN \'urgent\' THEN 1 WHEN \'high\' THEN 2 WHEN \'medium\' THEN 3 ELSE 4 END, t.created_at DESC';

  const result = await pool.query(query, params);
  return result.rows;
}

async function getTaskById(userId, taskId) {
  const result = await pool.query(
    `SELECT t.*, u.name as assignee_name, p.name as project_name
     FROM tasks t
     JOIN projects p ON p.id = t.project_id
     LEFT JOIN users u ON u.id = t.assignee_id
     WHERE t.id = $1`,
    [taskId]
  );

  if (result.rows.length === 0) throw new AppError('Task not found', 404);

  const task = result.rows[0];
  const hasAccess = await userHasProjectAccess(userId, task.project_id);
  if (!hasAccess) throw new AppError('Task not found', 404);

  return task;
}

async function updateTask(userId, taskId, updates) {
  const existing = await getTaskById(userId, taskId);

  const { title, description, status, priority, assignee_id, due_date } = updates;
  const result = await pool.query(
    `UPDATE tasks SET
       title = COALESCE($1, title),
       description = COALESCE($2, description),
       status = COALESCE($3, status),
       priority = COALESCE($4, priority),
       assignee_id = COALESCE($5, assignee_id),
       due_date = COALESCE($6, due_date),
       updated_at = NOW()
     WHERE id = $7 RETURNING *`,
    [title, description, status, priority, assignee_id, due_date, taskId]
  );

  const task = result.rows[0];
  task.assignee_name = (await getAssigneeInfo(task.assignee_id))?.name;

  await invalidateProjectCacheForProject(existing.project_id);
  return { task, previousStatus: existing.status };
}

async function deleteTask(userId, taskId) {
  const existing = await getTaskById(userId, taskId);
  await pool.query('DELETE FROM tasks WHERE id = $1', [taskId]);
  await invalidateProjectCacheForProject(existing.project_id);
}

async function searchTasks(userId, { q, project_id, status, priority, limit = 20 }) {
  if (!q || q.trim().length < 2) {
    throw new AppError('Search query must be at least 2 characters', 400);
  }

  const redis = getRedis();
  const cacheKey = `search:${userId}:${q}:${project_id || ''}:${status || ''}:${priority || ''}`;

  if (redis) {
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached);
  }

  const searchTerm = q.trim();
  const config = require('../config');

  let query;
  if (config.useInMemoryDb) {
    query = `
    SELECT t.*, p.name as project_name, u.name as assignee_name,
           1 as relevance, 1 as title_similarity
    FROM tasks t
    JOIN projects p ON p.id = t.project_id
    LEFT JOIN users u ON u.id = t.assignee_id
    WHERE (
      p.owner_id = $2
      OR p.id IN (SELECT project_id FROM project_members WHERE user_id = $2)
    )
    AND (
      t.title ILIKE '%' || $1 || '%'
      OR t.description ILIKE '%' || $1 || '%'
    )`;
  } else {
    query = `
    SELECT t.*, p.name as project_name, u.name as assignee_name,
           ts_rank(t.search_vector, plainto_tsquery('english', $1)) as relevance,
           similarity(t.title, $1) as title_similarity
    FROM tasks t
    JOIN projects p ON p.id = t.project_id
    LEFT JOIN users u ON u.id = t.assignee_id
    WHERE (
      p.owner_id = $2
      OR p.id IN (SELECT project_id FROM project_members WHERE user_id = $2)
    )
    AND (
      t.search_vector @@ plainto_tsquery('english', $1)
      OR t.title ILIKE '%' || $1 || '%'
      OR t.description ILIKE '%' || $1 || '%'
      OR similarity(t.title, $1) > 0.3
    )`;
  }

  const params = [searchTerm, userId];
  let paramIndex = 3;

  if (project_id) {
    query += ` AND t.project_id = $${paramIndex++}`;
    params.push(project_id);
  }
  if (status) {
    query += ` AND t.status = $${paramIndex++}`;
    params.push(status);
  }
  if (priority) {
    query += ` AND t.priority = $${paramIndex++}`;
    params.push(priority);
  }

  query += ` ORDER BY relevance DESC, title_similarity DESC, t.updated_at DESC LIMIT $${paramIndex}`;
  params.push(Math.min(limit, 50));

  const result = await pool.query(query, params);

  if (redis) {
    await redis.setex(cacheKey, 60, JSON.stringify(result.rows));
  }

  return result.rows;
}

async function generateSummary(userId, taskId) {
  const task = await getTaskById(userId, taskId);
  const summary = await generateTaskSummary(task);

  const result = await pool.query(
    'UPDATE tasks SET ai_summary = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
    [summary, taskId]
  );

  return result.rows[0];
}

async function getAssigneeInfo(assigneeId) {
  if (!assigneeId) return null;
  const result = await pool.query('SELECT id, name, email FROM users WHERE id = $1', [assigneeId]);
  return result.rows[0] || null;
}

module.exports = {
  createTask,
  getTasksByProject,
  getTaskById,
  updateTask,
  deleteTask,
  searchTasks,
  generateSummary,
};
