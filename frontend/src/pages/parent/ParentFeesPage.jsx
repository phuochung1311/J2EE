import { useEffect, useMemo, useState } from 'react'
import { App, Button, Card, Empty, Space, Statistic, Table, Typography } from 'antd'
import { WalletOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import PageHeader from '../../components/PageHeader'
import FeeStatusTag from '../../components/fee/FeeStatusTag'
import { parentApi } from '../../api/parent'
import { errorMessage } from '../../api/client'
import { formatDate, formatDateTime, formatMoney } from '../../utils/labels'

/** Phụ huynh xem các khoản phí của con và thanh toán qua VNPay. */
export default function ParentFeesPage() {
  const { message } = App.useApp()
  const [fees, setFees] = useState(null)
  const [paying, setPaying] = useState(null)

  useEffect(() => {
    parentApi.fees().then(setFees).catch((e) => message.error(errorMessage(e)))
  }, [message])

  const groups = useMemo(() => {
    const map = new Map()
    for (const f of fees || []) {
      if (!map.has(f.studentId)) map.set(f.studentId, { studentId: f.studentId, studentName: f.studentName, className: f.className, items: [] })
      map.get(f.studentId).items.push(f)
    }
    return [...map.values()]
  }, [fees])

  const unpaid = (fees || []).filter((f) => f.status === 'UNPAID')

  const pay = async (f) => {
    setPaying(f.id)
    try {
      const { payUrl } = await parentApi.payVnpay(f.id)
      window.location.href = payUrl
    } catch (e) {
      message.error(errorMessage(e))
      setPaying(null)
    }
  }

  if (!fees) return <Card loading />

  return (
    <>
      <PageHeader title="Học phí" description="Các khoản cần đóng của con. Thanh toán qua VNPay, biên lai được gửi về email của bạn." />
      <div className="stat-row">
        <Card size="small"><Statistic title="Khoản chưa đóng" value={unpaid.length} valueStyle={{ color: unpaid.length ? '#cf1322' : '#389e0d' }} /></Card>
        <Card size="small"><Statistic title="Tổng cần đóng" value={unpaid.reduce((s, f) => s + Number(f.amount), 0)} formatter={(v) => formatMoney(v)} /></Card>
      </div>
      {!groups.length && <Card><Empty description="Chưa có khoản phí nào. Nếu tài khoản chưa liên kết với con, hãy liên hệ nhà trường." /></Card>}
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        {groups.map((g) => (
          <Card key={g.studentId} title={`${g.studentName}${g.className ? ` · Lớp ${g.className}` : ''}`}>
            <Table rowKey="id" size="small" dataSource={g.items} pagination={false} scroll={{ x: 640 }}
              columns={[
                {
                  title: 'Khoản thu', dataIndex: 'feeName',
                  render: (v, f) => <div><strong>{v}</strong>{f.feeDescription && <div style={{ fontSize: 12, color: '#6b7590' }}>{f.feeDescription}</div>}</div>,
                },
                { title: 'Số tiền', dataIndex: 'amount', width: 120, align: 'right', render: formatMoney },
                {
                  title: 'Hạn đóng', dataIndex: 'dueDate', width: 110,
                  render: (v, f) => (v ? <span style={{ color: f.status === 'UNPAID' && dayjs(v).isBefore(dayjs(), 'day') ? '#cf1322' : undefined }}>{formatDate(v)}</span> : '—'),
                },
                {
                  title: 'Trạng thái', dataIndex: 'status', width: 170,
                  render: (v, f) => <div><FeeStatusTag status={v} method={f.paidMethod} />{f.paidAt && <div style={{ fontSize: 12, color: '#6b7590' }}>{formatDateTime(f.paidAt)}</div>}</div>,
                },
                {
                  title: '', key: 'pay', width: 180, align: 'right',
                  render: (_, f) => f.status === 'UNPAID' && (
                    <Button type="primary" icon={<WalletOutlined />} loading={paying === f.id} disabled={!!paying}
                      onClick={() => pay(f)} style={{ background: '#005baa' }}>
                      Thanh toán VNPay
                    </Button>
                  ),
                },
              ]} />
          </Card>
        ))}
      </Space>
      <Typography.Paragraph type="secondary" style={{ marginTop: 16 }}>
        Môi trường demo dùng VNPay sandbox: chọn ngân hàng NCB, thẻ test 9704198526191432198, tên NGUYEN VAN A, ngày phát hành 07/15, OTP 123456. Không trừ tiền thật.
      </Typography.Paragraph>
    </>
  )
}
