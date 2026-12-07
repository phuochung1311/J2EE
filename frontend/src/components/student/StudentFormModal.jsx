import { useEffect, useState } from 'react'
import { App, DatePicker, Form, Input, Modal, Select } from 'antd'
import dayjs from 'dayjs'
import { studentsApi } from '../../api/admin'
import { errorMessage } from '../../api/client'
import { statusOptions, dateFormat } from '../../utils/labels'
import { useTranslation } from 'react-i18next'

/** Thêm / sửa hồ sơ học sinh (Admin). student = {} để thêm mới, null để đóng. */
export default function StudentFormModal({ student, classes, defaultClassId, onClose, onSaved }) {
  const { message } = App.useApp()
  const { t } = useTranslation()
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
      message.success(isEdit ? t('student.updated') : t('student.created', { name: saved.fullName, code: saved.studentCode }))
      onSaved(saved)
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={isEdit ? t('student.editTitle') : t('student.addTitle')} open={!!student} onCancel={onClose} onOk={save}
      confirmLoading={saving} okText={t('common.save')} cancelText={t('common.cancel')} forceRender width={600}>
      <Form form={form} layout="vertical">
        <div className="form-grid">
          <Form.Item name="studentCode" label={t('student.code')} extra={isEdit ? null : t('student.codeAuto')}
            rules={[{ pattern: /^$|^[A-Za-z0-9]{3,20}$/, message: t('student.codeInvalid') }]}>
            <Input placeholder={t('student.auto')} />
          </Form.Item>
          <Form.Item name="fullName" label={t('profile.fullName')} rules={[{ required: true, whitespace: true, message: t('profile.fullNameRequired') }]}>
            <Input />
          </Form.Item>
          <Form.Item name="gender" label={t('profile.gender')}>
            <Select allowClear options={[{ value: 'MALE', label: t('enums.gender.MALE') }, { value: 'FEMALE', label: t('enums.gender.FEMALE') }]} />
          </Form.Item>
          <Form.Item name="dob" label={t('profile.dob')}>
            <DatePicker format={dateFormat()} style={{ width: '100%' }} disabledDate={(d) => d && d.isAfter(dayjs())} />
          </Form.Item>
          <Form.Item name="classId" label={t('student.class')}>
            <Select allowClear showSearch optionFilterProp="label" placeholder={t('student.noClass')}
              options={classes.map((c) => ({ value: c.id, label: c.name }))} />
          </Form.Item>
          <Form.Item name="status" label={t('common.status')}>
            <Select options={statusOptions} />
          </Form.Item>
          <Form.Item name="phone" label={t('profile.phone')} rules={[{ pattern: /^$|^0\d{9,10}$/, message: t('student.phoneRule') }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label={t('profile.email')} rules={[{ type: 'email', message: t('auth.emailInvalid') }]}>
            <Input />
          </Form.Item>
        </div>
        <Form.Item name="address" label={t('profile.address')}><Input /></Form.Item>
      </Form>
    </Modal>
  )
}
