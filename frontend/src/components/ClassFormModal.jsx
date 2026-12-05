import { useEffect, useState } from 'react'
import { App, Form, Input, Modal, Segmented, Select } from 'antd'
import { classesApi } from '../api/admin'
import { errorMessage } from '../api/client'

/** Thêm / sửa lớp và chọn GVCN. schoolClass = {} để thêm mới, null để đóng. */
export default function ClassFormModal({ schoolClass, onClose, onSaved }) {
  const { message } = App.useApp()
  const [form] = Form.useForm()
  const [teachers, setTeachers] = useState([])
  const [saving, setSaving] = useState(false)
  const isEdit = !!schoolClass?.id

  useEffect(() => {
    if (!schoolClass) return
    form.resetFields()
    form.setFieldsValue(isEdit
      ? { name: schoolClass.name, gradeLevel: schoolClass.gradeLevel, homeroomTeacherId: schoolClass.teacherId }
      : { gradeLevel: 10 })
    classesApi.teacherOptions().then(setTeachers).catch((e) => message.error(errorMessage(e)))
  }, [schoolClass]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    const v = await form.validateFields()
    setSaving(true)
    try {
      const body = { ...v, homeroomTeacherId: v.homeroomTeacherId ?? null }
      const saved = isEdit ? await classesApi.update(schoolClass.id, body) : await classesApi.create(body)
      message.success(isEdit ? `Đã cập nhật lớp ${saved.name}` : `Đã tạo lớp ${saved.name}`)
      onSaved(saved)
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  // Giáo viên còn trống lên đầu, giáo viên đang chủ nhiệm lớp khác bị khóa và xếp cuối
  const options = teachers.map((t) => {
    const busy = !!t.classId && t.classId !== schoolClass?.id
    return {
      value: t.id,
      disabled: busy,
      label: `${t.fullName} · ${t.email}${busy ? ` (đang CN ${t.className})` : ''}`,
    }
  }).sort((a, b) => Number(a.disabled) - Number(b.disabled))

  return (
    <Modal title={isEdit ? `Sửa lớp ${schoolClass.name}` : 'Thêm lớp'} open={!!schoolClass} onCancel={onClose} onOk={save}
      confirmLoading={saving} okText="Lưu" cancelText="Hủy" forceRender>
      <Form form={form} layout="vertical">
        <Form.Item name="gradeLevel" label="Khối" rules={[{ required: true }]}>
          <Segmented block options={[10, 11, 12].map((g) => ({ value: g, label: `Khối ${g}` }))} />
        </Form.Item>
        <Form.Item name="name" label="Tên lớp" normalize={(v) => v?.toUpperCase()}
          rules={[
            { required: true, message: 'Vui lòng nhập tên lớp' },
            { pattern: /^\s*1[0-2][A-Za-z]\d{1,2}\s*$/, message: 'Tên lớp có dạng 10A1, 11A2, 12A10...' },
            ({ getFieldValue }) => ({
              validator: (_, v) => !v || v.trim().startsWith(String(getFieldValue('gradeLevel')))
                ? Promise.resolve() : Promise.reject(new Error('Tên lớp phải bắt đầu bằng số khối')),
            }),
          ]} dependencies={['gradeLevel']}>
          <Input placeholder="Ví dụ 10A1" />
        </Form.Item>
        <Form.Item name="homeroomTeacherId" label="Giáo viên chủ nhiệm" extra="Mỗi giáo viên chỉ chủ nhiệm 1 lớp.">
          <Select allowClear showSearch optionFilterProp="label" placeholder="Chưa phân công" options={options} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
