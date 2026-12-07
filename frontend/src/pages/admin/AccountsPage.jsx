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
import i18n from '../../i18n'
import { ROLE_LABELS, ROLE_COLORS, RELATIONSHIP_LABELS, GENDER_LABELS, dateFormat } from '../../utils/labels'
import { useTranslation } from 'react-i18next'

const relationshipOptions = () => Object.keys(RELATIONSHIP_LABELS).map((value) => ({ value, label: RELATIONSHIP_LABELS[value] }))
const relLabel = (v) => RELATIONSHIP_LABELS[v] || v

/** Hộp thoại hiện mật khẩu vừa tạo để Admin báo cho người dùng. */
function showCredential(modal, title, res) {
  const t = i18n.t.bind(i18n)
  modal.success({
    title,
    width: 440,
    content: (
      <Space direction="vertical" style={{ width: '100%' }}>
        <div>{t('profile.username')}: <Typography.Text strong copyable>{res.user.username}</Typography.Text></div>
        {res.generatedPassword && (
          <div>{t('auth.password')}: <Typography.Text strong code copyable={{ icon: <CopyOutlined /> }}>{res.generatedPassword}</Typography.Text></div>
        )}
        {res.emailSent
          ? <Alert type="success" showIcon message={t('accounts.credentialSent', { email: res.user.email })} />
          : <Alert type="warning" showIcon message={t('accounts.credentialNotSent')} />}
      </Space>
    ),
  })
}

function ChildrenDrawer({ user, onClose }) {
  const { message } = App.useApp()
  const { t } = useTranslation()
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
      setOptions(list.map((s) => ({ value: s.id, label: `${s.fullName} · ${s.studentCode} · ${s.className || t('student.noClass')}` })))
    }, 300)
  }

  const add = async () => {
    try {
      setChildren(await usersApi.linkChild(user.id, { studentId: picked, relationship }))
      setPicked(null)
      message.success(t('accounts.linked'))
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const unlink = async (studentId) => {
    try {
      setChildren(await usersApi.unlinkChild(user.id, studentId))
      message.success(t('accounts.unlinked'))
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  return (
    <Drawer open={!!user} onClose={onClose} width={480} title={t('accounts.childrenOf', { name: user?.fullName ?? '' })}>
      <Typography.Paragraph type="secondary">{t('accounts.childrenHint')}</Typography.Paragraph>
      <Space.Compact style={{ width: '100%', marginBottom: 8 }}>
        <Select showSearch filterOption={false} onSearch={search} onFocus={() => search('')} value={picked} onChange={setPicked}
          options={options} placeholder={t('accounts.childSearch')} style={{ width: '100%' }} notFoundContent={t('classDetail.notFound')} />
      </Space.Compact>
      <Space style={{ marginBottom: 16 }}>
        <Select value={relationship} onChange={setRelationship} options={relationshipOptions()} style={{ width: 160 }} />
        <Button type="primary" disabled={!picked} onClick={add}>{t('accounts.link')}</Button>
      </Space>
      <List
        bordered
        locale={{ emptyText: <Empty description={t('accounts.noChildren')} /> }}
        dataSource={children}
        renderItem={(c) => (
          <List.Item actions={[
            <Popconfirm key="x" title={t('accounts.unlinkTitle')} okText={t('accounts.unlink')} cancelText={t('common.cancel')} onConfirm={() => unlink(c.studentId)}>
              <Button type="link" danger size="small">{t('accounts.unlink')}</Button>
            </Popconfirm>,
          ]}>
            <List.Item.Meta title={c.fullName} description={`${c.studentCode} · ${t('student.classOf', { name: c.className || '—' })} · ${relLabel(c.relationship)}`} />
          </List.Item>
        )}
      />
    </Drawer>
  )
}

export default function AccountsPage() {
  const { message, modal } = App.useApp()
  const { t } = useTranslation()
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
        message.success(t('accounts.updated'))
      } else {
        const res = await usersApi.create({ ...body, password: body.password || null })
        showCredential(modal, t('accounts.created'), res)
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
      message.success(enabled ? t('accounts.unlocked') : t('accounts.locked'))
      load()
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const resetPassword = (r) => modal.confirm({
    title: t('accounts.resetTitle', { name: r.username }),
    content: t('accounts.resetHint'),
    okText: t('accounts.resetOk'), cancelText: t('common.cancel'),
    onOk: async () => {
      try {
        showCredential(modal, t('accounts.resetDone'), await usersApi.resetPassword(r.id))
      } catch (e) {
        message.error(errorMessage(e))
      }
    },
  })

  const remove = (r) => modal.confirm({
    title: t('accounts.deleteTitle', { name: r.username }),
    content: r.role === 'TEACHER' ? t('accounts.deleteTeacherHint') : t('accounts.deleteHint'),
    okText: t('common.delete'), okButtonProps: { danger: true }, cancelText: t('common.cancel'),
    onOk: async () => {
      try {
        await usersApi.remove(r.id)
        message.success(t('accounts.deleted'))
        load()
      } catch (e) {
        message.error(errorMessage(e))
      }
    },
  })

  const columns = [
    {
      title: t('student.fullName'), dataIndex: 'fullName',
      render: (v, r) => <div><Typography.Text strong>{v}</Typography.Text><div style={{ color: '#6b7590', fontSize: 12 }}>@{r.username}</div></div>,
    },
    { title: t('profile.email'), dataIndex: 'email', responsive: ['md'] },
    { title: t('profile.role'), dataIndex: 'role', width: 170, render: (v) => <Tag color={ROLE_COLORS[v]}>{ROLE_LABELS[v]}</Tag> },
    { title: t('profile.phone'), dataIndex: 'phone', width: 130, responsive: ['lg'] },
    {
      title: t('accounts.enabled'), dataIndex: 'enabled', width: 110,
      render: (v, r) => <Switch size="small" checked={v} disabled={r.id === me?.id} onChange={(c) => toggle(r, c)} />,
    },
    {
      title: '', key: 'a', width: 60, align: 'right',
      render: (_, r) => (
        <Dropdown trigger={['click']} menu={{
          items: [
            { key: 'edit', icon: <EditOutlined />, label: t('accounts.editInfo') },
            r.role === 'PARENT' && { key: 'children', icon: <TeamOutlined />, label: t('accounts.linkStudents') },
            { key: 'reset', icon: <KeyOutlined />, label: t('accounts.resetPassword') },
            { type: 'divider' },
            { key: 'delete', icon: <DeleteOutlined />, label: t('common.delete'), danger: true, disabled: r.id === me?.id },
          ].filter(Boolean),
          onClick: ({ key }) => ({ edit: () => open(r), children: () => setChildrenOf(r), reset: () => resetPassword(r), delete: () => remove(r) })[key](),
        }}>
          <Button type="text" icon={<MoreOutlined />} aria-label={t('common.actions')} />
        </Dropdown>
      ),
    },
  ]

  return (
    <>
      <PageHeader title={t('nav.accounts')} description={t('accounts.desc')}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>{t('accounts.create')}</Button>} />
      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Segmented value={role} onChange={(v) => { setRole(v); setPage((p) => ({ ...p, current: 1 })) }} options={[
            { value: 'ALL', label: t('common.all') }, { value: 'ADMIN', label: t('accounts.roleAdmin') },
            { value: 'TEACHER', label: t('accounts.roleTeacher') }, { value: 'PARENT', label: t('enums.role.PARENT') },
          ]} />
          <Input.Search allowClear placeholder={t('accounts.search')} style={{ width: 280 }}
            onSearch={(v) => { setKeyword(v.trim()); setPage((p) => ({ ...p, current: 1 })) }} />
        </Space>
        <Table rowKey="id" columns={columns} dataSource={data.content} loading={loading} scroll={{ x: 640 }}
          pagination={{ ...page, total: data.totalElements, showSizeChanger: true, showTotal: (n) => t('accounts.total', { count: n }) }}
          onChange={(p) => setPage({ current: p.current, pageSize: p.pageSize })} />
      </Card>

      <Modal title={editing?.id ? t('accounts.edit') : t('accounts.create')} open={!!editing} onCancel={() => setEditing(null)}
        onOk={save} confirmLoading={saving} okText={t('common.save')} cancelText={t('common.cancel')} forceRender width={560}>
        <Form form={form} layout="vertical">
          {!editing?.id && (
            <>
              <Form.Item name="role" label={t('profile.role')} rules={[{ required: true }]}>
                <Segmented block options={[
                  { value: 'TEACHER', label: t('accounts.roleTeacher') }, { value: 'PARENT', label: t('enums.role.PARENT') }, { value: 'ADMIN', label: t('accounts.roleAdmin') },
                ]} />
              </Form.Item>
              <Form.Item name="username" label={t('profile.username')} rules={[{ required: true, message: t('auth.usernameRequired') },
                { pattern: /^[a-zA-Z0-9._]{3,50}$/, message: t('accounts.usernameRule') }]}>
                <Input autoComplete="off" />
              </Form.Item>
            </>
          )}
          <Form.Item name="fullName" label={t('profile.fullName')} rules={[{ required: true, message: t('profile.fullNameRequired') }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label={t('accounts.emailLabel')}
            rules={[{ required: true, message: t('auth.emailRequired') }, { type: 'email', message: t('auth.emailInvalid') }]}>
            <Input />
          </Form.Item>
          <Space.Compact block style={{ gap: 12 }}>
            <Form.Item name="phone" label={t('profile.phone')} style={{ flex: 1 }} rules={[{ pattern: /^$|^0\d{9,10}$/, message: t('accounts.invalid') }]}>
              <Input />
            </Form.Item>
            <Form.Item name="gender" label={t('profile.gender')} style={{ width: 120 }}>
              <Select allowClear options={[{ value: 'MALE', label: GENDER_LABELS.MALE }, { value: 'FEMALE', label: GENDER_LABELS.FEMALE }]} />
            </Form.Item>
            <Form.Item name="dob" label={t('profile.dob')} style={{ width: 150 }}>
              <DatePicker format={dateFormat()} style={{ width: '100%' }} />
            </Form.Item>
          </Space.Compact>
          <Form.Item name="address" label={t('profile.address')}><Input /></Form.Item>
          {!editing?.id && (
            <Form.Item name="password" label={t('auth.password')} extra={t('accounts.passwordHint')}
              rules={[{ min: 6, message: t('profile.min6') }]}>
              <Input.Password autoComplete="new-password" />
            </Form.Item>
          )}
        </Form>
      </Modal>

      <ChildrenDrawer user={childrenOf} onClose={() => setChildrenOf(null)} />
    </>
  )
}
