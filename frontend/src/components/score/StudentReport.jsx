import { Card, Descriptions, Space, Table, Typography } from 'antd'
import { SCORE_TYPES, formatScore } from '../../utils/labels'
import AverageText from './AverageText'
import RankingTag from './RankingTag'
import { useTranslation } from 'react-i18next'

/** Bảng kết quả học tập của 1 học sinh (dùng trong drawer GVCN/Admin và trang phụ huynh). */
export default function StudentReport({ report, compact }) {
  const { t } = useTranslation()
  const columns = [
    { title: t('score.subject'), dataIndex: 'subjectName', fixed: 'left', width: 130 },
    ...SCORE_TYPES.map((st) => ({
      title: <span>{st.label}<br /><small style={{ color: '#8a93a6' }}>x{st.weight}</small></span>,
      key: st.key, width: 80, align: 'center',
      render: (_, r) => formatScore(r.scores[st.key]),
    })),
    { title: t('score.subjectAverage'), dataIndex: 'average', width: 80, align: 'center', render: (v) => <AverageText value={v} strong /> },
  ]
  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <Card size="small">
        <Descriptions size="small" column={compact ? 1 : 3}>
          <Descriptions.Item label={t('score.semester')}>{report.semesterName}</Descriptions.Item>
          <Descriptions.Item label={t('score.semesterAverage')}><Typography.Text style={{ fontSize: 18 }}><AverageText value={report.semesterAverage} strong /></Typography.Text></Descriptions.Item>
          <Descriptions.Item label={t('score.ranking')}><RankingTag ranking={report.ranking} /></Descriptions.Item>
        </Descriptions>
      </Card>
      <Table size="small" rowKey="subjectId" columns={columns} dataSource={report.subjects} pagination={false} scroll={{ x: 560 }} bordered />
    </Space>
  )
}
