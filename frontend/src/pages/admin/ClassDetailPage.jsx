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

/** Chọn học sinh để thêm vào lớp: mặc định là học sinh chưa phân lớp. */
function AddStudentsModal({ open, schoolClass, onClose, onDone }) {
  const { message } = App.useApp()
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
      message.success(`Đã thêm ${selected.length} học sinh vào lớp ${schoolClass.name}`)
      setSelected([])
      onDone(res)
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={`Thêm học sinh vào lớp ${schoolClass?.name ?? ''}`} open={open} onCancel={close} width={720}
      onOk={submit} okText={`Thêm ${selected.length || ''} học sinh`} okButtonProps={{ disabled: !selected.length }}
      confirmLoading={saving} cancelText="Hủy">
      <Space wrap style={{ marginBottom: 12 }}>
        <Segmented value={scope} onChange={(v) => { setScope(v); setPage((p) => ({ ...p, current: 1 })) }} options={[
          { value: 'none', label: 'Chưa phân lớp' }, { value: 'all', label: 'Tất cả (chuyển từ lớp khác)' },
        ]} />
        <Input.Search allowClear placeholder="Tên hoặc mã HS" style={{ width: 220 }}
          onSearch={(v) => { setKeyword(v.trim()); setPage((p) => ({ ...p, current: 1 })) }} />
      </Space>
      <Table size="small" rowKey="id" loading={loading} dataSource={data.content}
        locale={{ emptyText: <Empty description={scope === 'none' ? 'Không còn học sinh nào chưa phân lớp' : 'Không tìm thấy'} /> }}
        rowSelection={{
          preserveSelectedRowKeys: true, selectedRowKeys: selected, onChange: setSelected,
          getCheckboxProps: (r) => ({ disabled: r.classId === schoolClass?.id }),
        }}
        columns={[
          { title: 'Mã HS', dataIndex: 'studentCode', width: 90 },
          { title: 'Họ tên', dataIndex: 'fullName' },
          { title: 'Ngày sinh', dataIndex: 'dob', width: 110, render: formatDate },
          { title: 'Lớp hiện tại', dataIndex: 'className', width: 110, render: (v) => v || <Tag>Chưa có</Tag> },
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

  if (error) return <Result status="404" title="Không tìm thấy lớp" subTitle={error} extra={<Button onClick={() => navigate('/admin/classes')}>Về danh sách lớp</Button>} />
  if (!detail) return <Card loading />

  const c = detail.schoolClass
  const students = detail.students
  const male = students.filter((s) => s.gender === 'MALE' && s.status === 'STUDYING').length
  const female = students.filter((s) => s.gender === 'FEMALE' && s.status === 'STUDYING').length

  const removeOne = async (s) => {
    try {
      setDetail(await classesApi.removeStudent(c.id, s.id))
      setSelected((k) => k.filter((x) => x !== s.id))
      message.success(`Đã đưa ${s.fullName} ra khỏi lớp`)
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const move = async () => {
    try {
      await classesApi.assignStudents(moveTarget, selected)
      const target = classes.find((x) => x.id === moveTarget)
      message.success(`Đã chuyển ${selected.length} học sinh sang lớp ${target?.name}`)
      setSelected([])
      setMoveOpen(false)
      setMoveTarget(null)
      load()
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const columns = [
    { title: 'STT', key: 'i', width: 60, render: (_, __, i) => i + 1 },
    { title: 'Mã HS', dataIndex: 'studentCode', width: 100 },
    { title: 'Họ tên', dataIndex: 'fullName', render: (v, r) => <Typography.Link strong onClick={() => setViewing(r.id)}>{v}</Typography.Link> },
    { title: 'Giới tính', dataIndex: 'gender', width: 90, render: (v) => GENDER_LABELS[v], responsive: ['md'] },
    { title: 'Ngày sinh', dataIndex: 'dob', width: 110, render: formatDate, responsive: ['md'] },
    { title: 'Trạng thái', dataIndex: 'status', width: 120, render: (v) => <StudentStatusTag status={v} /> },
    {
      title: '', key: 'a', width: 60, align: 'right',
      render: (_, s) => (
        <Popconfirm title={`Đưa ${s.fullName} ra khỏi lớp?`} description="Học sinh sẽ về trạng thái chưa phân lớp."
          okText="Đồng ý" cancelText="Hủy" onConfirm={() => removeOne(s)}>
          <Button type="text" danger icon={<UserDeleteOutlined />} aria-label="Đưa ra khỏi lớp" />
        </Popconfirm>
      ),
    },
  ]

  return (
    <>
      <PageHeader title={`Lớp ${c.name}`} description={`Khối ${c.gradeLevel}`}
        extra={<Space wrap>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/admin/classes')}>Danh sách lớp</Button>
          <Button icon={<EditOutlined />} onClick={() => setEditingClass(c)}>Sửa lớp / GVCN</Button>
        </Space>} />

      <div className="stat-row">
        <Card size="small"><Statistic title="Sĩ số (đang học)" value={c.studentCount} /></Card>
        <Card size="small"><Statistic title="Nam / Nữ" value={`${male} / ${female}`} /></Card>
        <Card size="small">
          <Statistic title="Giáo viên chủ nhiệm" value={c.teacherName || 'Chưa phân công'}
            valueStyle={{ fontSize: 18, color: c.teacherName ? undefined : '#d46b08' }} />
          {c.teacherPhone && <Typography.Text type="secondary">{c.teacherPhone}</Typography.Text>}
        </Card>
      </div>

      <Card title="Danh sách học sinh" extra={<Space wrap>
        {selected.length > 0 && <Button icon={<SwapOutlined />} onClick={() => setMoveOpen(true)}>Chuyển {selected.length} HS sang lớp khác</Button>}
        <Button icon={<PlusOutlined />} onClick={() => setCreating({})}>Hồ sơ mới</Button>
        <Button type="primary" icon={<UserAddOutlined />} onClick={() => setAdding(true)}>Thêm học sinh</Button>
      </Space>}>
        <Table rowKey="id" columns={columns} dataSource={students} pagination={false} scroll={{ x: 640 }}
          rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
          locale={{ emptyText: <Empty description="Lớp chưa có học sinh" /> }} />
      </Card>

      <AddStudentsModal open={adding} schoolClass={c} onClose={() => setAdding(false)}
        onDone={(res) => { setDetail(res); setAdding(false) }} />
      <ClassFormModal schoolClass={editingClass} onClose={() => setEditingClass(null)}
        onSaved={() => { setEditingClass(null); load() }} />
      <StudentFormModal student={creating} classes={classes} defaultClassId={c.id} onClose={() => setCreating(null)}
        onSaved={() => { setCreating(null); load() }} />
      <StudentDetailDrawer studentId={viewing} loader={studentsApi.detail} onClose={() => setViewing(null)} />
      <Modal title={`Chuyển ${selected.length} học sinh sang lớp khác`} open={moveOpen} onCancel={() => setMoveOpen(false)}
        onOk={move} okText="Chuyển lớp" cancelText="Hủy" okButtonProps={{ disabled: !moveTarget }}>
        <Select showSearch optionFilterProp="label" placeholder="Chọn lớp mới" style={{ width: '100%' }} value={moveTarget}
          onChange={setMoveTarget} options={classes.filter((x) => x.id !== c.id).map((x) => ({ value: x.id, label: `${x.name} · ${x.teacherName || 'chưa có GVCN'} · ${x.studentCount} HS` }))} />
      </Modal>
    </>
  )
}
