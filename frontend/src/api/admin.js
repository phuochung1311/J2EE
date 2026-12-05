import client from './client'

const d = (r) => r.data

export const usersApi = {
  search: (params) => client.get('/admin/users', { params }).then(d),
  detail: (id) => client.get(`/admin/users/${id}`).then(d),
  create: (body) => client.post('/admin/users', body).then(d),
  update: (id, body) => client.put(`/admin/users/${id}`, body).then(d),
  setStatus: (id, enabled) => client.patch(`/admin/users/${id}/status`, { enabled }).then(d),
  resetPassword: (id) => client.post(`/admin/users/${id}/reset-password`).then(d),
  remove: (id) => client.delete(`/admin/users/${id}`),
  linkChild: (id, body) => client.post(`/admin/users/${id}/children`, body).then(d),
  unlinkChild: (id, studentId) => client.delete(`/admin/users/${id}/children/${studentId}`).then(d),
}

export const subjectsApi = {
  active: () => client.get('/subjects').then(d),
  all: () => client.get('/admin/subjects').then(d),
  create: (body) => client.post('/admin/subjects', body).then(d),
  update: (id, body) => client.put(`/admin/subjects/${id}`, body).then(d),
  remove: (id) => client.delete(`/admin/subjects/${id}`),
}

export const studentLookupApi = {
  lookup: (keyword) => client.get('/admin/students/lookup', { params: { keyword } }).then(d),
}

export const studentsApi = {
  search: (params) => client.get('/admin/students', { params }).then(d),
  detail: (id) => client.get(`/admin/students/${id}`).then(d),
  create: (body) => client.post('/admin/students', body).then(d),
  update: (id, body) => client.put(`/admin/students/${id}`, body).then(d),
  setStatus: (id, status) => client.patch(`/admin/students/${id}/status`, { status }).then(d),
  remove: (id) => client.delete(`/admin/students/${id}`),
  importExcel: (file) => {
    const form = new FormData()
    form.append('file', file)
    return client.post('/admin/students/import', form).then(d)
  },
}

export const classesApi = {
  list: () => client.get('/admin/classes').then(d),
  detail: (id) => client.get(`/admin/classes/${id}`).then(d),
  teacherOptions: () => client.get('/admin/classes/teacher-options').then(d),
  create: (body) => client.post('/admin/classes', body).then(d),
  update: (id, body) => client.put(`/admin/classes/${id}`, body).then(d),
  remove: (id) => client.delete(`/admin/classes/${id}`),
  assignStudents: (id, studentIds) => client.post(`/admin/classes/${id}/students`, { studentIds }).then(d),
  removeStudent: (id, studentId) => client.delete(`/admin/classes/${id}/students/${studentId}`).then(d),
}

export const adminScoresApi = {
  sheet: (classId, subjectId) => client.get('/admin/scores', { params: { classId, subjectId } }).then(d),
  summary: (classId) => client.get('/admin/scores/summary', { params: { classId } }).then(d),
  student: (studentId) => client.get(`/admin/scores/students/${studentId}`).then(d),
}

export const feesApi = {
  list: () => client.get('/admin/fees').then(d),
  create: (body) => client.post('/admin/fees', body).then(d),
  update: (id, body) => client.put(`/admin/fees/${id}`, body).then(d),
  remove: (id) => client.delete(`/admin/fees/${id}`),
  students: (id) => client.get(`/admin/fees/${id}/students`).then(d),
  sync: (id) => client.post(`/admin/fees/${id}/sync`).then(d),
  setPaid: (studentFeeId, paid) => client.patch(`/admin/student-fees/${studentFeeId}/paid`, { paid }).then(d),
}

export const paymentsApi = {
  recent: () => client.get('/admin/payments').then(d),
}
