import { useEffect, useState } from 'react'
import { App, Button, Card, Form, Input, Modal, Popconfirm, Space, Switch, Table, Tag } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import PageHeader from '../../components/PageHeader'
import { subjectsApi } from '../../api/admin'
import { errorMessage } from '../../api/client'
import { useTranslation } from 'react-i18next'

export default function SubjectsPage() {
  const { message } = App.useApp()
  const { t } = useTranslation()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(null) // null = đóng, {} = thêm mới, object = sửa
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  const load = async () => {
    setLoading(true)
    try {
      setData(await subjectsApi.all())
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [])

  const open = (record) => {
    setEditing(record || {})
    form.setFieldsValue(record || { code: '', name: '', active: true })
  }

  const save = async () => {
    const values = await form.validateFields()
    setSaving(true)
    try {
      if (editing.id) {
        await subjectsApi.update(editing.id, values)
        message.success(t('subjects.updated'))
      } else {
        await subjectsApi.create(values)
        message.success(t('subjects.created'))
      }
      setEditing(null)
      load()
    } catch (e) {
      message.error(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  const toggle = async (record, active) => {
    try {
      await subjectsApi.update(record.id, { code: record.code, name: record.name, active })
      message.success(active ? t('subjects.reopened') : t('subjects.stopped'))
      load()
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const remove = async (record) => {
    try {
      await subjectsApi.remove(record.id)
      message.success(t('subjects.deleted'))
      load()
    } catch (e) {
      message.error(errorMessage(e))
    }
  }

  const columns = [
    { title: t('subjects.code'), dataIndex: 'code', width: 120, render: (v) => <Tag>{v}</Tag> },
    { title: t('subjects.name'), dataIndex: 'name' },
    {
      title: t('common.status'), dataIndex: 'active', width: 160,
      render: (v, r) => <Space><Switch checked={v} size="small" onChange={(c) => toggle(r, c)} />{v ? t('subjects.active') : t('subjects.inactive')}</Space>,
    },
    {
      title: '', key: 'actions', width: 110, align: 'right',
      render: (_, r) => (
        <Space>
          <Button type="text" icon={<EditOutlined />} onClick={() => open(r)} aria-label={t('common.edit')} />
          <Popconfirm title={t('subjects.deleteTitle', { name: r.name })} description={t('subjects.deleteHint')} okText={t('common.delete')} cancelText={t('common.cancel')}
            okButtonProps={{ danger: true }} onConfirm={() => remove(r)}>
            <Button type="text" danger icon={<DeleteOutlined />} aria-label={t('common.delete')} />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <>
      <PageHeader title={t('nav.subjects')} description={t('subjects.desc', { total: data.length, active: data.filter((s) => s.active).length })}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>{t('subjects.add')}</Button>} />
      <Card>
        <Table rowKey="id" columns={columns} dataSource={data} loading={loading} pagination={false} scroll={{ x: 520 }} />
      </Card>
      <Modal title={editing?.id ? t('subjects.edit') : t('subjects.add')} open={!!editing} onCancel={() => setEditing(null)}
        onOk={save} confirmLoading={saving} okText={t('common.save')} cancelText={t('common.cancel')} forceRender>
        <Form form={form} layout="vertical">
          <Form.Item name="code" label={t('subjects.code')} rules={[{ required: true, message: t('subjects.codeRequired') },
            { pattern: /^[A-Za-z0-9_]{1,20}$/, message: t('subjects.codeRule') }]}>
            <Input placeholder={t('subjects.codePlaceholder')} style={{ textTransform: 'uppercase' }} />
          </Form.Item>
          <Form.Item name="name" label={t('subjects.name')} rules={[{ required: true, message: t('subjects.nameRequired') }]}>
            <Input placeholder={t('subjects.namePlaceholder')} />
          </Form.Item>
          <Form.Item name="active" label={t('subjects.active')} valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
