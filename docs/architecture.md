# agentUniverse 项目核心设计总结

## 一、架构设计核心

### 1. 分层架构

```
应用层 (Examples)
    ↓
协作层 (Workflow + Planner + Multi-Agent Pattern)
    ↓
组件层 (Agent + Tool + Knowledge + Memory + LLM)
    ↓
基础设施层 (Storage + Service + RAG + Monitor)
```

### 2. 核心组件设计

- **Agent（智能体）**: 继承基类，重写 `run()` 方法，配置驱动
- **Tool（工具）**: 插件化设计，继承基类实现 `execute()` 方法
- **LLM（模型）**: 抽象层设计，统一接口，支持多种模型
- **Knowledge（知识库）**: 支持 RAG 检索增强
- **Memory（记忆）**: 多轮对话状态管理
- **Planner（规划器）**: 任务分解与调度

---

## 二、多智能体协作模式

### 1. PEER 模式（金融事件分析案例）

#### 角色分工

- **Planning Agent（规划者）**: 将复杂问题拆解为子问题
- **Executing Agent（执行者）**: 使用工具解决子问题
- **Expressing Agent（表达者）**: 汇总结果生成回答
- **Reviewing Agent（评审者）**: 评估回答质量，决定是否迭代

#### 工作流程

```
用户问题 → Planning → Executing → Expressing → Reviewing → 输出
                                    ↑_____________|
                                      (迭代优化)
```

#### 实现要点

- 通过 `PeerAgentTemplate` 类封装协作逻辑
- YAML 配置文件组装智能体
- 共享 Memory 确保上下文一致性

### 2. 讨论组模式

#### 角色分工

- **主持人**: 组织讨论流程，汇总结果
- **参与者**: 多个不同视角的智能体，动态调整观点

#### 工作流程

```
用户问题 → 主持人组织 → 多轮讨论 (参与者动态调整观点) → 主持人汇总 → 输出
```

#### 配置驱动

```yaml
profile:
  llm_model: {name: 'qwen_llm', temperature: 0.6}
  total_round: 2  # 讨论轮数
  participant_names: ['participant_agent_one', 'participant_agent_two']
```

---

## 三、关键设计思想

### 1. 配置即代码

- 智能体、工具、模型通过 YAML 文件定义
- 降低代码侵入性，提高灵活性

### 2. 插件化设计

- 组件松耦合，通过配置灵活组装
- 新增组件无需修改核心引擎

### 3. 模板模式

- 内置 PEER、讨论组等协作模板
- 用户可自定义新的协作流程

### 4. 领域知识注入

- 支持领域提示词、知识库管理
- SOP 编排注入专家能力

---

## 四、借鉴建议：构建多智能体框架

### 阶段一：基础架构搭建

```
1. 定义核心基类
   - BaseAgent: 智能体基类，包含 run() 方法
   - BaseTool: 工具基类，包含 execute() 方法
   - BaseLLM: 模型抽象层，统一调用接口

2. 实现配置系统
   - YAML 配置解析器
   - 配置验证和加载机制
   - 热加载支持

3. 构建基础组件
   - Memory: 对话历史管理
   - Message: 智能体间通信
   - Context: 共享上下文管理
```

### 阶段二：协作模式实现

```
1. Workflow 工作流引擎
   - DAG (有向无环图) 任务调度
   - 节点依赖管理
   - 并行/串行执行

2. Planner 规划器
   - 任务分解算法
   - 智能体选择策略
   - 结果聚合逻辑

3. 协作模板
   - PEER 模式: Planning → Executing → Expressing → Reviewing
   - 讨论组模式: 主持人 + 多参与者
   - 层级模式: Master Agent + Worker Agents
```

### 阶段三：工具与知识集成

```
1. Tool 系统
   - 工具注册与发现
   - 参数验证与执行
   - 结果标准化

2. Knowledge 系统
   - 向量数据库集成 (ChromaDB, Milvus)
   - RAG 检索增强
   - 知识库管理

3. LLM 集成
   - 多模型支持 (OpenAI, Qwen, DeepSeek 等)
   - 流式调用
   - Token 计费
```

### 阶段四：可观测性与部署

```
1. 监控系统
   - 基于 OpenTelemetry 的全链路追踪
   - 日志管理
   - 性能指标

2. 服务化
   - HTTP/gRPC API
   - 异步任务队列
   - 容器化部署
```

---

## 五、实现建议

### 推荐技术栈

```
- 语言: Python 3.9+
- 配置管理: YAML + Pydantic
- 工作流引擎: 自定义 DAG 或集成 Prefect/Airflow
- 向量数据库: ChromaDB (轻量) 或 Milvus (生产)
- API 框架: FastAPI
- 监控: OpenTelemetry + Prometheus + Grafana
- 部署: Docker + Kubernetes
```

### 核心文件结构

```
multi_agent_framework/
├── core/
│   ├── agent/          # 智能体基类与实现
│   ├── tool/           # 工具基类与实现
│   ├── llm/            # 模型抽象层
│   ├── memory/         # 记忆管理
│   └── workflow/       # 工作流引擎
├── patterns/           # 协作模式模板
│   ├── peer/          # PEER 模式
│   ├── discussion/    # 讨论组模式
│   └── hierarchical/  # 层级模式
├── knowledge/          # 知识库管理
│   ├── rag/           # RAG 实现
│   └── vectorstore/   # 向量存储
├── serve/              # 服务化
│   ├── api/           # HTTP API
│   └── monitor/       # 监控
├── config/             # 配置文件
└── examples/           # 示例应用
```

---

## 六、快速起步路线图

### Week 1-2: 基础框架

- 实现 BaseAgent, BaseTool, BaseLLM
- 完成配置系统
- 单智能体示例运行

### Week 3-4: 协作模式

- 实现 Workflow 引擎
- 实现 PEER 模式
- 多智能体协作示例

### Week 5-6: 工具与知识

- 工具注册系统
- RAG 知识检索
- 完整示例应用

### Week 7-8: 生产化

- API 服务化
- 监控与日志
- 文档与测试

---

## 参考

- [agentUniverse GitHub](https://github.com/agentuniverse-ai/agentUniverse)
- [PEER 多智能体协作模式](https://github.com/agentuniverse-ai/agentUniverse/blob/master/docs/guidebook/en/Examples/Financial_Event_Analysis.md)
- [讨论组模式](https://github.com/agentuniverse-ai/agentUniverse/blob/master/docs/guidebook/en/Examples/Discussion_Group.md)
