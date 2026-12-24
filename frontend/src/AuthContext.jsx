import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

export const homeFor = (role) => (role === 'owner' ? '/owner' : role === 'admin' ? '/admin' : '/')

const clear = () =>
  ['token', 'user'].forEach((k) => {
    localStorage.removeItem(k)
    sessionStorage.removeItem(k)
  })

function read() {
  try {
    return JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user'))
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(read)

  const login = (token, userData, remember) => {
    clear()
    const store = remember ? localStorage : sessionStorage
    store.setItem('token', token)
    store.setItem('user', JSON.stringify(userData))
    setUser(userData)
  }

  const logout = () => {
    clear()
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)