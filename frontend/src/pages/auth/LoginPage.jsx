import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Card, Divider, Form, Input, Typography, Alert } from 'antd'
import { LockOutlined, UserOutlined, GoogleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../contexts/AuthContext'
import LanguageSwitcher from '../../components/LanguageSwitcher'
import { authApi } from '../../api/auth'
import { API_URL, errorMessage } from '../../api/client'
import { afterLoginPath } from '../../utils/redirect'
import './LoginPage.css'

const GOOGLE_ERRORS = ['unverified', 'noAccount', 'locked', 'otherGoogle', 'failed']

export default function LoginPage() {
  const { me, login } = useAuth()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [params] = useSearchParams()
  const [error, setError] = useState(location.state?.error || '')
  // Lỗi đăng nhập Google: backend gửi mã lỗi (errorCode) để hiện đúng ngôn ngữ đang chọn, error là câu tiếng Việt dự phòng
  const [submitted, setSubmitted] = useState(false)
  const googleCode = params.get('errorCode')
  let googleError = null
  if (!submitted) {
    googleError = GOOGLE_ERRORS.includes(googleCode)
      ? t(`auth.googleErrors.${googleCode}`, { email: params.get('email') || '' })
      : params.get('error')
  }
  const shownError = error || googleError
  const [info, setInfo] = useState(null)

  useEffect(() => {
    authApi.info().then(setInfo).catch(() => {})
  }, [])

  if (me) return <Navigate to={afterLoginPath(location.state?.from, me.profile?.role)} replace />

  const onFinish = async ({ username, password }) => {
    setLoading(true)
    setSubmitted(true)
    setError('')
    try {
      const user = await login(username, password)
      // Chỉ quay lại trang cũ khi vai trò mới được phép vào, tránh 403 khi đổi tài khoản
      navigate(afterLoginPath(location.state?.from, user?.profile?.role), { replace: true })
    } catch (e) {
      setError(errorMessage(e, t('auth.loginFailed')))
    } finally {
      setLoading(false)
    }
  }

  const googleLogin = () => {
    window.location.href = API_URL.replace(/\/api$/, '') + '/oauth2/authorization/google'
  }

  return (
    <div className="login-page">
      <LanguageSwitcher className="auth-lang" />
      <section className="login-hero">
        <div className="login-hero-inner">
          <div className="brand-mark big">HS</div>
          <h1>{t('auth.heroTitle')}</h1>
          <p>{t('auth.heroText')}</p>
          {info?.semesterName && <div className="login-semester">{info.semesterName}</div>}
        </div>
      </section>

      <section className="login-form-wrap">
        <Card className="login-card" variant="borderless">
          <Typography.Title level={3} style={{ marginTop: 0 }}>{t('auth.login')}</Typography.Title>
          <Typography.Paragraph type="secondary">{t('auth.loginHint')}</Typography.Paragraph>

          {shownError && <Alert type="error" showIcon message={shownError} style={{ marginBottom: 16 }} />}

          <Form form={form} layout="vertical" onFinish={onFinish} requiredMark={false} size="large">
            <Form.Item name="username" label={t('auth.usernameOrEmail')}
              rules={[{ required: true, message: t('auth.usernameRequired') }]}>
              <Input prefix={<UserOutlined />} autoComplete="username" placeholder={t('auth.usernamePlaceholder')} />
            </Form.Item>
            <Form.Item name="password" label={t('auth.password')} rules={[{ required: true, message: t('auth.passwordRequired') }]}>
              <Input.Password prefix={<LockOutlined />} autoComplete="current-password" />
            </Form.Item>
            <div style={{ textAlign: 'right', marginTop: -8, marginBottom: 16 }}>
              <Typography.Link onClick={() => navigate('/forgot-password')}>{t('auth.forgotLink')}</Typography.Link>
            </div>
            <Button type="primary" htmlType="submit" block loading={loading}>{t('auth.login')}</Button>
          </Form>

          <Divider plain>{t('auth.or')}</Divider>
          <Button block size="large" icon={<GoogleOutlined />} onClick={googleLogin}
            disabled={info && !info.googleLoginEnabled}>
            {t('auth.loginGoogle')}
          </Button>
          {info && !info.googleLoginEnabled && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>{t('auth.googleDisabled')}</Typography.Text>
          )}
        </Card>
      </section>
    </div>
  )
}
