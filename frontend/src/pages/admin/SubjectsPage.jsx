import { useEffect, useState } from 'react'
import { App, Button, Card, Form, Input, Modal, Popconfirm, Space, Switch, Table, Tag } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import PageHeader from '../../components/PageHeader'
import { subjectsApi } from '../../api/admin'
import { errorMessage } from '../../api/client'

export default function SubjectsPage() {
  const { message } = App.useApp()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(null) // null = đóng, {} = thêm mới, object = sửa
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  const load = async () => {
    setLoading(true)
    try {
      setData(await subjectsApi.all())
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [])

  const open = (record) => {
    setEditing(record || {})
    form.setFieldsValue(record || { code: '', name: '', active: true })
  }

  const save = async () => {
    const values = await form.validateFields()
    setSaving(true)
    try {
      if (editing.id) {
        await subjectsApi.update(editing.id, values)
        message.success('Đã cập nhật môn học')
      } else {
        await subjectsApi.create(values)
        message.success('Đã thêm môn học')
      }
      setEditing(null)
      load()
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  const toggle = async (record, active) => {
    try {
      await subjectsApi.update(record.id, { code: record.code, name: record.name, active })
      message.success(active ? 'Đã mở lại môn học' : 'Đã chuyển sang ngừng dạy')
      load()
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const remove = async (record) => {
    try {
      await subjectsApi.remove(record.id)
      message.success('Đã xóa môn học')
      load()
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const columns = [
    { title: 'Mã môn', dataIndex: 'code', width: 120, render: (v) => <Tag>{v}</Tag> },
    { title: 'Tên môn', dataIndex: 'name' },
    {
      title: 'Trạng thái', dataIndex: 'active', width: 160,
      render: (v, r) => <Space><Switch checked={v} size="small" onChange={(c) => toggle(r, c)} />{v ? 'Đang dạy' : 'Ngừng dạy'}</Space>,
    },
    {
      title: '', key: 'actions', width: 110, align: 'right',
      render: (_, r) => (
        <Space>
          <Button type="text" icon={<EditOutlined />} onClick={() => open(r)} aria-label="Sửa" />
          <Popconfirm title={`Xóa môn ${r.name}?`} description="Môn đã có điểm sẽ không xóa được." okText="Xóa" cancelText="Hủy"
            okButtonProps={{ danger: true }} onConfirm={() => remove(r)}>
            <Button type="text" danger icon={<DeleteOutlined />} aria-label="Xóa" />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Môn học" description={`${data.length} môn, ${data.filter((s) => s.active).length} môn đang dạy`}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>Thêm môn học</Button>} />
      <Card>
        <Table rowKey="id" columns={columns} dataSource={data} loading={loading} pagination={false} scroll={{ x: 520 }} />
      </Card>
      <Modal title={editing?.id ? 'Sửa môn học' : 'Thêm môn học'} open={!!editing} onCancel={() => setEditing(null)}
        onOk={save} confirmLoading={saving} okText="Lưu" cancelText="Hủy" forceRender>
        <Form form={form} layout="vertical">
          <Form.Item name="code" label="Mã môn" rules={[{ required: true, message: 'Vui lòng nhập mã môn' },
            { pattern: /^[A-Za-z0-9_]{1,20}$/, message: 'Chỉ gồm chữ không dấu, số, gạch dưới' }]}>
            <Input placeholder="vd: TOAN" style={{ textTransform: 'uppercase' }} />
          </Form.Item>
          <Form.Item name="name" label="Tên môn" rules={[{ required: true, message: 'Vui lòng nhập tên môn' }]}>
            <Input placeholder="vd: Toán" />
          </Form.Item>
          <Form.Item name="active" label="Đang dạy" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
