import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Button, Card, Form, Input, Typography } from 'antd'
import { MailOutlined, ArrowLeftOutlined } from '@ant-design/icons'
import { authApi } from '../../api/auth'
import { errorMessage } from '../../api/client'
import './LoginPage.css'

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(null)
  const [error, setError] = useState('')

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
      <Card className="login-card" variant="borderless">
        <div className="brand-mark big">HS</div>
        <Typography.Title level={3} style={{ marginTop: 0 }}>Quên mật khẩu</Typography.Title>
        {done ? (
          <Alert type="success" showIcon message="Đã gửi yêu cầu" description={`${done} Hãy kiểm tra cả hộp thư Spam.`} style={{ marginBottom: 16 }} />
        ) : (
          <>
            <Typography.Paragraph type="secondary">Nhập email của tài khoản. Hệ thống sẽ gửi link để bạn đặt mật khẩu mới.</Typography.Paragraph>
            {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}
            <Form layout="vertical" onFinish={submit} requiredMark={false} size="large">
              <Form.Item name="email" label="Email" rules={[{ required: true, message: 'Vui lòng nhập email' }, { type: 'email', message: 'Email không hợp lệ' }]}>
                <Input prefix={<MailOutlined />} autoComplete="email" />
              </Form.Item>
              <Button type="primary" htmlType="submit" block loading={loading}>Gửi link đặt lại mật khẩu</Button>
            </Form>
          </>
        )}
        <div style={{ marginTop: 16 }}><Link to="/login"><ArrowLeftOutlined /> Quay lại đăng nhập</Link></div>
      </Card>
    </div>
  )
}
