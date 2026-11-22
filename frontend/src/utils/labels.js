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
