import { Tag } from 'antd'
import { useTranslation } from 'react-i18next'
import { RANKING_COLORS, rankingLabel } from '../../utils/labels'

export default function RankingTag({ ranking }) {
  useTranslation() // vẽ lại khi đổi ngôn ngữ
  return ranking ? <Tag color={RANKING_COLORS[ranking]}>{rankingLabel(ranking)}</Tag> : <Tag>{rankingLabel(null)}</Tag>
}
