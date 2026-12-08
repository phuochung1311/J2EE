import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  App, Button, Card, DatePicker, Drawer, Form, Input, InputNumber, Modal, Popconfirm, Radio, Select, Space, Statistic, Table, Tabs, Tag, Typography,
} from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, SyncOutlined, CheckOutlined, UndoOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import PageHeader from '../../components/PageHeader'
import FeeProgress from '../../components/fee/FeeProgress'
import FeeStatusTag from '../../components/fee/FeeStatusTag'
import { classesApi, feesApi, paymentsApi } from '../../api/admin'
import PaymentHistoryTable from '../../components/payment/PaymentHistoryTable'
import { errorMessage } from '../../api/client'
import { dateFormat, formatDate, formatDateTime, formatMoney } from '../../utils/labels'
import { useTranslation } from 'react-i18next'

const moneyFormatter = (v) => (v ? `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '')
const moneyParser = (v) => (v ? v.replace(/\D/g, '') : '')

function FeeFormModal({ fee, classes, onClose, onSaved }) {
  const { message } = App.useApp()
  const { t } = useTranslation()
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)
  const isEdit = !!fee?.id

  useEffect(() => {
    if (!fee) return
    form.resetFields()
    form.setFieldsValue(isEdit
      ? { ...fee, dueDate: fee.dueDate ? dayjs(fee.dueDate) : null, scope: fee.classId ? 'CLASS' : 'ALL' }
      : { scope: 'ALL' })
  }, [fee]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    const v = await form.validateFields()
    const body = {
      name: v.name, description: v.description, amount: v.amount,
      dueDate: v.dueDate ? v.dueDate.format('YYYY-MM-DD') : null,
      classId: v.scope === 'CLASS' ? v.classId : null,
    }
    setSaving(true)
    try {
      const saved = isEdit ? await feesApi.update(fee.id, body) : await feesApi.create(body)
      message.success(isEdit ? t('fees.updated') : t('fees.created', { count: saved.totalStudents }))
      onSaved()
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={isEdit ? t('fees.edit') : t('fees.create')} open={!!fee} onCancel={onClose} onOk={save} confirmLoading={saving}
      okText={t('common.save')} cancelText={t('common.cancel')} forceRender width={560}>
      <Form form={form} layout="vertical">
        <Form.Item name="name" label={t('fees.name')} rules={[{ required: true, whitespace: true, message: t('fees.nameRequired') }]}>
          <Input placeholder={t('fees.namePlaceholder')} />
        </Form.Item>
        <Form.Item name="description" label={t('fees.description')}><Input.TextArea rows={2} maxLength={500} /></Form.Item>
        <div className="form-grid">
          <Form.Item name="amount" label={t('fees.amountVnd')} extra={isEdit ? t('fees.amountEditHint') : null}
            rules={[{ required: true, message: t('fees.amountRequired') }, { type: 'number', min: 1000, max: 50000000, message: t('fees.amountRange') }]}>
            <InputNumber style={{ width: '100%' }} step={10000} formatter={moneyFormatter} parser={moneyParser} />
          </Form.Item>
          <Form.Item name="dueDate" label={t('fee.dueDate')}>
            <DatePicker format={dateFormat()} style={{ width: '100%' }} />
          </Form.Item>
        </div>
        <Form.Item name="scope" label={t('fees.scope')} extra={isEdit ? t('fees.scopeLocked') : t('fees.scopeHint')}>
          <Radio.Group disabled={isEdit} options={[{ value: 'ALL', label: t('fees.wholeSchool') }, { value: 'CLASS', label: t('fees.oneClass') }]} />
        </Form.Item>
        <Form.Item noStyle dependencies={['scope']}>
          {({ getFieldValue }) => getFieldValue('scope') === 'CLASS' && (
            <Form.Item name="classId" label={t('student.class')} rules={[{ required: true, message: t('fees.classRequired') }]}>
              <Select disabled={isEdit} showSearch optionFilterProp="label" options={classes.map((c) => ({ value: c.id, label: c.name }))} />
            </Form.Item>
          )}
        </Form.Item>
      </Form>
    </Modal>
  )
}

function FeeStudentsDrawer({ fee, classes, onClose, onChanged }) {
  const { message } = App.useApp()
  const { t } = useTranslation()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState('ALL')
  const [classId, setClassId] = useState()
  const [keyword, setKeyword] = useState('')

  const load = useCallback(async () => {
    if (!fee) return
    setLoading(true)
    try {
      setItems(await feesApi.students(fee.id))
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [fee, message])

  useEffect(() => {
    setStatus('ALL')
    setClassId(undefined)
    setKeyword('')
    load()
  }, [load])

  const shown = useMemo(() => items.filter((i) => (status === 'ALL' || i.status === status)
    && (!classId || i.className === classes.find((c) => c.id === classId)?.name)
    && (!keyword || `${i.studentName} ${i.studentCode}`.toLowerCase().includes(keyword.toLowerCase()))), [items, status, classId, keyword, classes])

  const setPaid = async (item, paid) => {
    try {
      const updated = await feesApi.setPaid(item.id, paid)
      setItems((list) => list.map((i) => (i.id === item.id ? updated : i)))
      message.success(paid ? t('fees.cashConfirmed', { name: item.studentName }) : t('fees.cashUndone'))
      onChanged()
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const sync = async () => {
    try {
      const { added } = await feesApi.sync(fee.id)
      message.success(added ? t('fees.synced', { count: added }) : t('fees.syncNone'))
      if (added) { load(); onChanged() }
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const paid = items.filter((i) => i.status === 'PAID').length
  return (
    <Drawer open={!!fee} onClose={onClose} width={900} title={fee ? `${fee.name} · ${formatMoney(fee.amount)}` : ''}
      extra={<Button icon={<SyncOutlined />} onClick={sync}>{t('fees.sync')}</Button>}>
      <Space wrap style={{ marginBottom: 12 }}>
        <Radio.Group optionType="button" value={status} onChange={(e) => setStatus(e.target.value)} options={[
          { value: 'ALL', label: `${t('common.all')} (${items.length})` }, { value: 'UNPAID', label: `${t('enums.feeStatus.UNPAID')} (${items.length - paid})` }, { value: 'PAID', label: `${t('enums.feeStatus.PAID')} (${paid})` },
        ]} />
        {!fee?.classId && (
          <Select allowClear showSearch optionFilterProp="label" placeholder={t('students.allClasses')} style={{ width: 140 }} value={classId} onChange={setClassId}
            options={classes.map((c) => ({ value: c.id, label: c.name }))} />
        )}
        <Input.Search allowClear placeholder={t('classDetail.searchPlaceholder')} style={{ width: 200 }} onChange={(e) => setKeyword(e.target.value.trim())} />
      </Space>
      <Table size="small" rowKey="id" loading={loading} dataSource={shown} pagination={{ pageSize: 20, hideOnSinglePage: true }} scroll={{ x: 860 }}
        columns={[
          { title: t('student.code'), dataIndex: 'studentCode', width: 90 },
          { title: t('student.fullName'), dataIndex: 'studentName', width: 190 },
          { title: t('student.class'), dataIndex: 'className', width: 70 },
          { title: t('fee.amount'), dataIndex: 'amount', width: 120, align: 'right', render: formatMoney },
          { title: t('common.status'), dataIndex: 'status', width: 150, render: (v, r) => <FeeStatusTag status={v} method={r.paidMethod} /> },
          { title: t('fee.paidAt'), dataIndex: 'paidAt', width: 130, render: formatDateTime },
          {
            title: '', key: 'a', width: 120, align: 'right',
            render: (_, r) => (r.status === 'UNPAID'
              ? <Popconfirm title={t('fees.cashConfirmTitle', { name: r.studentName })} okText={t('fees.confirm')} cancelText={t('common.cancel')} onConfirm={() => setPaid(r, true)}>
                <Button size="small" icon={<CheckOutlined />}>{t('fees.collectCash')}</Button>
              </Popconfirm>
              : r.paidMethod === 'CASH' && (
                <Popconfirm title={t('fees.undoTitle')} okText={t('fees.undoOk')} cancelText={t('common.no')} onConfirm={() => setPaid(r, false)}>
                  <Button size="small" type="text" danger icon={<UndoOutlined />}>{t('fees.undo')}</Button>
                </Popconfirm>
              )),
          },
        ]} />
    </Drawer>
  )
}

export default function FeesPage() {
  const { message, modal } = App.useApp()
  const { t } = useTranslation()
  const [fees, setFees] = useState([])
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [tab, setTab] = useState('fees')
  const [payments, setPayments] = useState(null)

  useEffect(() => {
    if (tab === 'payments') paymentsApi.recent().then(setPayments).catch((e) => message.error(errorMessage(e)))
  }, [tab, message])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setFees(await feesApi.list())
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [message])

  useEffect(() => {
    load()
    classesApi.list().then(setClasses).catch(() => {})
  }, [load])

  const totals = fees.reduce((acc, f) => ({ paid: acc.paid + Number(f.paidAmount), total: acc.total + Number(f.totalAmount) }), { paid: 0, total: 0 })

  const remove = (f) => modal.confirm({
    title: t('fees.deleteTitle', { name: f.name }), content: t('fees.deleteHint'),
    okText: t('common.delete'), okButtonProps: { danger: true }, cancelText: t('common.cancel'),
    onOk: async () => {
      try {
        await feesApi.remove(f.id)
        message.success(t('fees.deleted'))
        load()
      } catch (e) {
        message.error(errorMessage(e))
      }
    },
  })

  const columns = [
    {
      title: t('fee.fee'), dataIndex: 'name',
      render: (v, f) => (
        <div>
          <Typography.Link strong onClick={() => setViewing(f)}>{v}</Typography.Link>
          {f.description && <div style={{ fontSize: 12, color: '#6b7590' }}>{f.description}</div>}
        </div>
      ),
    },
    { title: t('fees.appliesTo'), dataIndex: 'className', width: 120, render: (v) => (v ? <Tag color="blue">{t('student.classOf', { name: v })}</Tag> : <Tag>{t('fees.wholeSchool')}</Tag>) },
    { title: t('fee.amount'), dataIndex: 'amount', width: 120, align: 'right', render: formatMoney },
    {
      title: t('fee.dueDate'), dataIndex: 'dueDate', width: 110,
      render: (v) => (v ? <span style={{ color: dayjs(v).isBefore(dayjs(), 'day') ? '#cf1322' : undefined }}>{formatDate(v)}</span> : '—'),
    },
    { title: t('fees.progress'), key: 'p', width: 260, render: (_, f) => <FeeProgress fee={f} />, responsive: ['md'] },
    {
      title: '', key: 'a', width: 90, align: 'right',
      render: (_, f) => (
        <Space size={0}>
          <Button type="text" icon={<EditOutlined />} aria-label={t('common.edit')} onClick={() => setEditing(f)} />
          <Button type="text" danger icon={<DeleteOutlined />} aria-label={t('common.delete')} onClick={() => remove(f)} />
        </Space>
      ),
    },
  ]

  return (
    <>
      <PageHeader title={t('fees.title')} description={t('fees.desc')}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({})}>{t('fees.create')}</Button>} />
      <div className="stat-row">
        <Card size="small"><Statistic title={t('fees.count')} value={fees.length} /></Card>
        <Card size="small"><Statistic title={t('dashboard.collected')} value={totals.paid} formatter={(v) => formatMoney(v)} valueStyle={{ color: '#389e0d' }} /></Card>
        <Card size="small"><Statistic title={t('fees.remaining')} value={totals.total - totals.paid} formatter={(v) => formatMoney(v)} valueStyle={{ color: '#cf1322' }} /></Card>
      </div>
      <Card>
        <Tabs activeKey={tab} onChange={setTab} items={[
          { key: 'fees', label: t('fees.tabFees'), children: <Table rowKey="id" columns={columns} dataSource={fees} loading={loading} pagination={false} scroll={{ x: 640 }} /> },
          { key: 'payments', label: t('fees.tabPayments'), children: <PaymentHistoryTable payments={payments || []} loading={!payments} showPayer /> },
        ]} />
      </Card>
      <FeeFormModal fee={editing} classes={classes} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      <FeeStudentsDrawer fee={viewing} classes={classes} onClose={() => setViewing(null)} onChanged={load} />
    </>
  )
}
