// Nhãn hiển thị và định dạng số/ngày. Nhãn được dịch lúc đọc (getter gọi i18n.t),
// nên ROLE_LABELS[role], STUDENT_STATUS[s].label... luôn theo ngôn ngữ đang chọn.
import i18n, { currentLang } from '../i18n'

/** Tạo object { CODE: nhãn } mà nhãn được dịch mỗi lần đọc. */
function labelMap(prefix, codes) {
  const obj = {}
  codes.forEach((code) => Object.defineProperty(obj, code, { enumerable: true, get: () => i18n.t(`${prefix}.${code}`) }))
  return obj
}

/** Tạo object { CODE: { label, color } } với label được dịch mỗi lần đọc. */
function statusMap(prefix, colors) {
  const obj = {}
  Object.entries(colors).forEach(([code, color]) => {
    obj[code] = { color, get label() { return i18n.t(`${prefix}.${code}`) } }
  })
  return obj
}

export const ROLE_LABELS = labelMap('enums.role', ['ADMIN', 'TEACHER', 'PARENT'])

export const ROLE_COLORS = {
  ADMIN: 'volcano',
  TEACHER: 'blue',
  PARENT: 'green',
}

export const GENDER_LABELS = labelMap('enums.gender', ['MALE', 'FEMALE'])

export const STUDENT_STATUS = statusMap('enums.studentStatus', {
  STUDYING: 'green', SUSPENDED: 'orange', DROPPED: 'red', TRANSFERRED: 'default',
})

export const SCORE_TYPES = [
  { key: 'REGULAR', weight: 1 },
  { key: 'TEST_45', weight: 2 },
  { key: 'MIDTERM', weight: 2 },
  { key: 'FINAL', weight: 3 },
].map((s) => ({ ...s, get label() { return i18n.t(`enums.scoreType.${s.key}`) } }))

const NUMBER_LOCALES = { vi: 'vi-VN', en: 'en-US', ja: 'ja-JP' }

/** Tiền luôn là VND, chỉ đổi cách viết: 1.500.000 đ (vi), ₫1,500,000 (en, ja). */
export const formatMoney = (v) => {
  if (v == null) return ''
  const lang = currentLang()
  if (lang === 'vi') return Number(v).toLocaleString('vi-VN') + ' đ'
  return new Intl.NumberFormat(NUMBER_LOCALES[lang], { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(v))
}

export const RELATIONSHIP_LABELS = labelMap('enums.relationship', ['FATHER', 'MOTHER', 'GUARDIAN'])

/** Mẫu ngày cho DatePicker và hiển thị: 05/12/2026 (vi), 12/05/2026 (en), 2026/12/05 (ja). */
export const dateFormat = () => ({ vi: 'DD/MM/YYYY', en: 'MM/DD/YYYY', ja: 'YYYY/MM/DD' })[currentLang()] || 'DD/MM/YYYY'

/** Đổi chuỗi 'YYYY-MM-DD' (hoặc 'YYYY-MM-DDTHH:mm...') sang dạng ngày theo ngôn ngữ. */
export const formatDate = (v) => {
  if (!v) return ''
  const [y, m, d] = v.split('T')[0].split('-')
  return dateFormat().replace('YYYY', y).replace('MM', m).replace('DD', d)
}

export const statusOptions = Object.keys(STUDENT_STATUS).map((value) => ({
  value, get label() { return STUDENT_STATUS[value].label },
}))

/** Xếp loại backend trả về bằng chữ tiếng Việt: đổi sang mã để dịch và tô màu. */
export const RANKING_CODES = {
  'Xuất sắc': 'EXCELLENT', 'Giỏi': 'GOOD', 'Khá': 'FAIR', 'Trung bình': 'AVERAGE', 'Yếu': 'WEAK', 'Kém': 'POOR',
}

export const RANKING_COLORS = {
  'Xuất sắc': 'magenta', 'Giỏi': 'green', 'Khá': 'blue', 'Trung bình': 'gold', 'Yếu': 'orange', 'Kém': 'red',
}

/** Backend dùng chữ này cho học sinh chưa đủ điểm để xếp loại. */
export const RANKING_INCOMPLETE = 'Chưa đủ điểm'

/**
 * Nhãn xếp loại theo ngôn ngữ đang dùng (nhận chữ tiếng Việt từ backend).
 * short = true: nhãn ngắn cho biểu đồ ("Thiếu điểm").
 */
export const rankingLabel = (ranking, short = false) => {
  if (!ranking || ranking === RANKING_INCOMPLETE) return i18n.t(short ? 'enums.ranking.MISSING' : 'enums.ranking.INCOMPLETE')
  return RANKING_CODES[ranking] ? i18n.t(`enums.ranking.${RANKING_CODES[ranking]}`) : ranking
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

export const FEE_STATUS = statusMap('enums.feeStatus', { PAID: 'green', UNPAID: 'red' })

export const PAY_METHODS = labelMap('enums.payMethod', ['VNPAY', 'CASH'])

export const formatDateTime = (v) => (v ? `${formatDate(v)} ${v.split('T')[1].slice(0, 5)}` : '')

export const PAYMENT_STATUS = statusMap('enums.paymentStatus', { SUCCESS: 'green', PENDING: 'blue', FAILED: 'red' })
