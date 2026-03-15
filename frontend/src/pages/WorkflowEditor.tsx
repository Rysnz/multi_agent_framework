import React, { useState, useEffect } from 'react'
import { Card, Button, message, Typography, List, Modal, Form, Input, Select, Space, Tag, Spin, Divider, Alert, Collapse, Descriptions } from 'antd'
import { SaveOutlined, PlayCircleOutlined, PlusOutlined, EditOutlined, DeleteOutlined, ArrowRightOutlined, CheckCircleOutlined } from '@ant-design/icons'
import { workflowAPI, agentAPI } from '../services/api'

const { Title, Paragraph, Text } = Typography
const { Option } = Select
const { Panel } = Collapse

interface WorkflowNode {
  id: string
  name: string
  type: 'input' | 'agent' | 'tool' | 'output'
  config: Record<string, any>
  position?: { x: number; y: number }
}

interface WorkflowEdge {
  id: string
  source: string
  target: string
}

interface Workflow {
  id: string
  name: string
  description: string
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
  status?: string
}

interface Agent {
  id: string
  name: string
  type: string
}

const WorkflowEditor: React.FC = () => {
  const [workflows, setWorkflows] = useState<Workflow[]>([])
  const [currentWorkflow, setCurrentWorkflow] = useState<Workflow | null>(null)
  const [agents, setAgents] = useState<Agent[]>([])
  const [loading, setLoading] = useState(false)
  const [executing, setExecuting] = useState(false)
  const [logs, setLogs] = useState<string[]>([])
  const [executeResult, setExecuteResult] = useState<any>(null)
  const [createModalVisible, setCreateModalVisible] = useState(false)
  const [nodeModalVisible, setNodeModalVisible] = useState(false)
  const [edgeModalVisible, setEdgeModalVisible] = useState(false)
  const [executeModalVisible, setExecuteModalVisible] = useState(false)
  const [executeInput, setExecuteInput] = useState('')
  const [editingNode, setEditingNode] = useState<WorkflowNode | null>(null)
  const [form] = Form.useForm()
  const [nodeForm] = Form.useForm()
  const [edgeForm] = Form.useForm()

  useEffect(() => {
    loadWorkflows()
    loadAgents()
  }, [])

  const loadWorkflows = async () => {
    setLoading(true)
    try {
      const response = await workflowAPI.list()
      const data = response.data?.workflows || response.data || []
      setWorkflows(Array.isArray(data) ? data : [])
    } catch (error) {
      setWorkflows([])
    } finally {
      setLoading(false)
    }
  }

  const loadAgents = async () => {
    try {
      const response = await agentAPI.list()
      const data = response.data?.agents || response.data || []
      setAgents(Array.isArray(data) ? data : [])
    } catch (error) {
      setAgents([])
    }
  }

  const addLog = (log: string) => {
    setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${log}`])
  }

  const handleCreateWorkflow = async (values: any) => {
    try {
      const newWorkflow = {
        name: values.name,
        description: values.description || '',
        nodes: [
          { id: 'input-1', name: '用户输入', type: 'input', config: {}, position: { x: 100, y: 100 } },
          { id: 'output-1', name: '结果输出', type: 'output', config: {}, position: { x: 500, y: 100 } }
        ],
        edges: []
      }
      
      const response = await workflowAPI.create(newWorkflow)
      message.success('工作流创建成功')
      setCreateModalVisible(false)
      form.resetFields()
      loadWorkflows()
      
      if (response.data?.id || response.data?.workflowId) {
        handleSelectWorkflow({ ...newWorkflow, id: response.data.id || response.data.workflowId } as Workflow)
      }
    } catch (error: any) {
      message.error(`创建失败: ${error.response?.data?.detail || error.message}`)
    }
  }

  const handleSelectWorkflow = (workflow: Workflow) => {
    setCurrentWorkflow(workflow)
    setLogs([])
  }

  const handleAddNode = () => {
    setEditingNode(null)
    nodeForm.resetFields()
    setNodeModalVisible(true)
  }

  const handleEditNode = (node: WorkflowNode) => {
    setEditingNode(node)
    nodeForm.setFieldsValue({
      name: node.name,
      type: node.type,
      agent_id: node.config.agent_id || '',
      tool_name: node.config.tool_name || '',
      tool_input: node.config.input ? JSON.stringify(node.config.input, null, 2) : '',
    })
    setNodeModalVisible(true)
  }

  const handleSaveNode = async (values: any) => {
    if (!currentWorkflow) return

    const config: Record<string, any> = {}
    if (values.type === 'agent' && values.agent_id) {
      config.agent_id = values.agent_id
    }
    if (values.type === 'tool' && values.tool_name) {
      config.tool_name = values.tool_name
      if (values.tool_input) {
        try {
          config.input = JSON.parse(values.tool_input)
        } catch {
          config.input = { query: values.tool_input }
        }
      }
    }

    if (editingNode) {
      const updatedNodes = currentWorkflow.nodes.map(n => 
        n.id === editingNode.id 
          ? { ...n, name: values.name, type: values.type, config }
          : n
      )
      setCurrentWorkflow({ ...currentWorkflow, nodes: updatedNodes })
    } else {
      const newNode: WorkflowNode = {
        id: `node-${Date.now()}`,
        name: values.name,
        type: values.type,
        config
      }
      setCurrentWorkflow({ 
        ...currentWorkflow, 
        nodes: [...currentWorkflow.nodes, newNode]
      })
    }

    setNodeModalVisible(false)
    nodeForm.resetFields()
    message.success(editingNode ? '节点已更新' : '节点已添加')
  }

  const handleDeleteNode = (nodeId: string) => {
    if (!currentWorkflow) return
    
    const updatedNodes = currentWorkflow.nodes.filter(n => n.id !== nodeId)
    const updatedEdges = currentWorkflow.edges.filter(
      e => e.source !== nodeId && e.target !== nodeId
    )
    setCurrentWorkflow({ 
      ...currentWorkflow, 
      nodes: updatedNodes,
      edges: updatedEdges
    })
    message.success('节点已删除')
  }

  const handleAddEdge = () => {
    if (!currentWorkflow || currentWorkflow.nodes.length < 2) {
      message.warning('需要至少2个节点才能创建连接')
      return
    }
    edgeForm.resetFields()
    setEdgeModalVisible(true)
  }

  const handleSaveEdge = (values: any) => {
    if (!currentWorkflow) return

    const existsEdge = currentWorkflow.edges.find(
      e => e.source === values.source && e.target === values.target
    )
    if (existsEdge) {
      message.warning('该连接已存在')
      return
    }

    const newEdge: WorkflowEdge = {
      id: `edge-${Date.now()}`,
      source: values.source,
      target: values.target
    }
    setCurrentWorkflow({ 
      ...currentWorkflow, 
      edges: [...currentWorkflow.edges, newEdge]
    })
    setEdgeModalVisible(false)
    edgeForm.resetFields()
    message.success('连接已添加')
  }

  const handleDeleteEdge = (edgeId: string) => {
    if (!currentWorkflow) return
    setCurrentWorkflow({ 
      ...currentWorkflow, 
      edges: currentWorkflow.edges.filter(e => e.id !== edgeId)
    })
    message.success('连接已删除')
  }

  const handleSaveWorkflow = async () => {
    if (!currentWorkflow) {
      message.warning('请先选择或创建工作流')
      return
    }

    try {
      if (currentWorkflow.id) {
        await workflowAPI.update(currentWorkflow.id, currentWorkflow)
      } else {
        const response = await workflowAPI.create(currentWorkflow)
        if (response.data?.id) {
          setCurrentWorkflow({ ...currentWorkflow, id: response.data.id })
        }
      }
      message.success('工作流保存成功')
      loadWorkflows()
    } catch (error) {
      message.error('保存失败')
    }
  }

  const handleExecute = async () => {
    if (!currentWorkflow) {
      message.warning('请先选择或创建工作流')
      return
    }

    const inputNode = currentWorkflow.nodes.find(n => n.type === 'input')
    if (inputNode) {
      setExecuteInput('')
      setExecuteModalVisible(true)
    } else {
      doExecute('执行工作流')
    }
  }

  const doExecute = async (inputQuery: string) => {
    setExecuting(true)
    setLogs([])
    setExecuteResult(null)
    setExecuteModalVisible(false)

    try {
      addLog('开始执行工作流...')
      addLog(`工作流名称: ${currentWorkflow?.name}`)
      addLog(`节点数量: ${currentWorkflow?.nodes.length}`)
      addLog(`连接内容: ${inputQuery}`)

      const response = await workflowAPI.run(currentWorkflow?.id || '', inputQuery)
      
      if (response.data) {
        addLog('工作流执行完成！')
        setExecuteResult(response.data)
        
        const result = response.data.result || response.data
        if (result) {
          Object.entries(result).forEach(([nodeId, nodeResult]) => {
            if (nodeResult && typeof nodeResult === 'object') {
              if (nodeResult.output) {
                addLog(`节点 ${nodeId} 输出: ${typeof nodeResult.output === 'string' ? nodeResult.output.substring(0, 200) : JSON.stringify(nodeResult.output).substring(0, 200)}`)
              }
            }
          })
        }
        
        message.success('工作流执行完成')
      }
    } catch (error: any) {
      addLog(`执行失败: ${error.response?.data?.detail || error.message}`)
      message.error('工作流执行失败')
    } finally {
      setExecuting(false)
    }
  }

  const handleDeleteWorkflow = async (id: string) => {
    try {
      await workflowAPI.delete(id)
      message.success('工作流已删除')
      if (currentWorkflow?.id === id) {
        setCurrentWorkflow(null)
      }
      loadWorkflows()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const getNodeTypeColor = (type: string) => {
    switch (type) {
      case 'input': return 'green'
      case 'agent': return 'blue'
      case 'tool': return 'purple'
      case 'output': return 'orange'
      default: return 'default'
    }
  }

  const getNodeById = (nodeId: string) => {
    return currentWorkflow?.nodes.find(n => n.id === nodeId)
  }

  return (
    <div>
      <Alert
        message="工作流使用说明"
        description={
          <div>
            <Paragraph>1. 创建工作流后，添加节点（智能体、工具等）</Paragraph>
            <Paragraph>2. 创建节点之间的连接，定义数据流向</Paragraph>
            <Paragraph>3. 保存工作流后点击执行</Paragraph>
            <Paragraph>4. 数据将按照连接顺序依次流经各节点</Paragraph>
          </div>
        }
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
      />

      <div style={{ marginBottom: 16, display: 'flex', gap: 8 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateModalVisible(true)}>
          新建工作流
        </Button>
        <Button type="primary" icon={<PlayCircleOutlined />} onClick={handleExecute} loading={executing} disabled={!currentWorkflow}>
          {executing ? '执行中...' : '执行工作流'}
        </Button>
        <Button type="default" icon={<SaveOutlined />} onClick={handleSaveWorkflow} disabled={!currentWorkflow}>
          保存工作流
        </Button>
      </div>

      <div style={{ display: 'flex', gap: 16 }}>
        <Card style={{ width: 300 }} title="工作流列表">
          <Spin spinning={loading}>
            <List
              dataSource={workflows}
              renderItem={(workflow) => (
                <List.Item
                  actions={[
                    <DeleteOutlined key="delete" onClick={() => handleDeleteWorkflow(workflow.id)} style={{ color: 'red' }} />
                  ]}
                  onClick={() => handleSelectWorkflow(workflow)}
                  style={{ 
                    cursor: 'pointer',
                    background: currentWorkflow?.id === workflow.id ? '#e6f7ff' : 'transparent',
                    padding: '8px 12px',
                    borderRadius: 4
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 'bold' }}>{workflow.name}</div>
                    <div style={{ fontSize: 12, color: '#666' }}>
                      {workflow.nodes?.length || 0} 节点 / {workflow.edges?.length || 0} 连接
                    </div>
                  </div>
                </List.Item>
              )}
              locale={{ emptyText: '暂无工作流，请创建新工作流' }}
            />
          </Spin>
        </Card>

        <div style={{ flex: 1 }}>
          <Card style={{ marginBottom: 16 }} title="工作流信息" extra={
            currentWorkflow && (
              <Space>
                <Button size="small" icon={<PlusOutlined />} onClick={handleAddNode}>添加节点</Button>
                <Button size="small" icon={<ArrowRightOutlined />} onClick={handleAddEdge}>添加连接</Button>
              </Space>
            )
          }>
            {currentWorkflow ? (
              <div>
                <Paragraph><strong>名称:</strong> {currentWorkflow.name}</Paragraph>
                <Paragraph><strong>描述:</strong> {currentWorkflow.description || '无描述'}</Paragraph>
                <Paragraph><strong>状态:</strong> <Tag color={currentWorkflow.status === 'ready' ? 'green' : 'default'}>{currentWorkflow.status || '草稿'}</Tag></Paragraph>
              </div>
            ) : (
              <Paragraph type="secondary">请选择或创建工作流</Paragraph>
            )}
          </Card>

          <Card style={{ marginBottom: 16 }} title="节点列表">
            {currentWorkflow?.nodes ? (
              <List
                dataSource={currentWorkflow.nodes}
                renderItem={(node, index) => (
                  <List.Item
                    actions={[
                      <EditOutlined key="edit" onClick={() => handleEditNode(node)} />,
                      <DeleteOutlined key="delete" onClick={() => handleDeleteNode(node.id)} style={{ color: 'red' }} />
                    ]}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 'bold' }}>{index + 1}. {node.name}</span>
                      <Tag color={getNodeTypeColor(node.type)}>{node.type}</Tag>
                      {node.config.agent_id && <Text type="secondary">(智能体: {agents.find(a => a.id === node.config.agent_id)?.name || node.config.agent_id})</Text>}
                      {node.config.tool_name && <Text type="secondary">(工具: {node.config.tool_name})</Text>}
                    </div>
                  </List.Item>
                )}
              />
            ) : (
              <Paragraph type="secondary">暂无节点</Paragraph>
            )}
          </Card>

          <Card style={{ marginBottom: 16 }} title="节点连接">
            {currentWorkflow?.edges && currentWorkflow.edges.length > 0 ? (
              <List
                dataSource={currentWorkflow.edges}
                renderItem={(edge) => {
                  const sourceNode = getNodeById(edge.source)
                  const targetNode = getNodeById(edge.target)
                  return (
                    <List.Item
                      actions={[
                        <DeleteOutlined key="delete" onClick={() => handleDeleteEdge(edge.id)} style={{ color: 'red' }} />
                      ]}
                    >
                      <Text>
                        {sourceNode?.name || edge.source} <ArrowRightOutlined /> {targetNode?.name || edge.target}
                      </Text>
                    </List.Item>
                  )
                }}
              />
            ) : (
              <Paragraph type="secondary">暂无连接，请添加节点连接以定义数据流向</Paragraph>
            )}
          </Card>

          {/* 执行结果区域 */}
          {executeResult && (
            <Card 
              title={
                <Space>
                  <CheckCircleOutlined style={{ color: '#52c41a' }} />
                  <span>执行结果</span>
                </Space>
              }
              style={{ marginBottom: 16 }}
            >
              {/* 最终答案 */}
              {(() => {
                const result = executeResult.result || executeResult
                
                // 查找智能体节点的输出
                let finalAnswer = null
                for (const [nodeId, nodeResult] of Object.entries(result)) {
                  if (nodeResult && typeof nodeResult === 'object') {
                    const node = currentWorkflow?.nodes.find(n => n.id === nodeId)
                    // 只查找智能体节点的输出
                    if (node?.type === 'agent' && nodeResult.output) {
                      // 检查是否是有效的最终答案（不是 Action 开头）
                      const output = typeof nodeResult.output === 'string' 
                        ? nodeResult.output 
                        : JSON.stringify(nodeResult.output)
                      if (!output.startsWith('Action:') && !output.startsWith('行动:')) {
                        finalAnswer = output
                        break
                      }
                    }
                  }
                }
                
                if (finalAnswer) {
                  return (
                    <div style={{ marginBottom: 16 }}>
                      <Title level={5}>最终答案</Title>
                      <div 
                        style={{ 
                          padding: 16, 
                          background: '#f6ffed', 
                          border: '1px solid #b7eb8f',
                          borderRadius: 8,
                          fontSize: 15,
                          lineHeight: 1.8,
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word'
                        }}
                      >
                        {finalAnswer}
                      </div>
                    </div>
                  )
                }
                
                // 如果没有找到最终答案，显示提示
                return (
                  <Alert
                    message="智能体未给出最终答案"
                    description="智能体达到了最大迭代次数，但未能完成任务。请查看思考过程了解详情。"
                    type="warning"
                    showIcon
                    style={{ marginBottom: 16 }}
                  />
                )
              })()}

              {/* 各节点结果 */}
              <Collapse 
                defaultActiveKey={[]}
                items={[
                  {
                    key: 'nodes',
                    label: '各节点执行结果',
                    children: (
                      <div>
                        {Object.entries(executeResult.result || executeResult).map(([nodeId, nodeResult]: [string, any]) => {
                          const node = currentWorkflow?.nodes.find(n => n.id === nodeId)
                          if (!nodeResult || typeof nodeResult !== 'object') return null
                          
                          return (
                            <Card 
                              key={nodeId} 
                              size="small" 
                              title={
                                <Space>
                                  <Tag color={getNodeTypeColor(node?.type || '')}>{node?.name || nodeId}</Tag>
                                  <Text type="secondary">{node?.type}</Text>
                                </Space>
                              }
                              style={{ marginBottom: 8 }}
                            >
                              {nodeResult.output && (
                                <div>
                                  <Text strong>输出：</Text>
                                  <div style={{ 
                                    padding: 8, 
                                    background: '#fafafa', 
                                    borderRadius: 4,
                                    marginTop: 4,
                                    whiteSpace: 'pre-wrap',
                                    wordBreak: 'break-word'
                                  }}>
                                    {typeof nodeResult.output === 'string' 
                                      ? nodeResult.output 
                                      : JSON.stringify(nodeResult.output, null, 2)}
                                  </div>
                                </div>
                              )}
                              {nodeResult.thought_process && (
                                <Collapse 
                                  size="small"
                                  items={[{
                                    key: 'thought',
                                    label: `思考过程 (${nodeResult.iterations || 0} 次迭代)`,
                                    children: (
                                      <div style={{ maxHeight: 300, overflow: 'auto' }}>
                                        {nodeResult.thought_process.map((step: any, idx: number) => (
                                          <div key={idx} style={{ marginBottom: 8, padding: 8, background: '#f5f5f5', borderRadius: 4 }}>
                                            <Text type="secondary">迭代 {step.iteration}:</Text>
                                            {step.thought && <div><Text>思考: {step.thought}</Text></div>}
                                            {step.action && <div><Text type="warning">行动: {step.action}</Text></div>}
                                            {step.observation && <div><Text type="success">观察: {step.observation.substring(0, 300)}...</Text></div>}
                                            {step.error && <div><Text type="danger">错误: {step.error}</Text></div>}
                                          </div>
                                        ))}
                                      </div>
                                    )
                                  }]}
                                />
                              )}
                            </Card>
                          )
                        })}
                      </div>
                    )
                  }
                ]}
              />
            </Card>
          )}

          <Card title="执行日志">
            <div 
              style={{ 
                padding: 12, 
                background: '#001529', 
                color: '#0f0',
                fontFamily: 'Consolas, Monaco, monospace',
                fontSize: 13,
                lineHeight: 1.6,
                maxHeight: 200,
                overflow: 'auto',
                borderRadius: 4
              }}
            >
              {logs.length > 0 ? (
                logs.map((log, index) => <div key={index}>{log}</div>)
              ) : (
                <div style={{ color: '#666' }}>等待执行...</div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* 创建工作流模态框 */}
      <Modal title="创建工作流" open={createModalVisible} onCancel={() => setCreateModalVisible(false)} footer={null}>
        <Form form={form} layout="vertical" onFinish={handleCreateWorkflow}>
          <Form.Item label="工作流名称" name="name" rules={[{ required: true, message: '请输入工作流名称' }]}>
            <Input placeholder="例如：数据分析流程" />
          </Form.Item>
          <Form.Item label="描述" name="description">
            <Input.TextArea rows={3} placeholder="工作流描述（可选）" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">创建</Button>
              <Button onClick={() => setCreateModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 添加/编辑节点模态框 */}
      <Modal title={editingNode ? '编辑节点' : '添加节点'} open={nodeModalVisible} onCancel={() => setNodeModalVisible(false)} footer={null} width={600}>
        <Form form={nodeForm} layout="vertical" onFinish={handleSaveNode}>
          <Form.Item label="节点名称" name="name" rules={[{ required: true, message: '请输入节点名称' }]}>
            <Input placeholder="例如：数据分析" />
          </Form.Item>
          <Form.Item label="节点类型" name="type" rules={[{ required: true, message: '请选择节点类型' }]}>
            <Select>
              <Option value="input">输入节点</Option>
              <Option value="agent">智能体节点</Option>
              <Option value="tool">工具节点</Option>
              <Option value="output">输出节点</Option>
            </Select>
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(prev, curr) => prev.type !== curr.type}>
            {({ getFieldValue }) => {
              const type = getFieldValue('type')
              if (type === 'agent') {
                return (
                  <Form.Item label="选择智能体" name="agent_id" rules={[{ required: true, message: '请选择智能体' }]}>
                    <Select placeholder="选择要使用的智能体">
                      {agents.map(a => <Option key={a.id} value={a.id}>{a.name}</Option>)}
                    </Select>
                  </Form.Item>
                )
              }
              if (type === 'tool') {
                return (
                  <>
                    <Form.Item label="选择工具" name="tool_name" rules={[{ required: true, message: '请选择工具' }]}>
                      <Select placeholder="选择要使用的工具">
                        <Option value="browser_search">浏览器搜索(推荐)</Option>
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
                    <Form.Item label="工具输入参数（JSON格式）" name="tool_input" extra='例如：{"query": "今天天气"} 或留空使用上游节点输出'>
                      <Input.TextArea rows={3} placeholder='{"query": "搜索内容"}' />
                    </Form.Item>
                  </>
                )
              }
              return null
            }}
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">{editingNode ? '保存' : '添加'}</Button>
              <Button onClick={() => setNodeModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 添加连接模态框 */}
      <Modal title="添加节点连接" open={edgeModalVisible} onCancel={() => setEdgeModalVisible(false)} footer={null}>
        <Form form={edgeForm} layout="vertical" onFinish={handleSaveEdge}>
          <Form.Item label="源节点（数据来源）" name="source" rules={[{ required: true, message: '请选择源节点' }]}>
            <Select placeholder="选择源节点">
              {currentWorkflow?.nodes.map(n => <Option key={n.id} value={n.id}>{n.name} ({n.type})</Option>)}
            </Select>
          </Form.Item>
          <Form.Item label="目标节点（数据去向）" name="target" rules={[{ required: true, message: '请选择目标节点' }]}>
            <Select placeholder="选择目标节点">
              {currentWorkflow?.nodes.map(n => <Option key={n.id} value={n.id}>{n.name} ({n.type})</Option>)}
            </Select>
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">添加连接</Button>
              <Button onClick={() => setEdgeModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 执行工作流输入模态框 */}
      <Modal 
        title="执行工作流" 
        open={executeModalVisible} 
        onCancel={() => setExecuteModalVisible(false)} 
        footer={null}
      >
        <Paragraph>请输入工作流的初始查询内容：</Paragraph>
        <Input.TextArea 
          rows={4} 
          value={executeInput}
          onChange={(e) => setExecuteInput(e.target.value)}
          placeholder="例如：查询西安今天的天气怎么样"
        />
        <div style={{ marginTop: 16, textAlign: 'right' }}>
          <Space>
            <Button onClick={() => setExecuteModalVisible(false)}>取消</Button>
            <Button type="primary" onClick={() => doExecute(executeInput || '执行工作流')} loading={executing}>
              开始执行
            </Button>
          </Space>
        </div>
      </Modal>
    </div>
  )
}

export default WorkflowEditor
