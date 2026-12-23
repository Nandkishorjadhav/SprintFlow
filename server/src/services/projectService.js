const { Project } = require('../models/Project')

function formatProject(project) {
  const creator = project.createdBy
  const createdBy =
    creator && typeof creator === 'object' && creator._id
      ? {
          id: creator._id.toString(),
          name: creator.name,
          email: creator.email,
        }
      : creator?.toString()

  return {
    id: project._id.toString(),
    name: project.name,
    description: project.description,
    createdBy,
    createdAt: project.createdAt,
  }
}

async function createProject({ name, description }, managerId) {
  const createdProject = await Project.create({
    name,
    description,
    createdBy: managerId,
  })

  await createdProject.populate('createdBy', 'name email')
  return formatProject(createdProject)
}

async function listProjects() {
  const projects = await Project.find()
    .sort({ createdAt: -1 })
    .populate('createdBy', 'name email')

  return projects.map(formatProject)
}

module.exports = { createProject, listProjects }
