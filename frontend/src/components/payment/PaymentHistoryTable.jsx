import { Table, Tag, Typography } from 'antd'
import { PAY_METHODS, PAYMENT_STATUS, formatDateTime, formatMoney } from '../../utils/labels'
import { useTranslation } from 'react-i18next'

/** Bảng giao dịch, dùng cho phụ huynh (showPayer=false) và admin. */
export default function PaymentHistoryTable({ payments, loading, showPayer }) {
  const { t } = useTranslation()
  const columns = [
    { title: t('payment.time'), dataIndex: 'createdAt', width: 140, render: formatDateTime },
    {
      title: t('fee.fee'), dataIndex: 'feeName',
      render: (v, p) => <div>{v}<div style={{ fontSize: 12, color: '#6b7590' }}>{p.studentName} · {p.studentCode}{p.className ? ` · ${p.className}` : ''}</div></div>,
    },
    showPayer && { title: t('payment.payer'), dataIndex: 'payerName', width: 170, render: (v) => v || '—', responsive: ['lg'] },
    { title: t('fee.amount'), dataIndex: 'amount', width: 120, align: 'right', render: formatMoney },
    { title: t('payment.method'), dataIndex: 'method', width: 100, render: (v) => PAY_METHODS[v] || v },
    {
      title: t('common.status'), dataIndex: 'status', width: 120,
      render: (v, p) => <Tag color={PAYMENT_STATUS[v]?.color} title={p.message || ''}>{PAYMENT_STATUS[v]?.label || v}</Tag>,
    },
    {
      title: t('payment.orderId'), dataIndex: 'orderId', width: 200, responsive: ['md'],
      render: (v, p) => <div><Typography.Text copyable style={{ fontSize: 12 }}>{v}</Typography.Text>{p.transId && <div style={{ fontSize: 12, color: '#6b7590' }}>VNPay: {p.transId}</div>}</div>,
    },
  ].filter(Boolean)
  return <Table rowKey="id" size="small" columns={columns} dataSource={payments} loading={loading} scroll={{ x: 720 }}
    pagination={{ pageSize: 15, hideOnSinglePage: true }} />
}
