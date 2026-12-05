import client from './client'

const d = (r) => r.data

export const teacherApi = {
  myClass: () => client.get('/teacher/class').then(d),
  student: (id) => client.get(`/teacher/students/${id}`).then(d),
  updateContact: (id, body) => client.put(`/teacher/students/${id}/contact`, body).then(d),
}

export const teacherScoresApi = {
  sheet: (subjectId) => client.get('/teacher/scores', { params: { subjectId } }).then(d),
  save: (subjectId, entries) => client.put('/teacher/scores', { subjectId, entries }).then(d),
  summary: () => client.get('/teacher/scores/summary').then(d),
  student: (studentId) => client.get(`/teacher/scores/students/${studentId}`).then(d),
  sendEmail: (studentIds) => client.post('/teacher/scores/send-email', { studentIds }).then(d),
}

export const teacherFeesApi = {
  overview: () => client.get('/teacher/fees').then(d),
}
