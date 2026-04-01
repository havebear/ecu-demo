# React + Tauri MVP 项目骨架

## 1. 目标

本文档给出一个适合该类 EDA 平台的 MVP 工程组织方式，使后续开发能在不推翻早期代码的前提下逐步演进到更完整的桌面产品。

## 2. 技术选择

首版建议：

- `React`
- `TypeScript`
- `Vite`
- `Tauri`
- `Canvas 2D`
- `pnpm workspace`

原因：

- React 适合承载复杂面板、属性编辑和状态同步
- Tauri 足够轻，适合本地文件和桌面能力接入
- Vite 启动快，适合快速迭代
- workspace 便于把 UI、领域模型和导出逻辑拆包

## 3. 推荐目录结构

```text
ecu-demo/
  apps/
    desktop/
      src/
        app/
        features/
        pages/
        widgets/
        shared/
      src-tauri/
        src/
        tauri.conf.json
      package.json
  packages/
    app-services/
    editor-core/
    schematic-domain/
    pcb-domain/
    rules-engine/
    file-format/
    library-core/
    export-core/
    ui-canvas/
    shared-types/
  docs/
  package.json
  pnpm-workspace.yaml
  tsconfig.base.json
```

## 4. 各包职责

### 4.1 `packages/editor-core`

负责：

- 视口控制
- 选择系统
- 命令总线
- 历史管理
- 吸附与命中
- 工具状态机

### 4.2 `packages/app-services`

负责：

- 定义 `ProjectRepository`、`LibraryRepository`、`RuleService`、`ExportService`
- 提供 `mock` 实现与真实实现的统一入口
- 屏蔽 UI 对 `Tauri command` 或未来远端 API 的直接依赖

### 4.3 `packages/schematic-domain`

负责：

- 原理图对象模型
- 网表生成
- ERC 基础规则
- 符号实例与引脚语义

### 4.4 `packages/pcb-domain`

负责：

- 板对象模型
- Track/Via/Pad/Zone 语义
- 网络与布局映射
- 基础 DRC

### 4.5 `packages/file-format`

负责：

- 工程文件读写
- schema 定义
- migration
- JSON 校验

### 4.6 `packages/export-core`

负责：

- BOM 导出
- Gerber / Excellon 导出
- 坐标文件导出

### 4.7 `packages/ui-canvas`

负责：

- 原理图和 PCB 画布渲染适配
- 命中层
- 画布工具 API

## 5. 桌面应用结构

### 5.1 页面建议

- `HomePage`
- `ProjectWorkspacePage`
- `LibraryManagerPage`
- `SettingsPage`

### 5.2 Workspace 结构建议

- 顶部命令栏
- 左侧工具栏
- 中部画布
- 右侧属性面板
- 底部状态栏与错误面板

## 6. Tauri 职责边界

Tauri 负责：

- 打开/保存文件
- 自动保存
- 最近工程记录
- 文件对话框
- 导出目录选择
- 后续系统级能力接入

前端不要直接依赖 Node 风格文件系统接口，应通过 Tauri command 或插件边界完成。
前端页面也不要直接依赖 `invoke`，而是通过应用服务层调用。

## 7. 开发阶段建议

### 7.1 第一阶段

建立以下能力：

- workspace 基础结构
- 应用服务接口和 `mock` 实现
- 原理图文档模型
- 画布基础交互
- 工程保存/加载
- 命令系统和 undo/redo

### 7.2 第二阶段

- 元件放置
- 导线绘制
- 网络解析
- 属性面板
- ERC

### 7.3 第三阶段

- PCB 基础文档模型
- 器件映射
- 摆放与基础走线
- DRC

### 7.4 第四阶段

- BOM 导出
- Gerber / Excellon 导出
- 稳定性和性能优化

## 8. 初始迭代任务拆分

建议前 4 周这样推进：

### 第 1 周

- 初始化 monorepo
- 配置 Tauri + React + TypeScript
- 搭建主窗口和工作区布局
- 建立共享类型包
- 建立 `app-services` 接口与 `mock` 适配器

### 第 2 周

- 完成 `editor-core` 最小版本
- 实现画布平移、缩放、网格和选中
- 接入命令系统与 undo/redo

### 第 3 周

- 完成原理图对象模型
- 支持器件放置和导线绘制
- 实现工程文件保存/加载

### 第 4 周

- 实现网表生成
- 接入基础 ERC
- 完成一个简单示例工程闭环

## 9. 关键工程约束

- 不要把 UI 组件直接耦合到领域模型修改逻辑
- 不要让页面组件直接调用 `Tauri invoke`
- 不要先做大而全的元件库管理界面
- 不要在没有统一命令系统前堆交互功能
- 不要把文件格式写死在 UI 组件内部

## 10. 后续可以补的脚手架产物

如果要继续往下做代码骨架，下一步建议直接创建：

- `pnpm workspace`
- `apps/desktop`
- `packages/editor-core`
- `packages/schematic-domain`
- `packages/file-format`
- 一个可打开并渲染空白原理图画布的窗口

## 11. 交付标准

当以下内容成立时，MVP 骨架算完成：

- 代码结构已经能承载后续编辑器开发
- UI、编辑器内核、领域模型、文件格式已经拆层
- 本地文件读写路径已经打通
- 原理图画布已具备最小可交互能力
