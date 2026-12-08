import { useEffect, useMemo, useState } from 'react'
import { App, Card, Empty, Radio, Result, Segmented, Space, Table, Typography } from 'antd'
import PageHeader from '../../components/PageHeader'
import FeeProgress from '../../components/fee/FeeProgress'
import FeeStatusTag from '../../components/fee/FeeStatusTag'
import { teacherFeesApi } from '../../api/teacher'
import { errorMessage } from '../../api/client'
import { formatDate, formatDateTime, formatMoney } from '../../utils/labels'
import { useTranslation } from 'react-i18next'

/** GVCN theo dõi học sinh lớp mình đã đóng / chưa đóng từng khoản thu (chỉ xem). */
export default function TeacherFeesPage() {
  const { message } = App.useApp()
  const { t } = useTranslation()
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

  if (noClass) return <Result status="info" title={t('dashboard.noClass')} subTitle={t('dashboard.noClassHint', { reason: noClass })} />
  if (!data) return <Card loading />

  return (
    <>
      <PageHeader title={t('teacherFees.title', { name: data.className })} description={t('teacherFees.desc')} />
      {!data.fees.length ? <Card><Empty description={t('teacherFees.empty')} /></Card> : (
        <Card>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Segmented value={feeId} onChange={(v) => { setFeeId(v); setStatus('ALL') }} options={data.fees.map((f) => ({ value: f.id, label: f.name }))} style={{ maxWidth: '100%', overflow: 'auto' }} />
            {fee && (
              <Space wrap size="large" align="start">
                <div><Typography.Text type="secondary">{t('fee.amount')}</Typography.Text><div><strong>{formatMoney(fee.amount)}</strong></div></div>
                <div><Typography.Text type="secondary">{t('fee.dueDate')}</Typography.Text><div><strong>{formatDate(fee.dueDate) || '—'}</strong></div></div>
                <div><Typography.Text type="secondary">{t('teacherFees.progress')}</Typography.Text><FeeProgress fee={fee} /></div>
              </Space>
            )}
            <Radio.Group optionType="button" value={status} onChange={(e) => setStatus(e.target.value)}
              options={[{ value: 'ALL', label: t('common.all') }, { value: 'UNPAID', label: t('enums.feeStatus.UNPAID') }, { value: 'PAID', label: t('enums.feeStatus.PAID') }]} />
            <Table size="small" rowKey="id" dataSource={items} pagination={false} scroll={{ x: 560 }}
              columns={[
                { title: t('common.index'), key: 'i', width: 54, render: (_, __, i) => i + 1 },
                { title: t('student.code'), dataIndex: 'studentCode', width: 90 },
                { title: t('student.fullName'), dataIndex: 'studentName' },
                { title: t('fee.amount'), dataIndex: 'amount', width: 120, align: 'right', render: formatMoney },
                { title: t('common.status'), dataIndex: 'status', width: 150, render: (v, r) => <FeeStatusTag status={v} method={r.paidMethod} /> },
                { title: t('fee.paidAt'), dataIndex: 'paidAt', width: 130, render: formatDateTime },
              ]} />
          </Space>
        </Card>
      )}
    </>
  )
}
