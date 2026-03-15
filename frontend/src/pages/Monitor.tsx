import React, { useState, useEffect } from 'react'
import { Card, Table, Tag, Typography, Button, Spin, Empty, Descriptions, Modal, Statistic, Row, Col } from 'antd'
import { ReloadOutlined, EyeOutlined, CheckCircleOutlined, CloseCircleOutlined, ClockCircleOutlined } from '@ant-design/icons'
import { workflowAPI } from '../services/api'

const { Title, Text } = Typography

interface Execution {
  id: string
  workflow_id?: string
  workflow_name?: string
  agent_id?: string
  agent_name?: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  input: Record<string, any>
  output?: Record<string, any>
  metrics?: Record<string, any>
  created_at: string
}

const Monitor: React.FC = () => {
  const [executions, setExecutions] = useState<Execution[]>([])
  const [loading, setLoading] = useState(false)
  const [detailVisible, setDetailVisible] = useState(false)
  const [currentExecution, setCurrentExecution] = useState<Execution | null>(null)
  const [stats, setStats] = useState({ total: 0, completed: 0, running: 0, failed: 0 })

  useEffect(() => {
    loadExecutions()
    const interval = setInterval(loadExecutions, 5000)
    return () => clearInterval(interval)
  }, [])

  const loadExecutions = async () => {
    setLoading(true)
    try {
      const response = await workflowAPI.getExecutions()
      const data = response.data?.executions || response.data || []
      const executionList = Array.isArray(data) ? data : []
      setExecutions(executionList)
      setStats({
        total: executionList.length,
        completed: executionList.filter((e: Execution) => e.status === 'completed').length,
        running: executionList.filter((e: Execution) => e.status === 'running').length,
        failed: executionList.filter((e: Execution) => e.status === 'failed').length
      })
    } catch (error) {
      setExecutions([])
    } finally {
      setLoading(false)
    }
  }

  const getStatusTag = (status: string) => {
    switch (status) {
      case 'completed': return <Tag icon={<CheckCircleOutlined />} color="success">已完成</Tag>
      case 'running': return <Tag icon={<ClockCircleOutlined />} color="processing">进行中</Tag>
      case 'failed': return <Tag icon={<CloseCircleOutlined />} color="error">失败</Tag>
      default: return <Tag icon={<ClockCircleOutlined />} color="default">等待中</Tag>
    }
  }

  const formatTime = (time: string) => {
    if (!time) return '-'
    try { return new Date(time).toLocaleString('zh-CN') } catch { return time }
  }

  const columns = [
    { title: '执行 ID', dataIndex: 'id', key: 'id', width: 280, render: (id: string) => <Text code copyable={{ text: id }}>{id.substring(0, 8)}...</Text> },
    { title: '类型', key: 'type', render: (_: any, record: Execution) => record.workflow_id ? '工作流' : '智能体' },
    { title: '名称', key: 'name', render: (_: any, record: Execution) => record.workflow_name || record.agent_name || '-' },
    { title: '状态', dataIndex: 'status', key: 'status', render: (status: string) => getStatusTag(status) },
    { title: '创建时间', dataIndex: 'created_at', key: 'created_at', render: (time: string) => formatTime(time) },
    { title: '操作', key: 'action', render: (_: any, record: Execution) => <Button type="link" icon={<EyeOutlined />} onClick={() => { setCurrentExecution(record); setDetailVisible(true) }}>详情</Button> }
  ]

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title level={4} style={{ margin: 0 }}>实时监控</Title>
        <Button icon={<ReloadOutlined />} onClick={loadExecutions} loading={loading}>刷新</Button>
      </div>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}><Card><Statistic title="总执行数" value={stats.total} /></Card></Col>
        <Col span={6}><Card><Statistic title="已完成" value={stats.completed} valueStyle={{ color: '#3f8600' }} /></Card></Col>
        <Col span={6}><Card><Statistic title="进行中" value={stats.running} valueStyle={{ color: '#1890ff' }} /></Card></Col>
        <Col span={6}><Card><Statistic title="失败" value={stats.failed} valueStyle={{ color: '#cf1322' }} /></Card></Col>
      </Row>

      <Card title="执行记录">
        <Spin spinning={loading}>
          {executions.length > 0 ? (
            <Table dataSource={executions} columns={columns} rowKey="id" pagination={{ pageSize: 10 }} />
          ) : (
            <Empty description="暂无执行记录" />
          )}
        </Spin>
      </Card>

      <Modal title="执行详情" open={detailVisible} onCancel={() => setDetailVisible(false)} footer={null} width={700}>
        {currentExecution && (
          <div>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="执行 ID" span={2}><Text code>{currentExecution.id}</Text></Descriptions.Item>
              <Descriptions.Item label="状态">{getStatusTag(currentExecution.status)}</Descriptions.Item>
              <Descriptions.Item label="创建时间">{formatTime(currentExecution.created_at)}</Descriptions.Item>
              {currentExecution.workflow_name && <Descriptions.Item label="工作流" span={2}>{currentExecution.workflow_name}</Descriptions.Item>}
              {currentExecution.agent_name && <Descriptions.Item label="智能体" span={2}>{currentExecution.agent_name}</Descriptions.Item>}
            </Descriptions>
            {currentExecution.input && (
              <Card size="small" title="输入" style={{ marginTop: 16 }}>
                <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{JSON.stringify(currentExecution.input, null, 2)}</pre>
              </Card>
            )}
            {currentExecution.output && (
              <Card size="small" title="输出" style={{ marginTop: 16 }}>
                <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{JSON.stringify(currentExecution.output, null, 2)}</pre>
              </Card>
            )}
            {currentExecution.metrics && (
              <Card size="small" title="指标" style={{ marginTop: 16 }}>
                <Descriptions size="small" column={2}>
                  {currentExecution.metrics.tokens_used && <Descriptions.Item label="Token 使用">{currentExecution.metrics.tokens_used}</Descriptions.Item>}
                  {currentExecution.metrics.iterations && <Descriptions.Item label="迭代次数">{currentExecution.metrics.iterations}</Descriptions.Item>}
                </Descriptions>
              </Card>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

export default Monitor
