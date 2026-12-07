import { useState } from 'react'
import { Alert, App, Button, List, Modal, Space, Typography, Upload } from 'antd'
import { DownloadOutlined, InboxOutlined } from '@ant-design/icons'
import { studentsApi } from '../../api/admin'
import { downloadFile, errorMessage } from '../../api/client'
import { useTranslation } from 'react-i18next'

/** Nhập danh sách học sinh từ file Excel theo mẫu. */
export default function ImportStudentsModal({ open, onClose, onImported }) {
  const { message } = App.useApp()
  const { t } = useTranslation()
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
    <Modal title={t('import.title')} open={open} onCancel={close} width={600} destroyOnHidden
      footer={result
        ? <Button type="primary" onClick={close}>{t('import.done')}</Button>
        : <Space>
          <Button onClick={close}>{t('common.cancel')}</Button>
          <Button type="primary" disabled={!file} loading={loading} onClick={submit}>{t('import.submit')}</Button>
        </Space>}>
      {!result ? (
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Typography.Paragraph style={{ margin: 0 }}>
            {t('import.hint')}
          </Typography.Paragraph>
          <Button icon={<DownloadOutlined />} onClick={template}>{t('import.template')}</Button>
          <Upload.Dragger accept=".xlsx" maxCount={1} beforeUpload={(f) => { setFile(f); return false }}
            onRemove={() => setFile(null)} fileList={file ? [{ uid: '1', name: file.name, status: 'done' }] : []}>
            <p className="ant-upload-drag-icon"><InboxOutlined /></p>
            <p className="ant-upload-text">{t('import.drop')}</p>
            <p className="ant-upload-hint">{t('import.limit')}</p>
          </Upload.Dragger>
        </Space>
      ) : (
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Alert type={result.errors.length ? 'warning' : 'success'} showIcon
            message={t('import.result', { created: result.created, total: result.totalRows })}
            description={result.errors.length ? t('import.skipped', { count: result.errors.length }) : null} />
          {result.errors.length > 0 && (
            <List size="small" bordered style={{ maxHeight: 280, overflow: 'auto' }} dataSource={result.errors}
              renderItem={(e) => <List.Item><Typography.Text strong>{t('import.row', { row: e.row })}</Typography.Text>&nbsp;{e.message}</List.Item>} />
          )}
        </Space>
      )}
    </Modal>
  )
}
