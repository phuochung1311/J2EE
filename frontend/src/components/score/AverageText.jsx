import { averageColor } from '../../utils/labels'

/** Điểm TB tô màu theo mức. */
export default function AverageText({ value, strong }) {
  if (value === null || value === undefined) return <span style={{ color: '#aab' }}>—</span>
  return <span style={{ color: averageColor(Number(value)), fontWeight: strong ? 600 : 500 }}>{Number(value).toFixed(2)}</span>
}
