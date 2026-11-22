import { Routes, Route, Navigate } from 'react-router-dom'
import { Result } from 'antd'
import { AuthProvider } from './contexts/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import MainLayout from './layouts/MainLayout'
import LoginPage from './pages/auth/LoginPage'
import HomePage from './pages/common/HomePage'
import ProfilePage from './pages/common/ProfilePage'
import ComingSoon from './pages/common/ComingSoon'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route index element={<HomePage />} />
            <Route path="profile" element={<ProfilePage />} />

            <Route path="admin" element={<ProtectedRoute roles={['ADMIN']} />}>
              <Route path="students" element={<ComingSoon title="Hồ sơ học sinh" />} />
              <Route path="classes" element={<ComingSoon title="Lớp học" />} />
              <Route path="subjects" element={<ComingSoon title="Môn học" />} />
              <Route path="scores" element={<ComingSoon title="Bảng điểm" />} />
              <Route path="fees" element={<ComingSoon title="Học phí" />} />
              <Route path="accounts" element={<ComingSoon title="Tài khoản" />} />
            </Route>

            <Route path="teacher" element={<ProtectedRoute roles={['TEACHER']} />}>
              <Route path="class" element={<ComingSoon title="Lớp chủ nhiệm" />} />
              <Route path="scores" element={<ComingSoon title="Nhập điểm" />} />
              <Route path="fees" element={<ComingSoon title="Học phí lớp" />} />
            </Route>

            <Route path="parent" element={<ProtectedRoute roles={['PARENT']} />}>
              <Route path="scores" element={<ComingSoon title="Kết quả học tập" />} />
              <Route path="fees" element={<ComingSoon title="Học phí" />} />
              <Route path="payments" element={<ComingSoon title="Lịch sử thanh toán" />} />
            </Route>

            <Route path="*" element={<Result status="404" title="404" subTitle="Không tìm thấy trang." />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  )
}
