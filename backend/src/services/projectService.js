const pool = require('../db/pool');
const { getRedis } = require('../db/redis');
const { AppError } = require('../utils/errors');

const CACHE_TTL = 300;

async function userHasProjectAccess(userId, projectId) {
  const result = await pool.query(
    `SELECT 1 FROM projects p
     LEFT JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = $1
     WHERE p.id = $2 AND (p.owner_id = $1 OR pm.user_id IS NOT NULL)`,
    [userId, projectId]
  );
  return result.rows.length > 0;
}

async function createProject(userId, { name, description }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const projectResult = await client.query(
      `INSERT INTO projects (name, description, owner_id)
       VALUES ($1, $2, $3) RETURNING *`,
      [name, description || null, userId]
    );
    const project = projectResult.rows[0];
    await client.query(
      `INSERT INTO project_members (project_id, user_id, role) VALUES ($1, $2, 'owner')`,
      [project.id, userId]
    );
    await client.query('COMMIT');
    await invalidateProjectCache(userId);
    return project;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function getProjects(userId) {
  const redis = getRedis();
  const cacheKey = `projects:${userId}`;

  if (redis) {
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached);
  }

  const result = await pool.query(
    `SELECT p.*, u.name as owner_name,
       (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) as task_count,
       (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'done') as completed_tasks
     FROM projects p
     JOIN users u ON u.id = p.owner_id
     WHERE p.owner_id = $1
        OR p.id IN (SELECT project_id FROM project_members WHERE user_id = $1)
     ORDER BY p.updated_at DESC`,
    [userId]
  );

  if (redis) {
    await redis.setex(cacheKey, CACHE_TTL, JSON.stringify(result.rows));
  }

  return result.rows;
}

async function getProjectById(userId, projectId) {
  const hasAccess = await userHasProjectAccess(userId, projectId);
  if (!hasAccess) throw new AppError('Project not found', 404);

  const result = await pool.query(
    `SELECT p.*, u.name as owner_name FROM projects p
     JOIN users u ON u.id = p.owner_id WHERE p.id = $1`,
    [projectId]
  );
  return result.rows[0];
}

async function updateProject(userId, projectId, updates) {
  const hasAccess = await userHasProjectAccess(userId, projectId);
  if (!hasAccess) throw new AppError('Project not found', 404);

  const { name, description, status } = updates;
  const result = await pool.query(
    `UPDATE projects SET
       name = COALESCE($1, name),
       description = COALESCE($2, description),
       status = COALESCE($3, status),
       updated_at = NOW()
     WHERE id = $4 RETURNING *`,
    [name, description, status, projectId]
  );

  await invalidateProjectCache(userId);
  return result.rows[0];
}

async function deleteProject(userId, projectId) {
  const result = await pool.query(
    'DELETE FROM projects WHERE id = $1 AND owner_id = $2 RETURNING id',
    [projectId, userId]
  );
  if (result.rows.length === 0) {
    throw new AppError('Project not found or unauthorized', 404);
  }
  await invalidateProjectCache(userId);
}

async function getProjectMembers(userId, projectId) {
  const hasAccess = await userHasProjectAccess(userId, projectId);
  if (!hasAccess) throw new AppError('Project not found', 404);

  const result = await pool.query(
    `SELECT u.id, u.email, u.name, pm.role, pm.joined_at
     FROM project_members pm
     JOIN users u ON u.id = pm.user_id
     WHERE pm.project_id = $1`,
    [projectId]
  );
  return result.rows;
}

async function addProjectMember(userId, projectId, email) {
  const ownerCheck = await pool.query(
    'SELECT 1 FROM projects WHERE id = $1 AND owner_id = $2',
    [projectId, userId]
  );
  if (ownerCheck.rows.length === 0) {
    throw new AppError('Only project owner can add members', 403);
  }

  const userResult = await pool.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
  if (userResult.rows.length === 0) {
    throw new AppError('User not found', 404);
  }

  const memberId = userResult.rows[0].id;
  await pool.query(
    `INSERT INTO project_members (project_id, user_id, role)
     VALUES ($1, $2, 'member') ON CONFLICT DO NOTHING`,
    [projectId, memberId]
  );

  await invalidateProjectCache(userId);
  await invalidateProjectCache(memberId);

  return getProjectMembers(userId, projectId);
}

async function invalidateProjectCache(userId) {
  const redis = getRedis();
  if (redis) await redis.del(`projects:${userId}`);
}

async function invalidateProjectCacheForProject(projectId) {
  const redis = getRedis();
  if (!redis) return;

  const result = await pool.query(
    `SELECT DISTINCT user_id FROM (
       SELECT owner_id AS user_id FROM projects WHERE id = $1
       UNION
       SELECT user_id FROM project_members WHERE project_id = $1
     ) members`,
    [projectId]
  );

  await Promise.all(result.rows.map((row) => redis.del(`projects:${row.user_id}`)));
}

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  getProjectMembers,
  addProjectMember,
  userHasProjectAccess,
  invalidateProjectCache,
  invalidateProjectCacheForProject,
};
