# 原理图功能设计

## 1. 文档目标

本文档定义原理图编辑器在 MVP 阶段的功能边界、模块拆分、状态与交互要求，作为原理图实现的直接开发依据。

## 2. 范围

### 2.1 纳入本设计

- 单页原理图编辑
- 器件放置与移动
- 导线绘制
- 网络标签
- 基础图形元素
- 属性编辑
- ERC
- 保存/加载

### 2.2 不纳入本设计

- 多页原理图
- 层次化原理图
- 总线与复杂 harness
- 仿真模型绑定
- 第三方文件导入

## 3. 功能结构

```mermaid
flowchart TD
    SCH[Schematic Editor]
    CANVAS[Canvas Interaction]
    COMP[Component Placement]
    WIRE[Wire and Net]
    PROP[Property Editing]
    ERC[ERC Engine]
    IO[Save and Load]

    SCH --> CANVAS
    SCH --> COMP
    SCH --> WIRE
    SCH --> PROP
    SCH --> ERC
    SCH --> IO
```

## 4. 页面与模块

### 4.1 工作区布局

- 左侧工具栏
- 中央原理图画布
- 右侧属性面板
- 底部问题面板
- 顶部命令栏

### 4.2 模块划分

- `SchematicCanvas`
- `ComponentLibraryPicker`
- `SchematicToolbar`
- `PropertiesPanel`
- `ProblemsPanel`
- `DocumentTabs`

## 5. 功能点设计

### 5.1 工程与页面管理

功能：

- 打开默认原理图页面
- 切换当前活动页面
- 保存原理图文档状态

状态：

- `activeDocumentId`
- `dirty`
- `viewportState`

约束：

- MVP 只允许单页，但文档结构应保留多页扩展位。

### 5.2 器件放置

功能：

- 从库中搜索符号
- 放置器件
- 旋转、镜像、复制、删除
- 自动生成或保持位号

输入：

- 用户选择符号定义
- 当前鼠标位置和吸附结果

输出：

- 新建或修改 `ComponentInstance`

约束：

- 放置阶段必须有预览态
- 放置动作必须可撤销

### 5.3 选择与编辑

功能：

- 单选、多选、框选
- 拖拽移动
- 删除
- 对齐到网格

状态：

- `selection`
- `hoverTarget`
- `transformPreview`

约束：

- 选择结果由 `SelectionManager` 统一维护
- 组件不应直接管理领域状态

### 5.4 导线绘制

功能：

- 从引脚、节点、导线端点开始连线
- 折线路径绘制
- 自动节点吸附
- 导线中断、取消、结束

输入：

- 起点命中结果
- 鼠标路径
- 当前工具状态

输出：

- 新建或修改 `Wire`

约束：

- 导线最终路径应按折线段存储
- 仅在满足连接命中规则时建立电气连接

### 5.5 网络标签

功能：

- 放置网络标签
- 重命名网络
- 将不连续几何对象逻辑归并为同名网络

约束：

- 标签影响网络推导，但不直接替代导线。

### 5.6 属性面板

支持字段：

- 位号
- 值
- 封装
- 注释
- 自定义字段

交互规则：

- 单选时显示实例完整属性
- 多选时只显示可批量修改字段
- 编辑提交采用命令方式写入

### 5.7 ERC

首版规则：

- 未连接引脚
- 重复位号
- 缺失封装
- 悬空网络

触发方式：

- 手动运行
- 保存前自动运行
- 明显结构变化后增量刷新

输出：

- 问题列表
- 级别
- 锚点对象引用
- 说明文案

## 6. 数据流

### 6.1 器件放置

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant Core
    participant Domain

    User->>UI: 选择符号并点击画布
    UI->>Core: Dispatch PlaceComponentCommand
    Core->>Domain: Create ComponentInstance
    Domain-->>Core: Updated Schematic State
    Core-->>UI: Re-render Canvas and Panels
```

### 6.2 导线绘制与网络推导

```mermaid
flowchart LR
    W[Wire Edit]
    C[Connectivity Builder]
    N[Derived Nets]
    E[ERC Engine]

    W --> C
    C --> N
    N --> E
```

## 7. 权限与校验边界

即使是本地单机产品，也要区分这些边界：

- UI 可发起编辑命令，但不能直接改文档对象
- 领域层负责合法性校验
- 文件层负责 schema 校验和迁移

## 8. 错误与空状态

### 8.1 空白页面

- 首次新建工程时显示空白网格和简短操作提示

### 8.2 缺失库条目

- 符号或封装引用失效时，在画布和属性面板同时标记

### 8.3 保存失败

- 保留内存状态，不清空 `dirty` 标识
- 显示错误详情并允许重试

## 9. 性能要求

- 常见对象选择与拖拽操作应保持即时反馈
- 原理图局部编辑不应触发整页全量重算
- 网格、导线和器件渲染应支持分层刷新

## 10. 交付标准

原理图功能完成的判定标准：

- 能从库中放置器件
- 能通过导线与标签形成网络
- 能编辑位号、值、封装等属性
- 能保存并重新加载
- 能运行 ERC 并定位错误
- 能输出给 PCB 同步所需的网表基础数据
