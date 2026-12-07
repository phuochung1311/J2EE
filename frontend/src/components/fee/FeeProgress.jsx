import { Progress, Typography } from 'antd'
import { formatMoney } from '../../utils/labels'
import { useTranslation } from 'react-i18next'

/** Tiến độ thu: số học sinh đã đóng / tổng và số tiền. */
export default function FeeProgress({ fee }) {
  const { t } = useTranslation()
  const percent = fee.totalStudents ? Math.round((fee.paidCount / fee.totalStudents) * 100) : 0
  return (
    <div style={{ minWidth: 180 }}>
      <Progress percent={percent} size="small" status={percent === 100 ? 'success' : 'normal'} />
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {t('fee.progress', { paid: fee.paidCount, total: fee.totalStudents })} · {formatMoney(fee.paidAmount)} / {formatMoney(fee.totalAmount)}
      </Typography.Text>
    </div>
  )
}
