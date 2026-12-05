import { useState } from 'react'
import { Alert, App, Button, List, Modal, Space, Typography, Upload } from 'antd'
import { DownloadOutlined, InboxOutlined } from '@ant-design/icons'
import { studentsApi } from '../../api/admin'
import { downloadFile, errorMessage } from '../../api/client'

/** Nhập danh sách học sinh từ file Excel theo mẫu. */
export default function ImportStudentsModal({ open, onClose, onImported }) {
  const { message } = App.useApp()
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const close = () => {
    setFile(null)
    setResult(null)
    onClose()
  }

  const submit = async () => {
    setLoading(true)
    try {
      const res = await studentsApi.importExcel(file)
      setResult(res)
      if (res.created > 0) onImported()
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  const template = () => downloadFile('/admin/students/import-template', 'mau-nhap-hoc-sinh.xlsx')
    .catch((e) => message.error(errorMessage(e)))

  return (
    <Modal title="Nhập học sinh từ Excel" open={open} onCancel={close} width={600} destroyOnHidden
      footer={result
        ? <Button type="primary" onClick={close}>Xong</Button>
        : <Space>
          <Button onClick={close}>Hủy</Button>
          <Button type="primary" disabled={!file} loading={loading} onClick={submit}>Nhập dữ liệu</Button>
        </Space>}>
      {!result ? (
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Typography.Paragraph style={{ margin: 0 }}>
            Tải file mẫu, điền mỗi học sinh một dòng rồi chọn file để nhập. Cột <b>Lớp</b> ghi tên lớp đã có (ví dụ 10A1).
          </Typography.Paragraph>
          <Button icon={<DownloadOutlined />} onClick={template}>Tải file mẫu (.xlsx)</Button>
          <Upload.Dragger accept=".xlsx" maxCount={1} beforeUpload={(f) => { setFile(f); return false }}
            onRemove={() => setFile(null)} fileList={file ? [{ uid: '1', name: file.name, status: 'done' }] : []}>
            <p className="ant-upload-drag-icon"><InboxOutlined /></p>
            <p className="ant-upload-text">Kéo thả hoặc bấm để chọn file Excel</p>
            <p className="ant-upload-hint">Chỉ nhận file .xlsx, tối đa 2000 dòng</p>
          </Upload.Dragger>
        </Space>
      ) : (
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Alert type={result.errors.length ? 'warning' : 'success'} showIcon
            message={`Đã thêm ${result.created}/${result.totalRows} học sinh`}
            description={result.errors.length ? `${result.errors.length} dòng bị bỏ qua do lỗi, xem chi tiết bên dưới.` : null} />
          {result.errors.length > 0 && (
            <List size="small" bordered style={{ maxHeight: 280, overflow: 'auto' }} dataSource={result.errors}
              renderItem={(e) => <List.Item><Typography.Text strong>Dòng {e.row}:</Typography.Text>&nbsp;{e.message}</List.Item>} />
          )}
        </Space>
      )}
    </Modal>
  )
}
