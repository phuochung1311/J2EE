import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Spin, Result, Button } from 'antd'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../contexts/AuthContext'

/** Chặn trang khi chưa đăng nhập hoặc sai vai trò. */
export default function ProtectedRoute({ roles }) {
  const { me, role, loading } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const { t } = useTranslation()

  if (loading) {
    return <div style={{ display: 'grid', placeItems: 'center', height: '100vh' }}><Spin size="large" /></div>
  }
  if (!me) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  if (roles && !roles.includes(role)) {
    return <Result status="403" title="403" subTitle={t('common.forbidden')}
      extra={<Button type="primary" onClick={() => navigate('/', { replace: true })}>{t('common.backHome')}</Button>} />
  }
  return <Outlet />
}
