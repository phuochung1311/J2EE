import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Card, Descriptions, Result, Spin } from 'antd'
import { parentApi } from '../../api/parent'
import { errorMessage } from '../../api/client'
import { formatDateTime, formatMoney } from '../../utils/labels'
import { useTranslation } from 'react-i18next'

/** VNPay chuyển người dùng về đây kèm kết quả trên URL; backend kiểm tra chữ ký rồi cập nhật. */
export default function PaymentResultPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [state, setState] = useState({ loading: true })
  const sent = useRef(false)
  const { t } = useTranslation()

  useEffect(() => {
    if (sent.current) return
    sent.current = true
    const body = Object.fromEntries(params.entries())
    if (!body.vnp_TxnRef) {
      setState({ error: t('payResult.missingParams') })
      return
    }
    parentApi.vnpayReturn(body).then((payment) => setState({ payment })).catch((e) => setState({ error: errorMessage(e) }))
  }, [params, t])

  if (state.loading && !state.payment && !state.error) return <Card><div style={{ textAlign: 'center', padding: 48 }}><Spin size="large" tip={t('payResult.verifying')}><div style={{ height: 40 }} /></Spin></div></Card>

  const actions = [
    <Button type="primary" key="fees" onClick={() => navigate('/parent/fees')}>{t('payResult.backToFees')}</Button>,
    <Button key="history" onClick={() => navigate('/parent/payments')}>{t('nav.paymentHistory')}</Button>,
  ]
  if (state.error) return <Card><Result status="error" title={t('payResult.verifyFailed')} subTitle={state.error} extra={actions} /></Card>

  const p = state.payment
  const ok = p.status === 'SUCCESS'
  return (
    <Card>
      <Result status={ok ? 'success' : 'warning'} title={ok ? t('payResult.success') : t('payResult.notSuccess')}
        subTitle={ok ? t('payResult.receiptSent') : (p.message || t('payResult.cancelled'))}
        extra={actions}>
        <Descriptions column={1} size="small" bordered style={{ maxWidth: 520, margin: '0 auto' }}>
          <Descriptions.Item label={t('payResult.student')}>{p.studentName} ({p.studentCode})</Descriptions.Item>
          <Descriptions.Item label={t('fee.fee')}>{p.feeName}</Descriptions.Item>
          <Descriptions.Item label={t('fee.amount')}>{formatMoney(p.amount)}</Descriptions.Item>
          <Descriptions.Item label={t('payResult.orderId')}>{p.orderId}</Descriptions.Item>
          {p.transId && <Descriptions.Item label={t('payResult.vnpayTransId')}>{p.transId}</Descriptions.Item>}
          {p.paidAt && <Descriptions.Item label={t('payment.time')}>{formatDateTime(p.paidAt)}</Descriptions.Item>}
        </Descriptions>
      </Result>
    </Card>
  )
}
