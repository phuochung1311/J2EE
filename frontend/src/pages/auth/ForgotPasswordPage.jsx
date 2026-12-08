import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Button, Card, Form, Input, Typography } from 'antd'
import { MailOutlined, ArrowLeftOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { authApi } from '../../api/auth'
import LanguageSwitcher from '../../components/LanguageSwitcher'
import { errorMessage } from '../../api/client'
import './LoginPage.css'

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(null)
  const [error, setError] = useState('')
  const { t } = useTranslation()

  const submit = async ({ email }) => {
    setLoading(true)
    setError('')
    try {
      setDone((await authApi.forgotPassword(email.trim())).message)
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
        <div className="brand-mark big">HS</div>
        <Typography.Title level={3} style={{ marginTop: 0 }}>{t('auth.forgotTitle')}</Typography.Title>
        {done ? (
          <Alert type="success" showIcon message={t('auth.forgotSent')} description={`${done} ${t('auth.checkSpam')}`} style={{ marginBottom: 16 }} />
        ) : (
          <>
            <Typography.Paragraph type="secondary">{t('auth.forgotHint')}</Typography.Paragraph>
            {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}
            <Form layout="vertical" onFinish={submit} requiredMark={false} size="large">
              <Form.Item name="email" label="Email" rules={[{ required: true, message: t('auth.emailRequired') }, { type: 'email', message: t('auth.emailInvalid') }]}>
                <Input prefix={<MailOutlined />} autoComplete="email" />
              </Form.Item>
              <Button type="primary" htmlType="submit" block loading={loading}>{t('auth.sendResetLink')}</Button>
            </Form>
          </>
        )}
        <div style={{ marginTop: 16 }}><Link to="/login"><ArrowLeftOutlined /> {t('auth.backToLogin')}</Link></div>
      </Card>
    </div>
  )
}
