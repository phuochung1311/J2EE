import { useEffect, useState } from 'react'
import { App, Card } from 'antd'
import PageHeader from '../../components/PageHeader'
import PaymentHistoryTable from '../../components/payment/PaymentHistoryTable'
import { parentApi } from '../../api/parent'
import { errorMessage } from '../../api/client'
import { useTranslation } from 'react-i18next'

export default function ParentPaymentsPage() {
  const { message } = App.useApp()
  const { t } = useTranslation()
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    parentApi.payments().then(setPayments).catch((e) => message.error(errorMessage(e))).finally(() => setLoading(false))
  }, [message])

  return (
    <>
      <PageHeader title={t('nav.paymentHistory')} description={t('parent.paymentsDesc')} />
      <Card><PaymentHistoryTable payments={payments} loading={loading} /></Card>
    </>
  )
}
