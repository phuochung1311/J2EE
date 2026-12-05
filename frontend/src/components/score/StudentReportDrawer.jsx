import { useEffect, useState } from 'react'
import { App, Drawer, Skeleton } from 'antd'
import { errorMessage } from '../../api/client'
import StudentReport from './StudentReport'

export default function StudentReportDrawer({ studentId, loader, onClose }) {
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
      {report ? <StudentReport report={report} compact /> : <Skeleton active />}
    </Drawer>
  )
}
