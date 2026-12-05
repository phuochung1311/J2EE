import { useMemo, useState } from 'react'
import { Input, Space, Table, Tag, Typography } from 'antd'
import { RANKING_COLORS } from '../../utils/labels'
import StudentStatusTag from '../student/StudentStatusTag'
import AverageText from './AverageText'
import RankingTag from './RankingTag'

/** Bảng tổng hợp điểm TB các môn của cả lớp. */
export default function ClassSummary({ summary, loading, onOpenStudent }) {
  const [keyword, setKeyword] = useState('')
  const rows = useMemo(() => (summary?.rows || []).filter((r) => !keyword
    || `${r.fullName} ${r.studentCode}`.toLowerCase().includes(keyword.toLowerCase())), [summary, keyword])

  const columns = [
    { title: 'STT', key: 'i', width: 54, fixed: 'left', render: (_, __, i) => i + 1 },
    {
      title: 'Họ tên', dataIndex: 'fullName', width: 190, fixed: 'left',
      render: (v, r) => (
        <div>
          <Typography.Link strong onClick={() => onOpenStudent(r.studentId)}>{v}</Typography.Link>
          <div style={{ fontSize: 12, color: '#6b7590' }}>{r.studentCode} {r.status !== 'STUDYING' && <StudentStatusTag status={r.status} />}</div>
        </div>
      ),
    },
    ...(summary?.subjects || []).map((s) => ({
      title: s.name, key: `s${s.id}`, width: 82, align: 'center',
      render: (_, r) => <AverageText value={r.averages[s.id]} />,
      sorter: (a, b) => (a.averages[s.id] ?? -1) - (b.averages[s.id] ?? -1),
    })),
    {
      title: 'TB HK', dataIndex: 'semesterAverage', width: 80, align: 'center', fixed: 'right',
      render: (v) => <AverageText value={v} strong />,
      sorter: (a, b) => (a.semesterAverage ?? -1) - (b.semesterAverage ?? -1), defaultSortOrder: null,
    },
    {
      title: 'Xếp loại', dataIndex: 'ranking', width: 110, fixed: 'right',
      render: (v, r) => (r.missingSubjects ? <Tag title={`Thiếu ${r.missingSubjects} môn`}>Thiếu {r.missingSubjects} môn</Tag> : <RankingTag ranking={v} />),
    },
  ]

  return (
    <>
      <Space wrap style={{ marginBottom: 12, width: '100%', justifyContent: 'space-between' }}>
        <Space wrap size={[6, 6]}>
          {Object.entries(summary?.rankingCounts || {}).filter(([, n]) => n > 0).map(([k, n]) => (
            <Tag key={k} color={RANKING_COLORS[k]}>{k}: {n}</Tag>
          ))}
        </Space>
        <Input.Search allowClear placeholder="Tìm học sinh" style={{ width: 220 }} onChange={(e) => setKeyword(e.target.value.trim())} />
      </Space>
      <Table size="small" bordered rowKey="studentId" columns={columns} dataSource={rows} loading={loading}
        pagination={false} scroll={{ x: 520 + (summary?.subjects.length || 0) * 82 }} />
    </>
  )
}
