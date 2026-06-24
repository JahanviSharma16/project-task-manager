const taskService = require('../services/taskService');
const { getPublisher } = require('../db/redis');

async function publishTaskEvent(projectId, event, data) {
  const publisher = getPublisher();
  if (publisher) {
    await publisher.publish(`project:${projectId}`, JSON.stringify({ event, data, timestamp: Date.now() }));
  }
}

async function createTask(req, res) {
  const task = await taskService.createTask(req.user.id, req.params.projectId, req.body);
  await publishTaskEvent(req.params.projectId, 'task:created', task);
  res.status(201).json({ success: true, data: task });
}

async function getTasks(req, res) {
  const tasks = await taskService.getTasksByProject(req.user.id, req.params.projectId, req.query);
  res.json({ success: true, data: tasks });
}

async function getTask(req, res) {
  const task = await taskService.getTaskById(req.user.id, req.params.id);
  res.json({ success: true, data: task });
}

async function updateTask(req, res) {
  const { task, previousStatus } = await taskService.updateTask(req.user.id, req.params.id, req.body);
  await publishTaskEvent(task.project_id, 'task:updated', { task, previousStatus });
  res.json({ success: true, data: task });
}

async function deleteTask(req, res) {
  const task = await taskService.getTaskById(req.user.id, req.params.id);
  await taskService.deleteTask(req.user.id, req.params.id);
  await publishTaskEvent(task.project_id, 'task:deleted', { id: req.params.id });
  res.json({ success: true, message: 'Task deleted' });
}

async function searchTasks(req, res) {
  const tasks = await taskService.searchTasks(req.user.id, req.query);
  res.json({ success: true, data: tasks });
}

async function generateSummary(req, res) {
  const task = await taskService.generateSummary(req.user.id, req.params.id);
  res.json({ success: true, data: task });
}

module.exports = {
  createTask,
  getTasks,
  getTask,
  updateTask,
  deleteTask,
  searchTasks,
  generateSummary,
};
