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
import { formatDate, formatDateTime, formatMoney } from '../../utils/labels'

const moneyFormatter = (v) => (v ? `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '')
const moneyParser = (v) => (v ? v.replace(/\D/g, '') : '')

function FeeFormModal({ fee, classes, onClose, onSaved }) {
  const { message } = App.useApp()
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
      message.success(isEdit ? 'Đã cập nhật khoản thu' : `Đã tạo khoản thu cho ${saved.totalStudents} học sinh`)
      onSaved()
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={isEdit ? 'Sửa khoản thu' : 'Tạo khoản thu'} open={!!fee} onCancel={onClose} onOk={save} confirmLoading={saving}
      okText="Lưu" cancelText="Hủy" forceRender width={560}>
      <Form form={form} layout="vertical">
        <Form.Item name="name" label="Tên khoản thu" rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tên' }]}>
          <Input placeholder="Ví dụ: Học phí học kỳ 1" />
        </Form.Item>
        <Form.Item name="description" label="Mô tả"><Input.TextArea rows={2} maxLength={500} /></Form.Item>
        <div className="form-grid">
          <Form.Item name="amount" label="Số tiền (đ)" extra={isEdit ? 'Số tiền mới chỉ áp dụng cho học sinh chưa đóng.' : null}
            rules={[{ required: true, message: 'Vui lòng nhập số tiền' }, { type: 'number', min: 1000, max: 50000000, message: 'Từ 1.000 đến 50.000.000 đ' }]}>
            <InputNumber style={{ width: '100%' }} step={10000} formatter={moneyFormatter} parser={moneyParser} />
          </Form.Item>
          <Form.Item name="dueDate" label="Hạn đóng">
            <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
          </Form.Item>
        </div>
        <Form.Item name="scope" label="Áp dụng cho" extra={isEdit ? 'Không đổi được phạm vi sau khi tạo.' : 'Mỗi học sinh đang học trong phạm vi sẽ có 1 khoản cần đóng.'}>
          <Radio.Group disabled={isEdit} options={[{ value: 'ALL', label: 'Toàn trường' }, { value: 'CLASS', label: 'Một lớp' }]} />
        </Form.Item>
        <Form.Item noStyle dependencies={['scope']}>
          {({ getFieldValue }) => getFieldValue('scope') === 'CLASS' && (
            <Form.Item name="classId" label="Lớp" rules={[{ required: true, message: 'Vui lòng chọn lớp' }]}>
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
      message.success(paid ? `Đã xác nhận ${item.studentName} đóng tiền mặt` : 'Đã hủy xác nhận')
      onChanged()
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const sync = async () => {
    try {
      const { added } = await feesApi.sync(fee.id)
      message.success(added ? `Đã thêm ${added} học sinh mới vào khoản thu` : 'Danh sách đã đầy đủ')
      if (added) { load(); onChanged() }
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const paid = items.filter((i) => i.status === 'PAID').length
  return (
    <Drawer open={!!fee} onClose={onClose} width={900} title={fee ? `${fee.name} · ${formatMoney(fee.amount)}` : ''}
      extra={<Button icon={<SyncOutlined />} onClick={sync}>Cập nhật danh sách HS</Button>}>
      <Space wrap style={{ marginBottom: 12 }}>
        <Radio.Group optionType="button" value={status} onChange={(e) => setStatus(e.target.value)} options={[
          { value: 'ALL', label: `Tất cả (${items.length})` }, { value: 'UNPAID', label: `Chưa đóng (${items.length - paid})` }, { value: 'PAID', label: `Đã đóng (${paid})` },
        ]} />
        {!fee?.classId && (
          <Select allowClear showSearch optionFilterProp="label" placeholder="Tất cả lớp" style={{ width: 140 }} value={classId} onChange={setClassId}
            options={classes.map((c) => ({ value: c.id, label: c.name }))} />
        )}
        <Input.Search allowClear placeholder="Tên hoặc mã HS" style={{ width: 200 }} onChange={(e) => setKeyword(e.target.value.trim())} />
      </Space>
      <Table size="small" rowKey="id" loading={loading} dataSource={shown} pagination={{ pageSize: 20, hideOnSinglePage: true }} scroll={{ x: 860 }}
        columns={[
          { title: 'Mã HS', dataIndex: 'studentCode', width: 90 },
          { title: 'Họ tên', dataIndex: 'studentName', width: 190 },
          { title: 'Lớp', dataIndex: 'className', width: 70 },
          { title: 'Số tiền', dataIndex: 'amount', width: 120, align: 'right', render: formatMoney },
          { title: 'Trạng thái', dataIndex: 'status', width: 150, render: (v, r) => <FeeStatusTag status={v} method={r.paidMethod} /> },
          { title: 'Ngày đóng', dataIndex: 'paidAt', width: 130, render: formatDateTime },
          {
            title: '', key: 'a', width: 120, align: 'right',
            render: (_, r) => (r.status === 'UNPAID'
              ? <Popconfirm title={`Xác nhận ${r.studentName} đã đóng tiền mặt?`} okText="Xác nhận" cancelText="Hủy" onConfirm={() => setPaid(r, true)}>
                <Button size="small" icon={<CheckOutlined />}>Thu tiền mặt</Button>
              </Popconfirm>
              : r.paidMethod === 'CASH' && (
                <Popconfirm title="Hủy xác nhận đã đóng?" okText="Hủy xác nhận" cancelText="Không" onConfirm={() => setPaid(r, false)}>
                  <Button size="small" type="text" danger icon={<UndoOutlined />}>Hủy</Button>
                </Popconfirm>
              )),
          },
        ]} />
    </Drawer>
  )
}

export default function FeesPage() {
  const { message, modal } = App.useApp()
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

  const totals = fees.reduce((t, f) => ({ paid: t.paid + Number(f.paidAmount), total: t.total + Number(f.totalAmount) }), { paid: 0, total: 0 })

  const remove = (f) => modal.confirm({
    title: `Xóa khoản thu "${f.name}"?`, content: 'Chỉ xóa được khoản thu chưa có ai đóng tiền.',
    okText: 'Xóa', okButtonProps: { danger: true }, cancelText: 'Hủy',
    onOk: async () => {
      try {
        await feesApi.remove(f.id)
        message.success('Đã xóa khoản thu')
        load()
      } catch (e) {
        message.error(errorMessage(e))
      }
    },
  })

  const columns = [
    {
      title: 'Khoản thu', dataIndex: 'name',
      render: (v, f) => (
        <div>
          <Typography.Link strong onClick={() => setViewing(f)}>{v}</Typography.Link>
          {f.description && <div style={{ fontSize: 12, color: '#6b7590' }}>{f.description}</div>}
        </div>
      ),
    },
    { title: 'Áp dụng', dataIndex: 'className', width: 120, render: (v) => (v ? <Tag color="blue">Lớp {v}</Tag> : <Tag>Toàn trường</Tag>) },
    { title: 'Số tiền', dataIndex: 'amount', width: 120, align: 'right', render: formatMoney },
    {
      title: 'Hạn đóng', dataIndex: 'dueDate', width: 110,
      render: (v) => (v ? <span style={{ color: dayjs(v).isBefore(dayjs(), 'day') ? '#cf1322' : undefined }}>{formatDate(v)}</span> : '—'),
    },
    { title: 'Tiến độ thu', key: 'p', width: 260, render: (_, f) => <FeeProgress fee={f} />, responsive: ['md'] },
    {
      title: '', key: 'a', width: 90, align: 'right',
      render: (_, f) => (
        <Space size={0}>
          <Button type="text" icon={<EditOutlined />} aria-label="Sửa" onClick={() => setEditing(f)} />
          <Button type="text" danger icon={<DeleteOutlined />} aria-label="Xóa" onClick={() => remove(f)} />
        </Space>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Học phí và khoản thu" description="Tạo khoản thu, theo dõi học sinh đã đóng / chưa đóng. Phụ huynh thanh toán qua VNPay hoặc nộp tiền mặt."
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({})}>Tạo khoản thu</Button>} />
      <div className="stat-row">
        <Card size="small"><Statistic title="Số khoản thu" value={fees.length} /></Card>
        <Card size="small"><Statistic title="Đã thu" value={totals.paid} formatter={(v) => formatMoney(v)} valueStyle={{ color: '#389e0d' }} /></Card>
        <Card size="small"><Statistic title="Còn phải thu" value={totals.total - totals.paid} formatter={(v) => formatMoney(v)} valueStyle={{ color: '#cf1322' }} /></Card>
      </div>
      <Card>
        <Tabs activeKey={tab} onChange={setTab} items={[
          { key: 'fees', label: 'Khoản thu', children: <Table rowKey="id" columns={columns} dataSource={fees} loading={loading} pagination={false} scroll={{ x: 640 }} /> },
          { key: 'payments', label: 'Giao dịch gần đây', children: <PaymentHistoryTable payments={payments || []} loading={!payments} showPayer /> },
        ]} />
      </Card>
      <FeeFormModal fee={editing} classes={classes} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      <FeeStudentsDrawer fee={viewing} classes={classes} onClose={() => setViewing(null)} onChanged={load} />
    </>
  )
}
