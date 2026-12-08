import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, App, Button, Card, Form, Input, Result, Typography } from 'antd'
import { LockOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { authApi } from '../../api/auth'
import LanguageSwitcher from '../../components/LanguageSwitcher'
import { errorMessage } from '../../api/client'
import './LoginPage.css'

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const navigate = useNavigate()
  const { message } = App.useApp()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { t } = useTranslation()

  const submit = async ({ newPassword }) => {
    setLoading(true)
    setError('')
    try {
      await authApi.resetPassword(token, newPassword)
      message.success(t('auth.resetDone'))
      navigate('/login', { replace: true })
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-simple">
      <LanguageSwitcher className="auth-lang" />
      <Card className="login-card" variant="borderless">
        {!token ? (
          <Result status="warning" title={t('auth.invalidLink')} subTitle={t('auth.invalidLinkHint')}
            extra={<Link to="/forgot-password">{t('auth.requestNewLink')}</Link>} />
        ) : (
          <>
            <div className="brand-mark big">HS</div>
            <Typography.Title level={3} style={{ marginTop: 0 }}>{t('auth.resetTitle')}</Typography.Title>
            {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }}
              action={<Link to="/forgot-password">{t('auth.resend')}</Link>} />}
            <Form layout="vertical" onFinish={submit} requiredMark={false} size="large">
              <Form.Item name="newPassword" label={t('profile.newPassword')} rules={[{ required: true, message: t('auth.passwordRequired') }, { min: 6, message: t('profile.min6') }]}>
                <Input.Password prefix={<LockOutlined />} autoComplete="new-password" />
              </Form.Item>
              <Form.Item name="confirm" label={t('profile.confirmPassword')} dependencies={['newPassword']}
                rules={[{ required: true, message: t('profile.confirmRequired') }, ({ getFieldValue }) => ({
                  validator: (_, v) => (!v || v === getFieldValue('newPassword') ? Promise.resolve() : Promise.reject(new Error(t('profile.mismatch')))),
                })]}>
                <Input.Password prefix={<LockOutlined />} autoComplete="new-password" />
              </Form.Item>
              <Button type="primary" htmlType="submit" block loading={loading}>{t('auth.saveNewPassword')}</Button>
            </Form>
            <div style={{ marginTop: 16 }}><Link to="/login">{t('auth.backToLogin')}</Link></div>
          </>
        )}
      </Card>
    </div>
  )
}
