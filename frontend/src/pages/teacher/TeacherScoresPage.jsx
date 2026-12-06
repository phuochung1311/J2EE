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

export default function TeacherScoresPage() {
  const { message, modal } = App.useApp()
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
      title: 'Bỏ các điểm chưa lưu?', okText: 'Bỏ thay đổi', cancelText: 'Ở lại', okButtonProps: { danger: true },
      onOk: () => { setDirty(false); action() },
    })
  }

  const save = async (entries) => {
    try {
      setSheet(await teacherScoresApi.save(subjectId, entries))
      setDirty(false)
      message.success(`Đã lưu ${entries.length} điểm`)
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const sendEmail = () => {
    let withAi = false
    modal.confirm({
      title: 'Gửi bảng điểm cho phụ huynh?',
      content: (
        <Space direction="vertical">
          <span>Mỗi phụ huynh đã liên kết sẽ nhận email kết quả học tập (điểm từng môn, TB học kỳ, xếp loại) của con. Hãy chắc chắn điểm đã được lưu đầy đủ.</span>
          {aiEnabled && (
            <>
              <Checkbox onChange={(e) => { withAi = e.target.checked }}>Kèm nhận xét AI</Checkbox>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                Nhận xét đã tạo trong phiếu điểm được dùng lại. Mỗi phút tối đa khoảng 10 nhận xét mới; em nào không tạo kịp thì email vẫn gửi, chỉ thiếu nhận xét.
              </Typography.Text>
            </>
          )}
        </Space>
      ),
      okText: 'Gửi email', cancelText: 'Hủy',
      onOk: async () => {
        try {
          const r = await teacherScoresApi.sendEmail([], withAi)
          const ai = withAi ? ` Nhận xét AI: ${r.aiComments} em${r.aiMissing ? `, ${r.aiMissing} em chưa tạo được (giới hạn tần suất hoặc lỗi AI)` : ''}.` : ''
          modal.success({
            title: `Đã gửi ${r.emailsSent} email`,
            content: `${r.students} học sinh đang học${r.noParent ? `, ${r.noParent} em chưa liên kết phụ huynh` : ''}${r.failed ? `, ${r.failed} email gửi lỗi` : ''}.${ai}`,
          })
        } catch (e) {
          message.error(errorMessage(e))
        }
      },
    })
  }

  if (noClass) return <Result status="info" title="Chưa có lớp chủ nhiệm" subTitle={`${noClass}. Hãy liên hệ quản trị viên.`} />

  return (
    <>
      <PageHeader title={`Điểm lớp ${sheet?.className || summary?.className || ''}`}
        description="GVCN nhập điểm tất cả các môn cho lớp mình. Xếp loại tính theo điểm TB học kỳ."
        extra={<Space wrap>
          <Button icon={<MailOutlined />} onClick={() => guard(sendEmail)}>Gửi phụ huynh</Button>
          <Button icon={<DownloadOutlined />} onClick={() => downloadFile('/teacher/scores/export', 'bang-diem.xlsx').catch((e) => message.error(errorMessage(e)))}>Xuất Excel</Button>
        </Space>} />
      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Segmented value={view} onChange={(v) => guard(() => setView(v))}
            options={[{ value: 'enter', label: 'Nhập điểm theo môn' }, { value: 'summary', label: 'Tổng hợp & xếp loại' }]} />
          {view === 'enter' && (
            <Select style={{ width: 200 }} value={subjectId} onChange={(v) => guard(() => setSubjectId(v))}
              options={subjects.map((s) => ({ value: s.id, label: s.name }))} placeholder="Chọn môn" />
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
