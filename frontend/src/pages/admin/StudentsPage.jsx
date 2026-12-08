import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { App, Button, Card, Dropdown, Input, Select, Space, Table, Typography } from 'antd'
import { PlusOutlined, UploadOutlined, MoreOutlined, EditOutlined, DeleteOutlined, SwapOutlined } from '@ant-design/icons'
import PageHeader from '../../components/PageHeader'
import StudentStatusTag from '../../components/student/StudentStatusTag'
import StudentDetailDrawer from '../../components/student/StudentDetailDrawer'
import StudentFormModal from '../../components/student/StudentFormModal'
import ImportStudentsModal from '../../components/student/ImportStudentsModal'
import { classesApi, studentsApi } from '../../api/admin'
import { errorMessage } from '../../api/client'
import { GENDER_LABELS, STUDENT_STATUS, formatDate, statusOptions } from '../../utils/labels'
import { useTranslation } from 'react-i18next'

const UNASSIGNED = 'none'

export default function StudentsPage() {
  const { message, modal } = App.useApp()
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const [classes, setClasses] = useState([])
  const [filter, setFilter] = useState({ classId: params.get('classId') ? Number(params.get('classId')) : undefined, status: undefined, keyword: '' })
  const [page, setPage] = useState({ current: 1, pageSize: 10 })
  const [data, setData] = useState({ content: [], totalElements: 0 })
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [importing, setImporting] = useState(false)

  useEffect(() => {
    classesApi.list().then(setClasses).catch((e) => message.error(errorMessage(e)))
  }, [message])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setData(await studentsApi.search({
        classId: filter.classId === UNASSIGNED ? undefined : filter.classId,
        unassigned: filter.classId === UNASSIGNED || undefined,
        status: filter.status,
        keyword: filter.keyword || undefined,
        page: page.current - 1,
        size: page.pageSize,
      }))
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [filter, page, message])

  useEffect(() => { load() }, [load])

  const changeFilter = (patch) => {
    setFilter((f) => ({ ...f, ...patch }))
    setPage((p) => ({ ...p, current: 1 }))
  }

  const changeStatus = async (r, status) => {
    try {
      await studentsApi.setStatus(r.id, status)
      message.success(`${r.fullName}: ${STUDENT_STATUS[status].label}`)
      load()
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const remove = (r) => modal.confirm({
    title: t('students.deleteTitle', { name: r.fullName }),
    content: t('students.deleteHint'),
    okText: t('common.delete'), okButtonProps: { danger: true }, cancelText: t('common.cancel'),
    onOk: async () => {
      try {
        await studentsApi.remove(r.id)
        message.success(t('students.deleted'))
        load()
      } catch (e) {
        message.error(errorMessage(e))
      }
    },
  })

  const columns = [
    { title: t('student.code'), dataIndex: 'studentCode', width: 100 },
    {
      title: t('student.fullName'), dataIndex: 'fullName',
      render: (v, r) => <Typography.Link onClick={() => setViewing(r.id)} strong>{v}</Typography.Link>,
    },
    { title: t('profile.gender'), dataIndex: 'gender', width: 90, render: (v) => GENDER_LABELS[v], responsive: ['md'] },
    { title: t('profile.dob'), dataIndex: 'dob', width: 110, render: formatDate, responsive: ['md'] },
    { title: t('student.class'), dataIndex: 'className', width: 80, render: (v) => v || <Typography.Text type="secondary">—</Typography.Text> },
    { title: t('profile.phone'), dataIndex: 'phone', width: 120, responsive: ['lg'] },
    { title: t('common.status'), dataIndex: 'status', width: 130, render: (v) => <StudentStatusTag status={v} /> },
    {
      title: '', key: 'a', width: 56, align: 'right',
      render: (_, r) => (
        <Dropdown trigger={['click']} menu={{
          items: [
            { key: 'edit', icon: <EditOutlined />, label: t('students.editProfile') },
            {
              key: 'status', icon: <SwapOutlined />, label: t('students.changeStatus'),
              children: statusOptions.filter((o) => o.value !== r.status).map((o) => ({ key: `status:${o.value}`, label: o.label })),
            },
            { type: 'divider' },
            { key: 'delete', icon: <DeleteOutlined />, label: t('common.delete'), danger: true },
          ],
          onClick: ({ key }) => {
            if (key === 'edit') setEditing(r)
            else if (key === 'delete') remove(r)
            else if (key.startsWith('status:')) changeStatus(r, key.split(':')[1])
          },
        }}>
          <Button type="text" icon={<MoreOutlined />} aria-label={t('common.actions')} />
        </Dropdown>
      ),
    },
  ]

  return (
    <>
      <PageHeader title={t('nav.students')} description={t('students.desc')}
        extra={<Space wrap>
          <Button icon={<UploadOutlined />} onClick={() => setImporting(true)}>{t('students.importExcel')}</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({})}>{t('student.addTitle')}</Button>
        </Space>} />
      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Select allowClear showSearch optionFilterProp="label" placeholder={t('students.allClasses')} style={{ width: 170 }}
            value={filter.classId} onChange={(v) => changeFilter({ classId: v })}
            options={[{ value: UNASSIGNED, label: t('student.noClass') }, ...classes.map((c) => ({ value: c.id, label: t('student.classOf', { name: c.name }) }))]} />
          <Select allowClear placeholder={t('students.allStatuses')} style={{ width: 160 }} value={filter.status}
            onChange={(v) => changeFilter({ status: v })} options={statusOptions} />
          <Input.Search allowClear placeholder={t('students.search')} style={{ width: 260 }}
            onSearch={(v) => changeFilter({ keyword: v.trim() })} />
        </Space>
        <Table rowKey="id" columns={columns} dataSource={data.content} loading={loading} scroll={{ x: 720 }}
          pagination={{ ...page, total: data.totalElements, showSizeChanger: true, showTotal: (n) => t('students.total', { count: n }) }}
          onChange={(p) => setPage({ current: p.current, pageSize: p.pageSize })} />
      </Card>

      <StudentFormModal student={editing} classes={classes} onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); load() }} />
      <StudentDetailDrawer studentId={viewing} loader={studentsApi.detail} onClose={() => setViewing(null)}
        extra={(d) => <Button icon={<EditOutlined />} onClick={() => { setViewing(null); setEditing(d.student) }}>{t('common.edit')}</Button>} />
      <ImportStudentsModal open={importing} onClose={() => setImporting(false)} onImported={load} />
    </>
  )
}
