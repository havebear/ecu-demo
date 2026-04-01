# 系统架构设计

## 1. 目标

本文档定义平台的逻辑分层、关键模块、运行时数据流以及后续演进方向，确保图形编辑、领域语义和存储导出不会混杂在同一层中。

## 2. 架构原则

- `UI` 负责交互表达，不直接承载电气规则与核心数据计算。
- `Editor Core` 负责对象选择、命令执行、坐标系、吸附和撤销重做。
- `EDA Domain` 负责原理图语义、网络连通性、规则检查和制造抽象。
- `Persistence / Export` 负责文件序列化、迁移、导入导出和后端对接。
- 首个版本采用本地优先架构，云端能力通过同步服务附加，不侵入编辑器核心。

## 3. 总体分层

```mermaid
flowchart TD
    UI[React UI]
    CORE[Editor Core]
    DOMAIN[EDA Domain]
    PERSIST[Persistence and Export]
    FS[Local Project Files]
    CLOUD[Cloud Services]

    UI --> CORE
    CORE --> DOMAIN
    DOMAIN --> PERSIST
    PERSIST --> FS
    PERSIST -. optional .-> CLOUD
```

## 4. 模块划分

### 4.1 Presentation Layer

职责：

- 画布容器、左侧工具栏、图层面板、属性面板、快捷键提示、错误面板
- 用户交互事件采集，例如鼠标、触控板、键盘快捷键
- 命令结果展示，而不是直接操作底层对象

建议模块：

- `apps/desktop/src/features/schematic-ui`
- `apps/desktop/src/features/pcb-ui`
- `apps/desktop/src/features/shared-panels`

### 4.2 Editor Core Layer

职责：

- 世界坐标与屏幕坐标变换
- 视口缩放和平移
- 网格与吸附
- 框选与命中测试
- Command 模式的编辑动作封装
- Undo/Redo 历史管理
- 选择集与工具状态机

这一层只理解“对象”和“几何编辑”，不理解元件库规则或电气网络含义。

核心组件：

- `CommandBus`
- `HistoryManager`
- `SelectionManager`
- `ViewportController`
- `SnapEngine`
- `ToolStateMachine`

### 4.3 EDA Domain Layer

职责：

- 原理图对象模型
- PCB 对象模型
- 连接关系与网表生成
- ERC/DRC 规则引擎
- 元件编号、封装映射、网络名解析
- 层叠结构与制造数据模型

建议子模块：

- `schematic-domain`
- `pcb-domain`
- `rules-engine`
- `library-domain`
- `manufacturing-domain`

### 4.4 Persistence / Export Layer

职责：

- 工程文件读写
- schema version 与 migration
- 符号库、封装库、工程内资源持久化
- 导出 BOM、Gerber、Excellon、Pick and Place
- 后续云端同步与版本对接

## 5. 关键运行流

### 5.1 编辑动作流

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant Core
    participant Domain
    participant Store

    User->>UI: 拖拽 / 放置 / 连线
    UI->>Core: Dispatch Command
    Core->>Domain: Apply Command
    Domain-->>Core: Updated Domain State
    Core->>Store: Record History Snapshot or Patch
    Core-->>UI: Notify View State Changed
```

### 5.2 原理图到 PCB 同步流

```mermaid
flowchart LR
    SCH[Schematic State]
    NET[Netlist Builder]
    MAP[Footprint Mapping]
    PCB[PCB Board State]

    SCH --> NET
    NET --> MAP
    MAP --> PCB
```

## 6. 状态管理建议

### 6.1 原则

- UI 状态与领域状态分离。
- UI 状态可以用前端状态管理工具维护，例如当前工具、侧边栏展开状态。
- 领域状态应由统一 store 或文档模型维护，并通过命令修改。
- 不允许组件直接修改领域对象字段。

### 6.2 推荐结构

- `uiState`
- `editorSessionState`
- `documentState`
- `derivedState`

其中：

- `uiState` 管界面可见性与偏好设置
- `editorSessionState` 管选中对象、活动图层、当前工具
- `documentState` 管工程内容
- `derivedState` 管网表、规则结果、统计信息等可计算数据

## 7. 渲染策略

### 7.1 选择

- 原理图编辑器可先以 `Canvas 2D` 为主。
- PCB 编辑器在图层较多或数据量增大后，可转向 `WebGL` 混合渲染。
- DOM 不适合作为主要绘图层，只适合承载面板和表单。

### 7.2 原因

- 对象数量增加后，DOM 节点管理成本过高。
- 需要高频重绘、缩放与图层过滤。
- 需要自定义命中测试与视觉反馈。

## 8. 撤销重做设计

采用 Command 模式，而不是直接存整个对象树快照。

每个命令包含：

- `type`
- `payload`
- `apply()`
- `revert()`
- `mergeKey`，用于拖拽等连续动作合并历史记录

好处：

- 历史记录更稳定
- 后续可扩展协作操作日志
- 可复用到宏命令、回放与操作审计

## 9. 规则引擎设计

### 9.1 ERC

处理：

- 未连接引脚
- 电源冲突
- 网络悬空
- 重复位号
- 缺失封装

### 9.2 DRC

处理：

- 线宽不符合规则
- 间距冲突
- 过孔尺寸非法
- 走线越板框
- 铜皮与网络冲突

### 9.3 执行方式

- 编辑中做增量校验
- 保存/导出前做全量校验
- 规则结果以对象引用和定位信息形式返回，便于跳转

## 10. 本地优先与云端扩展

### 10.1 V1 本地优先

- 工程保存在本地文件系统
- 元件库保存在本地目录
- 云端仅作为未来扩展，不作为必需运行依赖

### 10.2 V2 云端能力

- 工程元数据、评论、版本、共享权限
- 库中心与审批流程
- 设计审阅与发布记录

本地与云端关系建议采用：

- 本地工程为真实编辑源
- 云端存储版本快照与协作元数据
- 同步层通过文档版本号和操作日志进行合并

## 11. 技术选型建议

### 11.1 客户端

- `React + TypeScript`
- `Tauri` 作为桌面容器
- `Canvas/WebGL` 作为图形渲染层

### 11.2 领域内核

- 前期可用 `TypeScript` 构建模型和命令系统
- 性能热点逐步迁移到 `Rust`
- 通过 `WASM` 暴露几何运算、规则计算和导出能力

### 11.3 后端

- 没有云端需求时可以暂不引入
- 若进入协作阶段，推荐 `Node.js` 或 `Go`

## 12. 架构决策清单

当前建议固定的关键决策：

- 工程文件采用文本格式，优先 JSON，后续可再演进为 JSON + 二进制资源包
- 编辑动作采用命令模式
- 领域数据统一由单一文档模型维护
- 本地优先，不让云端阻塞 MVP
- 原理图先于 PCB 落地

## 13. 后续扩展位

- 多页原理图
- 层叠与阻抗规则
- 插件 API
- CRDT/OT 协作能力
- 第三方格式导入导出
