import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Layout, Menu, Avatar, Dropdown, Typography, Tag, Grid, Drawer, Button, Space } from 'antd'
import { LogoutOutlined, UserOutlined, LockOutlined, MenuOutlined } from '@ant-design/icons'
import { useAuth } from '../contexts/AuthContext'
import { authApi } from '../api/auth'
import { MENUS } from './menu'
import { ROLE_LABELS, ROLE_COLORS } from '../utils/labels'
import './MainLayout.css'

const { Header, Sider, Content } = Layout

function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark">HS</div>
      <div>
        <div className="brand-title">Quản lý học sinh</div>
        <div className="brand-sub">THPT · Sổ điểm điện tử</div>
      </div>
    </div>
  )
}

export default function MainLayout() {
  const { user, role, me, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const screens = Grid.useBreakpoint()
  const [drawer, setDrawer] = useState(false)
  const [semester, setSemester] = useState('')

  useEffect(() => {
    authApi.info().then((i) => setSemester(i.semesterName)).catch(() => {})
  }, [])

  const items = MENUS[role] || []
  const selected = items
    .map((i) => i.key)
    .filter((k) => (k === '/' ? location.pathname === '/' : location.pathname.startsWith(k)))
    .sort((a, b) => b.length - a.length)[0]

  const go = ({ key }) => {
    navigate(key)
    setDrawer(false)
  }

  const userMenu = {
    items: [
      { key: '/profile', icon: <UserOutlined />, label: 'Thông tin cá nhân' },
      { key: '/profile?tab=password', icon: <LockOutlined />, label: 'Đổi mật khẩu' },
      { type: 'divider' },
      { key: 'logout', icon: <LogoutOutlined />, label: 'Đăng xuất', danger: true },
    ],
    onClick: async ({ key }) => {
      if (key === 'logout') {
        await logout()
        navigate('/login', { replace: true })
      } else {
        navigate(key)
      }
    },
  }

  const menu = <Menu mode="inline" selectedKeys={selected ? [selected] : []} items={items} onClick={go} className="side-menu" />
  const isMobile = !screens.lg

  return (
    <Layout className="app-shell">
      {!isMobile && (
        <Sider width={240} className="app-sider" theme="light">
          <Brand />
          {menu}
        </Sider>
      )}
      <Drawer open={drawer} onClose={() => setDrawer(false)} placement="left" width={260} styles={{ body: { padding: 0 } }}>
        <Brand />
        {menu}
      </Drawer>
      <Layout>
        <Header className="app-header">
          <Space>
            {isMobile && <Button type="text" icon={<MenuOutlined />} onClick={() => setDrawer(true)} />}
            {semester && <Tag color="geekblue" className="semester-tag">{semester}</Tag>}
            {me?.homeroomClassName && <Tag color="blue">Chủ nhiệm {me.homeroomClassName}</Tag>}
          </Space>
          <Dropdown menu={userMenu} trigger={['click']} placement="bottomRight">
            <Space className="user-chip">
              <Avatar src={user?.avatarUrl} icon={<UserOutlined />} />
              {!isMobile && (
                <div className="user-chip-text">
                  <Typography.Text strong>{user?.fullName}</Typography.Text>
                  <Tag color={ROLE_COLORS[role]} bordered={false}>{ROLE_LABELS[role]}</Tag>
                </div>
              )}
            </Space>
          </Dropdown>
        </Header>
        <Content className="app-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
