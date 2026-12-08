import { useEffect, useState } from 'react'
import { Alert, App, Button, Checkbox, Input, Modal, Space, Table, Tooltip, Typography } from 'antd'
import { RobotOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { teacherScoresApi } from '../../api/teacher'
import { errorMessage } from '../../api/client'

const MAX_COMMENT = 1200

/**
 * GVCN gửi bảng điểm cho phụ huynh. Nếu kèm nhận xét: GV xem và sửa nhận xét của từng em trước khi gửi.
 * AI chỉ gợi ý (bản tiếng Việt vì email phụ huynh bằng tiếng Việt), backend gửi đúng nội dung trong ô.
 */
export default function SendReportModal({ open, onClose, aiEnabled }) {
  const { t } = useTranslation()
  const { message, modal } = App.useApp()
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(false)
  const [withComment, setWithComment] = useState(false)
  const [comments, setComments] = useState({})
  const [busy, setBusy] = useState(null) // id học sinh đang được AI viết, hoặc 'all'
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (!open) return
    setLoading(true)
    teacherScoresApi.summary()
      .then((s) => setStudents(s.rows.filter((r) => r.status === 'STUDYING')))
      .catch((e) => message.error(errorMessage(e)))
      .finally(() => setLoading(false))
  }, [open, message])

  const setComment = (id, text) => setComments((c) => ({ ...c, [id]: text }))

  // Gọi AI viết nhận xét tiếng Việt cho 1 em. Trả về false nếu lỗi (vượt giới hạn tần suất...)
  const generate = async (id, regenerate) => {
    try {
      const r = await teacherScoresApi.aiComment(id, regenerate, 'vi')
      setComment(id, r.comment)
      return true
    } catch (e) {
      message.error(errorMessage(e, t('ai.failed')))
      return false
    }
  }

  const generateOne = async (id) => {
    setBusy(id)
    await generate(id, !!comments[id]?.trim())
    setBusy(null)
  }

  // Lần lượt từng em còn trống; gặp lỗi (vd. hết lượt trong phút) thì dừng, các ô đã viết vẫn giữ
  const generateMissing = async () => {
    setBusy('all')
    for (const s of students) {
      if (comments[s.studentId]?.trim()) continue
      if (!(await generate(s.studentId, false))) break
    }
    setBusy(null)
  }

  const send = async () => {
    const payload = {}
    if (withComment) {
      for (const s of students) {
        const text = comments[s.studentId]?.trim()
        if (text) payload[s.studentId] = text
      }
    }
    setSending(true)
    try {
      const r = await teacherScoresApi.sendEmail([], payload)
      onClose()
      modal.success({
        title: t('teacherScores.sent', { count: r.emailsSent }),
        content: [
          t('teacherScores.sentStudents', { count: r.students }),
          r.noParent ? t('teacherScores.sentNoParent', { count: r.noParent }) : '',
          r.failed ? t('teacherScores.sentFailed', { count: r.failed }) : '',
          withComment ? t('teacherScores.commentResult', { count: r.comments }) : '',
        ].filter(Boolean).join(' '),
      })
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSending(false)
    }
  }

  const filled = students.filter((s) => comments[s.studentId]?.trim()).length

  const columns = [
    { title: t('common.index'), width: 56, render: (_, __, i) => i + 1 },
    {
      title: t('teacherScores.student'), width: 190,
      render: (_, r) => <Space direction="vertical" size={0}><b>{r.fullName}</b><Typography.Text type="secondary">{r.studentCode}</Typography.Text></Space>,
    },
    {
      title: t('teacherScores.comment'),
      render: (_, r) => (
        <Input.TextArea value={comments[r.studentId] || ''} maxLength={MAX_COMMENT} showCount
          autoSize={{ minRows: 2, maxRows: 6 }} placeholder={t('teacherScores.commentPlaceholder')}
          onChange={(e) => setComment(r.studentId, e.target.value)} />
      ),
    },
    ...(aiEnabled ? [{
      width: 64,
      render: (_, r) => (
        <Tooltip title={comments[r.studentId]?.trim() ? t('teacherScores.aiRewrite') : t('teacherScores.aiWrite')}>
          <Button icon={<RobotOutlined />} loading={busy === r.studentId} disabled={busy !== null && busy !== r.studentId}
            onClick={() => generateOne(r.studentId)} />
        </Tooltip>
      ),
    }] : []),
  ]

  return (
    <Modal open={open} onCancel={onClose} title={t('teacherScores.sendTitle')} width={withComment ? 960 : 520}
      okText={t('teacherScores.sendEmail')} cancelText={t('common.cancel')} onOk={send}
      okButtonProps={{ loading: sending, disabled: loading || busy !== null }}>
      <Space direction="vertical" style={{ width: '100%' }}>
        <span>{t('teacherScores.sendText')}</span>
        <Checkbox checked={withComment} onChange={(e) => setWithComment(e.target.checked)}>{t('teacherScores.withComment')}</Checkbox>
        {withComment && (
          <>
            <Alert type="info" showIcon message={t('teacherScores.commentHint')} />
            <Space wrap>
              {aiEnabled && (
                <Button icon={<RobotOutlined />} loading={busy === 'all'} disabled={busy !== null && busy !== 'all'} onClick={generateMissing}>
                  {t('teacherScores.aiWriteMissing')}
                </Button>
              )}
              <Typography.Text type="secondary">{t('teacherScores.commentCount', { filled, total: students.length })}</Typography.Text>
            </Space>
            <Table rowKey="studentId" size="small" columns={columns} dataSource={students} loading={loading}
              pagination={false} scroll={{ y: 420 }} />
          </>
        )}
      </Space>
    </Modal>
  )
}
