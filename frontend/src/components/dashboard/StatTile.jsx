import { Card, Statistic, Typography } from 'antd'

/** Ô số liệu: một con số chính + dòng giải thích nhỏ. */
export default function StatTile({ title, value, suffix, formatter, note, onClick, color }) {
  return (
    <Card size="small" hoverable={!!onClick} onClick={onClick}>
      <Statistic title={title} value={value ?? '—'} suffix={suffix} formatter={formatter} valueStyle={color ? { color } : undefined} />
      {note && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{note}</Typography.Text>}
    </Card>
  )
}
