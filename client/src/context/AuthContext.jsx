import { createContext, useEffect, useState } from 'react'
import { fetchCurrentUser, loginUser, registerUser } from '../api/authApi'

const TOKEN_STORAGE_KEY = 'sprintflow_token'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || '')
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)),
  )
  const [authError, setAuthError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    if (!token) {
      return
    }

    const abortController = new AbortController()

    fetchCurrentUser(token, abortController.signal)
      .then((response) => {
        setUser(response.user)
        setAuthError('')
      })
      .catch((error) => {
        if (error.name === 'AbortError') {
          return
        }
        if (error.status === 401) {
          localStorage.removeItem(TOKEN_STORAGE_KEY)
          setToken('')
          setUser(null)
          setAuthError('')
          return
        }
        setAuthError(error.message || 'Could not verify your session.')
      })
      .finally(() => {
        if (!abortController.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => {
      abortController.abort()
    }
  }, [token, retryCount])

  function saveSession(session) {
    localStorage.setItem(TOKEN_STORAGE_KEY, session.token)
    setToken(session.token)
    setUser(session.user)
    setAuthError('')
    setIsLoading(false)
  }

  async function register(credentials) {
    const session = await registerUser(credentials)
    saveSession(session)
    return session.user
  }

  async function login(credentials) {
    const session = await loginUser(credentials)
    saveSession(session)
    return session.user
  }

  function logout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    setToken('')
    setUser(null)
    setAuthError('')
    setIsLoading(false)
  }

  function retrySession() {
    setIsLoading(true)
    setAuthError('')
    setRetryCount((previousCount) => previousCount + 1)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        authError,
        register,
        login,
        logout,
        retrySession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
