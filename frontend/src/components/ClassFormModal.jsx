import { useEffect, useState } from 'react'
import { App, Form, Input, Modal, Segmented, Select } from 'antd'
import { classesApi } from '../api/admin'
import { errorMessage } from '../api/client'
import { useTranslation } from 'react-i18next'

/** Thêm / sửa lớp và chọn GVCN. schoolClass = {} để thêm mới, null để đóng. */
export default function ClassFormModal({ schoolClass, onClose, onSaved }) {
  const { message } = App.useApp()
  const { t } = useTranslation()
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
      message.success(isEdit ? t('class.updated', { name: saved.name }) : t('class.created', { name: saved.name }))
      onSaved(saved)
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  // Giáo viên còn trống lên đầu, giáo viên đang chủ nhiệm lớp khác bị khóa và xếp cuối
  const options = teachers.map((tc) => {
    const busy = !!tc.classId && tc.classId !== schoolClass?.id
    return {
      value: tc.id,
      disabled: busy,
      label: `${tc.fullName} · ${tc.email}${busy ? ` (${t('class.busyWith', { name: tc.className })})` : ''}`,
    }
  }).sort((a, b) => Number(a.disabled) - Number(b.disabled))

  return (
    <Modal title={isEdit ? t('class.editTitle', { name: schoolClass.name }) : t('class.addTitle')} open={!!schoolClass} onCancel={onClose} onOk={save}
      confirmLoading={saving} okText={t('common.save')} cancelText={t('common.cancel')} forceRender>
      <Form form={form} layout="vertical">
        <Form.Item name="gradeLevel" label={t('class.gradeLevel')} rules={[{ required: true }]}>
          <Segmented block options={[10, 11, 12].map((g) => ({ value: g, label: t('dashboard.grade', { grade: g }) }))} />
        </Form.Item>
        <Form.Item name="name" label={t('class.name')} normalize={(v) => v?.toUpperCase()}
          rules={[
            { required: true, message: t('class.nameRequired') },
            { pattern: /^\s*1[0-2][A-Za-z]\d{1,2}\s*$/, message: t('class.nameFormat') },
            ({ getFieldValue }) => ({
              validator: (_, v) => !v || v.trim().startsWith(String(getFieldValue('gradeLevel')))
                ? Promise.resolve() : Promise.reject(new Error(t('class.nameGrade'))),
            }),
          ]} dependencies={['gradeLevel']}>
          <Input placeholder={t('class.namePlaceholder')} />
        </Form.Item>
        <Form.Item name="homeroomTeacherId" label={t('enums.role.TEACHER')} extra={t('class.oneClassRule')}>
          <Select allowClear showSearch optionFilterProp="label" placeholder={t('class.unassigned')} options={options} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
