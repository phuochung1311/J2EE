import {
  DashboardOutlined, TeamOutlined, UserOutlined, BookOutlined, ApartmentOutlined,
  EditOutlined, WalletOutlined, HistoryOutlined, SolutionOutlined,
} from '@ant-design/icons'

/** Menu bên trái theo từng vai trò. */
export const MENUS = {
  ADMIN: [
    { key: '/', icon: <DashboardOutlined />, label: 'Tổng quan' },
    { key: '/admin/students', icon: <SolutionOutlined />, label: 'Hồ sơ học sinh' },
    { key: '/admin/classes', icon: <ApartmentOutlined />, label: 'Lớp học' },
    { key: '/admin/subjects', icon: <BookOutlined />, label: 'Môn học' },
    { key: '/admin/scores', icon: <EditOutlined />, label: 'Bảng điểm' },
    { key: '/admin/fees', icon: <WalletOutlined />, label: 'Học phí' },
    { key: '/admin/accounts', icon: <TeamOutlined />, label: 'Tài khoản' },
  ],
  TEACHER: [
    { key: '/', icon: <DashboardOutlined />, label: 'Tổng quan' },
    { key: '/teacher/class', icon: <ApartmentOutlined />, label: 'Lớp chủ nhiệm' },
    { key: '/teacher/scores', icon: <EditOutlined />, label: 'Nhập điểm' },
    { key: '/teacher/fees', icon: <WalletOutlined />, label: 'Học phí lớp' },
  ],
  PARENT: [
    { key: '/', icon: <DashboardOutlined />, label: 'Tổng quan' },
    { key: '/parent/scores', icon: <EditOutlined />, label: 'Kết quả học tập' },
    { key: '/parent/fees', icon: <WalletOutlined />, label: 'Học phí' },
    { key: '/parent/payments', icon: <HistoryOutlined />, label: 'Lịch sử thanh toán' },
  ],
}

export const PROFILE_ITEM = { key: '/profile', icon: <UserOutlined />, label: 'Tài khoản của tôi' }
