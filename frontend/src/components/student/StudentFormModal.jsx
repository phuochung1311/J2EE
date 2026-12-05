import { useEffect, useState } from 'react'
import { App, DatePicker, Form, Input, Modal, Select } from 'antd'
import dayjs from 'dayjs'
import { studentsApi } from '../../api/admin'
import { errorMessage } from '../../api/client'
import { statusOptions } from '../../utils/labels'

/** Thêm / sửa hồ sơ học sinh (Admin). student = {} để thêm mới, null để đóng. */
export default function StudentFormModal({ student, classes, defaultClassId, onClose, onSaved }) {
  const { message } = App.useApp()
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)
  const isEdit = !!student?.id

  useEffect(() => {
    if (!student) return
    form.resetFields()
    form.setFieldsValue(isEdit
      ? { ...student, dob: student.dob ? dayjs(student.dob) : null }
      : { status: 'STUDYING', classId: defaultClassId ?? null })
  }, [student]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    const v = await form.validateFields()
    const body = { ...v, dob: v.dob ? v.dob.format('YYYY-MM-DD') : null, classId: v.classId ?? null }
    setSaving(true)
    try {
      const saved = isEdit ? await studentsApi.update(student.id, body) : await studentsApi.create(body)
      message.success(isEdit ? 'Đã cập nhật hồ sơ' : `Đã thêm học sinh ${saved.fullName} (${saved.studentCode})`)
      onSaved(saved)
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={isEdit ? 'Sửa hồ sơ học sinh' : 'Thêm học sinh'} open={!!student} onCancel={onClose} onOk={save}
      confirmLoading={saving} okText="Lưu" cancelText="Hủy" forceRender width={600}>
      <Form form={form} layout="vertical">
        <div className="form-grid">
          <Form.Item name="studentCode" label="Mã học sinh" extra={isEdit ? null : 'Để trống để tự sinh (HS0001...)'}
            rules={[{ pattern: /^$|^[A-Za-z0-9]{3,20}$/, message: 'Chỉ gồm chữ và số, 3-20 ký tự' }]}>
            <Input placeholder="Tự động" />
          </Form.Item>
          <Form.Item name="fullName" label="Họ và tên" rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập họ tên' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="gender" label="Giới tính">
            <Select allowClear options={[{ value: 'MALE', label: 'Nam' }, { value: 'FEMALE', label: 'Nữ' }]} />
          </Form.Item>
          <Form.Item name="dob" label="Ngày sinh">
            <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} disabledDate={(d) => d && d.isAfter(dayjs())} />
          </Form.Item>
          <Form.Item name="classId" label="Lớp">
            <Select allowClear showSearch optionFilterProp="label" placeholder="Chưa phân lớp"
              options={classes.map((c) => ({ value: c.id, label: c.name }))} />
          </Form.Item>
          <Form.Item name="status" label="Trạng thái">
            <Select options={statusOptions} />
          </Form.Item>
          <Form.Item name="phone" label="Điện thoại" rules={[{ pattern: /^$|^0\d{9,10}$/, message: 'Bắt đầu bằng 0, 10-11 chữ số' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Email không hợp lệ' }]}>
            <Input />
          </Form.Item>
        </div>
        <Form.Item name="address" label="Địa chỉ"><Input /></Form.Item>
      </Form>
    </Modal>
  )
}
