import HealthStatusCard from './components/HealthStatusCard'

function App() {
  return (
    <main className="page">
      <header className="page-header">
        <h1>SprintFlow</h1>
        <p className="subtitle">System health check</p>
      </header>

      <HealthStatusCard />
    </main>
  )
}

export default App
