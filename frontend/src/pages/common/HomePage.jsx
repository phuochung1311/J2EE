import { useAuth } from '../../contexts/AuthContext'
import AdminDashboard from '../dashboard/AdminDashboard'
import TeacherDashboard from '../dashboard/TeacherDashboard'
import ParentDashboard from '../dashboard/ParentDashboard'

/** Trang Tổng quan: mỗi vai trò một dashboard riêng. */
export default function HomePage() {
  const { role } = useAuth()
  if (role === 'ADMIN') return <AdminDashboard />
  if (role === 'TEACHER') return <TeacherDashboard />
  return <ParentDashboard />
}
