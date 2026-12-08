import { useEffect, useState } from 'react'
import { App, Card, Descriptions, Empty, Skeleton, Space } from 'antd'
import PageHeader from '../../components/PageHeader'
import ChildPicker from '../../components/parent/ChildPicker'
import StudentReport from '../../components/score/StudentReport'
import StudentStatusTag from '../../components/student/StudentStatusTag'
import { parentApi } from '../../api/parent'
import { errorMessage } from '../../api/client'
import { GENDER_LABELS, formatDate } from '../../utils/labels'
import { useTranslation } from 'react-i18next'

/** Phụ huynh xem hồ sơ và kết quả học tập của con. */
export default function ParentScoresPage() {
  const { message } = App.useApp()
  const { t } = useTranslation()
  const [children, setChildren] = useState(null)
  const [childId, setChildId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [report, setReport] = useState(null)

  useEffect(() => {
    parentApi.children().then((list) => {
      setChildren(list)
      if (list.length) setChildId(list[0].id)
    }).catch((e) => message.error(errorMessage(e)))
  }, [message])

  useEffect(() => {
    if (!childId) return
    setReport(null)
    Promise.all([parentApi.child(childId), parentApi.scores(childId)])
      .then(([d, r]) => { setDetail(d); setReport(r) })
      .catch((e) => message.error(errorMessage(e)))
  }, [childId, message])

  if (!children) return <Card loading />
  if (!children.length) return <Card><Empty description={t('parent.noChildren')} /></Card>

  const s = detail?.student
  return (
    <>
      <PageHeader title={t('nav.results')} description={t('parent.scoresDesc')} />
      <ChildPicker children={children} value={childId} onChange={setChildId} />
      {!report || !s ? <Card><Skeleton active /></Card> : (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Card size="small" title={<Space>{s.fullName}<StudentStatusTag status={s.status} /></Space>}>
            <Descriptions size="small" column={{ xs: 1, sm: 2, md: 3 }}>
              <Descriptions.Item label={t('student.code')}>{s.studentCode}</Descriptions.Item>
              <Descriptions.Item label={t('student.class')}>{s.className || '—'}</Descriptions.Item>
              <Descriptions.Item label={t('student.homeroomTeacher')}>{detail.homeroomTeacherName ? `${detail.homeroomTeacherName}${detail.homeroomTeacherPhone ? ' · ' + detail.homeroomTeacherPhone : ''}` : '—'}</Descriptions.Item>
              <Descriptions.Item label={t('profile.gender')}>{GENDER_LABELS[s.gender] || '—'}</Descriptions.Item>
              <Descriptions.Item label={t('profile.dob')}>{formatDate(s.dob) || '—'}</Descriptions.Item>
            </Descriptions>
          </Card>
          <StudentReport report={report} />
        </Space>
      )}
    </>
  )
}
