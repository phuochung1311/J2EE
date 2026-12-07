import { useEffect, useState } from 'react'
import { Alert, Button, Card, Space, Tag, Typography } from 'antd'
import { ReloadOutlined, RobotOutlined } from '@ant-design/icons'
import { errorMessage } from '../../api/client'

/**
 * Nhận xét học lực do AI (Spring AI + Gemini) gợi ý. Chỉ GVCN thấy.
 * Backend chỉ gửi điểm số ẩn danh cho AI, có giới hạn số lần gọi và lưu tạm kết quả.
 */
export default function AiCommentPanel({ studentId, generate }) {
  const [comment, setComment] = useState(null)
  const [fromCache, setFromCache] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    setComment(null)
    setError(null)
  }, [studentId])

  const run = async (regenerate) => {
    setLoading(true)
    setError(null)
    try {
      const r = await generate(studentId, regenerate)
      setComment(r.comment)
      setFromCache(r.fromCache)
    } catch (e) {
      setError(errorMessage(e, 'Không tạo được nhận xét, vui lòng thử lại'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card size="small"
      title={<Space><RobotOutlined />Nhận xét (AI gợi ý)</Space>}
      extra={comment
        ? <Button size="small" icon={<ReloadOutlined />} loading={loading} onClick={() => run(true)}>Tạo lại</Button>
        : <Button size="small" type="primary" icon={<RobotOutlined />} loading={loading} onClick={() => run(false)}>Tạo nhận xét</Button>}>
      {error && <Alert type="warning" showIcon message={error} style={{ marginBottom: comment ? 12 : 0 }} />}
      {comment ? (
        <>
          <Typography.Paragraph style={{ marginBottom: 8, whiteSpace: 'pre-line' }}>{comment}</Typography.Paragraph>
          <Space size={4} wrap>
            {fromCache && <Tag>Đã tạo trước đó</Tag>}
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              AI chỉ nhận điểm số (không có tên học sinh). Hãy đọc lại trước khi gửi phụ huynh.
            </Typography.Text>
          </Space>
        </>
      ) : !error && (
        <Typography.Text type="secondary">
          Bấm “Tạo nhận xét” để AI viết lời nhận xét từ điểm các môn, TB học kỳ và xếp loại.
        </Typography.Text>
      )}
    </Card>
  )
}
