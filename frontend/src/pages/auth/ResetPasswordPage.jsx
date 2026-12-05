import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, App, Button, Card, Form, Input, Result, Typography } from 'antd'
import { LockOutlined } from '@ant-design/icons'
import { authApi } from '../../api/auth'
import { errorMessage } from '../../api/client'
import './LoginPage.css'

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const navigate = useNavigate()
  const { message } = App.useApp()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async ({ newPassword }) => {
    setLoading(true)
    setError('')
    try {
      await authApi.resetPassword(token, newPassword)
      message.success('Đã đặt mật khẩu mới, hãy đăng nhập lại')
      navigate('/login', { replace: true })
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-simple">
      <Card className="login-card" variant="borderless">
        {!token ? (
          <Result status="warning" title="Link không hợp lệ" subTitle="Link đặt lại mật khẩu bị thiếu mã. Hãy mở lại link trong email."
            extra={<Link to="/forgot-password">Yêu cầu link mới</Link>} />
        ) : (
          <>
            <div className="brand-mark big">HS</div>
            <Typography.Title level={3} style={{ marginTop: 0 }}>Đặt mật khẩu mới</Typography.Title>
            {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }}
              action={<Link to="/forgot-password">Gửi lại</Link>} />}
            <Form layout="vertical" onFinish={submit} requiredMark={false} size="large">
              <Form.Item name="newPassword" label="Mật khẩu mới" rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }, { min: 6, message: 'Ít nhất 6 ký tự' }]}>
                <Input.Password prefix={<LockOutlined />} autoComplete="new-password" />
              </Form.Item>
              <Form.Item name="confirm" label="Nhập lại mật khẩu" dependencies={['newPassword']}
                rules={[{ required: true, message: 'Vui lòng nhập lại mật khẩu' }, ({ getFieldValue }) => ({
                  validator: (_, v) => (!v || v === getFieldValue('newPassword') ? Promise.resolve() : Promise.reject(new Error('Mật khẩu nhập lại không khớp'))),
                })]}>
                <Input.Password prefix={<LockOutlined />} autoComplete="new-password" />
              </Form.Item>
              <Button type="primary" htmlType="submit" block loading={loading}>Lưu mật khẩu mới</Button>
            </Form>
            <div style={{ marginTop: 16 }}><Link to="/login">Quay lại đăng nhập</Link></div>
          </>
        )}
      </Card>
    </div>
  )
}
