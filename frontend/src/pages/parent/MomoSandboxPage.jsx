import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Button, Card, Descriptions, Result, Space, Spin, Typography } from 'antd'
import { parentApi } from '../../api/parent'
import { errorMessage } from '../../api/client'
import { formatMoney } from '../../utils/labels'

const MOMO_PINK = '#a50064'

/**
 * Trang thanh toán giả lập (chỉ dùng khi MOMO_SIMULATOR=true).
 * Backend ký kết quả bằng secretKey giống MoMo, rồi trang /payment/result kiểm tra chữ ký như khi thanh toán thật.
 */
export default function MomoSandboxPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const orderId = params.get('orderId')
  const [order, setOrder] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(null)

  useEffect(() => {
    if (!orderId) { setError('Thiếu mã đơn trên đường dẫn'); return }
    parentApi.simulatorOrder(orderId).then(setOrder).catch((e) => setError(errorMessage(e)))
  }, [orderId])

  const finish = async (success) => {
    setBusy(success ? 'pay' : 'cancel')
    try {
      const result = await parentApi.simulate(orderId, success)
      const query = new URLSearchParams(Object.entries(result).map(([k, v]) => [k, v ?? '']))
      navigate(`/payment/result?${query.toString()}`, { replace: true })
    } catch (e) {
      setError(errorMessage(e))
      setBusy(null)
    }
  }

  if (error) {
    return <Card><Result status="error" title="Không mở được trang thanh toán" subTitle={error}
      extra={<Button type="primary" onClick={() => navigate('/parent/fees')}>Về trang học phí</Button>} /></Card>
  }
  if (!order) return <Card><div style={{ textAlign: 'center', padding: 48 }}><Spin size="large" /></div></Card>

  return (
    <div style={{ maxWidth: 480, margin: '0 auto' }}>
      <Card styles={{ header: { background: MOMO_PINK, color: '#fff' } }}
        title={<span style={{ color: '#fff' }}>MoMo · Cổng thanh toán (giả lập)</span>}>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <Alert type="warning" showIcon message="Chế độ giả lập"
            description="Máy chủ đang bật MOMO_SIMULATOR nên không kết nối MoMo thật và không trừ tiền. Kết quả vẫn được ký HMAC-SHA256 và kiểm tra chữ ký như MoMo." />
          <div style={{ textAlign: 'center' }}>
            <Typography.Text type="secondary">Số tiền thanh toán</Typography.Text>
            <div style={{ fontSize: 32, fontWeight: 700, color: MOMO_PINK }}>{formatMoney(order.amount)}</div>
          </div>
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Khoản thu">{order.feeName}</Descriptions.Item>
            <Descriptions.Item label="Học sinh">{order.studentName} ({order.studentCode})</Descriptions.Item>
            <Descriptions.Item label="Mã đơn">{order.orderId}</Descriptions.Item>
          </Descriptions>
          <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
            <Button onClick={() => finish(false)} loading={busy === 'cancel'} disabled={!!busy}>Hủy giao dịch</Button>
            <Button type="primary" style={{ background: MOMO_PINK }} onClick={() => finish(true)}
              loading={busy === 'pay'} disabled={!!busy}>Xác nhận thanh toán</Button>
          </Space>
        </Space>
      </Card>
    </div>
  )
}
