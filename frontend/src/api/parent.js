import client from './client'

const d = (r) => r.data

export const parentApi = {
  children: () => client.get('/parent/children').then(d),
  child: (id) => client.get(`/parent/children/${id}`).then(d),
  scores: (id) => client.get(`/parent/children/${id}/scores`).then(d),
  fees: () => client.get('/parent/fees').then(d),
  payVnpay: (studentFeeId) => client.post(`/parent/student-fees/${studentFeeId}/vnpay`).then(d),
  vnpayReturn: (params) => client.post('/parent/payments/vnpay/return', params).then(d),
  payments: () => client.get('/parent/payments').then(d),
}
