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
  // comments: { studentId: nhận xét GVCN đã xem/sửa } - backend gửi nguyên văn
  sendEmail: (studentIds, comments = {}) => client.post('/teacher/scores/send-email', { studentIds, comments }).then(d),
  // lang bỏ trống = theo ngôn ngữ giao diện; khung gửi email dùng 'vi' vì email phụ huynh bằng tiếng Việt
  aiComment: (studentId, regenerate = false, lang) =>
    client.post(`/teacher/scores/students/${studentId}/ai-comment`, null, { params: { regenerate, lang } }).then(d),
}

export const teacherFeesApi = {
  overview: () => client.get('/teacher/fees').then(d),
}
