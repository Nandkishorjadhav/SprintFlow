const projectService = require('../services/projectService')

async function create(req, res) {
  const createdProject = await projectService.createProject(req.body, req.user.id)
  res.status(201).json({ project: createdProject })
}

async function list(req, res) {
  const projects = await projectService.listProjects()
  res.status(200).json({ projects })
}

module.exports = { create, list }
