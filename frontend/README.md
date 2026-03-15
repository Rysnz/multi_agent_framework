# 前端项目

## 技术栈

- **框架**: React 18 + TypeScript
- **构建工具**: Vite
- **UI 组件**: Ant Design 5.x
- **路由**: React Router v6
- **状态管理**: Zustand (可选)
- **HTTP 客户端**: Axios

## 开发指南

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

访问: http://localhost:5173

### 构建生产版本

```bash
npm run build
```

## 项目结构

```
frontend/
├── src/
│   ├── pages/           # 页面组件
│   │   ├── AgentManager.tsx
│   │   ├── WorkflowEditor.tsx
│   │   ├── Monitor.tsx
│   │   └── Settings.tsx
│   ├── services/        # API 服务
│   │   └── api.ts
│   ├── App.tsx          # 主应用组件
│   ├── App.css
│   ├── main.tsx         # 入口文件
│   └── index.css        # 全局样式
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## API 代理配置

前端开发服务器已配置代理:

- `/api` -> `http://localhost:8000`
- `/ws` -> `ws://localhost:8000`

确保后端服务在 `localhost:8000` 运行。

## 下一步

- [ ] 集成 React Flow 工作流编辑器
- [ ] 实现 WebSocket 实时监控
- [ ] 添加状态管理 (Zustand)
- [ ] 完善智能体配置界面
