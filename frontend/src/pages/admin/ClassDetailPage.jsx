import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  App, Button, Card, Empty, Input, Modal, Popconfirm, Result, Segmented, Select, Space, Statistic, Table, Tag, Typography,
} from 'antd'
import { ArrowLeftOutlined, EditOutlined, UserAddOutlined, SwapOutlined, UserDeleteOutlined, PlusOutlined } from '@ant-design/icons'
import PageHeader from '../../components/PageHeader'
import ClassFormModal from '../../components/ClassFormModal'
import StudentStatusTag from '../../components/student/StudentStatusTag'
import StudentDetailDrawer from '../../components/student/StudentDetailDrawer'
import StudentFormModal from '../../components/student/StudentFormModal'
import { classesApi, studentsApi } from '../../api/admin'
import { errorMessage } from '../../api/client'
import { GENDER_LABELS, formatDate } from '../../utils/labels'
import { useTranslation } from 'react-i18next'

/** Chọn học sinh để thêm vào lớp: mặc định là học sinh chưa phân lớp. */
function AddStudentsModal({ open, schoolClass, onClose, onDone }) {
  const { message } = App.useApp()
  const { t } = useTranslation()
  const [scope, setScope] = useState('none')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState({ current: 1, pageSize: 8 })
  const [data, setData] = useState({ content: [], totalElements: 0 })
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setLoading(true)
    studentsApi.search({
      unassigned: scope === 'none' || undefined, status: 'STUDYING', keyword: keyword || undefined,
      page: page.current - 1, size: page.pageSize,
    }).then(setData).catch((e) => message.error(errorMessage(e))).finally(() => setLoading(false))
  }, [open, scope, keyword, page, message])

  const close = () => {
    setSelected([])
    setKeyword('')
    setScope('none')
    onClose()
  }

  const submit = async () => {
    setSaving(true)
    try {
      const res = await classesApi.assignStudents(schoolClass.id, selected)
      message.success(t('classDetail.added', { count: selected.length, name: schoolClass.name }))
      setSelected([])
      onDone(res)
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={t('classDetail.addTitle', { name: schoolClass?.name ?? '' })} open={open} onCancel={close} width={720}
      onOk={submit} okText={t('classDetail.addOk', { count: selected.length })} okButtonProps={{ disabled: !selected.length }}
      confirmLoading={saving} cancelText={t('common.cancel')}>
      <Space wrap style={{ marginBottom: 12 }}>
        <Segmented value={scope} onChange={(v) => { setScope(v); setPage((p) => ({ ...p, current: 1 })) }} options={[
          { value: 'none', label: t('student.noClass') }, { value: 'all', label: t('classDetail.allScope') },
        ]} />
        <Input.Search allowClear placeholder={t('classDetail.searchPlaceholder')} style={{ width: 220 }}
          onSearch={(v) => { setKeyword(v.trim()); setPage((p) => ({ ...p, current: 1 })) }} />
      </Space>
      <Table size="small" rowKey="id" loading={loading} dataSource={data.content}
        locale={{ emptyText: <Empty description={scope === 'none' ? t('classDetail.noneLeft') : t('classDetail.notFound')} /> }}
        rowSelection={{
          preserveSelectedRowKeys: true, selectedRowKeys: selected, onChange: setSelected,
          getCheckboxProps: (r) => ({ disabled: r.classId === schoolClass?.id }),
        }}
        columns={[
          { title: t('student.code'), dataIndex: 'studentCode', width: 90 },
          { title: t('student.fullName'), dataIndex: 'fullName' },
          { title: t('profile.dob'), dataIndex: 'dob', width: 110, render: formatDate },
          { title: t('classDetail.currentClass'), dataIndex: 'className', width: 110, render: (v) => v || <Tag>{t('classDetail.none')}</Tag> },
        ]}
        pagination={{ ...page, total: data.totalElements, size: 'small' }}
        onChange={(p) => setPage({ current: p.current, pageSize: p.pageSize })} />
    </Modal>
  )
}

export default function ClassDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { message } = App.useApp()
  const { t } = useTranslation()
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState(null)
  const [classes, setClasses] = useState([])
  const [selected, setSelected] = useState([])
  const [adding, setAdding] = useState(false)
  const [editingClass, setEditingClass] = useState(null)
  const [creating, setCreating] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [moveTarget, setMoveTarget] = useState(null)
  const [moveOpen, setMoveOpen] = useState(false)

  const load = useCallback(async () => {
    try {
      setDetail(await classesApi.detail(id))
    } catch (e) {
      setError(errorMessage(e))
    }
  }, [id])

  useEffect(() => {
    load()
    classesApi.list().then(setClasses).catch(() => {})
  }, [load])

  if (error) return <Result status="404" title={t('classDetail.notFoundClass')} subTitle={error} extra={<Button onClick={() => navigate('/admin/classes')}>{t('classDetail.backToList')}</Button>} />
  if (!detail) return <Card loading />

  const c = detail.schoolClass
  const students = detail.students
  const male = students.filter((s) => s.gender === 'MALE' && s.status === 'STUDYING').length
  const female = students.filter((s) => s.gender === 'FEMALE' && s.status === 'STUDYING').length

  const removeOne = async (s) => {
    try {
      setDetail(await classesApi.removeStudent(c.id, s.id))
      setSelected((k) => k.filter((x) => x !== s.id))
      message.success(t('classDetail.removed', { name: s.fullName }))
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const move = async () => {
    try {
      await classesApi.assignStudents(moveTarget, selected)
      const target = classes.find((x) => x.id === moveTarget)
      message.success(t('classDetail.moved', { count: selected.length, name: target?.name }))
      setSelected([])
      setMoveOpen(false)
      setMoveTarget(null)
      load()
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const columns = [
    { title: t('common.index'), key: 'i', width: 60, render: (_, __, i) => i + 1 },
    { title: t('student.code'), dataIndex: 'studentCode', width: 100 },
    { title: t('student.fullName'), dataIndex: 'fullName', render: (v, r) => <Typography.Link strong onClick={() => setViewing(r.id)}>{v}</Typography.Link> },
    { title: t('profile.gender'), dataIndex: 'gender', width: 90, render: (v) => GENDER_LABELS[v], responsive: ['md'] },
    { title: t('profile.dob'), dataIndex: 'dob', width: 110, render: formatDate, responsive: ['md'] },
    { title: t('common.status'), dataIndex: 'status', width: 120, render: (v) => <StudentStatusTag status={v} /> },
    {
      title: '', key: 'a', width: 60, align: 'right',
      render: (_, s) => (
        <Popconfirm title={t('classDetail.removeTitle', { name: s.fullName })} description={t('classDetail.removeHint')}
          okText={t('classDetail.agree')} cancelText={t('common.cancel')} onConfirm={() => removeOne(s)}>
          <Button type="text" danger icon={<UserDeleteOutlined />} aria-label={t('classDetail.removeFromClass')} />
        </Popconfirm>
      ),
    },
  ]

  return (
    <>
      <PageHeader title={t('student.classOf', { name: c.name })} description={t('dashboard.grade', { grade: c.gradeLevel })}
        extra={<Space wrap>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/admin/classes')}>{t('classDetail.classList')}</Button>
          <Button icon={<EditOutlined />} onClick={() => setEditingClass(c)}>{t('classDetail.editClass')}</Button>
        </Space>} />

      <div className="stat-row">
        <Card size="small"><Statistic title={t('classDetail.size')} value={c.studentCount} /></Card>
        <Card size="small"><Statistic title={t('classDetail.maleFemale')} value={`${male} / ${female}`} /></Card>
        <Card size="small">
          <Statistic title={t('enums.role.TEACHER')} value={c.teacherName || t('class.unassigned')}
            valueStyle={{ fontSize: 18, color: c.teacherName ? undefined : '#d46b08' }} />
          {c.teacherPhone && <Typography.Text type="secondary">{c.teacherPhone}</Typography.Text>}
        </Card>
      </div>

      <Card title={t('myClass.studentList')} extra={<Space wrap>
        {selected.length > 0 && <Button icon={<SwapOutlined />} onClick={() => setMoveOpen(true)}>{t('classDetail.moveButton', { count: selected.length })}</Button>}
        <Button icon={<PlusOutlined />} onClick={() => setCreating({})}>{t('classDetail.newProfile')}</Button>
        <Button type="primary" icon={<UserAddOutlined />} onClick={() => setAdding(true)}>{t('student.addTitle')}</Button>
      </Space>}>
        <Table rowKey="id" columns={columns} dataSource={students} pagination={false} scroll={{ x: 640 }}
          rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
          locale={{ emptyText: <Empty description={t('myClass.empty')} /> }} />
      </Card>

      <AddStudentsModal open={adding} schoolClass={c} onClose={() => setAdding(false)}
        onDone={(res) => { setDetail(res); setAdding(false) }} />
      <ClassFormModal schoolClass={editingClass} onClose={() => setEditingClass(null)}
        onSaved={() => { setEditingClass(null); load() }} />
      <StudentFormModal student={creating} classes={classes} defaultClassId={c.id} onClose={() => setCreating(null)}
        onSaved={() => { setCreating(null); load() }} />
      <StudentDetailDrawer studentId={viewing} loader={studentsApi.detail} onClose={() => setViewing(null)} />
      <Modal title={t('classDetail.moveTitle', { count: selected.length })} open={moveOpen} onCancel={() => setMoveOpen(false)}
        onOk={move} okText={t('classDetail.moveOk')} cancelText={t('common.cancel')} okButtonProps={{ disabled: !moveTarget }}>
        <Select showSearch optionFilterProp="label" placeholder={t('classDetail.chooseClass')} style={{ width: '100%' }} value={moveTarget}
          onChange={setMoveTarget} options={classes.filter((x) => x.id !== c.id).map((x) => ({ value: x.id, label: `${x.name} · ${x.teacherName || t('adminScores.noTeacher')} · ${t('fee.progressCount', { count: x.studentCount })}` }))} />
      </Modal>
    </>
  )
}
