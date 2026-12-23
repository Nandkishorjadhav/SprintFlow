import TaskCard from './TaskCard'

function TaskList({ tasks }) {
  return (
    <ul className="project-list">
      {tasks.map((task) => (
        <TaskCard key={task.id} task={task} />
      ))}
    </ul>
  )
}

export default TaskList
