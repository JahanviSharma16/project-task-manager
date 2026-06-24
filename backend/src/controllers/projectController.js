const projectService = require('../services/projectService');

async function createProject(req, res) {
  const project = await projectService.createProject(req.user.id, req.body);
  res.status(201).json({ success: true, data: project });
}

async function getProjects(req, res) {
  const projects = await projectService.getProjects(req.user.id);
  res.json({ success: true, data: projects });
}

async function getProject(req, res) {
  const project = await projectService.getProjectById(req.user.id, req.params.id);
  res.json({ success: true, data: project });
}

async function updateProject(req, res) {
  const project = await projectService.updateProject(req.user.id, req.params.id, req.body);
  res.json({ success: true, data: project });
}

async function deleteProject(req, res) {
  await projectService.deleteProject(req.user.id, req.params.id);
  res.json({ success: true, message: 'Project deleted' });
}

async function getMembers(req, res) {
  const members = await projectService.getProjectMembers(req.user.id, req.params.id);
  res.json({ success: true, data: members });
}

async function addMember(req, res) {
  const members = await projectService.addProjectMember(req.user.id, req.params.id, req.body.email);
  res.json({ success: true, data: members });
}

module.exports = {
  createProject,
  getProjects,
  getProject,
  updateProject,
  deleteProject,
  getMembers,
  addMember,
};
