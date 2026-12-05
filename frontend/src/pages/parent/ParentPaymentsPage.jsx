import { useEffect, useState } from 'react'
import { App, Card } from 'antd'
import PageHeader from '../../components/PageHeader'
import PaymentHistoryTable from '../../components/payment/PaymentHistoryTable'
import { parentApi } from '../../api/parent'
import { errorMessage } from '../../api/client'

export default function ParentPaymentsPage() {
  const { message } = App.useApp()
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    parentApi.payments().then(setPayments).catch((e) => message.error(errorMessage(e))).finally(() => setLoading(false))
  }, [message])

  return (
    <>
      <PageHeader title="Lịch sử thanh toán" description="Các giao dịch VNPay bạn đã thực hiện, kể cả giao dịch bị hủy." />
      <Card><PaymentHistoryTable payments={payments} loading={loading} /></Card>
    </>
  )
}
