import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { App, Avatar, Button, Card, Col, Empty, Row, Space, Typography } from 'antd'
import { UserOutlined } from '@ant-design/icons'
import PageHeader from '../../components/PageHeader'
import RankingTag from '../../components/score/RankingTag'
import AverageText from '../../components/score/AverageText'
import StudentStatusTag from '../../components/student/StudentStatusTag'
import { parentApi } from '../../api/parent'
import { errorMessage } from '../../api/client'
import { formatMoney } from '../../utils/labels'
import { useAuth } from '../../contexts/AuthContext'

/** Phụ huynh: mỗi con 1 thẻ tóm tắt điểm TB, xếp loại và học phí còn nợ. */
export default function ParentDashboard() {
  const { message } = App.useApp()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [cards, setCards] = useState(null)

  useEffect(() => {
    Promise.all([parentApi.children(), parentApi.fees()]).then(async ([children, fees]) => {
      const reports = await Promise.all(children.map((c) => parentApi.scores(c.id)))
      setCards(children.map((c, i) => {
        const unpaid = fees.filter((f) => f.studentId === c.id && f.status === 'UNPAID')
        return { child: c, report: reports[i], unpaidCount: unpaid.length, unpaidAmount: unpaid.reduce((s, f) => s + Number(f.amount), 0) }
      }))
    }).catch((e) => message.error(errorMessage(e)))
  }, [message])

  if (!cards) return <Card loading />
  return (
    <>
      <PageHeader title={`Xin chào, ${user?.fullName ?? ''}`} description="Tóm tắt kết quả học tập và học phí của con trong học kỳ." />
      {!cards.length && <Card><Empty description="Tài khoản chưa được liên kết với học sinh nào. Hãy liên hệ nhà trường." /></Card>}
      <Row gutter={[16, 16]}>
        {cards.map(({ child, report, unpaidCount, unpaidAmount }) => (
          <Col xs={24} md={12} key={child.id}>
            <Card>
              <Space align="start" size="middle">
                <Avatar size={48} icon={<UserOutlined />} style={{ background: child.gender === 'FEMALE' ? '#e86fa5' : '#1f6feb' }} />
                <div>
                  <Typography.Title level={4} style={{ margin: 0 }}>{child.fullName}</Typography.Title>
                  <Space size={6} wrap><Typography.Text type="secondary">{child.studentCode} · Lớp {child.className || '—'}</Typography.Text><StudentStatusTag status={child.status} /></Space>
                </div>
              </Space>
              <Row gutter={16} style={{ marginTop: 20 }}>
                <Col span={8}><Typography.Text type="secondary">Điểm TB HK</Typography.Text><div style={{ fontSize: 22 }}><AverageText value={report.semesterAverage} strong /></div></Col>
                <Col span={8}><Typography.Text type="secondary">Xếp loại</Typography.Text><div style={{ marginTop: 6 }}><RankingTag ranking={report.ranking} /></div></Col>
                <Col span={8}><Typography.Text type="secondary">Chưa đóng</Typography.Text>
                  <div style={{ fontSize: 16, fontWeight: 600, color: unpaidCount ? '#cf1322' : '#389e0d', marginTop: 4 }}>{unpaidCount ? formatMoney(unpaidAmount) : 'Đã đóng đủ'}</div></Col>
              </Row>
              <Space style={{ marginTop: 20 }} wrap>
                <Button onClick={() => navigate('/parent/scores')}>Xem điểm</Button>
                {unpaidCount > 0 && <Button type="primary" onClick={() => navigate('/parent/fees')}>Đóng học phí ({unpaidCount})</Button>}
              </Space>
            </Card>
          </Col>
        ))}
      </Row>
    </>
  )
}
