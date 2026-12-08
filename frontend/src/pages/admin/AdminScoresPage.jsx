import { useEffect, useState } from 'react'
import { App, Button, Card, Empty, Segmented, Select, Space } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import PageHeader from '../../components/PageHeader'
import ScoreSheet from '../../components/score/ScoreSheet'
import ClassSummary from '../../components/score/ClassSummary'
import StudentReportDrawer from '../../components/score/StudentReportDrawer'
import { adminScoresApi, classesApi, subjectsApi } from '../../api/admin'
import { downloadFile, errorMessage } from '../../api/client'
import { useTranslation } from 'react-i18next'

/** Admin xem bảng điểm mọi lớp (chỉ xem). */
export default function AdminScoresPage() {
  const { message } = App.useApp()
  const { t } = useTranslation()
  const [classes, setClasses] = useState([])
  const [subjects, setSubjects] = useState([])
  const [classId, setClassId] = useState(null)
  const [subjectId, setSubjectId] = useState(null)
  const [view, setView] = useState('summary')
  const [summary, setSummary] = useState(null)
  const [sheet, setSheet] = useState(null)
  const [loading, setLoading] = useState(false)
  const [viewing, setViewing] = useState(null)

  useEffect(() => {
    Promise.all([classesApi.list(), subjectsApi.active()]).then(([c, s]) => {
      setClasses(c)
      setSubjects(s)
      if (c.length) setClassId(c[0].id)
      if (s.length) setSubjectId(s[0].id)
    }).catch((e) => message.error(errorMessage(e)))
  }, [message])

  useEffect(() => {
    if (!classId) return
    setLoading(true)
    const req = view === 'summary' ? adminScoresApi.summary(classId).then(setSummary) : adminScoresApi.sheet(classId, subjectId).then(setSheet)
    req.catch((e) => message.error(errorMessage(e))).finally(() => setLoading(false))
  }, [classId, subjectId, view, message])

  const cls = classes.find((c) => c.id === classId)

  return (
    <>
      <PageHeader title={t('nav.scores')} description={t('adminScores.desc')}
        extra={<Button icon={<DownloadOutlined />} disabled={!classId}
          onClick={() => downloadFile('/admin/scores/export', `bang-diem-${cls?.name}.xlsx`, { classId }).catch((e) => message.error(errorMessage(e)))}>
          {t('adminScores.export', { name: cls?.name ?? '' })}
        </Button>} />
      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Select showSearch optionFilterProp="label" style={{ width: 220 }} value={classId} onChange={setClassId}
            options={classes.map((c) => ({ value: c.id, label: `${t('student.classOf', { name: c.name })} · ${c.teacherName || t('adminScores.noTeacher')}` }))} />
          <Segmented value={view} onChange={setView} options={[{ value: 'summary', label: t('adminScores.summary') }, { value: 'subject', label: t('adminScores.bySubject') }]} />
          {view === 'subject' && (
            <Select style={{ width: 180 }} value={subjectId} onChange={setSubjectId} options={subjects.map((s) => ({ value: s.id, label: s.name }))} />
          )}
        </Space>
        {!classId ? <Empty description={t('adminScores.noClasses')} />
          : view === 'summary'
            ? <ClassSummary summary={summary} loading={loading} onOpenStudent={setViewing} />
            : <ScoreSheet sheet={sheet} loading={loading} onOpenStudent={setViewing} />}
      </Card>
      <StudentReportDrawer studentId={viewing} loader={adminScoresApi.student} onClose={() => setViewing(null)} />
    </>
  )
}
