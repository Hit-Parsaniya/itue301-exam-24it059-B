import axios from 'axios'

export const AUTH_STORAGE_KEY = 'medislot.auth'

export function getStoredAuth() {
  const serializedAuth = window.localStorage.getItem(AUTH_STORAGE_KEY)
  if (!serializedAuth) return null

  let auth
  try {
    auth = JSON.parse(serializedAuth)
  } catch {
    console.warn('Invalid saved MediSlot session was cleared.')
    window.localStorage.removeItem(AUTH_STORAGE_KEY)
    return null
  }

  if (
    typeof auth?.token !== 'string' ||
    !auth.token ||
    !auth.user ||
    typeof auth.user.role !== 'string'
  ) {
    window.localStorage.removeItem(AUTH_STORAGE_KEY)
    return null
  }

  return auth
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  if (!config.skipAuth) {
    const token = getStoredAuth()?.token
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }

  delete config.skipAuth
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    error.userMessage =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      (error.request
        ? 'Unable to reach the MediSlot server. Check your connection and try again.'
        : error.message)
    return Promise.reject(error)
  },
)

export default api
