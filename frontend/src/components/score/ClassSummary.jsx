import { useMemo, useState } from 'react'
import { Input, Space, Table, Tag, Typography } from 'antd'
import { RANKING_COLORS, rankingLabel } from '../../utils/labels'
import StudentStatusTag from '../student/StudentStatusTag'
import AverageText from './AverageText'
import RankingTag from './RankingTag'
import { useTranslation } from 'react-i18next'

/** Bảng tổng hợp điểm TB các môn của cả lớp. */
export default function ClassSummary({ summary, loading, onOpenStudent }) {
  const { t } = useTranslation()
  const [keyword, setKeyword] = useState('')
  const rows = useMemo(() => (summary?.rows || []).filter((r) => !keyword
    || `${r.fullName} ${r.studentCode}`.toLowerCase().includes(keyword.toLowerCase())), [summary, keyword])

  const columns = [
    { title: t('common.index'), key: 'i', width: 54, fixed: 'left', render: (_, __, i) => i + 1 },
    {
      title: t('student.fullName'), dataIndex: 'fullName', width: 190, fixed: 'left',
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
      title: t('score.semesterAverageShort'), dataIndex: 'semesterAverage', width: 80, align: 'center', fixed: 'right',
      render: (v) => <AverageText value={v} strong />,
      sorter: (a, b) => (a.semesterAverage ?? -1) - (b.semesterAverage ?? -1), defaultSortOrder: null,
    },
    {
      title: t('score.ranking'), dataIndex: 'ranking', width: 110, fixed: 'right',
      render: (v, r) => (r.missingSubjects ? <Tag>{t('score.missingSubjects', { count: r.missingSubjects })}</Tag> : <RankingTag ranking={v} />),
    },
  ]

  return (
    <>
      <Space wrap style={{ marginBottom: 12, width: '100%', justifyContent: 'space-between' }}>
        <Space wrap size={[6, 6]}>
          {Object.entries(summary?.rankingCounts || {}).filter(([, n]) => n > 0).map(([k, n]) => (
            <Tag key={k} color={RANKING_COLORS[k]}>{rankingLabel(k)}: {n}</Tag>
          ))}
        </Space>
        <Input.Search allowClear placeholder={t('student.search')} style={{ width: 220 }} onChange={(e) => setKeyword(e.target.value.trim())} />
      </Space>
      <Table size="small" bordered rowKey="studentId" columns={columns} dataSource={rows} loading={loading}
        pagination={false} scroll={{ x: 520 + (summary?.subjects.length || 0) * 82 }} />
    </>
  )
}
