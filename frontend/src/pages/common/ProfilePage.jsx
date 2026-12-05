import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { App, Button, Card, DatePicker, Descriptions, Form, Input, Select, Tabs, Tag } from 'antd'
import dayjs from 'dayjs'
import PageHeader from '../../components/PageHeader'
import { useAuth } from '../../contexts/AuthContext'
import { authApi } from '../../api/auth'
import { errorMessage } from '../../api/client'
import { ROLE_LABELS, ROLE_COLORS } from '../../utils/labels'

function ProfileForm() {
  const { user, setMe } = useAuth()
  const { message } = App.useApp()
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) form.setFieldsValue({ ...user, dob: user.dob ? dayjs(user.dob) : null })
  }, [user, form])

  const onFinish = async (v) => {
    setSaving(true)
    try {
      const me = await authApi.updateProfile({ ...v, dob: v.dob ? v.dob.format('YYYY-MM-DD') : null })
      setMe(me)
      message.success('Đã lưu thông tin cá nhân')
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Form form={form} layout="vertical" onFinish={onFinish} style={{ maxWidth: 520 }}>
      <Form.Item name="fullName" label="Họ và tên" rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}>
        <Input />
      </Form.Item>
      <Form.Item name="phone" label="Số điện thoại" rules={[{ pattern: /^$|^0\d{9,10}$/, message: 'Số điện thoại không hợp lệ' }]}>
        <Input />
      </Form.Item>
      <Form.Item name="gender" label="Giới tính">
        <Select allowClear options={[{ value: 'MALE', label: 'Nam' }, { value: 'FEMALE', label: 'Nữ' }]} />
      </Form.Item>
      <Form.Item name="dob" label="Ngày sinh">
        <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
      </Form.Item>
      <Form.Item name="address" label="Địa chỉ">
        <Input />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={saving}>Lưu thay đổi</Button>
    </Form>
  )
}

function PasswordForm() {
  const { user } = useAuth()
  const { message } = App.useApp()
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)

  const onFinish = async ({ currentPassword, newPassword }) => {
    setSaving(true)
    try {
      await authApi.changePassword({ currentPassword, newPassword })
      form.resetFields()
      message.success('Đã đổi mật khẩu')
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Form form={form} layout="vertical" onFinish={onFinish} style={{ maxWidth: 420 }}>
      {user?.authProvider !== 'GOOGLE' && (
        <Form.Item name="currentPassword" label="Mật khẩu hiện tại" rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại' }]}>
          <Input.Password autoComplete="current-password" />
        </Form.Item>
      )}
      <Form.Item name="newPassword" label="Mật khẩu mới"
        rules={[{ required: true, message: 'Vui lòng nhập mật khẩu mới' }, { min: 6, message: 'Ít nhất 6 ký tự' }]}>
        <Input.Password autoComplete="new-password" />
      </Form.Item>
      <Form.Item name="confirm" label="Nhập lại mật khẩu mới" dependencies={['newPassword']}
        rules={[{ required: true, message: 'Vui lòng nhập lại mật khẩu' },
          ({ getFieldValue }) => ({
            validator: (_, v) => (!v || v === getFieldValue('newPassword') ? Promise.resolve() : Promise.reject(new Error('Mật khẩu nhập lại không khớp'))),
          })]}>
        <Input.Password autoComplete="new-password" />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={saving}>Đổi mật khẩu</Button>
    </Form>
  )
}

export default function ProfilePage() {
  const { user, role, me } = useAuth()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'info'

  return (
    <>
      <PageHeader title="Tài khoản của tôi" description="Xem và cập nhật thông tin đăng nhập" />
      <Card style={{ marginBottom: 16 }}>
        <Descriptions column={{ xs: 1, md: 3 }} size="small">
          <Descriptions.Item label="Tên đăng nhập">{user?.username}</Descriptions.Item>
          <Descriptions.Item label="Email">{user?.email}</Descriptions.Item>
          <Descriptions.Item label="Vai trò"><Tag color={ROLE_COLORS[role]}>{ROLE_LABELS[role]}</Tag></Descriptions.Item>
          {me?.homeroomClassName && <Descriptions.Item label="Lớp chủ nhiệm">{me.homeroomClassName}</Descriptions.Item>}
        </Descriptions>
      </Card>
      <Card>
        <Tabs activeKey={tab} onChange={(k) => setParams({ tab: k })} items={[
          { key: 'info', label: 'Thông tin cá nhân', children: <ProfileForm /> },
          { key: 'password', label: 'Đổi mật khẩu', children: <PasswordForm /> },
        ]} />
      </Card>
    </>
  )
}
