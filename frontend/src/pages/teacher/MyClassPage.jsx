import { useCallback, useEffect, useMemo, useState } from 'react'
import { App, Button, Card, Empty, Form, Input, Modal, Result, Space, Statistic, Table, Typography } from 'antd'
import { EditOutlined } from '@ant-design/icons'
import PageHeader from '../../components/PageHeader'
import StudentStatusTag from '../../components/student/StudentStatusTag'
import StudentDetailDrawer from '../../components/student/StudentDetailDrawer'
import { teacherApi } from '../../api/teacher'
import { errorMessage } from '../../api/client'
import { GENDER_LABELS, formatDate } from '../../utils/labels'
import { useTranslation } from 'react-i18next'

/** GVCN sửa thông tin liên hệ của học sinh lớp mình. */
function ContactModal({ student, onClose, onSaved }) {
  const { message } = App.useApp()
  const { t } = useTranslation()
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (student) form.setFieldsValue({ phone: student.phone, email: student.email, address: student.address })
  }, [student, form])

  const save = async () => {
    const v = await form.validateFields()
    setSaving(true)
    try {
      await teacherApi.updateContact(student.id, v)
      message.success(t('myClass.contactUpdated'))
      onSaved()
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={t('myClass.contactOf', { name: student?.fullName ?? '' })} open={!!student} onCancel={onClose} onOk={save}
      confirmLoading={saving} okText={t('common.save')} cancelText={t('common.cancel')} forceRender>
      <Form form={form} layout="vertical">
        <Form.Item name="phone" label={t('profile.phone')} rules={[{ pattern: /^$|^0\d{9,10}$/, message: t('student.phoneRule') }]}>
          <Input />
        </Form.Item>
        <Form.Item name="email" label={t('profile.email')} rules={[{ type: 'email', message: t('auth.emailInvalid') }]}>
          <Input />
        </Form.Item>
        <Form.Item name="address" label={t('profile.address')}><Input /></Form.Item>
      </Form>
    </Modal>
  )
}

export default function MyClassPage() {
  const { message } = App.useApp()
  const { t } = useTranslation()
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState(null)
  const [keyword, setKeyword] = useState('')
  const [viewing, setViewing] = useState(null)
  const [editing, setEditing] = useState(null)

  const load = useCallback(async () => {
    try {
      setDetail(await teacherApi.myClass())
    } catch (e) {
      if (e.response?.status === 404) setError(errorMessage(e))
      else message.error(errorMessage(e))
    }
  }, [message])

  useEffect(() => { load() }, [load])

  const students = useMemo(() => (detail?.students || []).filter((s) => !keyword
    || `${s.fullName} ${s.studentCode}`.toLowerCase().includes(keyword.toLowerCase())), [detail, keyword])

  if (error) return <Result status="info" title={t('dashboard.noClass')} subTitle={t('dashboard.noClassHint', { reason: error })} />
  if (!detail) return <Card loading />

  const c = detail.schoolClass
  const studying = detail.students.filter((s) => s.status === 'STUDYING')

  const columns = [
    { title: t('common.index'), key: 'i', width: 60, render: (_, __, i) => i + 1 },
    { title: t('student.code'), dataIndex: 'studentCode', width: 100 },
    { title: t('student.fullName'), dataIndex: 'fullName', render: (v, r) => <Typography.Link strong onClick={() => setViewing(r.id)}>{v}</Typography.Link> },
    { title: t('profile.gender'), dataIndex: 'gender', width: 90, render: (v) => GENDER_LABELS[v], responsive: ['md'] },
    { title: t('profile.dob'), dataIndex: 'dob', width: 110, render: formatDate, responsive: ['md'] },
    { title: t('profile.phone'), dataIndex: 'phone', width: 120, responsive: ['lg'] },
    { title: t('common.status'), dataIndex: 'status', width: 120, render: (v) => <StudentStatusTag status={v} /> },
    {
      title: '', key: 'a', width: 56, align: 'right',
      render: (_, s) => <Button type="text" icon={<EditOutlined />} aria-label={t('myClass.editContact')} onClick={() => setEditing(s)} />,
    },
  ]

  return (
    <>
      <PageHeader title={t('myClass.title', { name: c.name })} description={t('myClass.desc')} />
      <div className="stat-row">
        <Card size="small"><Statistic title={t('enums.studentStatus.STUDYING')} value={studying.length} suffix={`/ ${detail.students.length}`} /></Card>
        <Card size="small"><Statistic title={t('enums.gender.MALE')} value={studying.filter((s) => s.gender === 'MALE').length} /></Card>
        <Card size="small"><Statistic title={t('enums.gender.FEMALE')} value={studying.filter((s) => s.gender === 'FEMALE').length} /></Card>
        <Card size="small"><Statistic title={t('myClass.noPhone')} value={studying.filter((s) => !s.phone).length} /></Card>
      </div>
      <Card title={t('myClass.studentList')} extra={<Input.Search allowClear placeholder={t('student.search')} style={{ width: 220 }}
        onChange={(e) => setKeyword(e.target.value.trim())} />}>
        <Table rowKey="id" columns={columns} dataSource={students} pagination={false} scroll={{ x: 640 }}
          locale={{ emptyText: <Empty description={t('myClass.empty')} /> }} />
      </Card>
      <StudentDetailDrawer studentId={viewing} loader={teacherApi.student} onClose={() => setViewing(null)}
        extra={(d) => <Space><Button icon={<EditOutlined />} onClick={() => { setViewing(null); setEditing(d.student) }}>{t('myClass.editContact')}</Button></Space>} />
      <ContactModal student={editing} onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); load() }} />
    </>
  )
}
