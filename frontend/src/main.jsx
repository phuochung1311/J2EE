import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ConfigProvider, App as AntApp } from 'antd'
import viVN from 'antd/locale/vi_VN'
import enUS from 'antd/locale/en_US'
import jaJP from 'antd/locale/ja_JP'
import { useTranslation } from 'react-i18next'
import './i18n'
import App from './App.jsx'
import './index.css'

const ANTD_LOCALES = { vi: viVN, en: enUS, ja: jaJP }

const theme = {
  token: {
    colorPrimary: '#1f6feb',
    borderRadius: 6,
    fontFamily: "'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', Roboto, 'Hiragino Sans', 'Yu Gothic UI', 'Meiryo', sans-serif",
  },
}

/** Ant Design (lịch, phân trang, nút OK/Hủy...) đổi theo ngôn ngữ đang chọn. */
// eslint-disable-next-line react-refresh/only-export-components
function Root() {
  const { i18n } = useTranslation()
  return (
    <ConfigProvider locale={ANTD_LOCALES[i18n.resolvedLanguage] || viVN} theme={theme}>
      <AntApp>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <App />
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
)
