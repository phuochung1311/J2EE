import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, InputNumber, Space, Table, Typography } from 'antd'
import { SaveOutlined, UndoOutlined } from '@ant-design/icons'
import { SCORE_TYPES, formatScore, subjectAverage } from '../../utils/labels'
import StudentStatusTag from '../student/StudentStatusTag'
import AverageText from './AverageText'

const same = (a, b) => (a ?? null) === null ? (b ?? null) === null : (b ?? null) !== null && Number(a) === Number(b)

/**
 * Bảng điểm 1 môn. editable = GVCN nhập điểm; onSave(entries) trả về sheet mới.
 * Ô đổi màu vàng khi đã sửa mà chưa lưu.
 */
export default function ScoreSheet({ sheet, loading, editable, onSave, onOpenStudent, onChangesCount }) {
  const [edits, setEdits] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => setEdits({}), [sheet])

  const valueOf = (row, type) => (edits[row.studentId] && type in edits[row.studentId] ? edits[row.studentId][type] : row.scores[type])

  const changes = useMemo(() => {
    const list = []
    for (const row of sheet?.rows || []) {
      for (const [type, value] of Object.entries(edits[row.studentId] || {})) {
        if (!same(value, row.scores[type])) list.push({ studentId: row.studentId, scoreType: type, value: value ?? null })
      }
    }
    return list
  }, [edits, sheet])

  useEffect(() => { onChangesCount?.(changes.length) }, [changes.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const setValue = (studentId, type, value) => setEdits((e) => ({ ...e, [studentId]: { ...e[studentId], [type]: value } }))

  const save = async () => {
    setSaving(true)
    try {
      await onSave(changes)
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    { title: 'STT', key: 'i', width: 54, render: (_, __, i) => i + 1 },
    {
      title: 'Họ tên', dataIndex: 'fullName', width: 200,
      render: (v, r) => (
        <div>
          {onOpenStudent ? <Typography.Link strong onClick={() => onOpenStudent(r.studentId)}>{v}</Typography.Link> : <strong>{v}</strong>}
          <div style={{ fontSize: 12, color: '#6b7590' }}>{r.studentCode} {r.status !== 'STUDYING' && <StudentStatusTag status={r.status} />}</div>
        </div>
      ),
    },
    ...SCORE_TYPES.map((t) => ({
      title: <span>{t.label} <small style={{ color: '#8a93a6' }}>x{t.weight}</small></span>,
      key: t.key, width: 110, align: 'center',
      render: (_, r) => {
        if (!editable || r.status !== 'STUDYING') return formatScore(r.scores[t.key])
        const v = valueOf(r, t.key)
        const dirty = !same(v, r.scores[t.key])
        return (
          <InputNumber size="small" min={0} max={10} step={0.25} precision={2} value={v ?? null} controls={false}
            onChange={(val) => setValue(r.studentId, t.key, val)} aria-label={`${t.label} của ${r.fullName}`}
            style={{ width: 72, background: dirty ? '#fff7d6' : undefined }} />
        )
      },
    })),
    {
      title: 'TB môn', key: 'avg', width: 90, align: 'center',
      render: (_, r) => {
        const scores = Object.fromEntries(SCORE_TYPES.map((t) => [t.key, valueOf(r, t.key)]))
        return <AverageText value={subjectAverage(scores)} strong />
      },
    },
  ]

  return (
    <>
      {editable && (
        <Space wrap style={{ marginBottom: 12, width: '100%', justifyContent: 'space-between' }}>
          <Typography.Text type="secondary">
            Nhập điểm từ 0 đến 10, xóa trống ô để bỏ điểm. TB môn = Σ(điểm × hệ số) / Σ hệ số các cột đã có điểm.
          </Typography.Text>
          <Space>
            <Button icon={<UndoOutlined />} disabled={!changes.length} onClick={() => setEdits({})}>Hoàn tác</Button>
            <Button type="primary" icon={<SaveOutlined />} disabled={!changes.length} loading={saving} onClick={save}>
              Lưu {changes.length ? `(${changes.length} ô)` : ''}
            </Button>
          </Space>
        </Space>
      )}
      {editable && changes.length > 0 && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message="Có điểm chưa lưu. Nhớ bấm Lưu trước khi đổi môn hoặc rời trang." />}
      <Table size="small" bordered rowKey="studentId" columns={columns} dataSource={sheet?.rows || []} loading={loading}
        pagination={false} scroll={{ x: 760 }} />
    </>
  )
}
