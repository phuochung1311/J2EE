import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Card, Descriptions, Result, Spin } from 'antd'
import { parentApi } from '../../api/parent'
import { errorMessage } from '../../api/client'
import { formatDateTime, formatMoney } from '../../utils/labels'

/** VNPay chuyển người dùng về đây kèm kết quả trên URL; backend kiểm tra chữ ký rồi cập nhật. */
export default function PaymentResultPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [state, setState] = useState({ loading: true })
  const sent = useRef(false)

  useEffect(() => {
    if (sent.current) return
    sent.current = true
    const body = Object.fromEntries(params.entries())
    if (!body.vnp_TxnRef) {
      setState({ error: 'Thiếu thông tin giao dịch trên đường dẫn' })
      return
    }
    parentApi.vnpayReturn(body).then((payment) => setState({ payment })).catch((e) => setState({ error: errorMessage(e) }))
  }, [params])

  if (state.loading && !state.payment && !state.error) return <Card><div style={{ textAlign: 'center', padding: 48 }}><Spin size="large" tip="Đang xác nhận giao dịch..."><div style={{ height: 40 }} /></Spin></div></Card>

  const actions = [
    <Button type="primary" key="fees" onClick={() => navigate('/parent/fees')}>Về trang học phí</Button>,
    <Button key="history" onClick={() => navigate('/parent/payments')}>Lịch sử thanh toán</Button>,
  ]
  if (state.error) return <Card><Result status="error" title="Không xác nhận được giao dịch" subTitle={state.error} extra={actions} /></Card>

  const p = state.payment
  const ok = p.status === 'SUCCESS'
  return (
    <Card>
      <Result status={ok ? 'success' : 'warning'} title={ok ? 'Thanh toán thành công' : 'Thanh toán chưa thành công'}
        subTitle={ok ? 'Biên lai đã được gửi tới email của bạn (nếu máy chủ đã cấu hình Gmail).' : (p.message || 'Giao dịch bị hủy hoặc lỗi. Bạn có thể thử lại.')}
        extra={actions}>
        <Descriptions column={1} size="small" bordered style={{ maxWidth: 520, margin: '0 auto' }}>
          <Descriptions.Item label="Học sinh">{p.studentName} ({p.studentCode})</Descriptions.Item>
          <Descriptions.Item label="Khoản thu">{p.feeName}</Descriptions.Item>
          <Descriptions.Item label="Số tiền">{formatMoney(p.amount)}</Descriptions.Item>
          <Descriptions.Item label="Mã đơn">{p.orderId}</Descriptions.Item>
          {p.transId && <Descriptions.Item label="Mã giao dịch VNPay">{p.transId}</Descriptions.Item>}
          {p.paidAt && <Descriptions.Item label="Thời gian">{formatDateTime(p.paidAt)}</Descriptions.Item>}
        </Descriptions>
      </Result>
    </Card>
  )
}
