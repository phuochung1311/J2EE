import { Tag } from 'antd'
import { RANKING_COLORS } from '../../utils/labels'

export default function RankingTag({ ranking }) {
  return ranking ? <Tag color={RANKING_COLORS[ranking]}>{ranking}</Tag> : <Tag>Chưa đủ điểm</Tag>
}
