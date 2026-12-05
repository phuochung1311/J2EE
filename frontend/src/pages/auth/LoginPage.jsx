import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Card, Divider, Form, Input, Typography, Alert } from 'antd'
import { LockOutlined, UserOutlined, GoogleOutlined } from '@ant-design/icons'
import { useAuth } from '../../contexts/AuthContext'
import { authApi } from '../../api/auth'
import { API_URL, errorMessage } from '../../api/client'
import './LoginPage.css'

const DEMO = [
  { role: 'Admin', username: 'admin' },
  { role: 'GVCN 10A1', username: 'gv01' },
  { role: 'Phụ huynh', username: 'phuhuynh' },
]

export default function LoginPage() {
  const { me, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [params] = useSearchParams()
  const [error, setError] = useState(location.state?.error || params.get('error') || '')
  const [info, setInfo] = useState(null)

  useEffect(() => {
    authApi.info().then(setInfo).catch(() => {})
  }, [])

  if (me) return <Navigate to={location.state?.from || '/'} replace />

  const onFinish = async ({ username, password }) => {
    setLoading(true)
    setError('')
    try {
      await login(username, password)
      navigate(location.state?.from || '/', { replace: true })
    } catch (e) {
      setError(errorMessage(e, 'Không đăng nhập được, kiểm tra lại kết nối tới máy chủ'))
    } finally {
      setLoading(false)
    }
  }

  const googleLogin = () => {
    window.location.href = API_URL.replace(/\/api$/, '') + '/oauth2/authorization/google'
  }

  return (
    <div className="login-page">
      <section className="login-hero">
        <div className="login-hero-inner">
          <div className="brand-mark big">HS</div>
          <h1>Sổ điểm và hồ sơ học sinh, trên một trang</h1>
          <p>Giáo vụ quản lý hồ sơ và lớp học. Giáo viên chủ nhiệm nhập điểm. Phụ huynh xem kết quả và đóng học phí qua VNPay.</p>
          {info?.semesterName && <div className="login-semester">{info.semesterName}</div>}
          <div className="login-weights" aria-label="Hệ số điểm">
            <span>15 phút ×1</span><span>1 tiết ×2</span><span>Giữa kỳ ×2</span><span>Cuối kỳ ×3</span>
          </div>
        </div>
      </section>

      <section className="login-form-wrap">
        <Card className="login-card" variant="borderless">
          <Typography.Title level={3} style={{ marginTop: 0 }}>Đăng nhập</Typography.Title>
          <Typography.Paragraph type="secondary">Dùng tài khoản nhà trường cấp hoặc Gmail đã đăng ký.</Typography.Paragraph>

          {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}

          <Form form={form} layout="vertical" onFinish={onFinish} requiredMark={false} size="large">
            <Form.Item name="username" label="Tên đăng nhập hoặc email"
              rules={[{ required: true, message: 'Vui lòng nhập tên đăng nhập' }]}>
              <Input prefix={<UserOutlined />} autoComplete="username" placeholder="vd: gv01" />
            </Form.Item>
            <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}>
              <Input.Password prefix={<LockOutlined />} autoComplete="current-password" />
            </Form.Item>
            <div style={{ textAlign: 'right', marginTop: -8, marginBottom: 16 }}>
              <Typography.Link onClick={() => navigate('/forgot-password')}>Quên mật khẩu?</Typography.Link>
            </div>
            <Button type="primary" htmlType="submit" block loading={loading}>Đăng nhập</Button>
          </Form>

          <Divider plain>hoặc</Divider>
          <Button block size="large" icon={<GoogleOutlined />} onClick={googleLogin}
            disabled={info && !info.googleLoginEnabled}>
            Đăng nhập bằng Google
          </Button>
          {info && !info.googleLoginEnabled && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>Đăng nhập Google chưa được cấu hình trên máy chủ.</Typography.Text>
          )}

          <div className="demo-accounts">
            <Typography.Text type="secondary">Tài khoản mẫu (mật khẩu 123456):</Typography.Text>
            <div className="demo-list">
              {DEMO.map((d) => (
                <Button key={d.username} size="small" onClick={() => form.setFieldsValue({ username: d.username, password: '123456' })}>
                  {d.role}
                </Button>
              ))}
            </div>
          </div>
        </Card>
      </section>
    </div>
  )
}
