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
import { formatMoney } from '../../utils/labels'

const fmt2 = (v) => Number(v).toFixed(2)

export default function TeacherDashboard() {
  const { message } = App.useApp()
  const navigate = useNavigate()
  const [d, setD] = useState(null)
  const [noClass, setNoClass] = useState(null)

  useEffect(() => {
    dashboardApi.teacher().then(setD)
      .catch((e) => (e.response?.status === 404 ? setNoClass(errorMessage(e)) : message.error(errorMessage(e))))
  }, [message])

  const ranking = useMemo(() => Object.entries(d?.rankingCounts || {})
    .filter(([k, v]) => k !== 'Chưa đủ điểm' || v > 0).map(([label, count]) => ({ label: label === 'Chưa đủ điểm' ? 'Thiếu điểm' : label, count })), [d])
  const subjects = useMemo(() => (d?.subjectAverages || []).map((s) => ({ ...s, average: s.average == null ? null : Number(s.average) })), [d])

  if (noClass) return <Result status="info" title="Chưa có lớp chủ nhiệm" subTitle={`${noClass}. Hãy liên hệ quản trị viên.`} />
  if (!d) return <Card loading />

  return (
    <>
      <PageHeader title={`Tổng quan lớp ${d.className}`} description="Tình hình học tập và học phí của lớp chủ nhiệm." />
      <div className="stat-row">
        <StatTile title="Sĩ số đang học" value={d.studentsStudying} note={`${d.male} nam · ${d.female} nữ`} onClick={() => navigate('/teacher/class')} />
        <StatTile title="Điểm TB lớp" value={d.classAverage == null ? '—' : fmt2(d.classAverage)} note="Trung bình điểm TB học kỳ" onClick={() => navigate('/teacher/scores')} />
        <StatTile title="Học sinh thiếu điểm" value={d.missingScores} note={d.missingScores ? 'Còn môn chưa có điểm' : 'Đã đủ điểm các môn'} color={d.missingScores ? '#d46b08' : undefined} onClick={() => navigate('/teacher/scores')} />
        <StatTile title="Khoản phí chưa đóng" value={d.feeUnpaidCount} note={`${formatMoney(d.feeUnpaidAmount)} · ${d.feePaidCount} khoản đã đóng`} onClick={() => navigate('/teacher/fees')} />
      </div>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <BarChartCard title="Xếp loại học lực" data={ranking} categoryKey="label" valueKey="count" valueLabel="Số học sinh" showLabels height={300} />
        </Col>
        <Col xs={24} lg={12}>
          <BarChartCard title="Điểm TB theo môn" data={subjects} categoryKey="subjectName" valueKey="average" valueLabel="Điểm TB" format={fmt2}
            layout="vertical" domain={[0, 10]} height={Math.max(300, subjects.length * 30)} showLabels />
        </Col>
        <Col xs={24} lg={12}>
          <Card title="Học sinh có điểm TB cao nhất">
            <List dataSource={d.topStudents} locale={{ emptyText: 'Chưa có điểm' }}
              renderItem={(s, i) => (
                <List.Item extra={<RankingTag ranking={s.ranking} />}>
                  <List.Item.Meta avatar={<Typography.Text strong style={{ width: 20, display: 'inline-block' }}>{i + 1}</Typography.Text>}
                    title={s.fullName} description={<span>Điểm TB: <AverageText value={s.average} strong /></span>} />
                </List.Item>
              )} />
          </Card>
        </Col>
      </Row>
    </>
  )
}
