import client from './client'

export const authApi = {
  info: () => client.get('/auth/info').then((r) => r.data),
  login: (username, password) => client.post('/auth/login', { username, password }).then((r) => r.data),
  logout: () => client.post('/auth/logout'),
  me: () => client.get('/auth/me').then((r) => r.data),
  updateProfile: (body) => client.put('/auth/me', body).then((r) => r.data),
  changePassword: (body) => client.post('/auth/change-password', body),
  forgotPassword: (email) => client.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (token, newPassword) => client.post('/auth/reset-password', { token, newPassword }),
}
