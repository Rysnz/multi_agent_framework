import React, { useState } from 'react'
import { Card, Form, Input, Switch, Button, message, Divider, Alert, Typography } from 'antd'
import { SaveOutlined, ReloadOutlined } from '@ant-design/icons'

const { TextArea } = Input
const { Paragraph } = Typography

const Settings: React.FC = () => {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)

  const handleSave = async (values: any) => {
    setLoading(true)
    try {
      localStorage.setItem('platform_settings', JSON.stringify(values))
      message.success('设置保存成功！')
    } catch (error) {
      message.error('保存失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    form.resetFields()
    localStorage.removeItem('platform_settings')
    message.success('设置已重置')
  }

  React.useEffect(() => {
    const saved = localStorage.getItem('platform_settings')
    if (saved) {
      form.setFieldsValue(JSON.parse(saved))
    }
  }, [])

  return (
    <div>
      <Alert
        message="配置说明"
        description={
          <div>
            <Paragraph>• LLM 配置请在创建智能体时进行，每个智能体可以独立配置不同的模型和 API Key</Paragraph>
            <Paragraph>• 这里的系统设置用于配置平台的全局行为</Paragraph>
          </div>
        }
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
      />

      <Card title="系统配置" style={{ marginBottom: 16 }}>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSave}
          initialValues={{
            autoSave: true,
            realTimeSync: true,
            logLevel: 'info',
            apiTimeout: 30
          }}
        >
          <Form.Item
            label="自动保存"
            name="autoSave"
            valuePropName="checked"
            extra="自动保存工作流和智能体配置"
          >
            <Switch checkedChildren="开启" unCheckedChildren="关闭" />
          </Form.Item>

          <Form.Item
            label="实时同步"
            name="realTimeSync"
            valuePropName="checked"
            extra="启用 WebSocket 实时更新"
          >
            <Switch checkedChildren="开启" unCheckedChildren="关闭" />
          </Form.Item>

          <Form.Item
            label="日志级别"
            name="logLevel"
            extra="控制系统日志输出的详细程度"
          >
            <Input placeholder="info / debug / warning / error" />
          </Form.Item>

          <Form.Item
            label="API 超时时间（秒）"
            name="apiTimeout"
            extra="API 请求的超时时间"
          >
            <Input type="number" placeholder="30" min={5} max={300} />
          </Form.Item>
        </Form>
      </Card>

      <Card title="高级配置">
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item
            label="自定义提示词模板"
            name="customPromptTemplate"
            extra="全局默认提示词模板（可选）"
          >
            <TextArea 
              rows={6} 
              placeholder="输入自定义的提示词模板..." 
            />
          </Form.Item>

          <Form.Item
            label="工作目录"
            name="workingDirectory"
            extra="工作流执行的工作目录（可选）"
          >
            <Input placeholder="/path/to/workspace" />
          </Form.Item>

          <Divider />

          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              icon={<SaveOutlined />}
              loading={loading}
              style={{ marginRight: 8 }}
            >
              保存设置
            </Button>
            <Button 
              icon={<ReloadOutlined />}
              onClick={handleReset}
            >
              重置设置
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  )
}

export default Settings
