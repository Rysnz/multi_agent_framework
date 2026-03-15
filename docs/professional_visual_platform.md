# 专业级可视化工作流平台设计方案

## 一、技术架构

### 1.1 整体架构

```
┌─────────────────────────────────────────────────────────────────┐
│                        可视化工作流平台                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              前端层 (React + TypeScript)                  │  │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐         │  │
│  │  │ 工作流编辑器 │ │ 配置管理器  │ │ 实时监控器  │         │  │
│  │  │ React Flow  │ │ Monaco Ed.  │ │ WebSocket   │         │  │
│  │  └─────────────┘ └─────────────┘ └─────────────┘         │  │
│  └───────────────────────────────────────────────────────────┘  │
│                           ↕ HTTP + WebSocket                    │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              后端层 (FastAPI + Python)                    │  │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐         │  │
│  │  │ Agent API   │ │ Workflow API│ │ Monitor API │         │  │
│  │  └─────────────┘ └─────────────┘ └─────────────┘         │  │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐         │  │
│  │  │AgentManager │ │ToolManager  │ │ LLMManager  │         │  │
│  │  └─────────────┘ └─────────────┘ └─────────────┘         │  │
│  └───────────────────────────────────────────────────────────┘  │
│                           ↕ 配置 + 数据                          │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              数据层 (SQLite + 文件系统)                    │  │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐         │  │
│  │  │ Workflow DB │ │ Config YAML │ │ Log Files   │         │  │
│  │  └─────────────┘ └─────────────┘ └─────────────┘         │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 1.2 技术栈选择

#### 前端技术栈
- **框架**: React 18 + TypeScript
- **工作流编辑**: React Flow (拖拽式可视化)
- **代码编辑**: Monaco Editor (VS Code 同款)
- **UI 组件**: Ant Design 5.x
- **状态管理**: Zustand (轻量级)
- **HTTP 客户端**: Axios
- **实时通信**: WebSocket (原生)
- **构建工具**: Vite

#### 后端技术栈
- **框架**: FastAPI (Python)
- **实时通信**: WebSocket
- **数据库**: SQLite (开发) / PostgreSQL (生产)
- **ORM**: SQLAlchemy
- **任务队列**: Celery (可选)
- **监控**: OpenTelemetry

---

## 二、核心功能模块

### 2.1 工作流编辑器

#### 功能特性
```typescript
interface WorkflowEditor {
  // 节点管理
  nodes: Node[];  // 智能体、工具、条件、循环等节点
  edges: Edge[];  // 节点连接
  
  // 拖拽操作
  onNodeDragStart: (event: DragEvent, node: Node) => void;
  onNodeDragStop: (event: DragEvent, node: Node) => void;
  onConnect: (connection: Connection) => void;
  
  // 配置面板
  selectedNode: Node | null;
  onNodeConfigChange: (nodeId: string, config: NodeConfig) => void;
  
  // 工作流管理
  onSave: (workflow: Workflow) => void;
  onLoad: (workflowId: string) => void;
  onExecute: (workflowId: string, input: any) => void;
}
```

#### 节点类型
```typescript
enum NodeType {
  AGENT = 'agent',           // 智能体节点
  TOOL = 'tool',             // 工具节点
  CONDITION = 'condition',   // 条件分支节点
  LOOP = 'loop',             // 循环节点
  INPUT = 'input',           // 输入节点
  OUTPUT = 'output',         // 输出节点
}

interface Node {
  id: string;
  type: NodeType;
  position: { x: number; y: number };
  data: {
    name: string;
    config: Record<string, any>;
    inputs: Port[];
    outputs: Port[];
  };
}
```

#### 界面布局
```
┌────────────────────────────────────────────────────────────┐
│  工作流编辑器 - my_workflow.yaml                            │
├──────────┬─────────────────────────────────┬───────────────┤
│          │                                 │               │
│ 组件面板  │      可视化画布区域              │  配置面板     │
│          │                                 │               │
│ 智能体    │   [Input] → [Agent] → [Tool]    │  节点属性     │
│  Agent   │      ↓          ↓       ↓       │  - 名称       │
│          │   [Tool] → [Agent] → [Output]    │  - 类型       │
│ 工具      │                                 │  - 配置       │
│  Search  │                                 │  输入参数     │
│  Calc    │                                 │  输出参数     │
│          │                                 │               │
│ 控制流    │                                 │  执行日志     │
│  If/Else │                                 │               │
│  Loop    │                                 │               │
├──────────┴─────────────────────────────────┴───────────────┤
│  [保存] [另存为] [运行] [导出] [导入]    状态: 已保存        │
└────────────────────────────────────────────────────────────┘
```

### 2.2 Agent 管理器

#### 功能特性
```typescript
interface AgentManager {
  // Agent 列表
  agents: Agent[];
  
  // Agent 创建
  createAgent: (config: AgentConfig) => Promise<Agent>;
  
  // Agent 配置
  updateAgent: (agentId: string, config: AgentConfig) => Promise<void>;
  deleteAgent: (agentId: string) => Promise<void>;
  
  // Agent 测试
  testAgent: (agentId: string, input: any) => Promise<AgentOutput>;
  
  // Agent 导入导出
  exportAgent: (agentId: string) => Promise<YAML>;
  importAgent: (yaml: YAML) => Promise<Agent>;
}

interface AgentConfig {
  name: string;
  type: 'simple' | 'react' | 'rag';
  llm: {
    type: 'openai' | 'mock';
    model: string;
    temperature: number;
  };
  tools: string[];
  promptTemplate: string;
  memory: {
    type: 'simple' | 'conversation' | 'shared';
    maxSize: number;
  };
}
```

#### 界面设计
```
┌────────────────────────────────────────────────────────────┐
│  智能体管理                                                 │
├────────────────────────────────────────────────────────────┤
│  [新建智能体] [导入配置]                    搜索: [____]    │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  ┌─────────────────┐  ┌─────────────────┐                │
│  │ 金融分析师       │  │ 代码助手         │                │
│  │ Type: ReAct     │  │ Type: Simple    │                │
│  │ LLM: GPT-4      │  │ LLM: GPT-3.5    │                │
│  │ Tools: 3        │  │ Tools: 2        │                │
│  │ [配置] [测试]    │  │ [配置] [测试]    │                │
│  └─────────────────┘  └─────────────────┘                │
│                                                            │
│  ┌─────────────────┐  ┌─────────────────┐                │
│  │ 研究助手         │  │ 客服机器人       │                │
│  │ Type: RAG       │  │ Type: ReAct     │                │
│  │ LLM: GPT-3.5    │  │ LLM: GPT-3.5    │                │
│  │ Tools: 5        │  │ Tools: 4        │                │
│  │ [配置] [测试]    │  │ [配置] [测试]    │                │
│  └─────────────────┘  └─────────────────┘                │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

### 2.3 实时监控面板

#### 功能特性
```typescript
interface MonitorPanel {
  // 工作流执行状态
  executionStatus: 'idle' | 'running' | 'completed' | 'failed';
  currentNode: string | null;
  progress: number;
  
  // 实时日志
  logs: LogEntry[];
  
  // 性能指标
  metrics: {
    totalTokens: number;
    totalCost: number;
    executionTime: number;
    nodeExecutions: Record<string, NodeMetrics>;
  };
  
  // WebSocket 实时更新
  subscribe: (workflowId: string) => void;
  unsubscribe: () => void;
}

interface LogEntry {
  timestamp: string;
  level: 'info' | 'warning' | 'error' | 'debug';
  nodeId: string;
  message: string;
  data?: any;
}
```

#### 界面设计
```
┌────────────────────────────────────────────────────────────┐
│  实时监控 - my_workflow                                     │
├────────────────────────────────────────────────────────────┤
│  状态: 运行中 ●              进度: 3/5 节点                  │
│  当前节点: analysis_agent    耗时: 12.5s                    │
├────────────────────────────────────────────────────────────┤
│  执行日志                                                   │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ [10:23:15] INFO  Input node completed                │  │
│  │ [10:23:18] INFO  Search tool executed (3 results)    │  │
│  │ [10:23:25] INFO  Agent 'analyst' processing...       │  │
│  │ [10:23:30] DEBUG Token usage: 1,245 tokens           │  │
│  │ [10:23:35] INFO  Agent 'analyst' completed           │  │
│  └──────────────────────────────────────────────────────┘  │
├────────────────────────────────────────────────────────────┤
│  性能指标                                                   │
│  Token 使用: 2,456  |  成本: $0.05  |  运行时间: 15.2s     │
└────────────────────────────────────────────────────────────┘
```

### 2.4 配置编辑器

#### YAML 配置编辑器
```typescript
interface ConfigEditor {
  // Monaco Editor 配置
  language: 'yaml';
  theme: 'vs-dark';
  
  // 自动补全
  autoComplete: {
    triggers: ['.', ':'];
    suggestions: ConfigSuggestion[];
  };
  
  // 配置验证
  validate: (yaml: string) => Promise<ValidationResult>;
  
  // 格式化
  format: (yaml: string) => string;
}
```

---

## 三、API 设计

### 3.1 RESTful API

#### Agent API
```python
# 创建智能体
POST /api/agents
Body: {
  "name": "financial_analyst",
  "type": "react",
  "llm": {"name": "gpt-4", "temperature": 0.7},
  "tools": ["search", "calculator"],
  "prompt_template": "..."
}

# 获取智能体
GET /api/agents/{agent_id}

# 更新智能体
PUT /api/agents/{agent_id}

# 删除智能体
DELETE /api/agents/{agent_id}

# 测试智能体
POST /api/agents/{agent_id}/test
Body: {"input": "分析巴菲特减持比亚迪的原因"}

# 列出所有智能体
GET /api/agents
```

#### Workflow API
```python
# 创建工作流
POST /api/workflows
Body: {
  "name": "financial_analysis",
  "nodes": [...],
  "edges": [...]
}

# 获取工作流
GET /api/workflows/{workflow_id}

# 执行工作流
POST /api/workflows/{workflow_id}/execute
Body: {"input": "..."}

# 获取执行状态
GET /api/workflows/{workflow_id}/status
```

### 3.2 WebSocket API

```python
# 实时监控
WebSocket /ws/workflow/{workflow_id}

# 消息格式
{
  "type": "log" | "status" | "metrics",
  "timestamp": "2024-01-20T10:23:15Z",
  "data": {
    "node_id": "agent_1",
    "status": "running",
    "message": "Processing...",
    "metrics": {...}
  }
}
```

---

## 四、数据库设计

### 4.1 Schema

```sql
-- 智能体表
CREATE TABLE agents (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    config JSON NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 工作流表
CREATE TABLE workflows (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    nodes JSON NOT NULL,
    edges JSON NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 执行记录表
CREATE TABLE executions (
    id TEXT PRIMARY KEY,
    workflow_id TEXT NOT NULL,
    status TEXT NOT NULL,
    input JSON,
    output JSON,
    metrics JSON,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    FOREIGN KEY (workflow_id) REFERENCES workflows(id)
);

-- 日志表
CREATE TABLE logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    execution_id TEXT NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    level TEXT NOT NULL,
    node_id TEXT,
    message TEXT,
    data JSON,
    FOREIGN KEY (execution_id) REFERENCES executions(id)
);
```

---

## 五、前端项目结构

```
frontend/
├── src/
│   ├── components/           # 组件
│   │   ├── WorkflowEditor/  # 工作流编辑器
│   │   ├── AgentManager/    # 智能体管理
│   │   ├── MonitorPanel/    # 监控面板
│   │   ├── ConfigEditor/    # 配置编辑器
│   │   └── common/          # 通用组件
│   │
│   ├── pages/               # 页面
│   │   ├── Dashboard/       # 仪表盘
│   │   ├── Agents/          # 智能体管理页
│   │   ├── Workflows/       # 工作流管理页
│   │   └── Settings/        # 设置页
│   │
│   ├── services/            # API 服务
│   │   ├── api.ts          # HTTP API
│   │   ├── websocket.ts    # WebSocket
│   │   └── storage.ts      # 本地存储
│   │
│   ├── stores/              # 状态管理
│   │   ├── agentStore.ts
│   │   ├── workflowStore.ts
│   │   └── monitorStore.ts
│   │
│   ├── types/               # TypeScript 类型
│   │   ├── agent.ts
│   │   ├── workflow.ts
│   │   └── common.ts
│   │
│   ├── utils/               # 工具函数
│   │   ├── yaml.ts
│   │   ├── validation.ts
│   │   └── helpers.ts
│   │
│   ├── App.tsx              # 根组件
│   ├── main.tsx             # 入口文件
│   └── index.css            # 全局样式
│
├── public/                  # 静态资源
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 六、实施计划

### Week 1：后端核心功能
- [ ] 完善 AgentManager, ToolManager, LLMManager
- [ ] 实现 RESTful API (FastAPI)
- [ ] 实现 WebSocket 实时通信
- [ ] 数据库设计与实现
- [ ] API 文档 (Swagger)

### Week 2：前端基础框架
- [ ] 搭建 React + TypeScript 项目
- [ ] 实现基础布局和路由
- [ ] 集成 Ant Design 组件库
- [ ] 实现 API 服务层
- [ ] 实现状态管理 (Zustand)

### Week 3：核心功能实现
- [ ] 实现智能体管理界面
- [ ] 实现工作流编辑器 (React Flow)
- [ ] 实现配置编辑器 (Monaco Editor)
- [ ] 实现实时监控面板
- [ ] 前后端联调

### Week 4：优化与部署
- [ ] 性能优化
- [ ] 错误处理完善
- [ ] 用户体验优化
- [ ] Docker 容器化
- [ ] 部署文档

---

## 七、关键技术点

### 7.1 React Flow 工作流编辑
```typescript
import ReactFlow, { 
  Node, 
  Edge, 
  Connection,
  addEdge,
  Controls,
  Background 
} from 'react-flow-renderer';

const WorkflowEditor = () => {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  
  const onConnect = (connection: Connection) => {
    setEdges((eds) => addEdge(connection, eds));
  };
  
  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onConnect={onConnect}
      fitView
    >
      <Controls />
      <Background />
    </ReactFlow>
  );
};
```

### 7.2 WebSocket 实时监控
```typescript
class WorkflowMonitor {
  private ws: WebSocket;
  
  connect(workflowId: string) {
    this.ws = new WebSocket(`ws://localhost:8000/ws/workflow/${workflowId}`);
    
    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'log') {
        this.handleLog(data);
      } else if (data.type === 'status') {
        this.handleStatus(data);
      }
    };
  }
  
  handleLog(log: LogEntry) {
    // 更新日志列表
  }
  
  handleStatus(status: StatusUpdate) {
    // 更新节点状态
  }
}
```

### 7.3 Monaco Editor YAML 编辑
```typescript
import Editor from '@monaco-editor/react';

const ConfigEditor = ({ value, onChange }) => {
  return (
    <Editor
      height="600px"
      language="yaml"
      theme="vs-dark"
      value={value}
      onChange={onChange}
      options={{
        minimap: { enabled: false },
        fontSize: 14,
        tabSize: 2,
      }}
    />
  );
};
```

---

## 八、与 agentUniverse 的对比

### 8.1 功能对比

| 功能 | agentUniverse MAGENT | 我们的实现 |
|------|---------------------|-----------|
| 工作流编辑 | React Flow | React Flow |
| 配置管理 | YAML | YAML |
| 实时监控 | WebSocket | WebSocket |
| 智能体管理 | AgentManager | AgentManager |
| 工具管理 | ToolManager | ToolManager |
| LLM 支持 | 多种模型 | OpenAI + Mock |
| 数据库 | PostgreSQL | SQLite/PostgreSQL |

### 8.2 优势

1. **技术栈现代**: React 18 + TypeScript + Vite
2. **组件化设计**: 易于扩展和定制
3. **类型安全**: TypeScript 全栈类型
4. **轻量级**: SQLite 开发，PostgreSQL 生产
5. **易于部署**: Docker 容器化

---

## 九、总结

本设计方案提供了一个**生产级别的可视化工作流平台**，具备：

✅ 完整的工作流编辑功能
✅ 实时监控和日志
✅ 配置驱动的智能体管理
✅ 专业的 UI/UX 设计
✅ 可扩展的架构
✅ 类型安全的代码

**下一步：开始实施后端核心功能。**
