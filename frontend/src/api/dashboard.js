import client from './client'

export const dashboardApi = {
  admin: () => client.get('/admin/dashboard').then((r) => r.data),
  teacher: () => client.get('/teacher/dashboard').then((r) => r.data),
}
