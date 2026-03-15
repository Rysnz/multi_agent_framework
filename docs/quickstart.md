# 快速开始指南

本指南将帮助你快速上手使用 Multi-Agent Framework。

## 安装

### 1. 安装依赖

```bash
cd multi_agent_framework
pip install -r requirements.txt
```

### 2. 配置环境变量（可选）

如果你需要使用真实的 OpenAI API，请创建 `.env` 文件：

```bash
cp .env.example .env
# 编辑 .env 文件，添加你的 OpenAI API Key
```

## 基础使用

### 示例 1：简单智能体

```python
from core.llm.openai_llm import MockLLM
from core.agent.base_agent import SimpleAgent

# 创建 LLM（这里使用 Mock LLM，实际使用时替换为 OpenAILLM）
llm = MockLLM(name="mock_llm")

# 创建智能体
agent = SimpleAgent(
    name="simple_agent",
    description="A simple agent",
    llm=llm,
    prompt_template="Please answer: {query}"
)

# 运行智能体
result = agent.run({'query': 'What is AI?'})
print(result['output'])
```

### 示例 2：带工具的智能体

```python
from core.llm.openai_llm import MockLLM
from core.agent.base_agent import ReactAgent
from core.tool.base_tool import SearchTool, CalculatorTool

# 创建 LLM 和工具
llm = MockLLM(name="mock_llm")
search_tool = SearchTool()
calculator_tool = CalculatorTool()

# 创建 ReAct 智能体
agent = ReactAgent(
    name="react_agent",
    description="An agent with tools",
    llm=llm,
    tools=[search_tool, calculator_tool]
)

# 运行智能体
result = agent.run({'query': 'Calculate 2 + 2'})
print(result['output'])
```

### 示例 3：PEER 多智能体协作

```python
from core.llm.openai_llm import MockLLM
from core.agent.base_agent import SimpleAgent
from patterns.peer_pattern import PEERPattern

# 创建 LLM
llm = MockLLM(name="mock_llm")

# 创建四个智能体
planning_agent = SimpleAgent(name="planning_agent", llm=llm)
executing_agent = SimpleAgent(name="executing_agent", llm=llm)
expressing_agent = SimpleAgent(name="expressing_agent", llm=llm)
reviewing_agent = SimpleAgent(name="reviewing_agent", llm=llm)

# 创建 PEER 模式
peer = PEERPattern(
    planning_agent=planning_agent,
    executing_agent=executing_agent,
    expressing_agent=expressing_agent,
    reviewing_agent=reviewing_agent
)

# 运行 PEER 模式
result = peer.run("Why did Buffett reduce his holdings in BYD?")
print(result['answer'])
```

### 示例 4：基于配置创建智能体

```python
from config.config_loader import ConfigManager

# 创建配置管理器
manager = ConfigManager(config_dir='config')

# 加载配置
manager.load_llm_config('llms/demo_llm.yaml')
manager.load_agent_config('agents/simple_agent.yaml')

# 从配置创建智能体
agent = manager.create_agent_from_config('demo_simple_agent')

# 运行智能体
result = agent.run({'query': 'Hello, AI!'})
print(result['output'])
```

## 运行示例

项目提供了多个完整的示例：

### 1. 简单智能体示例

```bash
python examples/simple_agent_demo.py
```

### 2. PEER 协作模式示例

```bash
python examples/peer_pattern_demo.py
```

### 3. 基于配置的示例

```bash
python examples/config_based_demo.py
```

## 核心概念

### Agent（智能体）

智能体是框架的核心执行单元，负责处理任务并返回结果。

- **SimpleAgent**: 简单智能体，直接调用 LLM
- **ReactAgent**: 基于 ReAct 模式的智能体，可以使用工具

### Tool（工具）

工具扩展了智能体的能力，如搜索、计算等。

- **SearchTool**: 搜索工具（示例）
- **CalculatorTool**: 计算器工具
- **自定义工具**: 继承 `BaseTool` 实现自己的工具

### LLM（大语言模型）

提供语言理解与生成能力。

- **OpenAILLM**: OpenAI 模型集成
- **MockLLM**: 用于测试的模拟模型

### Memory（记忆）

管理对话历史和状态。

- **SimpleMemory**: 简单的键值存储
- **ConversationMemory**: 对话历史管理
- **SharedMemory**: 多智能体共享记忆

### Workflow（工作流）

支持复杂的多步骤任务编排。

- **Workflow**: DAG 工作流引擎
- **WorkflowBuilder**: 流畅的 API 构建工作流

### Patterns（协作模式）

预定义的多智能体协作模式。

- **PEER**: Planning → Executing → Expressing → Reviewing

## 自定义扩展

### 创建自定义工具

```python
from core.base import BaseTool
from typing import Dict, Any

class MyCustomTool(BaseTool):
    name: str = "my_tool"
    description: str = "My custom tool description"
    
    def execute(self, tool_input: Dict[str, Any]) -> str:
        # 实现你的工具逻辑
        return "Tool result"
```

### 创建自定义智能体

```python
from core.base import BaseAgent
from typing import Dict, Any

class MyCustomAgent(BaseAgent):
    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        # 实现你的智能体逻辑
        query = input_data.get('query', '')
        response = self.llm.call(query)
        return {'output': response}
    
    async def arun(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        # 异步版本
        pass
```

## 下一步

- 查看 [架构设计文档](architecture.md) 了解更多设计细节
- 探索 `examples/` 目录下的示例代码
- 阅读 `core/` 目录下的源码实现
- 尝试创建自己的智能体和协作模式

## 常见问题

### Q: 如何使用真实的 OpenAI API？

A: 替换 `MockLLM` 为 `OpenAILLM`，并配置 API Key：

```python
from core.llm.openai_llm import OpenAILLM

llm = OpenAILLM(
    name="gpt_llm",
    model="gpt-3.5-turbo",
    api_key="your-api-key"
)
```

### Q: 如何添加新的协作模式？

A: 参考 `patterns/peer_pattern.py`，创建新的模式类：

```python
class MyPattern:
    def __init__(self, agent1, agent2, ...):
        # 初始化
    
    def run(self, query: str):
        # 实现协作逻辑
        pass
```

### Q: 如何使用工作流引擎？

A: 使用 `WorkflowBuilder` 构建工作流：

```python
from workflow.workflow_engine import WorkflowBuilder

workflow = (WorkflowBuilder(name="my_workflow")
    .add_node('step1', step1_function)
    .add_node('step2', step2_function, dependencies=['step1'])
    .build())

result = workflow.run({'input': 'data'})
```

## 获取帮助

- 查看 [架构设计文档](architecture.md)
- 阅读源码注释
- 参考示例代码

祝使用愉快！
