import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { App, Button, Card, DatePicker, Descriptions, Form, Input, Select, Tabs, Tag } from 'antd'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../components/PageHeader'
import { useAuth } from '../../contexts/AuthContext'
import { authApi } from '../../api/auth'
import { errorMessage } from '../../api/client'
import { ROLE_LABELS, ROLE_COLORS, dateFormat } from '../../utils/labels'

function ProfileForm() {
  const { user, setMe } = useAuth()
  const { t } = useTranslation()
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
      message.success(t('profile.savedInfo'))
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Form form={form} layout="vertical" onFinish={onFinish} style={{ maxWidth: 520 }}>
      <Form.Item name="fullName" label={t('profile.fullName')} rules={[{ required: true, message: t('profile.fullNameRequired') }]}>
        <Input />
      </Form.Item>
      <Form.Item name="phone" label={t('profile.phone')} rules={[{ pattern: /^$|^0\d{9,10}$/, message: t('profile.phoneInvalid') }]}>
        <Input />
      </Form.Item>
      <Form.Item name="gender" label={t('profile.gender')}>
        <Select allowClear options={[{ value: 'MALE', label: t('enums.gender.MALE') }, { value: 'FEMALE', label: t('enums.gender.FEMALE') }]} />
      </Form.Item>
      <Form.Item name="dob" label={t('profile.dob')}>
        <DatePicker format={dateFormat()} style={{ width: '100%' }} />
      </Form.Item>
      <Form.Item name="address" label={t('profile.address')}>
        <Input />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={saving}>{t('common.saveChanges')}</Button>
    </Form>
  )
}

function PasswordForm() {
  const { user } = useAuth()
  const { t } = useTranslation()
  const { message } = App.useApp()
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)

  const onFinish = async ({ currentPassword, newPassword }) => {
    setSaving(true)
    try {
      await authApi.changePassword({ currentPassword, newPassword })
      form.resetFields()
      message.success(t('profile.passwordChanged'))
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Form form={form} layout="vertical" onFinish={onFinish} style={{ maxWidth: 420 }}>
      {user?.authProvider !== 'GOOGLE' && (
        <Form.Item name="currentPassword" label={t('profile.currentPassword')} rules={[{ required: true, message: t('profile.currentRequired') }]}>
          <Input.Password autoComplete="current-password" />
        </Form.Item>
      )}
      <Form.Item name="newPassword" label={t('profile.newPassword')} dependencies={['currentPassword']}
        rules={[{ required: true, message: t('profile.newRequired') }, { min: 6, message: t('profile.min6') },
          ({ getFieldValue }) => ({
            // Mật khẩu mới không được trùng mật khẩu hiện tại (backend cũng kiểm tra lại)
            validator: (_, v) => (!v || v !== getFieldValue('currentPassword') ? Promise.resolve() : Promise.reject(new Error(t('profile.samePassword')))),
          })]}>
        <Input.Password autoComplete="new-password" />
      </Form.Item>
      <Form.Item name="confirm" label={t('profile.confirmNewPassword')} dependencies={['newPassword']}
        rules={[{ required: true, message: t('profile.confirmRequired') },
          ({ getFieldValue }) => ({
            validator: (_, v) => (!v || v === getFieldValue('newPassword') ? Promise.resolve() : Promise.reject(new Error(t('profile.mismatch')))),
          })]}>
        <Input.Password autoComplete="new-password" />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={saving}>{t('profile.changePassword')}</Button>
    </Form>
  )
}

export default function ProfilePage() {
  const { user, role, me } = useAuth()
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'info'

  return (
    <>
      <PageHeader title={t('nav.myAccount')} description={t('profile.pageDesc')} />
      <Card style={{ marginBottom: 16 }}>
        <Descriptions column={{ xs: 1, md: 3 }} size="small">
          <Descriptions.Item label={t('profile.username')}>{user?.username}</Descriptions.Item>
          <Descriptions.Item label={t('profile.email')}>{user?.email}</Descriptions.Item>
          <Descriptions.Item label={t('profile.role')}><Tag color={ROLE_COLORS[role]}>{ROLE_LABELS[role]}</Tag></Descriptions.Item>
          {me?.homeroomClassName && <Descriptions.Item label={t('nav.myClass')}>{me.homeroomClassName}</Descriptions.Item>}
        </Descriptions>
      </Card>
      <Card>
        <Tabs activeKey={tab} onChange={(k) => setParams({ tab: k })} items={[
          { key: 'info', label: t('profile.info'), children: <ProfileForm /> },
          { key: 'password', label: t('profile.changePassword'), children: <PasswordForm /> },
        ]} />
      </Card>
    </>
  )
}
