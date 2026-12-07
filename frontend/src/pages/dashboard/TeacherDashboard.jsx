import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { App, Card, Col, List, Result, Row, Typography } from 'antd'
import PageHeader from '../../components/PageHeader'
import StatTile from '../../components/dashboard/StatTile'
import BarChartCard from '../../components/dashboard/BarChartCard'
import RankingTag from '../../components/score/RankingTag'
import AverageText from '../../components/score/AverageText'
import { dashboardApi } from '../../api/dashboard'
import { errorMessage } from '../../api/client'
import { formatMoney, rankingLabel, RANKING_INCOMPLETE } from '../../utils/labels'
import { useTranslation } from 'react-i18next'

const fmt2 = (v) => Number(v).toFixed(2)

export default function TeacherDashboard() {
  const { message } = App.useApp()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [d, setD] = useState(null)
  const [noClass, setNoClass] = useState(null)

  useEffect(() => {
    dashboardApi.teacher().then(setD)
      .catch((e) => (e.response?.status === 404 ? setNoClass(errorMessage(e)) : message.error(errorMessage(e))))
  }, [message])

  // Không memo: nhãn xếp loại phải dịch lại khi đổi ngôn ngữ
  const ranking = Object.entries(d?.rankingCounts || {})
    .filter(([k, v]) => k !== RANKING_INCOMPLETE || v > 0).map(([label, count]) => ({ label: rankingLabel(label, true), count }))
  const subjects = useMemo(() => (d?.subjectAverages || []).map((s) => ({ ...s, average: s.average == null ? null : Number(s.average) })), [d])

  if (noClass) return <Result status="info" title={t('dashboard.noClass')} subTitle={t('dashboard.noClassHint', { reason: noClass })} />
  if (!d) return <Card loading />

  return (
    <>
      <PageHeader title={t('dashboard.classTitle', { name: d.className })} description={t('dashboard.teacherDesc')} />
      <div className="stat-row">
        <StatTile title={t('dashboard.classSize')} value={d.studentsStudying} note={t('dashboard.maleFemale', { male: d.male, female: d.female })} onClick={() => navigate('/teacher/class')} />
        <StatTile title={t('dashboard.classAverage')} value={d.classAverage == null ? '—' : fmt2(d.classAverage)} note={t('dashboard.classAverageNote')} onClick={() => navigate('/teacher/scores')} />
        <StatTile title={t('dashboard.missingScores')} value={d.missingScores} note={d.missingScores ? t('dashboard.missingSome') : t('dashboard.missingNone')} color={d.missingScores ? '#d46b08' : undefined} onClick={() => navigate('/teacher/scores')} />
        <StatTile title={t('dashboard.unpaidFees')} value={d.feeUnpaidCount} note={t('dashboard.unpaidNote', { amount: formatMoney(d.feeUnpaidAmount), count: d.feePaidCount })} onClick={() => navigate('/teacher/fees')} />
      </div>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <BarChartCard title={t('dashboard.classRanking')} data={ranking} categoryKey="label" valueKey="count" valueLabel={t('dashboard.studentCount')} showLabels height={300} />
        </Col>
        <Col xs={24} lg={12}>
          <BarChartCard title={t('dashboard.subjectAverages')} data={subjects} categoryKey="subjectName" valueKey="average" valueLabel={t('score.average')} format={fmt2}
            layout="vertical" domain={[0, 10]} height={Math.max(300, subjects.length * 30)} showLabels />
        </Col>
        <Col xs={24} lg={12}>
          <Card title={t('dashboard.topStudents')}>
            <List dataSource={d.topStudents} locale={{ emptyText: t('dashboard.noScores') }}
              renderItem={(s, i) => (
                <List.Item extra={<RankingTag ranking={s.ranking} />}>
                  <List.Item.Meta avatar={<Typography.Text strong style={{ width: 20, display: 'inline-block' }}>{i + 1}</Typography.Text>}
                    title={s.fullName} description={<span>{t('score.average')}: <AverageText value={s.average} strong /></span>} />
                </List.Item>
              )} />
          </Card>
        </Col>
      </Row>
    </>
  )
}
