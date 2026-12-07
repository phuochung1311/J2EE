import {
  DashboardOutlined, TeamOutlined, UserOutlined, BookOutlined, ApartmentOutlined,
  EditOutlined, WalletOutlined, HistoryOutlined, SolutionOutlined,
} from '@ant-design/icons'

/** Menu bên trái theo từng vai trò. labelKey là key dịch (i18n), MainLayout dịch khi hiển thị. */
export const MENUS = {
  ADMIN: [
    { key: '/', icon: <DashboardOutlined />, labelKey: 'nav.dashboard' },
    { key: '/admin/students', icon: <SolutionOutlined />, labelKey: 'nav.students' },
    { key: '/admin/classes', icon: <ApartmentOutlined />, labelKey: 'nav.classes' },
    { key: '/admin/subjects', icon: <BookOutlined />, labelKey: 'nav.subjects' },
    { key: '/admin/scores', icon: <EditOutlined />, labelKey: 'nav.scores' },
    { key: '/admin/fees', icon: <WalletOutlined />, labelKey: 'nav.fees' },
    { key: '/admin/accounts', icon: <TeamOutlined />, labelKey: 'nav.accounts' },
  ],
  TEACHER: [
    { key: '/', icon: <DashboardOutlined />, labelKey: 'nav.dashboard' },
    { key: '/teacher/class', icon: <ApartmentOutlined />, labelKey: 'nav.myClass' },
    { key: '/teacher/scores', icon: <EditOutlined />, labelKey: 'nav.enterScores' },
    { key: '/teacher/fees', icon: <WalletOutlined />, labelKey: 'nav.classFees' },
  ],
  PARENT: [
    { key: '/', icon: <DashboardOutlined />, labelKey: 'nav.dashboard' },
    { key: '/parent/scores', icon: <EditOutlined />, labelKey: 'nav.results' },
    { key: '/parent/fees', icon: <WalletOutlined />, labelKey: 'nav.fees' },
    { key: '/parent/payments', icon: <HistoryOutlined />, labelKey: 'nav.paymentHistory' },
  ],
}

export const PROFILE_ITEM = { key: '/profile', icon: <UserOutlined />, labelKey: 'nav.myAccount' }
