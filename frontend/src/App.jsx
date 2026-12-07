import { Routes, Route, Navigate } from 'react-router-dom'
import { Result } from 'antd'
import { useTranslation } from 'react-i18next'
import { AuthProvider } from './contexts/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import MainLayout from './layouts/MainLayout'
import LoginPage from './pages/auth/LoginPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'
import OAuthCallbackPage from './pages/auth/OAuthCallbackPage'
import HomePage from './pages/common/HomePage'
import ProfilePage from './pages/common/ProfilePage'
import SubjectsPage from './pages/admin/SubjectsPage'
import AccountsPage from './pages/admin/AccountsPage'
import StudentsPage from './pages/admin/StudentsPage'
import ClassesPage from './pages/admin/ClassesPage'
import ClassDetailPage from './pages/admin/ClassDetailPage'
import MyClassPage from './pages/teacher/MyClassPage'
import TeacherScoresPage from './pages/teacher/TeacherScoresPage'
import AdminScoresPage from './pages/admin/AdminScoresPage'
import FeesPage from './pages/admin/FeesPage'
import TeacherFeesPage from './pages/teacher/TeacherFeesPage'
import ParentScoresPage from './pages/parent/ParentScoresPage'
import ParentFeesPage from './pages/parent/ParentFeesPage'
import ParentPaymentsPage from './pages/parent/ParentPaymentsPage'
import PaymentResultPage from './pages/parent/PaymentResultPage'

export default function App() {
  const { t } = useTranslation()
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/oauth2/callback" element={<OAuthCallbackPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route index element={<HomePage />} />
            <Route path="profile" element={<ProfilePage />} />

            <Route path="admin" element={<ProtectedRoute roles={['ADMIN']} />}>
              <Route path="students" element={<StudentsPage />} />
              <Route path="classes" element={<ClassesPage />} />
              <Route path="classes/:id" element={<ClassDetailPage />} />
              <Route path="subjects" element={<SubjectsPage />} />
              <Route path="scores" element={<AdminScoresPage />} />
              <Route path="fees" element={<FeesPage />} />
              <Route path="accounts" element={<AccountsPage />} />
            </Route>

            <Route path="teacher" element={<ProtectedRoute roles={['TEACHER']} />}>
              <Route path="class" element={<MyClassPage />} />
              <Route path="scores" element={<TeacherScoresPage />} />
              <Route path="fees" element={<TeacherFeesPage />} />
            </Route>

            <Route path="parent" element={<ProtectedRoute roles={['PARENT']} />}>
              <Route path="scores" element={<ParentScoresPage />} />
              <Route path="fees" element={<ParentFeesPage />} />
              <Route path="payments" element={<ParentPaymentsPage />} />
            </Route>

            <Route path="payment/vnpay-result" element={<ProtectedRoute roles={['PARENT']} />}>
              <Route index element={<PaymentResultPage />} />
            </Route>

            <Route path="*" element={<Result status="404" title="404" subTitle={t('common.notFound')} />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  )
}
