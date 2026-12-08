import { Tag } from 'antd'
import { STUDENT_STATUS } from '../../utils/labels'
import { useTranslation } from 'react-i18next'

export default function StudentStatusTag({ status }) {
  useTranslation() // vẽ lại khi đổi ngôn ngữ
  const s = STUDENT_STATUS[status]
  return s ? <Tag color={s.color}>{s.label}</Tag> : null
}
