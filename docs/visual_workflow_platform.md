# 可视化工作流平台开发指南

## 🎯 目标

开发一个类似 agentUniverse MAGENT 的可视化工作流编排平台。

---

## 📊 架构设计

### 整体架构

```
┌─────────────────────────────────────────────┐
│          可视化工作流平台                    │
├─────────────────────────────────────────────┤
│                                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐ │
│  │ 前端界面  │  │ 后端API  │  │ 执行引擎 │ │
│  │          │  │          │  │          │ │
│  │ React/   │  │ FastAPI  │  │ Workflow │ │
│  │ Vue      │  │          │  │ Engine   │ │
│  └──────────┘  └──────────┘  └──────────┘ │
│                                             │
└─────────────────────────────────────────────┘
```

---

## 🛠️ 方案对比

### 方案一：集成 agentUniverse MAGENT（推荐）

**优点**：
- ✅ 功能完整，专业级
- ✅ 开箱即用
- ✅ 社区支持

**缺点**：
- ❌ 依赖第三方平台
- ❌ 定制性有限

**实现步骤**：

#### 1. 安装依赖

```bash
pip install magent-ui ruamel.yaml
```

#### 2. 创建启动文件

创建 `run_magent_platform.py`：

```python
"""
启动 MAGENT 可视化平台
"""
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

try:
    from magent_ui import start_server
    
    print("=" * 70)
    print("启动 MAGENT 可视化工作流平台")
    print("=" * 70)
    print()
    print("访问地址: http://localhost:8080")
    print("按 Ctrl+C 停止服务器")
    print()
    print("=" * 70)
    
    # 启动服务器
    start_server(
        host="0.0.0.0",
        port=8080,
        config_dir="config"
    )
    
except ImportError:
    print("错误: 未安装 magent-ui")
    print()
    print("请运行以下命令安装:")
    print("  pip install magent-ui ruamel.yaml")
except Exception as e:
    print(f"启动失败: {e}")
```

#### 3. 运行平台

```bash
python run_magent_platform.py
```

#### 4. 使用界面

访问 http://localhost:8080，你将看到：
- 📊 工作流画布
- 🧩 组件库（智能体、工具、协作模式）
- 🔗 连线编辑器
- ▶️ 运行和调试工具

---

### 方案二：自定义 React + FastAPI（功能完整）

**优点**：
- ✅ 完全可控
- ✅ 高度定制
- ✅ 适合生产环境

**缺点**：
- ❌ 开发周期长
- ❌ 需要前端技能

**技术栈**：

**前端**：
- React 18 + TypeScript
- React Flow（工作流编辑）
- Ant Design / Material-UI
- Zustand / Redux（状态管理）

**后端**：
- FastAPI
- WebSocket（实时通信）
- Redis（任务队列）

**架构设计**：

```
frontend/                    # React 前端
├── src/
│   ├── components/         # UI 组件
│   │   ├── Canvas/         # 画布组件
│   │   ├── Sidebar/        # 侧边栏
│   │   └── ConfigPanel/    # 配置面板
│   ├── nodes/              # 节点类型
│   │   ├── AgentNode/      # 智能体节点
│   │   ├── ToolNode/       # 工具节点
│   │   └── PatternNode/    # 协作模式节点
│   ├── edges/              # 连线类型
│   ├── store/              # 状态管理
│   └── api/                # API 调用
└── package.json

backend/                     # FastAPI 后端
├── api/
│   ├── workflow.py         # 工作流 API
│   ├── agent.py            # 智能体 API
│   └── execution.py        # 执行 API
├── core/
│   ├── engine.py           # 执行引擎
│   └── scheduler.py        # 调度器
└── main.py                 # FastAPI 入口
```

**核心功能**：

#### 1. 拖拽式节点编辑

```typescript
// 前端: React Flow 节点定义
const nodeTypes = {
  agent: AgentNode,
  tool: ToolNode,
  pattern: PatternNode,
};

// 智能体节点组件
function AgentNode({ data }) {
  return (
    <div className="agent-node">
      <div className="header">
        <span className="icon">🤖</span>
        <span className="label">{data.label}</span>
      </div>
      <div className="config">
        <p>模型: {data.llm}</p>
        <p>类型: {data.type}</p>
      </div>
    </div>
  );
}
```

#### 2. 工作流保存与加载

```python
# 后端: FastAPI 工作流管理
from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Dict

router = APIRouter()

class WorkflowNode(BaseModel):
    id: str
    type: str
    position: Dict[str, float]
    data: Dict[str, Any]

class WorkflowEdge(BaseModel):
    id: str
    source: str
    target: str
    sourceHandle: str = None
    targetHandle: str = None

class WorkflowConfig(BaseModel):
    id: str
    name: str
    nodes: List[WorkflowNode]
    edges: List[WorkflowEdge]

@router.post("/api/workflow/save")
async def save_workflow(workflow: WorkflowConfig):
    """保存工作流配置"""
    # 保存到数据库或文件
    return {"status": "success", "workflow_id": workflow.id}

@router.get("/api/workflow/load/{workflow_id}")
async def load_workflow(workflow_id: str):
    """加载工作流配置"""
    # 从数据库或文件加载
    return {"workflow": {...}}
```

#### 3. 实时执行监控

```python
# 后端: WebSocket 实时通信
from fastapi import WebSocket
import asyncio

@router.websocket("/ws/workflow/{workflow_id}")
async def workflow_websocket(websocket: WebSocket, workflow_id: str):
    await websocket.accept()
    
    try:
        while True:
            # 执行工作流
            for step in execute_workflow(workflow_id):
                # 发送执行进度
                await websocket.send_json({
                    "type": "progress",
                    "node": step.node_id,
                    "status": step.status,
                    "output": step.output
                })
            
            # 发送完成消息
            await websocket.send_json({
                "type": "complete",
                "result": final_result
            })
    except Exception as e:
        await websocket.send_json({
            "type": "error",
            "message": str(e)
        })
```

---

### 方案三：Streamlit 快速原型（最快）

**优点**：
- ✅ 开发最快
- ✅ 无需前端知识
- ✅ 适合演示

**缺点**：
- ❌ 功能受限
- ❌ 不适合复杂交互

**已实现**：
- ✅ `app_streamlit.py` - 基础界面
- ✅ `workflow_editor.py` - 工作流编辑器

**使用方法**：

```bash
# 运行基础界面
streamlit run app_streamlit.py

# 运行工作流编辑器
streamlit run workflow_editor.py
```

---

## 🚀 快速开始

### 最快方案（5分钟）

使用 Streamlit 工作流编辑器：

```bash
cd f:/G盘/demo/multi_agent_framework
streamlit run workflow_editor.py
```

访问 http://localhost:8501

### 推荐方案（专业级）

集成 MAGENT 平台：

```bash
pip install magent-ui ruamel.yaml
python run_magent_platform.py
```

访问 http://localhost:8080

### 自定义方案（生产级）

开发 React + FastAPI 平台：

```bash
# 1. 创建项目
mkdir workflow-platform
cd workflow-platform

# 2. 初始化前端
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install reactflow antd

# 3. 初始化后端
cd ..
python -m venv venv
source venv/bin/activate
pip install fastapi uvicorn

# 4. 启动开发服务器
# 前端
cd frontend && npm run dev

# 后端
cd ../backend && uvicorn main:app --reload
```

---

## 📐 界面设计

### 核心界面组成

```
┌──────────────────────────────────────────────────┐
│  工具栏: 保存 | 运行 | 调试 | 设置              │
├────────┬─────────────────────────┬───────────────┤
│        │                         │               │
│ 组件库 │      工作流画布          │  配置面板     │
│        │                         │               │
│ 智能体 │  ┌───┐       ┌───┐    │  节点属性     │
│  🤖    │  │ A │ ────→ │ B │    │  ┌─────────┐ │
│  🔄    │  └───┘       └───┘    │  │ 名称    │ │
│        │       ↓                 │  │ 类型    │ │
│ 工具   │    ┌───┐               │  │ 配置    │ │
│  🔍    │    │ C │               │  └─────────┘ │
│  🧮    │    └───┘               │               │
│        │                         │  连接信息     │
│ 模式   │                         │  ┌─────────┐ │
│  📋    │                         │  │ 源节点  │ │
│  💬    │                         │  │ 目标    │ │
│        │                         │  └─────────┘ │
└────────┴─────────────────────────┴───────────────┘
```

### 关键功能

1. **拖拽添加节点**
   - 从左侧拖拽组件到画布
   - 自动创建节点实例

2. **连线编辑**
   - 点击节点端口拖拽连线
   - 支持条件分支

3. **实时预览**
   - 编辑时实时更新配置
   - 预览执行流程

4. **调试工具**
   - 单步执行
   - 断点调试
   - 变量查看

---

## 🔧 高级功能

### 1. 工作流模板

保存常用工作流为模板：

```python
# 后端: 模板管理
templates = {
    "peer_analysis": {
        "name": "PEER 分析模板",
        "description": "用于复杂问题分析",
        "nodes": [...],
        "edges": [...]
    },
    "discussion_group": {
        "name": "讨论组模板",
        "description": "多智能体讨论",
        "nodes": [...],
        "edges": [...]
    }
}
```

### 2. 版本控制

Git 集成管理配置版本：

```bash
git add workflow.yaml
git commit -m "Update PEER workflow"
git push
```

### 3. 协作编辑

多人实时编辑工作流：

```javascript
// WebSocket 广播编辑操作
socket.emit('workflow:update', {
  workflowId: 'xxx',
  operation: 'add_node',
  data: {...}
});
```

---

## 📚 学习资源

### React Flow 文档
https://reactflow.dev/docs/

### FastAPI 文档
https://fastapi.tiangolo.com/

### agentUniverse MAGENT
https://github.com/agentuniverse-ai/agentUniverse

---

## 🎯 推荐路径

### 初学者 → Streamlit
```bash
streamlit run workflow_editor.py
```

### 快速集成 → MAGENT
```bash
pip install magent-ui
python run_magent_platform.py
```

### 生产环境 → React + FastAPI
参考本文档开发自定义平台

---

选择最适合你的方案开始吧！ 🚀
