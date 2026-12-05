import { useCallback, useEffect, useRef, useState } from 'react'
import {
  App, Button, Card, DatePicker, Drawer, Dropdown, Empty, Form, Input, List, Modal, Popconfirm, Segmented, Select,
  Space, Switch, Table, Tag, Typography, Alert,
} from 'antd'
import {
  PlusOutlined, EditOutlined, KeyOutlined, DeleteOutlined, MoreOutlined, TeamOutlined, CopyOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import PageHeader from '../../components/PageHeader'
import { usersApi, studentLookupApi } from '../../api/admin'
import { errorMessage } from '../../api/client'
import { useAuth } from '../../contexts/AuthContext'
import { ROLE_LABELS, ROLE_COLORS } from '../../utils/labels'

const RELATIONSHIPS = [
  { value: 'FATHER', label: 'Bố' },
  { value: 'MOTHER', label: 'Mẹ' },
  { value: 'GUARDIAN', label: 'Người giám hộ' },
]
const relLabel = (v) => RELATIONSHIPS.find((r) => r.value === v)?.label || v

/** Hộp thoại hiện mật khẩu vừa tạo để Admin báo cho người dùng. */
function showCredential(modal, title, res) {
  modal.success({
    title,
    width: 440,
    content: (
      <Space direction="vertical" style={{ width: '100%' }}>
        <div>Tên đăng nhập: <Typography.Text strong copyable>{res.user.username}</Typography.Text></div>
        {res.generatedPassword && (
          <div>Mật khẩu: <Typography.Text strong code copyable={{ icon: <CopyOutlined /> }}>{res.generatedPassword}</Typography.Text></div>
        )}
        {res.emailSent
          ? <Alert type="success" showIcon message={`Đã gửi thông tin đăng nhập tới ${res.user.email}`} />
          : <Alert type="warning" showIcon message="Chưa gửi được email (máy chủ chưa cấu hình Gmail). Hãy báo mật khẩu cho người dùng." />}
      </Space>
    ),
  })
}

function ChildrenDrawer({ user, onClose }) {
  const { message } = App.useApp()
  const [children, setChildren] = useState([])
  const [options, setOptions] = useState([])
  const [picked, setPicked] = useState(null)
  const [relationship, setRelationship] = useState('GUARDIAN')
  const timer = useRef()

  useEffect(() => {
    if (!user) return
    usersApi.detail(user.id).then((d) => setChildren(d.children)).catch((e) => message.error(errorMessage(e)))
  }, [user, message])

  const search = (keyword) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      const list = await studentLookupApi.lookup(keyword)
      setOptions(list.map((s) => ({ value: s.id, label: `${s.fullName} · ${s.studentCode} · ${s.className || 'chưa xếp lớp'}` })))
    }, 300)
  }

  const add = async () => {
    try {
      setChildren(await usersApi.linkChild(user.id, { studentId: picked, relationship }))
      setPicked(null)
      message.success('Đã liên kết học sinh')
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const unlink = async (studentId) => {
    try {
      setChildren(await usersApi.unlinkChild(user.id, studentId))
      message.success('Đã gỡ liên kết')
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  return (
    <Drawer open={!!user} onClose={onClose} width={480} title={`Con của ${user?.fullName ?? ''}`}>
      <Typography.Paragraph type="secondary">Phụ huynh chỉ xem được điểm và học phí của các học sinh được liên kết ở đây.</Typography.Paragraph>
      <Space.Compact style={{ width: '100%', marginBottom: 8 }}>
        <Select showSearch filterOption={false} onSearch={search} onFocus={() => search('')} value={picked} onChange={setPicked}
          options={options} placeholder="Tìm học sinh theo tên hoặc mã" style={{ width: '100%' }} notFoundContent="Không tìm thấy" />
      </Space.Compact>
      <Space style={{ marginBottom: 16 }}>
        <Select value={relationship} onChange={setRelationship} options={RELATIONSHIPS} style={{ width: 160 }} />
        <Button type="primary" disabled={!picked} onClick={add}>Liên kết</Button>
      </Space>
      <List
        bordered
        locale={{ emptyText: <Empty description="Chưa liên kết học sinh nào" /> }}
        dataSource={children}
        renderItem={(c) => (
          <List.Item actions={[
            <Popconfirm key="x" title="Gỡ liên kết học sinh này?" okText="Gỡ" cancelText="Hủy" onConfirm={() => unlink(c.studentId)}>
              <Button type="link" danger size="small">Gỡ</Button>
            </Popconfirm>,
          ]}>
            <List.Item.Meta title={c.fullName} description={`${c.studentCode} · Lớp ${c.className || '—'} · ${relLabel(c.relationship)}`} />
          </List.Item>
        )}
      />
    </Drawer>
  )
}

export default function AccountsPage() {
  const { message, modal } = App.useApp()
  const { user: me } = useAuth()
  const [role, setRole] = useState('ALL')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState({ current: 1, pageSize: 10 })
  const [data, setData] = useState({ content: [], totalElements: 0 })
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [childrenOf, setChildrenOf] = useState(null)
  const [form] = Form.useForm()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setData(await usersApi.search({
        role: role === 'ALL' ? undefined : role,
        keyword: keyword || undefined,
        page: page.current - 1,
        size: page.pageSize,
      }))
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [role, keyword, page, message])

  useEffect(() => { load() }, [load])

  const open = (record) => {
    setEditing(record || {})
    form.resetFields()
    form.setFieldsValue(record ? { ...record, dob: record.dob ? dayjs(record.dob) : null } : { role: 'TEACHER' })
  }

  const save = async () => {
    const v = await form.validateFields()
    const body = { ...v, dob: v.dob ? v.dob.format('YYYY-MM-DD') : null }
    setSaving(true)
    try {
      if (editing.id) {
        await usersApi.update(editing.id, body)
        message.success('Đã cập nhật tài khoản')
      } else {
        const res = await usersApi.create({ ...body, password: body.password || null })
        showCredential(modal, 'Đã tạo tài khoản', res)
      }
      setEditing(null)
      load()
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  const toggle = async (r, enabled) => {
    try {
      await usersApi.setStatus(r.id, enabled)
      message.success(enabled ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản')
      load()
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const resetPassword = (r) => modal.confirm({
    title: `Đặt lại mật khẩu cho ${r.username}?`,
    content: 'Hệ thống sẽ tạo mật khẩu mới ngẫu nhiên và gửi qua email nếu đã cấu hình.',
    okText: 'Đặt lại', cancelText: 'Hủy',
    onOk: async () => {
      try {
        showCredential(modal, 'Đã đặt lại mật khẩu', await usersApi.resetPassword(r.id))
      } catch (e) {
        message.error(errorMessage(e))
      }
    },
  })

  const remove = (r) => modal.confirm({
    title: `Xóa tài khoản ${r.username}?`,
    content: r.role === 'TEACHER' ? 'Lớp do giáo viên này chủ nhiệm sẽ không còn GVCN.' : 'Thao tác này không hoàn tác được.',
    okText: 'Xóa', okButtonProps: { danger: true }, cancelText: 'Hủy',
    onOk: async () => {
      try {
        await usersApi.remove(r.id)
        message.success('Đã xóa tài khoản')
        load()
      } catch (e) {
        message.error(errorMessage(e))
      }
    },
  })

  const columns = [
    {
      title: 'Họ tên', dataIndex: 'fullName',
      render: (v, r) => <div><Typography.Text strong>{v}</Typography.Text><div style={{ color: '#6b7590', fontSize: 12 }}>@{r.username}</div></div>,
    },
    { title: 'Email', dataIndex: 'email', responsive: ['md'] },
    { title: 'Vai trò', dataIndex: 'role', width: 170, render: (v) => <Tag color={ROLE_COLORS[v]}>{ROLE_LABELS[v]}</Tag> },
    { title: 'Điện thoại', dataIndex: 'phone', width: 130, responsive: ['lg'] },
    {
      title: 'Hoạt động', dataIndex: 'enabled', width: 110,
      render: (v, r) => <Switch size="small" checked={v} disabled={r.id === me?.id} onChange={(c) => toggle(r, c)} />,
    },
    {
      title: '', key: 'a', width: 60, align: 'right',
      render: (_, r) => (
        <Dropdown trigger={['click']} menu={{
          items: [
            { key: 'edit', icon: <EditOutlined />, label: 'Sửa thông tin' },
            r.role === 'PARENT' && { key: 'children', icon: <TeamOutlined />, label: 'Liên kết học sinh' },
            { key: 'reset', icon: <KeyOutlined />, label: 'Đặt lại mật khẩu' },
            { type: 'divider' },
            { key: 'delete', icon: <DeleteOutlined />, label: 'Xóa', danger: true, disabled: r.id === me?.id },
          ].filter(Boolean),
          onClick: ({ key }) => ({ edit: () => open(r), children: () => setChildrenOf(r), reset: () => resetPassword(r), delete: () => remove(r) })[key](),
        }}>
          <Button type="text" icon={<MoreOutlined />} aria-label="Thao tác" />
        </Dropdown>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Tài khoản" description="Tài khoản đăng nhập của quản trị viên, giáo viên chủ nhiệm và phụ huynh"
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>Tạo tài khoản</Button>} />
      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Segmented value={role} onChange={(v) => { setRole(v); setPage((p) => ({ ...p, current: 1 })) }} options={[
            { value: 'ALL', label: 'Tất cả' }, { value: 'ADMIN', label: 'Quản trị' },
            { value: 'TEACHER', label: 'GVCN' }, { value: 'PARENT', label: 'Phụ huynh' },
          ]} />
          <Input.Search allowClear placeholder="Tìm theo tên, username, email" style={{ width: 280 }}
            onSearch={(v) => { setKeyword(v.trim()); setPage((p) => ({ ...p, current: 1 })) }} />
        </Space>
        <Table rowKey="id" columns={columns} dataSource={data.content} loading={loading} scroll={{ x: 640 }}
          pagination={{ ...page, total: data.totalElements, showSizeChanger: true, showTotal: (t) => `${t} tài khoản` }}
          onChange={(p) => setPage({ current: p.current, pageSize: p.pageSize })} />
      </Card>

      <Modal title={editing?.id ? 'Sửa tài khoản' : 'Tạo tài khoản'} open={!!editing} onCancel={() => setEditing(null)}
        onOk={save} confirmLoading={saving} okText="Lưu" cancelText="Hủy" forceRender width={560}>
        <Form form={form} layout="vertical">
          {!editing?.id && (
            <>
              <Form.Item name="role" label="Vai trò" rules={[{ required: true }]}>
                <Segmented block options={[
                  { value: 'TEACHER', label: 'Giáo viên CN' }, { value: 'PARENT', label: 'Phụ huynh' }, { value: 'ADMIN', label: 'Quản trị' },
                ]} />
              </Form.Item>
              <Form.Item name="username" label="Tên đăng nhập" rules={[{ required: true, message: 'Vui lòng nhập tên đăng nhập' },
                { pattern: /^[a-zA-Z0-9._]{3,50}$/, message: '3-50 ký tự, chữ không dấu, số, dấu chấm, gạch dưới' }]}>
                <Input autoComplete="off" />
              </Form.Item>
            </>
          )}
          <Form.Item name="fullName" label="Họ và tên" rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email (dùng để đăng nhập Google và nhận thông báo)"
            rules={[{ required: true, message: 'Vui lòng nhập email' }, { type: 'email', message: 'Email không hợp lệ' }]}>
            <Input />
          </Form.Item>
          <Space.Compact block style={{ gap: 12 }}>
            <Form.Item name="phone" label="Điện thoại" style={{ flex: 1 }} rules={[{ pattern: /^$|^0\d{9,10}$/, message: 'Không hợp lệ' }]}>
              <Input />
            </Form.Item>
            <Form.Item name="gender" label="Giới tính" style={{ width: 120 }}>
              <Select allowClear options={[{ value: 'MALE', label: 'Nam' }, { value: 'FEMALE', label: 'Nữ' }]} />
            </Form.Item>
            <Form.Item name="dob" label="Ngày sinh" style={{ width: 150 }}>
              <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
            </Form.Item>
          </Space.Compact>
          <Form.Item name="address" label="Địa chỉ"><Input /></Form.Item>
          {!editing?.id && (
            <Form.Item name="password" label="Mật khẩu" extra="Để trống để hệ thống tự tạo mật khẩu ngẫu nhiên."
              rules={[{ min: 6, message: 'Ít nhất 6 ký tự' }]}>
              <Input.Password autoComplete="new-password" />
            </Form.Item>
          )}
        </Form>
      </Modal>

      <ChildrenDrawer user={childrenOf} onClose={() => setChildrenOf(null)} />
    </>
  )
}
