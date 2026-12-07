import { useEffect, useState } from 'react'
import { App, Drawer, Skeleton, Space } from 'antd'
import { errorMessage } from '../../api/client'
import StudentReport from './StudentReport'
import AiCommentPanel from './AiCommentPanel'

/** aiGenerate (tùy chọn): hàm gọi API nhận xét AI, chỉ trang GVCN truyền vào khi máy chủ đã bật AI. */
export default function StudentReportDrawer({ studentId, loader, onClose, aiGenerate }) {
  const { message } = App.useApp()
  const [report, setReport] = useState(null)

  useEffect(() => {
    setReport(null)
    if (!studentId) return
    loader(studentId).then(setReport).catch((e) => {
      message.error(errorMessage(e))
      onClose()
    })
  }, [studentId]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Drawer open={!!studentId} onClose={onClose} width={680}
      title={report ? `Kết quả học tập · ${report.student.fullName} (${report.student.className || ''})` : 'Kết quả học tập'}>
      {report ? (
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <StudentReport report={report} compact />
          {aiGenerate && <AiCommentPanel studentId={studentId} generate={aiGenerate} />}
        </Space>
      ) : <Skeleton active />}
    </Drawer>
  )
}
