import { Tag } from 'antd'
import { STUDENT_STATUS } from '../../utils/labels'

export default function StudentStatusTag({ status }) {
  const s = STUDENT_STATUS[status]
  return s ? <Tag color={s.color}>{s.label}</Tag> : null
}
