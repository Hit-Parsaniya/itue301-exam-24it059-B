import { createContext } from 'react'

const AuthContext = createContext(null)

export function getRoleHomePath(role) {
  if (role === 'patient') return '/book'
  if (role === 'doctor') return '/doctor'
  return '/'
}

export default AuthContext
