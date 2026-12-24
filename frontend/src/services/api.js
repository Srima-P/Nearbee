import axios from 'axios'

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'
export const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:8000'

export const getToken = () => localStorage.getItem('token') || sessionStorage.getItem('token')

export const clearSession = () =>
  ['token', 'user'].forEach((k) => {
    localStorage.removeItem(k)
    sessionStorage.removeItem(k)
  })

export const mediaUrl = (path) =>
  !path ? null : path.startsWith('http') ? path : `${SERVER_URL}${path}`

export function errorText(error) {
  if (!error.response) return 'Cannot reach the server. Check your connection and try again'
  const { status, data } = error.response
  const detail = data?.detail
  if (Array.isArray(detail)) return detail.map((d) => d.msg.replace(/^Value error, /, '')).join('. ')
  if (typeof detail === 'string') return detail
  if (status >= 500) return 'Something went wrong on our side. Please try again'
  return 'The request failed. Please try again'
}

const api = axios.create({ baseURL: API_URL, timeout: 60000 })

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (error) => {
    // An expired or invalid session: clear it and send the user to login
    if (error.response?.status === 401 && getToken()) {
      clearSession()
      window.location.assign('/login')
    }
    return Promise.reject(error)
  },
)

export default api