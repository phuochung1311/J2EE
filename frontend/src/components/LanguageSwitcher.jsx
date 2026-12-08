import { Button, Dropdown } from 'antd'
import { GlobalOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { LANGUAGES } from '../i18n'

/** Nút 🌐 đổi ngôn ngữ (Tiếng Việt / English / 日本語). Đổi ngay, không tải lại trang. */
export default function LanguageSwitcher({ compact = false, ...props }) {
  const { i18n, t } = useTranslation()
  const current = LANGUAGES.find((l) => l.code === i18n.resolvedLanguage) || LANGUAGES[0]
  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      menu={{
        selectable: true,
        selectedKeys: [current.code],
        items: LANGUAGES.map((l) => ({ key: l.code, label: l.label })),
        onClick: ({ key }) => i18n.changeLanguage(key),
      }}
    >
      <Button type="text" icon={<GlobalOutlined />} aria-label={t('common.language')} {...props}>
        {compact ? current.short : current.label}
      </Button>
    </Dropdown>
  )
}
