# 可视化界面集成方案

## 当前状态

目前实现的是纯代码框架，**没有可视化界面**。

## 方案一：集成 agentUniverse 可视化平台

agentUniverse 提供了基于 MAGENT 的可视化工作流平台，可以快速集成。

### 安装依赖

```bash
pip install magent-ui ruamel.yaml
```

### 启动可视化平台

创建启动文件 `run_visual_platform.py`:

```python
"""
启动可视化工作流平台
"""
import sys
import os

# 添加项目路径
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# 启动 agentUniverse 可视化平台
# 注意：这需要安装 magent-ui 和 ruamel.yaml
try:
    from magent_ui import start_server
    
    # 配置服务器
    start_server(
        host="0.0.0.0",
        port=8080,
        config_dir="config"
    )
except ImportError:
    print("请先安装可视化依赖：")
    print("pip install magent-ui ruamel.yaml")
```

### 使用说明

1. 访问 `http://localhost:8080`
2. 在可视化界面中拖拽组件
3. 配置智能体、工具、工作流
4. 一键运行和调试

## 方案二：开发自己的可视化界面

### 技术栈选择

**前端**：
- React + TypeScript
- Vue 3 + TypeScript
- 图形库：React Flow, G6, X6

**后端**：
- FastAPI（Python）
- 提供 REST API 接口

### 基础架构

```
可视化平台/
├── frontend/           # 前端界面
│   ├── src/
│   │   ├── components/ # 可视化组件
│   │   ├── canvas/     # 画布编辑器
│   │   └── config/     # 配置面板
│   └── package.json
├── backend/            # 后端服务
│   ├── api/           # REST API
│   ├── workflow/      # 工作流引擎
│   └── main.py        # FastAPI 入口
└── docker-compose.yml
```

### 核心功能

1. **智能体编辑器**
   - 拖拽式创建智能体
   - 配置 LLM、工具、提示词
   - 实时预览和测试

2. **工作流编排**
   - 可视化 DAG 编辑
   - 节点连线
   - 条件分支

3. **调试和监控**
   - 实时日志
   - 性能指标
   - 错误追踪

### FastAPI 后端示例

创建 `api_server.py`:

```python
"""
可视化平台 API 服务
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, Any, List
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from core.llm.openai_llm import MockLLM
from core.agent.base_agent import SimpleAgent, ReactAgent
from patterns.peer_pattern import PEERPattern

app = FastAPI(title="Multi-Agent Framework API")

# 允许跨域
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AgentConfig(BaseModel):
    """智能体配置"""
    name: str
    agent_type: str
    llm_model: str
    tools: List[str] = []
    prompt_template: str = ""


class WorkflowConfig(BaseModel):
    """工作流配置"""
    nodes: List[Dict[str, Any]]
    edges: List[Dict[str, str]]


class RunRequest(BaseModel):
    """运行请求"""
    query: str
    agent_name: str = None
    workflow_config: Dict[str, Any] = None


# 存储智能体实例
agents_cache: Dict[str, Any] = {}


@app.get("/")
async def root():
    """API 根路径"""
    return {
        "message": "Multi-Agent Framework API",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.post("/api/agent/create")
async def create_agent(config: AgentConfig):
    """创建智能体"""
    try:
        # 创建 LLM
        llm = MockLLM(name=config.llm_model)
        
        # 创建智能体
        if config.agent_type == "simple":
            agent = SimpleAgent(
                name=config.name,
                llm=llm,
                prompt_template=config.prompt_template
            )
        elif config.agent_type == "react":
            agent = ReactAgent(
                name=config.name,
                llm=llm
            )
        else:
            raise HTTPException(status_code=400, detail="Unknown agent type")
        
        # 缓存智能体
        agents_cache[config.name] = agent
        
        return {
            "status": "success",
            "agent_name": config.name,
            "message": f"Agent '{config.name}' created successfully"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/agent/run")
async def run_agent(request: RunRequest):
    """运行智能体"""
    try:
        if request.agent_name not in agents_cache:
            # 如果智能体不存在，创建默认智能体
            llm = MockLLM(name="default_llm")
            agent = SimpleAgent(name=request.agent_name, llm=llm)
            agents_cache[request.agent_name] = agent
        
        agent = agents_cache[request.agent_name]
        result = agent.run({'query': request.query})
        
        return {
            "status": "success",
            "output": result.get('output', ''),
            "iterations": result.get('iterations', 1)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/workflow/run")
async def run_workflow(config: WorkflowConfig):
    """运行工作流"""
    try:
        # TODO: 实现工作流执行
        return {
            "status": "success",
            "message": "Workflow execution not implemented yet"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/agents/list")
async def list_agents():
    """列出所有智能体"""
    return {
        "agents": list(agents_cache.keys())
    }


@app.get("/api/tools/list")
async def list_tools():
    """列出可用工具"""
    return {
        "tools": [
            {"name": "search", "description": "Search the web"},
            {"name": "calculator", "description": "Perform calculations"}
        ]
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

### 运行 API 服务

```bash
pip install fastapi uvicorn
python api_server.py
```

访问：
- API 文档：http://localhost:8000/docs
- API 根路径：http://localhost:8000/

## 方案三：使用现有工具

### 1. Jupyter Notebook（最简单）

创建交互式笔记本：

```bash
pip install jupyter
jupyter notebook
```

创建 `notebooks/demo.ipynb`：

```python
# Cell 1: 导入库
from core.llm.openai_llm import MockLLM
from core.agent.base_agent import SimpleAgent
from ipywidgets import interact, widgets

# Cell 2: 创建智能体
llm = MockLLM(name="demo_llm")
agent = SimpleAgent(name="demo_agent", llm=llm)

# Cell 3: 交互式界面
@interact(query=widgets.Textarea(value='Hello', description='Question:'))
def run_agent(query):
    result = agent.run({'query': query})
    print(f"Answer: {result['output']}")
```

### 2. Streamlit（快速 Web 界面）

创建 `app_streamlit.py`：

```python
"""
Streamlit 可视化界面
"""
import streamlit as st
from core.llm.openai_llm import MockLLM, OpenAILLM
from core.agent.base_agent import SimpleAgent, ReactAgent
from patterns.peer_pattern import PEERPattern

# 页面配置
st.set_page_config(
    page_title="Multi-Agent Framework",
    page_icon="🤖",
    layout="wide"
)

# 侧边栏配置
with st.sidebar:
    st.title("🤖 智能体配置")
    agent_type = st.selectbox("选择智能体类型", ["Simple", "ReAct"])
    use_real_api = st.checkbox("使用真实 API（需要 API Key）")
    
    if use_real_api:
        api_key = st.text_input("OpenAI API Key", type="password")
    
    st.markdown("---")
    st.markdown("### 说明")
    st.markdown("""
    这是一个多智能体框架的可视化演示。
    
    **功能**：
    - 创建智能体
    - 运行查询
    - 查看结果
    """)

# 主界面
st.title("🤖 多智能体框架可视化界面")

# 创建智能体
col1, col2 = st.columns([2, 1])

with col1:
    st.markdown("### 输入查询")
    query = st.text_area(
        "请输入你的问题：",
        height=150,
        placeholder="例如：What is artificial intelligence?"
    )
    
    run_button = st.button("🚀 运行智能体", type="primary")

with col2:
    st.markdown("### 智能体状态")
    st.info(f"类型: {agent_type}")
    st.info(f"API: {'真实' if use_real_api else 'Mock'}")

# 运行智能体
if run_button and query:
    with st.spinner("智能体思考中..."):
        # 创建 LLM
        if use_real_api and api_key:
            llm = OpenAILLM(name="gpt", api_key=api_key)
        else:
            llm = MockLLM(name="mock_llm")
        
        # 创建智能体
        if agent_type == "Simple":
            agent = SimpleAgent(name="ui_agent", llm=llm)
        else:
            agent = ReactAgent(name="ui_agent", llm=llm)
        
        # 运行
        result = agent.run({'query': query})
        
        # 显示结果
        st.success("✅ 执行完成！")
        st.markdown("### 结果")
        st.write(result.get('output', ''))
        
        # 显示详细信息
        with st.expander("查看详细信息"):
            st.json({
                "iterations": result.get('iterations', 1),
                "agent_type": agent_type
            })

# PEER 模式演示
st.markdown("---")
st.markdown("### PEER 协作模式演示")

if st.button("运行 PEER 模式示例"):
    with st.spinner("PEER 协作中..."):
        # 创建智能体
        llm = MockLLM(name="peer_llm")
        planning_agent = SimpleAgent(name="planning", llm=llm)
        executing_agent = SimpleAgent(name="executing", llm=llm)
        expressing_agent = SimpleAgent(name="expressing", llm=llm)
        reviewing_agent = SimpleAgent(name="reviewing", llm=llm)
        
        # 创建 PEER 模式
        peer = PEERPattern(
            planning_agent=planning_agent,
            executing_agent=executing_agent,
            expressing_agent=expressing_agent,
            reviewing_agent=reviewing_agent
        )
        
        # 运行
        result = peer.run("Why is AI important?")
        
        # 显示结果
        st.success("✅ PEER 协作完成！")
        st.markdown("#### 最终答案")
        st.write(result['answer'])
        
        # 显示执行历史
        with st.expander("查看执行历史"):
            for i, step in enumerate(result['history'], 1):
                st.markdown(f"**步骤 {i}: {step['stage']}**")
                st.json(step['result'])

# 页脚
st.markdown("---")
st.markdown("""
<div style='text-align: center; color: gray;'>
    Multi-Agent Framework v1.0 | Powered by agentUniverse Design
</div>
""", unsafe_allow_html=True)
```

### 运行 Streamlit

```bash
pip install streamlit
streamlit run app_streamlit.py
```

访问：http://localhost:8501

## 推荐方案

### 快速开始：Streamlit（推荐）
- ✅ 最简单，无需前端知识
- ✅ 自动生成 Web UI
- ✅ 适合演示和原型

### 生产环境：FastAPI + React
- ✅ 功能完整
- ✅ 可扩展性强
- ✅ 适合生产部署

### 集成方案：agentUniverse 可视化平台
- ✅ 功能最强大
- ✅ 专业级工作流编排
- ✅ 社区支持

## 下一步建议

1. **立即可用**：运行 Streamlit 示例
   ```bash
   pip install streamlit
   streamlit run app_streamlit.py
   ```

2. **开发自定义 UI**：基于 FastAPI 示例开发

3. **集成 agentUniverse 平台**：安装 magent-ui

选择最适合你的方案！
