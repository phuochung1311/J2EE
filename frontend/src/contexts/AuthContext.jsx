import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi } from '../api/auth'
import { TOKEN_KEY } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [me, setMe] = useState(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setMe(null)
      setLoading(false)
      return null
    }
    try {
      const data = await authApi.me()
      setMe(data)
      return data
    } catch {
      localStorage.removeItem(TOKEN_KEY)
      setMe(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  /** Lưu token (từ đăng nhập mật khẩu hoặc Google) rồi tải thông tin người dùng. */
  const acceptToken = useCallback(async (token) => {
    localStorage.setItem(TOKEN_KEY, token)
    return refresh()
  }, [refresh])

  const login = useCallback(async (username, password) => {
    const res = await authApi.login(username, password)
    localStorage.setItem(TOKEN_KEY, res.token)
    setMe(res.user)
    return res.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // bỏ qua: token có thể đã hết hạn
    }
    localStorage.removeItem(TOKEN_KEY)
    setMe(null)
  }, [])

  const value = useMemo(() => ({
    me,
    user: me?.profile ?? null,
    role: me?.profile?.role ?? null,
    loading,
    login,
    logout,
    refresh,
    acceptToken,
    setMe,
  }), [me, loading, login, logout, refresh, acceptToken])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
