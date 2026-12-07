import { useCallback, useEffect, useMemo, useState } from 'react'
import { App, Button, Card, Empty, Form, Input, Modal, Result, Space, Statistic, Table, Typography } from 'antd'
import { EditOutlined } from '@ant-design/icons'
import PageHeader from '../../components/PageHeader'
import StudentStatusTag from '../../components/student/StudentStatusTag'
import StudentDetailDrawer from '../../components/student/StudentDetailDrawer'
import { teacherApi } from '../../api/teacher'
import { errorMessage } from '../../api/client'
import { GENDER_LABELS, formatDate } from '../../utils/labels'

/** GVCN sửa thông tin liên hệ của học sinh lớp mình. */
function ContactModal({ student, onClose, onSaved }) {
  const { message } = App.useApp()
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (student) form.setFieldsValue({ phone: student.phone, email: student.email, address: student.address })
  }, [student, form])

  const save = async () => {
    const v = await form.validateFields()
    setSaving(true)
    try {
      await teacherApi.updateContact(student.id, v)
      message.success('Đã cập nhật thông tin liên hệ')
      onSaved()
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={`Liên hệ của ${student?.fullName ?? ''}`} open={!!student} onCancel={onClose} onOk={save}
      confirmLoading={saving} okText="Lưu" cancelText="Hủy" forceRender>
      <Form form={form} layout="vertical">
        <Form.Item name="phone" label="Điện thoại" rules={[{ pattern: /^$|^0\d{9,10}$/, message: 'Bắt đầu bằng 0, 10-11 chữ số' }]}>
          <Input />
        </Form.Item>
        <Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Email không hợp lệ' }]}>
          <Input />
        </Form.Item>
        <Form.Item name="address" label="Địa chỉ"><Input /></Form.Item>
      </Form>
    </Modal>
  )
}

export default function MyClassPage() {
  const { message } = App.useApp()
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState(null)
  const [keyword, setKeyword] = useState('')
  const [viewing, setViewing] = useState(null)
  const [editing, setEditing] = useState(null)

  const load = useCallback(async () => {
    try {
      setDetail(await teacherApi.myClass())
    } catch (e) {
      if (e.response?.status === 404) setError(errorMessage(e))
      else message.error(errorMessage(e))
    }
  }, [message])

  useEffect(() => { load() }, [load])

  const students = useMemo(() => (detail?.students || []).filter((s) => !keyword
    || `${s.fullName} ${s.studentCode}`.toLowerCase().includes(keyword.toLowerCase())), [detail, keyword])

  if (error) return <Result status="info" title="Chưa có lớp chủ nhiệm" subTitle={`${error}. Hãy liên hệ quản trị viên.`} />
  if (!detail) return <Card loading />

  const c = detail.schoolClass
  const studying = detail.students.filter((s) => s.status === 'STUDYING')

  const columns = [
    { title: 'STT', key: 'i', width: 60, render: (_, __, i) => i + 1 },
    { title: 'Mã HS', dataIndex: 'studentCode', width: 100 },
    { title: 'Họ tên', dataIndex: 'fullName', render: (v, r) => <Typography.Link strong onClick={() => setViewing(r.id)}>{v}</Typography.Link> },
    { title: 'Giới tính', dataIndex: 'gender', width: 90, render: (v) => GENDER_LABELS[v], responsive: ['md'] },
    { title: 'Ngày sinh', dataIndex: 'dob', width: 110, render: formatDate, responsive: ['md'] },
    { title: 'Điện thoại', dataIndex: 'phone', width: 120, responsive: ['lg'] },
    { title: 'Trạng thái', dataIndex: 'status', width: 120, render: (v) => <StudentStatusTag status={v} /> },
    {
      title: '', key: 'a', width: 56, align: 'right',
      render: (_, s) => <Button type="text" icon={<EditOutlined />} aria-label="Sửa liên hệ" onClick={() => setEditing(s)} />,
    },
  ]

  return (
    <>
      <PageHeader title={`Lớp chủ nhiệm ${c.name}`} description="Bạn được xem hồ sơ và cập nhật thông tin liên hệ của học sinh trong lớp." />
      <div className="stat-row">
        <Card size="small"><Statistic title="Đang học" value={studying.length} suffix={`/ ${detail.students.length}`} /></Card>
        <Card size="small"><Statistic title="Nam" value={studying.filter((s) => s.gender === 'MALE').length} /></Card>
        <Card size="small"><Statistic title="Nữ" value={studying.filter((s) => s.gender === 'FEMALE').length} /></Card>
        <Card size="small"><Statistic title="Chưa có SĐT" value={studying.filter((s) => !s.phone).length} /></Card>
      </div>
      <Card title="Danh sách học sinh" extra={<Input.Search allowClear placeholder="Tìm học sinh" style={{ width: 220 }}
        onChange={(e) => setKeyword(e.target.value.trim())} />}>
        <Table rowKey="id" columns={columns} dataSource={students} pagination={false} scroll={{ x: 640 }}
          locale={{ emptyText: <Empty description="Lớp chưa có học sinh" /> }} />
      </Card>
      <StudentDetailDrawer studentId={viewing} loader={teacherApi.student} onClose={() => setViewing(null)}
        extra={(d) => <Space><Button icon={<EditOutlined />} onClick={() => { setViewing(null); setEditing(d.student) }}>Sửa liên hệ</Button></Space>} />
      <ContactModal student={editing} onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); load() }} />
    </>
  )
}
