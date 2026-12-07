import { useCallback, useEffect, useState } from 'react'
import { App, Button, Card, Checkbox, Result, Segmented, Select, Space, Typography } from 'antd'
import { DownloadOutlined, MailOutlined } from '@ant-design/icons'
import PageHeader from '../../components/PageHeader'
import ScoreSheet from '../../components/score/ScoreSheet'
import ClassSummary from '../../components/score/ClassSummary'
import StudentReportDrawer from '../../components/score/StudentReportDrawer'
import { teacherScoresApi } from '../../api/teacher'
import { subjectsApi } from '../../api/admin'
import { downloadFile, errorMessage } from '../../api/client'
import { authApi } from '../../api/auth'
import { useTranslation } from 'react-i18next'

export default function TeacherScoresPage() {
  const { message, modal } = App.useApp()
  const { t } = useTranslation()
  const [view, setView] = useState('enter')
  const [subjects, setSubjects] = useState([])
  const [subjectId, setSubjectId] = useState(null)
  const [sheet, setSheet] = useState(null)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(false)
  const [noClass, setNoClass] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [aiEnabled, setAiEnabled] = useState(false)

  // Máy chủ đã cấu hình GEMINI_API_KEY thì mới hiện chức năng nhận xét AI
  useEffect(() => {
    authApi.info().then((i) => setAiEnabled(!!i.aiEnabled)).catch(() => {})
  }, [])

  useEffect(() => {
    subjectsApi.active().then((list) => {
      setSubjects(list)
      if (list.length) setSubjectId(list[0].id)
    }).catch((e) => message.error(errorMessage(e)))
  }, [message])

  const handleError = useCallback((e) => {
    if (e.response?.status === 404) setNoClass(errorMessage(e))
    else message.error(errorMessage(e))
  }, [message])

  useEffect(() => {
    if (view !== 'enter' || !subjectId) return
    setLoading(true)
    teacherScoresApi.sheet(subjectId).then(setSheet).catch(handleError).finally(() => setLoading(false))
  }, [view, subjectId, handleError])

  useEffect(() => {
    if (view !== 'summary') return
    setLoading(true)
    teacherScoresApi.summary().then(setSummary).catch(handleError).finally(() => setLoading(false))
  }, [view, handleError])

  // Cảnh báo khi đóng tab trình duyệt mà còn điểm chưa lưu
  useEffect(() => {
    if (!dirty) return undefined
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const guard = (action) => {
    if (!dirty) return action()
    modal.confirm({
      title: t('teacherScores.discardTitle'), okText: t('teacherScores.discard'), cancelText: t('teacherScores.stay'), okButtonProps: { danger: true },
      onOk: () => { setDirty(false); action() },
    })
  }

  const save = async (entries) => {
    try {
      setSheet(await teacherScoresApi.save(subjectId, entries))
      setDirty(false)
      message.success(t('teacherScores.saved', { count: entries.length }))
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const sendEmail = () => {
    let withAi = false
    modal.confirm({
      title: t('teacherScores.sendTitle'),
      content: (
        <Space direction="vertical">
          <span>{t('teacherScores.sendText')}</span>
          {aiEnabled && (
            <>
              <Checkbox onChange={(e) => { withAi = e.target.checked }}>{t('teacherScores.withAi')}</Checkbox>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {t('teacherScores.withAiHint')}
              </Typography.Text>
            </>
          )}
        </Space>
      ),
      okText: t('teacherScores.sendEmail'), cancelText: t('common.cancel'),
      onOk: async () => {
        try {
          const r = await teacherScoresApi.sendEmail([], withAi)
          const ai = withAi ? ` ${t('teacherScores.aiResult', { count: r.aiComments })}${r.aiMissing ? ` ${t('teacherScores.aiMissing', { count: r.aiMissing })}` : ''}` : ''
          modal.success({
            title: t('teacherScores.sent', { count: r.emailsSent }),
            content: `${t('teacherScores.sentStudents', { count: r.students })}${r.noParent ? ` ${t('teacherScores.sentNoParent', { count: r.noParent })}` : ''}${r.failed ? ` ${t('teacherScores.sentFailed', { count: r.failed })}` : ''}${ai}`,
          })
        } catch (e) {
          message.error(errorMessage(e))
        }
      },
    })
  }

  if (noClass) return <Result status="info" title={t('dashboard.noClass')} subTitle={t('dashboard.noClassHint', { reason: noClass })} />

  return (
    <>
      <PageHeader title={t('teacherScores.title', { name: sheet?.className || summary?.className || '' })}
        description={t('teacherScores.desc')}
        extra={<Space wrap>
          <Button icon={<MailOutlined />} onClick={() => guard(sendEmail)}>{t('teacherScores.sendToParents')}</Button>
          <Button icon={<DownloadOutlined />} onClick={() => downloadFile('/teacher/scores/export', 'bang-diem.xlsx').catch((e) => message.error(errorMessage(e)))}>{t('common.exportExcel')}</Button>
        </Space>} />
      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Segmented value={view} onChange={(v) => guard(() => setView(v))}
            options={[{ value: 'enter', label: t('teacherScores.bySubject') }, { value: 'summary', label: t('teacherScores.summary') }]} />
          {view === 'enter' && (
            <Select style={{ width: 200 }} value={subjectId} onChange={(v) => guard(() => setSubjectId(v))}
              options={subjects.map((s) => ({ value: s.id, label: s.name }))} placeholder={t('teacherScores.chooseSubject')} />
          )}
        </Space>
        {view === 'enter'
          ? <DirtyTracker sheet={sheet} loading={loading} onSave={save} onDirty={setDirty} onOpenStudent={setViewing} />
          : <ClassSummary summary={summary} loading={loading} onOpenStudent={setViewing} />}
      </Card>
      <StudentReportDrawer studentId={viewing} loader={teacherScoresApi.student} onClose={() => setViewing(null)}
        aiGenerate={aiEnabled ? teacherScoresApi.aiComment : undefined} />
    </>
  )
}

/** Bọc ScoreSheet để báo cho trang biết còn ô chưa lưu. */
function DirtyTracker({ onDirty, ...props }) {
  return <ScoreSheet editable {...props} onChangesCount={(n) => onDirty(n > 0)} />
}
