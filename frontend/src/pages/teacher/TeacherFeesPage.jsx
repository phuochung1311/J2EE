import { useEffect, useMemo, useState } from 'react'
import { App, Card, Empty, Radio, Result, Segmented, Space, Table, Typography } from 'antd'
import PageHeader from '../../components/PageHeader'
import FeeProgress from '../../components/fee/FeeProgress'
import FeeStatusTag from '../../components/fee/FeeStatusTag'
import { teacherFeesApi } from '../../api/teacher'
import { errorMessage } from '../../api/client'
import { formatDate, formatDateTime, formatMoney } from '../../utils/labels'

/** GVCN theo dõi học sinh lớp mình đã đóng / chưa đóng từng khoản thu (chỉ xem). */
export default function TeacherFeesPage() {
  const { message } = App.useApp()
  const [data, setData] = useState(null)
  const [noClass, setNoClass] = useState(null)
  const [feeId, setFeeId] = useState(null)
  const [status, setStatus] = useState('ALL')

  useEffect(() => {
    teacherFeesApi.overview().then((d) => {
      setData(d)
      if (d.fees.length) setFeeId(d.fees[0].id)
    }).catch((e) => (e.response?.status === 404 ? setNoClass(errorMessage(e)) : message.error(errorMessage(e))))
  }, [message])

  const fee = data?.fees.find((f) => f.id === feeId)
  const items = useMemo(() => (data?.items || []).filter((i) => i.feeId === feeId && (status === 'ALL' || i.status === status)), [data, feeId, status])

  if (noClass) return <Result status="info" title="Chưa có lớp chủ nhiệm" subTitle={`${noClass}. Hãy liên hệ quản trị viên.`} />
  if (!data) return <Card loading />

  return (
    <>
      <PageHeader title={`Học phí lớp ${data.className}`} description="Theo dõi tình trạng đóng tiền để nhắc phụ huynh. Việc thu tiền do phòng tài vụ (Admin) xác nhận." />
      {!data.fees.length ? <Card><Empty description="Chưa có khoản thu nào cho lớp" /></Card> : (
        <Card>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Segmented value={feeId} onChange={(v) => { setFeeId(v); setStatus('ALL') }} options={data.fees.map((f) => ({ value: f.id, label: f.name }))} style={{ maxWidth: '100%', overflow: 'auto' }} />
            {fee && (
              <Space wrap size="large" align="start">
                <div><Typography.Text type="secondary">Số tiền</Typography.Text><div><strong>{formatMoney(fee.amount)}</strong></div></div>
                <div><Typography.Text type="secondary">Hạn đóng</Typography.Text><div><strong>{formatDate(fee.dueDate) || '—'}</strong></div></div>
                <div><Typography.Text type="secondary">Tiến độ lớp</Typography.Text><FeeProgress fee={fee} /></div>
              </Space>
            )}
            <Radio.Group optionType="button" value={status} onChange={(e) => setStatus(e.target.value)}
              options={[{ value: 'ALL', label: 'Tất cả' }, { value: 'UNPAID', label: 'Chưa đóng' }, { value: 'PAID', label: 'Đã đóng' }]} />
            <Table size="small" rowKey="id" dataSource={items} pagination={false} scroll={{ x: 560 }}
              columns={[
                { title: 'STT', key: 'i', width: 54, render: (_, __, i) => i + 1 },
                { title: 'Mã HS', dataIndex: 'studentCode', width: 90 },
                { title: 'Họ tên', dataIndex: 'studentName' },
                { title: 'Số tiền', dataIndex: 'amount', width: 120, align: 'right', render: formatMoney },
                { title: 'Trạng thái', dataIndex: 'status', width: 150, render: (v, r) => <FeeStatusTag status={v} method={r.paidMethod} /> },
                { title: 'Ngày đóng', dataIndex: 'paidAt', width: 130, render: formatDateTime },
              ]} />
          </Space>
        </Card>
      )}
    </>
  )
}
