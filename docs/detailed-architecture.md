# 详细架构设计

## 1. 文档目标

本文档在系统分层架构之上，进一步定义 MVP 阶段的模块边界、包职责、核心接口、状态流和关键技术约束，作为具体实现参考。

## 2. 架构范围

本文档覆盖：

- 桌面应用壳层
- 前端 UI 层
- 编辑器内核
- 原理图领域层
- 文件格式层
- 规则引擎层

暂不展开：

- 云端服务实现
- 实时协作
- 高级制造链路

## 3. 目标包结构

```text
packages/
  shared-types/
  editor-core/
  schematic-domain/
  pcb-domain/
  rules-engine/
  file-format/
  library-core/
  export-core/
  ui-canvas/
apps/
  desktop/
```

## 4. 模块职责

### 4.1 `apps/desktop`

职责：

- 应用启动
- 页面与布局管理
- Tauri command 调用
- UI 状态与用户偏好

不负责：

- 文档核心修改逻辑
- 几何计算
- 网表和规则计算

### 4.2 `editor-core`

职责：

- 视口
- 选择
- 工具状态机
- 命令分发
- Undo/Redo
- 吸附与命中

核心接口示意：

```ts
export interface EditorCommand<TState> {
  id: string;
  type: string;
  apply(state: TState): TState;
  revert(state: TState): TState;
  mergeKey?: string;
}
```

### 4.3 `schematic-domain`

职责：

- 原理图对象模型
- 连通性推导
- 网表生成
- 原理图对象级校验

核心接口示意：

```ts
export interface SchematicService {
  createComponent(input: CreateComponentInput): SchematicDocument;
  updateComponent(input: UpdateComponentInput): SchematicDocument;
  buildConnectivity(doc: SchematicDocument): ConnectivityGraph;
  buildNetlist(doc: SchematicDocument): Netlist;
}
```

### 4.4 `rules-engine`

职责：

- ERC / DRC 规则封装
- 问题对象输出标准化
- 增量检查与全量检查调度

问题输出格式建议：

```ts
export interface RuleIssue {
  id: string;
  ruleId: string;
  severity: "error" | "warning" | "info";
  message: string;
  anchorRef: ObjectRef;
}
```

### 4.5 `file-format`

职责：

- 工程文件读取
- 工程文件写入
- schema 校验
- migration

接口示意：

```ts
export interface ProjectPersistence {
  loadProject(path: string): Promise<ProjectFile>;
  saveProject(path: string, file: ProjectFile): Promise<void>;
  migrateDocument(input: UnknownVersionDocument): MigratedDocument;
}
```

### 4.6 `library-core`

职责：

- 符号库索引
- 封装库索引
- 搜索
- 读取与保存

### 4.7 `ui-canvas`

职责：

- 画布渲染
- 图元 hit test 适配
- 各类文档渲染器

### 4.8 `app-services` 或 `adapters`

职责：

- 向 UI 暴露稳定的应用服务接口
- 屏蔽 `mock`、`Tauri command` 和未来远端实现差异
- 组织项目、库、规则、导出等跨模块调用

建议：

- UI 不直接调用某个具体数据源
- 先面向接口开发，再选择当前绑定的适配器实现

## 5. 运行时状态

### 5.1 状态分层

- `AppState`
- `EditorSessionState`
- `ProjectDocumentState`
- `DerivedComputationState`

### 5.2 建议结构

```ts
export interface AppState {
  project: ProjectDocumentState | null;
  session: EditorSessionState;
  derived: DerivedComputationState;
}
```

其中：

- `project` 存真实文档内容
- `session` 存当前工具、选择、视口、临时编辑态
- `derived` 存连通性、网表、ERC 结果等派生数据

## 6. 命令执行链

```mermaid
flowchart LR
    UI[UI Event]
    TOOL[Tool Controller]
    CMD[Command Bus]
    DOC[Document Reducer]
    DERIVED[Derived Recompute]
    RENDER[Canvas Render]

    UI --> TOOL
    TOOL --> CMD
    CMD --> DOC
    DOC --> DERIVED
    DERIVED --> RENDER
```

执行规则：

1. UI 事件先进入工具控制器。
2. 工具控制器决定是否产生命令。
3. 命令总线应用命令并写入历史。
4. 文档更新后刷新派生计算。
5. UI 根据新状态重绘。

## 7. 接口边界

### 7.1 UI 到编辑器内核

- 输入：用户意图
- 输出：命令或会话态变化

### 7.2 编辑器内核到领域层

- 输入：命令负载
- 输出：新文档状态

### 7.3 领域层到规则层

- 输入：文档与派生关系图
- 输出：规则问题列表

### 7.4 领域层到文件层

- 输入：规范化文档模型
- 输出：持久化文件

### 7.5 UI 到应用服务适配层

- 输入：页面行为与用户意图
- 输出：统一的应用服务调用

### 7.6 应用服务适配层到具体实现

- `mock adapter`
- `tauri adapter`
- `remote adapter`，后续可选

## 8. 同步边界

### 8.1 原理图内部

- 连通性和网表属于派生数据
- 原理图文档变更后需触发局部重算

### 8.2 原理图到 PCB

- 通过显式同步动作触发
- 不建议首版做完全实时双向联动

同步输入：

- 元件位号
- 封装映射
- 网络定义

同步输出：

- `FootprintInstance`
- 网络引用
- 同步报告

## 9. Tauri 与前端边界

Tauri 负责：

- 文件系统读写
- 最近项目列表
- 导出目录与系统对话框

前端负责：

- 文档编辑
- 画布渲染
- 状态与交互

约束：

- 前端不直接写磁盘
- Tauri command 不持有复杂编辑状态
- 前端组件不直接依赖 `invoke` 或某个具体 adapter 实现

## 10. 错误处理策略

### 10.1 编辑命令失败

- 不写入历史
- 保留当前选择与视口
- 向 UI 返回错误对象

### 10.2 规则计算失败

- 不影响继续编辑
- 问题面板显示规则引擎失败状态

### 10.3 持久化失败

- 文档保持 `dirty`
- 错误信息进入通知中心和日志

## 11. 扩展点

建议提前保留这些接口：

- `ToolPlugin`
- `Exporter`
- `RuleProvider`
- `LibraryProvider`
- `ProjectRepository`
- `LibraryRepository`
- `RuleService`
- `ExportService`

这样后续新增工具、规则或导出器时，不必重构现有结构。

## 12. 当前必须先定死的实现约束

- 文档修改只能通过命令
- 文档对象必须使用稳定 `id`
- 规则问题必须能定位到对象
- 派生数据和持久化数据必须分离
- 画布渲染与领域运算必须分层
