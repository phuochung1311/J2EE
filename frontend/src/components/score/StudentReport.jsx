import { Card, Descriptions, Space, Table, Typography } from 'antd'
import { SCORE_TYPES, formatScore } from '../../utils/labels'
import AverageText from './AverageText'
import RankingTag from './RankingTag'

/** Bảng kết quả học tập của 1 học sinh (dùng trong drawer GVCN/Admin và trang phụ huynh). */
export default function StudentReport({ report, compact }) {
  const columns = [
    { title: 'Môn học', dataIndex: 'subjectName', fixed: 'left', width: 130 },
    ...SCORE_TYPES.map((t) => ({
      title: <span>{t.label}<br /><small style={{ color: '#8a93a6' }}>x{t.weight}</small></span>,
      key: t.key, width: 80, align: 'center',
      render: (_, r) => formatScore(r.scores[t.key]),
    })),
    { title: 'TB môn', dataIndex: 'average', width: 80, align: 'center', render: (v) => <AverageText value={v} strong /> },
  ]
  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <Card size="small">
        <Descriptions size="small" column={compact ? 1 : 3}>
          <Descriptions.Item label="Học kỳ">{report.semesterName}</Descriptions.Item>
          <Descriptions.Item label="Điểm TB học kỳ"><Typography.Text style={{ fontSize: 18 }}><AverageText value={report.semesterAverage} strong /></Typography.Text></Descriptions.Item>
          <Descriptions.Item label="Xếp loại"><RankingTag ranking={report.ranking} /></Descriptions.Item>
        </Descriptions>
      </Card>
      <Table size="small" rowKey="subjectId" columns={columns} dataSource={report.subjects} pagination={false} scroll={{ x: 560 }} bordered />
    </Space>
  )
}
