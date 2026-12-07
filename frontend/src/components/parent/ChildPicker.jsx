import { Avatar, Segmented, Space } from 'antd'
import { UserOutlined } from '@ant-design/icons'

/** Chọn con (phụ huynh có nhiều con). */
export default function ChildPicker({ children, value, onChange }) {
  if (children.length <= 1) return null
  return (
    <Segmented value={value} onChange={onChange} style={{ marginBottom: 16, maxWidth: '100%', overflow: 'auto' }}
      options={children.map((c) => ({
        value: c.id,
        label: <Space style={{ padding: '4px 0' }}><Avatar size="small" icon={<UserOutlined />} />{c.fullName} · {c.className || '—'}</Space>,
      }))} />
  )
}
