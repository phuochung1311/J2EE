import { Tag } from 'antd'
import { FEE_STATUS, PAY_METHODS } from '../../utils/labels'
import { useTranslation } from 'react-i18next'

export default function FeeStatusTag({ status, method }) {
  useTranslation() // vẽ lại khi đổi ngôn ngữ
  const s = FEE_STATUS[status]
  if (!s) return null
  return <Tag color={s.color}>{s.label}{status === 'PAID' && method ? ` · ${PAY_METHODS[method] || method}` : ''}</Tag>
}
