export const ROLE_LABELS = {
  ADMIN: 'Quản trị viên',
  TEACHER: 'Giáo viên chủ nhiệm',
  PARENT: 'Phụ huynh',
}

export const ROLE_COLORS = {
  ADMIN: 'volcano',
  TEACHER: 'blue',
  PARENT: 'green',
}

export const GENDER_LABELS = { MALE: 'Nam', FEMALE: 'Nữ' }

export const STUDENT_STATUS = {
  STUDYING: { label: 'Đang học', color: 'green' },
  SUSPENDED: { label: 'Bảo lưu', color: 'orange' },
  DROPPED: { label: 'Thôi học', color: 'red' },
  TRANSFERRED: { label: 'Chuyển trường', color: 'default' },
}

export const SCORE_TYPES = [
  { key: 'REGULAR', label: '15 phút', weight: 1 },
  { key: 'TEST_45', label: '1 tiết', weight: 2 },
  { key: 'MIDTERM', label: 'Giữa kỳ', weight: 2 },
  { key: 'FINAL', label: 'Cuối kỳ', weight: 3 },
]

export const formatMoney = (v) =>
  v == null ? '' : Number(v).toLocaleString('vi-VN') + ' đ'

export const RELATIONSHIP_LABELS = { FATHER: 'Bố', MOTHER: 'Mẹ', GUARDIAN: 'Người giám hộ' }

export const formatDate = (v) => (v ? v.split('T')[0].split('-').reverse().join('/') : '')

export const statusOptions = Object.entries(STUDENT_STATUS).map(([value, s]) => ({ value, label: s.label }))

export const RANKING_COLORS = {
  'Xuất sắc': 'magenta', 'Giỏi': 'green', 'Khá': 'blue', 'Trung bình': 'gold', 'Yếu': 'orange', 'Kém': 'red',
}

/** Điểm TB môn theo hệ số (giống ScoreCalculator ở backend). */
export function subjectAverage(scores) {
  let sum = 0
  let weights = 0
  SCORE_TYPES.forEach(({ key, weight }) => {
    const v = scores?.[key]
    if (v !== null && v !== undefined && v !== '') {
      sum += Number(v) * weight
      weights += weight
    }
  })
  return weights ? Math.round((sum / weights) * 100) / 100 : null
}

export const formatScore = (v) => (v === null || v === undefined ? '' : Number(v).toFixed(2).replace(/\.?0+$/, ''))

export const averageColor = (v) => (v == null ? undefined : v >= 8 ? '#389e0d' : v >= 6.5 ? '#1f6feb' : v >= 5 ? '#d48806' : '#cf1322')

export const FEE_STATUS = {
  PAID: { label: 'Đã đóng', color: 'green' },
  UNPAID: { label: 'Chưa đóng', color: 'red' },
}

export const PAY_METHODS = { VNPAY: 'VNPay', CASH: 'Tiền mặt' }

export const formatDateTime = (v) => (v ? `${formatDate(v)} ${v.split('T')[1].slice(0, 5)}` : '')

export const PAYMENT_STATUS = {
  SUCCESS: { label: 'Thành công', color: 'green' },
  PENDING: { label: 'Đang chờ', color: 'blue' },
  FAILED: { label: 'Thất bại', color: 'red' },
}
