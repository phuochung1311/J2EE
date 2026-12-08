import axios from 'axios'
import i18n, { currentLang } from '../i18n'

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'
export const TOKEN_KEY = 'qlhs_token'

const client = axios.create({ baseURL: API_URL })

// Gắn JWT và ngôn ngữ đang dùng vào mọi request (backend trả thông báo lỗi theo Accept-Language)
client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  config.headers['Accept-Language'] = currentLang()
  return config
})

// Hết hạn đăng nhập -> quay về trang đăng nhập
client.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.startsWith('/auth/')) {
      localStorage.removeItem(TOKEN_KEY)
      window.location.href = '/login'
    }
    return Promise.reject(error)
  },
)

/** Lấy thông báo lỗi (đã dịch theo Accept-Language) từ response của backend. */
export function errorMessage(error, fallback) {
  return error?.response?.data?.message || fallback || i18n.t('common.errorGeneric')
}

export default client

/** Tải file (Excel...) từ API có JWT rồi lưu về máy. */
export async function downloadFile(url, filename, params) {
  const res = await client.get(url, { params, responseType: 'blob' })
  const header = res.headers['content-disposition'] || ''
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header)
  const name = match ? decodeURIComponent(match[1]) : filename
  const href = URL.createObjectURL(res.data)
  const a = document.createElement('a')
  a.href = href
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(href)
}
