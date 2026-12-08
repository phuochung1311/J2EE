import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { App, Button, Card, Input, Segmented, Space, Table, Tag, Typography } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import PageHeader from '../../components/PageHeader'
import ClassFormModal from '../../components/ClassFormModal'
import { classesApi } from '../../api/admin'
import { errorMessage } from '../../api/client'
import { useTranslation } from 'react-i18next'

export default function ClassesPage() {
  const { message, modal } = App.useApp()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(false)
  const [grade, setGrade] = useState('ALL')
  const [keyword, setKeyword] = useState('')
  const [editing, setEditing] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setClasses(await classesApi.list())
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [message])

  useEffect(() => { load() }, [load])

  const shown = useMemo(() => classes.filter((c) => (grade === 'ALL' || c.gradeLevel === grade)
    && (!keyword || `${c.name} ${c.teacherName || ''}`.toLowerCase().includes(keyword.toLowerCase()))), [classes, grade, keyword])

  const noTeacher = classes.filter((c) => !c.teacherId).length

  const remove = (c) => modal.confirm({
    title: t('classes.deleteTitle', { name: c.name }),
    content: t('classes.deleteHint'),
    okText: t('common.delete'), okButtonProps: { danger: true }, cancelText: t('common.cancel'),
    onOk: async () => {
      try {
        await classesApi.remove(c.id)
        message.success(t('classes.deleted', { name: c.name }))
        load()
      } catch (e) {
        message.error(errorMessage(e))
      }
    },
  })

  const columns = [
    {
      title: t('student.class'), dataIndex: 'name', width: 100,
      render: (v) => <Typography.Text strong>{v}</Typography.Text>,
    },
    { title: t('class.gradeLevel'), dataIndex: 'gradeLevel', width: 80, responsive: ['sm'] },
    {
      title: t('enums.role.TEACHER'), dataIndex: 'teacherName',
      render: (v, c) => v
        ? <div>{v}<div style={{ color: '#6b7590', fontSize: 12 }}>{c.teacherEmail}</div></div>
        : <Tag color="orange">{t('class.unassigned')}</Tag>,
    },
    { title: t('classes.size'), dataIndex: 'studentCount', width: 90, align: 'center' },
    {
      title: '', key: 'a', width: 100, align: 'right',
      render: (_, c) => (
        <Space size={0} onClick={(e) => e.stopPropagation()}>
          <Button type="text" icon={<EditOutlined />} aria-label={t('common.edit')} onClick={() => setEditing(c)} />
          <Button type="text" danger icon={<DeleteOutlined />} aria-label={t('common.delete')} onClick={() => remove(c)} />
        </Space>
      ),
    },
  ]

  return (
    <>
      <PageHeader title={t('nav.classes')} description={`${t('classes.count', { count: classes.length })}${noTeacher ? ` · ${t('dashboard.classesNoTeacher', { count: noTeacher })}` : ''}. ${t('classes.clickHint')}`}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({})}>{t('class.addTitle')}</Button>} />
      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Segmented value={grade} onChange={setGrade} options={[
            { value: 'ALL', label: t('common.all') }, ...[10, 11, 12].map((g) => ({ value: g, label: t('dashboard.grade', { grade: g }) })),
          ]} />
          <Input.Search allowClear placeholder={t('classes.search')} style={{ width: 240 }} onSearch={(v) => setKeyword(v.trim())}
            onChange={(e) => !e.target.value && setKeyword('')} />
        </Space>
        <Table rowKey="id" columns={columns} dataSource={shown} loading={loading} pagination={{ pageSize: 15, hideOnSinglePage: true }}
          rowClassName="clickable-row" onRow={(c) => ({ onClick: () => navigate(`/admin/classes/${c.id}`) })} />
      </Card>
      <ClassFormModal schoolClass={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
    </>
  )
}
