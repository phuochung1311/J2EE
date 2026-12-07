import { useEffect, useState } from 'react'
import { App, Card, Descriptions, Empty, Skeleton, Space } from 'antd'
import PageHeader from '../../components/PageHeader'
import ChildPicker from '../../components/parent/ChildPicker'
import StudentReport from '../../components/score/StudentReport'
import StudentStatusTag from '../../components/student/StudentStatusTag'
import { parentApi } from '../../api/parent'
import { errorMessage } from '../../api/client'
import { GENDER_LABELS, formatDate } from '../../utils/labels'

/** Phụ huynh xem hồ sơ và kết quả học tập của con. */
export default function ParentScoresPage() {
  const { message } = App.useApp()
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
  if (!children.length) return <Card><Empty description="Tài khoản chưa được liên kết với học sinh nào. Hãy liên hệ nhà trường." /></Card>

  const s = detail?.student
  return (
    <>
      <PageHeader title="Kết quả học tập" description="Điểm từng môn, điểm trung bình và xếp loại học kỳ của con." />
      <ChildPicker children={children} value={childId} onChange={setChildId} />
      {!report || !s ? <Card><Skeleton active /></Card> : (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Card size="small" title={<Space>{s.fullName}<StudentStatusTag status={s.status} /></Space>}>
            <Descriptions size="small" column={{ xs: 1, sm: 2, md: 3 }}>
              <Descriptions.Item label="Mã HS">{s.studentCode}</Descriptions.Item>
              <Descriptions.Item label="Lớp">{s.className || '—'}</Descriptions.Item>
              <Descriptions.Item label="GVCN">{detail.homeroomTeacherName ? `${detail.homeroomTeacherName}${detail.homeroomTeacherPhone ? ' · ' + detail.homeroomTeacherPhone : ''}` : '—'}</Descriptions.Item>
              <Descriptions.Item label="Giới tính">{GENDER_LABELS[s.gender] || '—'}</Descriptions.Item>
              <Descriptions.Item label="Ngày sinh">{formatDate(s.dob) || '—'}</Descriptions.Item>
            </Descriptions>
          </Card>
          <StudentReport report={report} />
        </Space>
      )}
    </>
  )
}
