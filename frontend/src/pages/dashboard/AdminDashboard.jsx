import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { App, Card, Col, Progress, Row, Segmented, Typography } from 'antd'
import PageHeader from '../../components/PageHeader'
import StatTile from '../../components/dashboard/StatTile'
import BarChartCard from '../../components/dashboard/BarChartCard'
import PaymentHistoryTable from '../../components/payment/PaymentHistoryTable'
import { dashboardApi } from '../../api/dashboard'
import { errorMessage } from '../../api/client'
import { formatMoney } from '../../utils/labels'

const fmt2 = (v) => Number(v).toFixed(2)

export default function AdminDashboard() {
  const { message } = App.useApp()
  const navigate = useNavigate()
  const [d, setD] = useState(null)
  const [grade, setGrade] = useState(10)

  useEffect(() => {
    dashboardApi.admin().then(setD).catch((e) => message.error(errorMessage(e)))
  }, [message])

  const ranking = useMemo(() => Object.entries(d?.rankingCounts || {})
    .filter(([k, v]) => k !== 'Chưa đủ điểm' || v > 0)
    .map(([label, count]) => ({ label: label === 'Chưa đủ điểm' ? 'Thiếu điểm' : label, count })), [d])
  const classAvg = useMemo(() => (d?.classAverages || []).filter((c) => c.gradeLevel === grade)
    .map((c) => ({ ...c, average: c.average == null ? null : Number(c.average) })), [d, grade])

  if (!d) return <Card loading />
  const paidPercent = Number(d.feeTotalAmount) ? Math.round((Number(d.feePaidAmount) / Number(d.feeTotalAmount)) * 100) : 0

  return (
    <>
      <PageHeader title="Tổng quan" description="Số liệu toàn trường trong học kỳ hiện tại." />
      <div className="stat-row">
        <StatTile title="Học sinh đang học" value={d.studentsStudying} note={`${d.studentsTotal} hồ sơ`} onClick={() => navigate('/admin/students')} />
        <StatTile title="Lớp học" value={d.classes} note={d.classesWithoutTeacher ? `${d.classesWithoutTeacher} lớp chưa có GVCN` : 'Đủ GVCN'} onClick={() => navigate('/admin/classes')} />
        <StatTile title="Giáo viên chủ nhiệm" value={d.teachers} note={`${d.parents} tài khoản phụ huynh`} onClick={() => navigate('/admin/accounts')} />
        <Card size="small" hoverable onClick={() => navigate('/admin/fees')}>
          <Typography.Text type="secondary">Đã thu</Typography.Text>
          <div style={{ fontSize: 22, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{formatMoney(d.feePaidAmount)}</div>
          <Progress percent={paidPercent} size="small" />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>trên {formatMoney(d.feeTotalAmount)} · {d.feeUnpaidCount} khoản chưa đóng</Typography.Text>
        </Card>
      </div>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <BarChartCard title="Xếp loại học lực toàn trường" data={ranking} categoryKey="label" valueKey="count" valueLabel="Số học sinh" showLabels height={300} />
        </Col>
        <Col xs={24} lg={12}>
          <BarChartCard title="Điểm TB học kỳ theo lớp" data={classAvg} categoryKey="className" valueKey="average" valueLabel="Điểm TB" format={fmt2}
            domain={[0, 10]} height={300} showLabels
            extra={<Segmented size="small" value={grade} onChange={setGrade} options={[10, 11, 12].map((g) => ({ value: g, label: `Khối ${g}` }))} />} />
        </Col>
        <Col span={24}>
          <Card title="Thanh toán gần đây" extra={<Typography.Link onClick={() => navigate('/admin/fees')}>Xem tất cả</Typography.Link>}>
            <PaymentHistoryTable payments={d.recentPayments} showPayer />
          </Card>
        </Col>
      </Row>
    </>
  )
}
