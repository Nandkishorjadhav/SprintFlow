import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="navbar-left">
          <Link to="/" className="brand">
            SprintFlow
          </Link>

          {user && (
            <nav className="navbar-links">
              <Link to="/" className="nav-link">
                Dashboard
              </Link>
              <Link to="/projects" className="nav-link">
                Projects
              </Link>
              <Link to="/tasks" className="nav-link">
                Tasks
              </Link>
            </nav>
          )}
        </div>

        <nav className="navbar-links">
          {user ? (
            <>
              <span className="user-summary">
                {user.name} <span className="role-badge">{user.role}</span>
              </span>
              <button type="button" className="button-secondary" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">
                Login
              </Link>
              <Link to="/register" className="nav-link">
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}

export default Navbar
