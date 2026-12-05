import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { App, Button, Card, Input, Segmented, Space, Table, Tag, Typography } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import PageHeader from '../../components/PageHeader'
import ClassFormModal from '../../components/ClassFormModal'
import { classesApi } from '../../api/admin'
import { errorMessage } from '../../api/client'

export default function ClassesPage() {
  const { message, modal } = App.useApp()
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
    title: `Xóa lớp ${c.name}?`,
    content: 'Chỉ xóa được lớp không còn học sinh.',
    okText: 'Xóa', okButtonProps: { danger: true }, cancelText: 'Hủy',
    onOk: async () => {
      try {
        await classesApi.remove(c.id)
        message.success(`Đã xóa lớp ${c.name}`)
        load()
      } catch (e) {
        message.error(errorMessage(e))
      }
    },
  })

  const columns = [
    {
      title: 'Lớp', dataIndex: 'name', width: 100,
      render: (v) => <Typography.Text strong>{v}</Typography.Text>,
    },
    { title: 'Khối', dataIndex: 'gradeLevel', width: 80, responsive: ['sm'] },
    {
      title: 'Giáo viên chủ nhiệm', dataIndex: 'teacherName',
      render: (v, c) => v
        ? <div>{v}<div style={{ color: '#6b7590', fontSize: 12 }}>{c.teacherEmail}</div></div>
        : <Tag color="orange">Chưa phân công</Tag>,
    },
    { title: 'Sĩ số', dataIndex: 'studentCount', width: 90, align: 'center' },
    {
      title: '', key: 'a', width: 100, align: 'right',
      render: (_, c) => (
        <Space size={0} onClick={(e) => e.stopPropagation()}>
          <Button type="text" icon={<EditOutlined />} aria-label="Sửa" onClick={() => setEditing(c)} />
          <Button type="text" danger icon={<DeleteOutlined />} aria-label="Xóa" onClick={() => remove(c)} />
        </Space>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Lớp học" description={`${classes.length} lớp${noTeacher ? ` · ${noTeacher} lớp chưa có GVCN` : ''}. Bấm vào một lớp để phân học sinh.`}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({})}>Thêm lớp</Button>} />
      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Segmented value={grade} onChange={setGrade} options={[
            { value: 'ALL', label: 'Tất cả' }, { value: 10, label: 'Khối 10' }, { value: 11, label: 'Khối 11' }, { value: 12, label: 'Khối 12' },
          ]} />
          <Input.Search allowClear placeholder="Tìm lớp hoặc GVCN" style={{ width: 240 }} onSearch={(v) => setKeyword(v.trim())}
            onChange={(e) => !e.target.value && setKeyword('')} />
        </Space>
        <Table rowKey="id" columns={columns} dataSource={shown} loading={loading} pagination={{ pageSize: 15, hideOnSinglePage: true }}
          rowClassName="clickable-row" onRow={(c) => ({ onClick: () => navigate(`/admin/classes/${c.id}`) })} />
      </Card>
      <ClassFormModal schoolClass={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
    </>
  )
}
