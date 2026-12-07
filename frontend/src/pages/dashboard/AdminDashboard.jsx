import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { App, Card, Col, Progress, Row, Segmented, Typography } from 'antd'
import PageHeader from '../../components/PageHeader'
import StatTile from '../../components/dashboard/StatTile'
import BarChartCard from '../../components/dashboard/BarChartCard'
import PaymentHistoryTable from '../../components/payment/PaymentHistoryTable'
import { dashboardApi } from '../../api/dashboard'
import { errorMessage } from '../../api/client'
import { formatMoney, rankingLabel, RANKING_INCOMPLETE } from '../../utils/labels'
import { useTranslation } from 'react-i18next'

const fmt2 = (v) => Number(v).toFixed(2)

export default function AdminDashboard() {
  const { message } = App.useApp()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [d, setD] = useState(null)
  const [grade, setGrade] = useState(10)

  useEffect(() => {
    dashboardApi.admin().then(setD).catch((e) => message.error(errorMessage(e)))
  }, [message])

  // Không memo: nhãn xếp loại phải dịch lại khi đổi ngôn ngữ
  const ranking = Object.entries(d?.rankingCounts || {})
    .filter(([k, v]) => k !== RANKING_INCOMPLETE || v > 0)
    .map(([label, count]) => ({ label: rankingLabel(label, true), count }))
  const classAvg = useMemo(() => (d?.classAverages || []).filter((c) => c.gradeLevel === grade)
    .map((c) => ({ ...c, average: c.average == null ? null : Number(c.average) })), [d, grade])

  if (!d) return <Card loading />
  const paidPercent = Number(d.feeTotalAmount) ? Math.round((Number(d.feePaidAmount) / Number(d.feeTotalAmount)) * 100) : 0

  return (
    <>
      <PageHeader title={t('nav.dashboard')} description={t('dashboard.adminDesc')} />
      <div className="stat-row">
        <StatTile title={t('dashboard.studentsStudying')} value={d.studentsStudying} note={t('dashboard.records', { count: d.studentsTotal })} onClick={() => navigate('/admin/students')} />
        <StatTile title={t('nav.classes')} value={d.classes} note={d.classesWithoutTeacher ? t('dashboard.classesNoTeacher', { count: d.classesWithoutTeacher }) : t('dashboard.allHaveTeacher')} onClick={() => navigate('/admin/classes')} />
        <StatTile title={t('enums.role.TEACHER')} value={d.teachers} note={t('dashboard.parentAccounts', { count: d.parents })} onClick={() => navigate('/admin/accounts')} />
        <Card size="small" hoverable onClick={() => navigate('/admin/fees')}>
          <Typography.Text type="secondary">{t('dashboard.collected')}</Typography.Text>
          <div style={{ fontSize: 22, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{formatMoney(d.feePaidAmount)}</div>
          <Progress percent={paidPercent} size="small" />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>{t('dashboard.collectedOf', { total: formatMoney(d.feeTotalAmount), count: d.feeUnpaidCount })}</Typography.Text>
        </Card>
      </div>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <BarChartCard title={t('dashboard.schoolRanking')} data={ranking} categoryKey="label" valueKey="count" valueLabel={t('dashboard.studentCount')} showLabels height={300} />
        </Col>
        <Col xs={24} lg={12}>
          <BarChartCard title={t('dashboard.classAverages')} data={classAvg} categoryKey="className" valueKey="average" valueLabel={t('score.average')} format={fmt2}
            domain={[0, 10]} height={300} showLabels
            extra={<Segmented size="small" value={grade} onChange={setGrade} options={[10, 11, 12].map((g) => ({ value: g, label: t('dashboard.grade', { grade: g }) }))} />} />
        </Col>
        <Col span={24}>
          <Card title={t('dashboard.recentPayments')} extra={<Typography.Link onClick={() => navigate('/admin/fees')}>{t('dashboard.viewAll')}</Typography.Link>}>
            <PaymentHistoryTable payments={d.recentPayments} showPayer />
          </Card>
        </Col>
      </Row>
    </>
  )
}
