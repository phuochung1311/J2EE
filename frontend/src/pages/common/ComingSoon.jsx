import { Result } from 'antd'
import { useTranslation } from 'react-i18next'

export default function ComingSoon({ title }) {
  const { t } = useTranslation()
  return <Result status="info" title={title} subTitle={t('common.comingSoon')} />
}
