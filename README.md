# Multi-Agent Framework

基于 agentUniverse 设计思想构建的多智能体协作框架

## 项目概述

本项目借鉴了蚂蚁集团开源的 agentUniverse 框架的核心设计理念，实现了一个轻量级、易扩展的多智能体协作系统。

## 核心特性

- **配置驱动**: 通过 YAML 文件定义智能体行为
- **插件化设计**: 工具、模型、知识库可灵活组装
- **多智能体协作**: 支持 PEER、讨论组等多种协作模式
- **工作流引擎**: 基于 DAG 的任务调度
- **记忆管理**: 多轮对话状态保持
- **可观测性**: 完整的日志和监控支持
- **多模型支持**: OpenAI、千问、智谱、DeepSeek 等

## 架构设计

```
应用层 (Examples)
    ↓
协作层 (Workflow + Patterns)
    ↓
组件层 (Agent + Tool + Memory + LLM)
    ↓
基础设施层 (Config + Storage + Monitor)
```

## 项目结构

```
multi_agent_framework/
├── core/                    # 核心组件
│   ├── base.py             # 基础抽象类
│   ├── agent/              # 智能体实现
│   │   └── base_agent.py   # SimpleAgent, ReactAgent
│   ├── llm/                # 模型抽象层
│   │   └── multi_provider_llm.py  # 多模型支持
│   ├── tool/               # 工具实现
│   │   └── base_tool.py    # 搜索、计算器等工具
│   ├── memory/             # 记忆管理
│   │   └── base_memory.py  # 对话记忆、共享记忆
│   └── managers.py         # 管理器（单例模式）
├── patterns/               # 协作模式
│   └── peer_pattern.py     # PEER 模式实现
├── workflow/               # 工作流引擎
│   └── workflow_engine.py  # DAG 调度引擎
├── backend/                # API 服务
│   ├── main.py             # FastAPI 入口
│   ├── database.py         # SQLite 持久化
│   ├── executor.py         # 工作流执行器
│   └── api/                # API 路由
│       ├── agents.py       # 智能体管理 API
│       ├── workflows.py    # 工作流管理 API
│       └── websocket.py    # WebSocket 实时通信
├── config/                 # 配置文件
│   ├── llms/               # LLM 配置
│   ├── agents/             # Agent 配置
│   └── tools/              # Tool 配置
├── gradio_app.py           # Gradio 可视化界面
└── app_streamlit.py        # Streamlit 可视化界面
```

## 快速开始

### 安装依赖

```bash
cd multi_agent_framework
pip install -r backend/requirements.txt
```

### 配置环境变量

创建 `.env` 文件：

```env
# LLM API Keys（至少配置一个）
OPENAI_API_KEY=your_openai_api_key
DASHSCOPE_API_KEY=your_qwen_api_key
ZHIPU_API_KEY=your_zhipu_api_key
DEEPSEEK_API_KEY=your_deepseek_api_key

# 搜索 API（可选）
SEARCH_API_KEY=your_serpapi_key
SEARCH_ENGINE=duckduckgo

# 天气 API（可选）
WEATHER_API_KEY=your_openweathermap_key
```

### 启动后端服务

```bash
cd backend
python main.py
```

服务将在 http://localhost:8000 启动

### 启动可视化界面

```bash
# Gradio 界面
python gradio_app.py

# 或 Streamlit 界面
streamlit run app_streamlit.py
```

## API 文档

启动服务后访问：
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

### 主要 API 端点

| 端点 | 方法 | 描述 |
|------|------|------|
| `/api/agents` | GET | 列出所有智能体 |
| `/api/agents` | POST | 创建智能体 |
| `/api/agents/{id}` | GET | 获取智能体详情 |
| `/api/agents/{id}/execute` | POST | 执行智能体 |
| `/api/workflows` | GET | 列出所有工作流 |
| `/api/workflows` | POST | 创建工作流 |
| `/api/workflows/{id}/run` | POST | 运行工作流 |
| `/ws/workflow/{id}` | WebSocket | 工作流执行状态 |

## 使用示例

### 创建智能体

```python
from core.agent.base_agent import SimpleAgent
from core.llm import create_llm

# 创建 LLM
llm = create_llm(
    "openai",
    api_key="your-api-key",
    model="gpt-4"
)

# 创建智能体
agent = SimpleAgent(
    name="assistant",
    llm=llm,
    prompt_template="请回答以下问题：{query}"
)

# 执行
result = agent.run({"query": "什么是多智能体系统？"})
print(result["output"])
```

### 使用 PEER 模式

```python
from patterns.peer_pattern import PEERPattern
from core.agent.base_agent import SimpleAgent
from core.llm import create_llm

# 创建 LLM
llm = create_llm("openai", api_key="your-api-key")

# 创建四个智能体
planning_agent = SimpleAgent(name="planner", llm=llm)
executing_agent = SimpleAgent(name="executor", llm=llm)
expressing_agent = SimpleAgent(name="expresser", llm=llm)
reviewing_agent = SimpleAgent(name="reviewer", llm=llm)

# 创建 PEER 模式
peer = PEERPattern(
    planning_agent=planning_agent,
    executing_agent=executing_agent,
    expressing_agent=expressing_agent,
    reviewing_agent=reviewing_agent
)

# 执行
result = peer.run("分析当前市场趋势")
print(result["answer"])
```

## 配置说明

### LLM 配置示例

```yaml
# config/llms/openai_gpt4.yaml
info:
  name: openai_gpt4
  description: OpenAI GPT-4 模型

profile:
  model_type: openai
  model_name: gpt-4
  temperature: 0.7
  max_tokens: 2000
  api_key: ${OPENAI_API_KEY}
```

### Agent 配置示例

```yaml
# config/agents/react_assistant.yaml
info:
  name: react_assistant
  description: 基于 ReAct 模式的智能助手

profile:
  agent_type: react
  llm_model:
    name: openai_gpt4
  tools:
    - search
    - calculator
```

## 支持的 LLM 提供商

| 提供商 | 类型标识 | 文档 |
|--------|----------|------|
| OpenAI | `openai` | https://platform.openai.com |
| 阿里云千问 | `qwen` | https://help.aliyun.com/zh/dashscope |
| 智谱 AI | `zhipu` | https://open.bigmodel.cn |
| DeepSeek | `deepseek` | https://platform.deepseek.com |

## 参考

本项目设计参考了以下项目：
- [agentUniverse](https://github.com/agentuniverse-ai/agentUniverse) - 蚂蚁集团开源的多智能体框架

## License

MIT License
