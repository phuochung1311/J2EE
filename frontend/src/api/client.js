import axios from 'axios'

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'
export const TOKEN_KEY = 'qlhs_token'

const client = axios.create({ baseURL: API_URL })

// Gắn JWT vào mọi request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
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

/** Lấy thông báo lỗi tiếng Việt từ response của backend. */
export function errorMessage(error, fallback = 'Đã có lỗi xảy ra, vui lòng thử lại') {
  return error?.response?.data?.message || fallback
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
