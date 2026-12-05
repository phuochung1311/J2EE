import { Tag } from 'antd'
import { FEE_STATUS, PAY_METHODS } from '../../utils/labels'

export default function FeeStatusTag({ status, method }) {
  const s = FEE_STATUS[status]
  if (!s) return null
  return <Tag color={s.color}>{s.label}{status === 'PAID' && method ? ` · ${PAY_METHODS[method] || method}` : ''}</Tag>
}
