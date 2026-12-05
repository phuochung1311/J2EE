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

const UNASSIGNED = 'none'

export default function StudentsPage() {
  const { message, modal } = App.useApp()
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
    title: `Xóa hồ sơ ${r.fullName}?`,
    content: 'Điểm và các khoản phí chưa đóng của học sinh cũng bị xóa. Nếu học sinh nghỉ, nên đổi trạng thái thay vì xóa.',
    okText: 'Xóa', okButtonProps: { danger: true }, cancelText: 'Hủy',
    onOk: async () => {
      try {
        await studentsApi.remove(r.id)
        message.success('Đã xóa hồ sơ')
        load()
      } catch (e) {
        message.error(errorMessage(e))
      }
    },
  })

  const columns = [
    { title: 'Mã HS', dataIndex: 'studentCode', width: 100 },
    {
      title: 'Họ tên', dataIndex: 'fullName',
      render: (v, r) => <Typography.Link onClick={() => setViewing(r.id)} strong>{v}</Typography.Link>,
    },
    { title: 'Giới tính', dataIndex: 'gender', width: 90, render: (v) => GENDER_LABELS[v], responsive: ['md'] },
    { title: 'Ngày sinh', dataIndex: 'dob', width: 110, render: formatDate, responsive: ['md'] },
    { title: 'Lớp', dataIndex: 'className', width: 80, render: (v) => v || <Typography.Text type="secondary">—</Typography.Text> },
    { title: 'Điện thoại', dataIndex: 'phone', width: 120, responsive: ['lg'] },
    { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (v) => <StudentStatusTag status={v} /> },
    {
      title: '', key: 'a', width: 56, align: 'right',
      render: (_, r) => (
        <Dropdown trigger={['click']} menu={{
          items: [
            { key: 'edit', icon: <EditOutlined />, label: 'Sửa hồ sơ' },
            {
              key: 'status', icon: <SwapOutlined />, label: 'Đổi trạng thái',
              children: statusOptions.filter((o) => o.value !== r.status).map((o) => ({ key: `status:${o.value}`, label: o.label })),
            },
            { type: 'divider' },
            { key: 'delete', icon: <DeleteOutlined />, label: 'Xóa', danger: true },
          ],
          onClick: ({ key }) => {
            if (key === 'edit') setEditing(r)
            else if (key === 'delete') remove(r)
            else if (key.startsWith('status:')) changeStatus(r, key.split(':')[1])
          },
        }}>
          <Button type="text" icon={<MoreOutlined />} aria-label="Thao tác" />
        </Dropdown>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Hồ sơ học sinh" description="Thông tin cá nhân, lớp và tình trạng học tập của học sinh"
        extra={<Space wrap>
          <Button icon={<UploadOutlined />} onClick={() => setImporting(true)}>Nhập Excel</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({})}>Thêm học sinh</Button>
        </Space>} />
      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Select allowClear showSearch optionFilterProp="label" placeholder="Tất cả lớp" style={{ width: 170 }}
            value={filter.classId} onChange={(v) => changeFilter({ classId: v })}
            options={[{ value: UNASSIGNED, label: 'Chưa phân lớp' }, ...classes.map((c) => ({ value: c.id, label: `Lớp ${c.name}` }))]} />
          <Select allowClear placeholder="Mọi trạng thái" style={{ width: 160 }} value={filter.status}
            onChange={(v) => changeFilter({ status: v })} options={statusOptions} />
          <Input.Search allowClear placeholder="Tìm theo tên hoặc mã HS" style={{ width: 260 }}
            onSearch={(v) => changeFilter({ keyword: v.trim() })} />
        </Space>
        <Table rowKey="id" columns={columns} dataSource={data.content} loading={loading} scroll={{ x: 720 }}
          pagination={{ ...page, total: data.totalElements, showSizeChanger: true, showTotal: (t) => `${t} học sinh` }}
          onChange={(p) => setPage({ current: p.current, pageSize: p.pageSize })} />
      </Card>

      <StudentFormModal student={editing} classes={classes} onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); load() }} />
      <StudentDetailDrawer studentId={viewing} loader={studentsApi.detail} onClose={() => setViewing(null)}
        extra={(d) => <Button icon={<EditOutlined />} onClick={() => { setViewing(null); setEditing(d.student) }}>Sửa</Button>} />
      <ImportStudentsModal open={importing} onClose={() => setImporting(false)} onImported={load} />
    </>
  )
}
