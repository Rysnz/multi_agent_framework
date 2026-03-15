import React, { useState, useEffect } from 'react'
import { Card, Button, Table, Space, Tag, Modal, Form, Input, Select, AutoComplete, message, Popconfirm, Spin } from 'antd'
import { PlusOutlined, PlayCircleOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons'
import { agentAPI } from '../services/api'

const { Option } = Select
const { TextArea } = Input

interface Agent {
  id: string
  name: string
  type: string
  status: string
  llmModel: string
  llmConfig?: {
    type: string
    model?: string
    apiKey?: string
    temperature?: number
    maxTokens?: number
  }
  tools?: string[]
  promptTemplate?: string
}

const AgentManager: React.FC = () => {
  const [agents, setAgents] = useState<Agent[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [testModalVisible, setTestModalVisible] = useState(false)
  const [currentAgent, setCurrentAgent] = useState<Agent | null>(null)
  const [testResult, setTestResult] = useState('')
  const [form] = Form.useForm()
  const [testForm] = Form.useForm()
  const [llmType, setLlmType] = useState<string>('mock')
  const [providers, setProviders] = useState<any>({})
  
  // 定义各提供商的模型选项
  const modelOptions: Record<string, { value: string; label: string }[]> = {
    openai: [
      { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
      { value: 'gpt-3.5-turbo-16k', label: 'GPT-3.5 Turbo 16K' },
      { value: 'gpt-4', label: 'GPT-4' },
      { value: 'gpt-4-turbo', label: 'GPT-4 Turbo' },
      { value: 'gpt-4o', label: 'GPT-4 Omni' },
      { value: 'gpt-4o-mini', label: 'GPT-4 Omni Mini' },
    ],
    qwen: [
      { value: 'qwen-turbo', label: '通义千问-Turbo' },
      { value: 'qwen-plus', label: '通义千问-Plus' },
      { value: 'qwen-max', label: '通义千问-Max' },
      { value: 'qwen-max-longcontext', label: '通义千问-Max 长上下文' },
    ],
    zhipu: [
      { value: 'chatglm_turbo', label: 'ChatGLM Turbo' },
      { value: 'chatglm_pro', label: 'ChatGLM Pro' },
      { value: 'chatglm_std', label: 'ChatGLM Standard' },
      { value: 'glm-4', label: 'GLM-4' },
    ],
    deepseek: [
      { value: 'deepseek-chat', label: 'DeepSeek Chat' },
      { value: 'deepseek-coder', label: 'DeepSeek Coder' },
    ],
    wenxin: [
      { value: 'ernie-bot-4', label: 'ERNIE Bot 4.0' },
      { value: 'ernie-bot', label: 'ERNIE Bot' },
      { value: 'ernie-bot-turbo', label: 'ERNIE Bot Turbo' },
      { value: 'ernie-speed', label: 'ERNIE Speed' },
    ],
    mock: [
      { value: 'mock-model', label: 'Mock Model' },
    ],
  }

  // 加载智能体列表
  const loadAgents = async () => {
    setLoading(true)
    try {
      const response = await agentAPI.list()
      setAgents(response.data || [])
    } catch (error) {
      console.error('加载失败:', error)
      // 如果后端未启动，使用模拟数据
      setAgents([
        {
          id: '1',
          name: '金融分析师',
          type: 'react',
          status: 'active',
          llmModel: 'gpt-4',
          llmConfig: { type: 'openai', model: 'gpt-4' },
          tools: ['search', 'calculator'],
        },
        {
          id: '2',
          name: '代码助手',
          type: 'simple',
          status: 'inactive',
          llmModel: 'gpt-3.5-turbo',
          llmConfig: { type: 'openai', model: 'gpt-3.5-turbo' },
          tools: ['search'],
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  // 加载模型提供商列表
  const loadProviders = async () => {
    try {
      const response = await agentAPI.getProviders()
      setProviders(response.data?.providers || {})
    } catch (error) {
      console.error('加载提供商失败:', error)
    }
  }

  useEffect(() => {
    loadAgents()
    loadProviders()
  }, [])

  // 创建智能体
  const handleCreate = async (values: any) => {
    try {
      // 构造 LLM 配置
      const llmConfig = {
        type: values.llmType || 'mock',
        model: values.model,
        apiKey: values.apiKey,
        temperature: values.temperature || 0.7,
        maxTokens: values.maxTokens || 2000,
      }
      
      await agentAPI.create({
        name: values.name,
        description: values.description || '',
        type: values.type,
        llmConfig: llmConfig,
        tools: values.tools || [],
        promptTemplate: values.promptTemplate || '',
      })
      message.success('智能体创建成功')
      setModalVisible(false)
      form.resetFields()
      loadAgents()
    } catch (error) {
      message.error('创建失败，使用模拟模式')
      // 模拟创建
      const newAgent: Agent = {
        id: Date.now().toString(),
        name: values.name,
        type: values.type,
        status: 'inactive',
        llmModel: values.model || 'mock',
      }
      setAgents([...agents, newAgent])
      setModalVisible(false)
      form.resetFields()
    }
  }

  // 测试智能体
  const handleTest = async (values: any) => {
    if (!currentAgent) return
    
    setTestResult('执行中...')
    try {
      const response = await agentAPI.execute(currentAgent.id, values.query)
      const data = response.data
      const output = data?.output || '执行成功，无返回结果'
      const tokens = data?.tokens_used || 0
      const iterations = data?.iterations || 1
      
      let resultText = `响应结果:\n\n${output}\n\n---\n迭代次数: ${iterations}\nToken 使用: ${tokens}`
      
      setTestResult(resultText)
    } catch (error: any) {
      console.error('执行失败:', error)
      
      let errorMessage = '执行失败\n\n'
      
      if (error.response) {
        const status = error.response.status
        const errorData = error.response.data
        
        errorMessage += `状态码: ${status}\n\n`
        
        if (errorData?.detail) {
          if (typeof errorData.detail === 'object') {
            errorMessage += `错误详情:\n${JSON.stringify(errorData.detail, null, 2)}\n`
          } else {
            errorMessage += `错误详情:\n${errorData.detail}\n`
          }
        } else if (typeof errorData === 'string') {
          errorMessage += `错误信息: ${errorData}\n`
        } else {
          errorMessage += `错误信息:\n${JSON.stringify(errorData, null, 2)}\n`
        }
      } else if (error.request) {
        errorMessage += '❌ 无法连接到后端服务\n\n'
        errorMessage += '可能的原因:\n'
        errorMessage += '1. 后端服务未启动\n'
        errorMessage += '2. 后端服务启动在错误的端口\n\n'
        errorMessage += '解决方法:\n'
        errorMessage += 'cd backend && python main.py\n'
      } else {
        errorMessage += `错误: ${error.message || '未知错误'}\n`
      }
      
      errorMessage += '\n请检查后端日志查看详细错误信息'
      
      setTestResult(errorMessage)
      message.error('执行失败，请查看详细错误信息')
    }
  }

  const [editModalVisible, setEditModalVisible] = useState(false)
  const [editForm] = Form.useForm()
  
  // 编辑智能体
  const handleEdit = (agent: Agent) => {
    setCurrentAgent(agent)
    editForm.setFieldsValue({
      name: agent.name,
      description: agent.description || '',
      type: agent.type,
      llmType: agent.llmConfig?.type || 'openai',
      model: agent.llmConfig?.model || '',
      apiKey: agent.llmConfig?.apiKey || '',
      temperature: agent.llmConfig?.temperature || 0.7,
      maxTokens: agent.llmConfig?.maxTokens || 2000,
      tools: agent.tools || [],
      promptTemplate: agent.promptTemplate || '',
    })
    setEditModalVisible(true)
  }
  
  const handleEditSubmit = async (values: any) => {
    if (!currentAgent) return
    
    try {
      const llmConfig = {
        type: values.llmType || 'openai',
        model: values.model,
        apiKey: values.apiKey,
        temperature: values.temperature || 0.7,
        maxTokens: values.maxTokens || 2000,
      }
      
      await agentAPI.update(currentAgent.id, {
        name: values.name,
        description: values.description || '',
        type: values.type,
        llmConfig: llmConfig,
        tools: values.tools || [],
        promptTemplate: values.promptTemplate || '',
      })
      message.success('智能体更新成功')
      setEditModalVisible(false)
      editForm.resetFields()
      loadAgents()
    } catch (error) {
      message.error('更新失败')
    }
  }
  
  // 删除智能体
  const handleDelete = async (id: string) => {
    try {
      await agentAPI.delete(id)
      message.success('删除成功')
      loadAgents()
    } catch (error) {
      // 模拟删除
      setAgents(agents.filter(agent => agent.id !== id))
      message.success('删除成功（模拟模式）')
    }
  }

  const columns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => (
        <Tag color={type === 'react' ? 'blue' : 'green'}>
          {type === 'react' ? 'ReAct' : 'Simple'}
        </Tag>
      ),
    },
    {
      title: 'LLM 模型',
      key: 'llmModel',
      render: (_: any, record: Agent) => {
        const llmConfig = record.llmConfig
        if (llmConfig) {
          const type = llmConfig.type || 'unknown'
          const model = llmConfig.model || 'unknown'
          return `${type} / ${model}`
        }
        return record.llmModel || '未配置'
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'active' ? 'success' : 'default'}>
          {status === 'active' ? '运行中' : '未启动'}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: Agent) => (
        <Space>
          <Button
            type="link"
            icon={<PlayCircleOutlined />}
            onClick={() => {
              setCurrentAgent(record)
              setTestModalVisible(true)
            }}
          >
            测试
          </Button>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个智能体吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              danger
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalVisible(true)}>
          创建智能体
        </Button>
      </div>
      <Card>
        <Table 
          dataSource={agents} 
          columns={columns} 
          rowKey="id" 
          loading={loading}
          locale={{
            emptyText: '暂无数据，点击"创建智能体"添加'
          }}
        />
      </Card>

      {/* 创建智能体模态框 */}
      <Modal
        title="创建智能体"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={700}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreate}
          initialValues={{
            type: 'simple',
            llmType: 'mock',
            temperature: 0.7,
            maxTokens: 2000,
            tools: [],
          }}
        >
          <Form.Item
            label="智能体名称"
            name="name"
            rules={[{ required: true, message: '请输入智能体名称' }]}
          >
            <Input placeholder="例如：金融分析师" />
          </Form.Item>

          <Form.Item
            label="智能体描述"
            name="description"
          >
            <Input placeholder="可选：智能体描述" />
          </Form.Item>

          <Form.Item
            label="智能体类型"
            name="type"
            rules={[{ required: true, message: '请选择类型' }]}
          >
            <Select>
              <Option value="simple">Simple（简单）</Option>
              <Option value="react">ReAct（推理+行动）</Option>
            </Select>
          </Form.Item>

          <Form.Item
            label="模型提供商"
            name="llmType"
            rules={[{ required: true, message: '请选择模型提供商' }]}
          >
            <Select onChange={(value) => setLlmType(value)}>
              <Option value="openai">OpenAI（GPT 系列）</Option>
              <Option value="qwen">千问（阿里云）</Option>
              <Option value="zhipu">智谱 AI（GLM 系列）</Option>
              <Option value="deepseek">DeepSeek</Option>
            </Select>
          </Form.Item>

          <Form.Item
            label="API Key"
            name="apiKey"
            rules={[{ required: true, message: '请输入 API Key' }]}
          >
            <Input.Password placeholder="输入您的 API Key" />
          </Form.Item>

          <Form.Item
            label="模型名称"
            name="model"
            rules={[{ required: true, message: '请选择或输入模型名称' }]}
            extra="可从下拉列表选择，也可手动输入自定义模型名称"
          >
            <AutoComplete
              options={modelOptions[llmType] || []}
              placeholder="选择或输入模型名称"
              filterOption={(inputValue, option) =>
                option!.value.toLowerCase().indexOf(inputValue.toLowerCase()) !== -1 ||
                option!.label.toLowerCase().indexOf(inputValue.toLowerCase()) !== -1
              }
            />
          </Form.Item>

          <Form.Item
            label="温度参数"
            name="temperature"
          >
            <Input type="number" min={0} max={2} step={0.1} placeholder="0.7" />
          </Form.Item>

          <Form.Item
            label="最大 Token 数"
            name="maxTokens"
          >
            <Input type="number" min={100} max={32000} placeholder="2000" />
          </Form.Item>

          <Form.Item
            label="可用工具"
            name="tools"
          >
            <Select mode="multiple" placeholder="选择智能体可使用的工具">
              <Option value="browser_search">浏览器搜索</Option>
              <Option value="web_scraper">网页抓取</Option>
              <Option value="searxng">SearXNG搜索</Option>
              <Option value="wikipedia">Wikipedia搜索</Option>
              <Option value="bing">Bing搜索(需API Key)</Option>
              <Option value="news">新闻搜索(需API Key)</Option>
              <Option value="search">DuckDuckGo搜索</Option>
              <Option value="calculator">计算器</Option>
              <Option value="weather">天气查询(需API Key)</Option>
              <Option value="time">时间查询</Option>
            </Select>
          </Form.Item>

          <Form.Item
            label="提示词模板"
            name="promptTemplate"
          >
            <TextArea 
              rows={4} 
              placeholder="可选：自定义提示词模板，使用 {query} 作为查询占位符" 
            />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                创建
              </Button>
              <Button onClick={() => setModalVisible(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 测试智能体模态框 */}
      <Modal
        title={`测试智能体: ${currentAgent?.name || ''}`}
        open={testModalVisible}
        onCancel={() => {
          setTestModalVisible(false)
          setTestResult('')
          testForm.resetFields()
        }}
        footer={null}
        width={700}
      >
        <Form
          form={testForm}
          layout="vertical"
          onFinish={handleTest}
        >
          <Form.Item
            label="输入查询"
            name="query"
            rules={[{ required: true, message: '请输入查询内容' }]}
          >
            <TextArea 
              rows={3} 
              placeholder="输入您想测试的查询内容" 
            />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit">
              执行测试
            </Button>
          </Form.Item>
        </Form>

        {testResult && (
          <div style={{ 
            marginTop: 16, 
            padding: 16, 
            background: '#f5f5f5', 
            borderRadius: 4,
            whiteSpace: 'pre-wrap',
            fontFamily: 'monospace'
          }}>
            {testResult}
          </div>
        )}
      </Modal>

      {/* 编辑智能体模态框 */}
      <Modal
        title="编辑智能体"
        open={editModalVisible}
        onCancel={() => {
          setEditModalVisible(false)
          editForm.resetFields()
        }}
        footer={null}
        width={600}
      >
        <Form
          form={editForm}
          layout="vertical"
          onFinish={handleEditSubmit}
        >
          <Form.Item
            label="智能体名称"
            name="name"
            rules={[{ required: true, message: '请输入智能体名称' }]}
          >
            <Input placeholder="例如：金融分析师" />
          </Form.Item>

          <Form.Item
            label="智能体描述"
            name="description"
          >
            <Input placeholder="可选：智能体描述" />
          </Form.Item>

          <Form.Item
            label="智能体类型"
            name="type"
            rules={[{ required: true, message: '请选择类型' }]}
          >
            <Select>
              <Option value="simple">Simple（简单）</Option>
              <Option value="react">ReAct（推理+行动）</Option>
            </Select>
          </Form.Item>

          <Form.Item
            label="模型提供商"
            name="llmType"
            rules={[{ required: true, message: '请选择模型提供商' }]}
          >
            <Select>
              <Option value="openai">OpenAI（GPT 系列）</Option>
              <Option value="qwen">千问（阿里云）</Option>
              <Option value="zhipu">智谱 AI（GLM 系列）</Option>
              <Option value="deepseek">DeepSeek</Option>
            </Select>
          </Form.Item>

          <Form.Item
            label="API Key"
            name="apiKey"
            rules={[{ required: true, message: '请输入 API Key' }]}
          >
            <Input.Password placeholder="输入您的 API Key" />
          </Form.Item>

          <Form.Item
            label="模型名称"
            name="model"
            rules={[{ required: true, message: '请输入模型名称' }]}
          >
            <Input placeholder="例如：gpt-3.5-turbo" />
          </Form.Item>

          <Form.Item
            label="温度参数"
            name="temperature"
          >
            <Input type="number" min={0} max={2} step={0.1} placeholder="0.7" />
          </Form.Item>

          <Form.Item
            label="最大 Token 数"
            name="maxTokens"
          >
            <Input type="number" min={100} max={32000} placeholder="2000" />
          </Form.Item>

          <Form.Item
            label="可用工具"
            name="tools"
          >
            <Select mode="multiple" placeholder="选择智能体可使用的工具">
              <Option value="browser_search">浏览器搜索</Option>
              <Option value="web_scraper">网页抓取</Option>
              <Option value="searxng">SearXNG搜索</Option>
              <Option value="wikipedia">Wikipedia搜索</Option>
              <Option value="bing">Bing搜索(需API Key)</Option>
              <Option value="news">新闻搜索(需API Key)</Option>
              <Option value="search">DuckDuckGo搜索</Option>
              <Option value="calculator">计算器</Option>
              <Option value="weather">天气查询(需API Key)</Option>
              <Option value="time">时间查询</Option>
            </Select>
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                保存
              </Button>
              <Button onClick={() => setEditModalVisible(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default AgentManager
