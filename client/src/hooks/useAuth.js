import { useContext } from 'react'
import { AuthContext } from '../context/AuthContext'

export function useAuth() {
  const authValue = useContext(AuthContext)

  if (!authValue) {
    throw new Error('useAuth must be used inside AuthProvider.')
  }

  return authValue
}
