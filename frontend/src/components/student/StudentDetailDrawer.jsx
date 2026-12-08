import { useEffect, useState } from 'react'
import { App, Avatar, Descriptions, Drawer, Empty, List, Skeleton, Space, Typography } from 'antd'
import { UserOutlined, PhoneOutlined, MailOutlined } from '@ant-design/icons'
import { errorMessage } from '../../api/client'
import { GENDER_LABELS, RELATIONSHIP_LABELS, formatDate } from '../../utils/labels'
import StudentStatusTag from './StudentStatusTag'
import { useTranslation } from 'react-i18next'

/**
 * Hồ sơ học sinh dạng drawer, dùng chung cho Admin / GVCN / Phụ huynh.
 * loader(id) trả về StudentDetailDto; extra(detail, reload) cho phép trang gắn thêm nút thao tác.
 */
export default function StudentDetailDrawer({ studentId, loader, onClose, extra }) {
  const { message } = App.useApp()
  const { t } = useTranslation()
  const [detail, setDetail] = useState(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!studentId) {
      setDetail(null)
      return
    }
    loader(studentId).then(setDetail).catch((e) => {
      message.error(errorMessage(e))
      onClose()
    })
  }, [studentId, version]) // eslint-disable-line react-hooks/exhaustive-deps

  const s = detail?.student
  return (
    <Drawer open={!!studentId} onClose={onClose} width={520} title={t('student.profile')}
      extra={detail && extra ? extra(detail, () => setVersion((v) => v + 1)) : null}>
      {!s ? <Skeleton active /> : (
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <Space size="middle">
            <Avatar size={56} icon={<UserOutlined />} style={{ background: s.gender === 'FEMALE' ? '#e86fa5' : '#1f6feb' }} />
            <div>
              <Typography.Title level={4} style={{ margin: 0 }}>{s.fullName}</Typography.Title>
              <Space size={6} wrap>
                <Typography.Text type="secondary">{s.studentCode}</Typography.Text>
                <StudentStatusTag status={s.status} />
              </Space>
            </div>
          </Space>
          <Descriptions column={1} size="small" bordered styles={{ label: { width: 140 } }}>
            <Descriptions.Item label={t('student.class')}>{s.className || t('student.noClass')}</Descriptions.Item>
            <Descriptions.Item label={t('student.homeroomTeacher')}>
              {detail.homeroomTeacherName ? `${detail.homeroomTeacherName}${detail.homeroomTeacherPhone ? ' · ' + detail.homeroomTeacherPhone : ''}` : '—'}
            </Descriptions.Item>
            <Descriptions.Item label={t('profile.gender')}>{GENDER_LABELS[s.gender] || '—'}</Descriptions.Item>
            <Descriptions.Item label={t('profile.dob')}>{formatDate(s.dob) || '—'}</Descriptions.Item>
            <Descriptions.Item label={t('profile.phone')}>{s.phone || '—'}</Descriptions.Item>
            <Descriptions.Item label={t('profile.email')}>{s.email || '—'}</Descriptions.Item>
            <Descriptions.Item label={t('profile.address')}>{s.address || '—'}</Descriptions.Item>
          </Descriptions>
          <div>
            <Typography.Title level={5}>{t('enums.role.PARENT')}</Typography.Title>
            <List size="small" bordered dataSource={detail.parents}
              locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('student.noParents')} /> }}
              renderItem={(p) => (
                <List.Item>
                  <List.Item.Meta title={`${p.fullName} (${RELATIONSHIP_LABELS[p.relationship]})`}
                    description={<Space wrap size={12}>
                      {p.phone && <span><PhoneOutlined /> {p.phone}</span>}
                      {p.email && <span><MailOutlined /> {p.email}</span>}
                    </Space>} />
                </List.Item>
              )} />
          </div>
        </Space>
      )}
    </Drawer>
  )
}

