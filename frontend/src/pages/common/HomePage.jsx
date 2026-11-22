import { Card, Typography } from 'antd'
import PageHeader from '../../components/PageHeader'
import { useAuth } from '../../contexts/AuthContext'

// Trang tổng quan tạm thời; dashboard thống kê được làm ở bước C16.
export default function HomePage() {
  const { user } = useAuth()
  return (
    <>
      <PageHeader title={`Xin chào, ${user?.fullName ?? ''}`} description="Chọn chức năng ở menu bên trái để bắt đầu." />
      <Card><Typography.Text type="secondary">Bảng thống kê sẽ hiển thị ở đây.</Typography.Text></Card>
    </>
  )
}
