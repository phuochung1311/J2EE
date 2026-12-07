import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Spin } from 'antd'
import { useAuth } from '../../contexts/AuthContext'
import './LoginPage.css'

/** Backend chuyển về đây sau khi đăng nhập Google: /oauth2/callback#token=... */
export default function OAuthCallbackPage() {
  const { acceptToken } = useAuth()
  const navigate = useNavigate()
  const done = useRef(false)

  useEffect(() => {
    if (done.current) return
    done.current = true
    const token = new URLSearchParams(window.location.hash.slice(1)).get('token')
    // Xóa token khỏi thanh địa chỉ / lịch sử trình duyệt
    window.history.replaceState(null, '', window.location.pathname)
    if (!token) {
      navigate('/login?error=' + encodeURIComponent('Không nhận được thông tin đăng nhập từ Google'), { replace: true })
      return
    }
    acceptToken(token)
      .then(() => navigate('/', { replace: true }))
      .catch(() => navigate('/login?error=' + encodeURIComponent('Đăng nhập Google không thành công'), { replace: true }))
  }, [acceptToken, navigate])

  return <div className="auth-simple"><Spin size="large" tip="Đang đăng nhập..."><div style={{ width: 120, height: 60 }} /></Spin></div>
}
