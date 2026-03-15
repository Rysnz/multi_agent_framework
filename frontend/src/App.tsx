import React from 'react'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import { Layout, Menu } from 'antd'
import {
  RobotOutlined,
  ApartmentOutlined,
  MonitorOutlined,
  SettingOutlined,
} from '@ant-design/icons'
import AgentManager from './pages/AgentManager'
import WorkflowEditor from './pages/WorkflowEditor'
import Monitor from './pages/Monitor'
import Settings from './pages/Settings'
import './App.css'

const { Header, Sider, Content } = Layout

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Layout style={{ minHeight: '100vh' }}>
        <Sider width={200} className="site-layout-background">
          <div className="logo">
            <RobotOutlined style={{ fontSize: '32px', color: '#1890ff' }} />
          </div>
          <Menu
            theme="dark"
            mode="inline"
            defaultSelectedKeys={['agents']}
            items={[
              {
                key: 'agents',
                icon: <RobotOutlined />,
                label: <Link to="/agents">智能体管理</Link>,
              },
              {
                key: 'workflows',
                icon: <ApartmentOutlined />,
                label: <Link to="/workflows">工作流编排</Link>,
              },
              {
                key: 'monitor',
                icon: <MonitorOutlined />,
                label: <Link to="/monitor">实时监控</Link>,
              },
              {
                key: 'settings',
                icon: <SettingOutlined />,
                label: <Link to="/settings">系统设置</Link>,
              },
            ]}
          />
        </Sider>
        <Layout className="site-layout">
          <Header className="site-layout-background" style={{ padding: 0 }} />
          <Content style={{ margin: '16px' }}>
            <Routes>
              <Route path="/" element={<AgentManager />} />
              <Route path="/agents" element={<AgentManager />} />
              <Route path="/workflows" element={<WorkflowEditor />} />
              <Route path="/monitor" element={<Monitor />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </Content>
        </Layout>
      </Layout>
    </BrowserRouter>
  )
}

export default App
