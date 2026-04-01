# PCB 功能设计

## 1. 文档目标

本文档定义 PCB 编辑器在 MVP 阶段的功能范围、模块拆分、状态流、交互边界和交付标准，作为 PCB 布局与布线实现的直接依据。

## 2. 范围

### 2.1 纳入本设计

- 2 层板编辑
- 板框定义
- 器件摆放
- 手工布线
- Via 放置
- 基础铜皮
- 图层显示控制
- 基础 DRC
- 制造导出前检查

### 2.2 不纳入本设计

- 自动布线
- 差分对
- 长度匹配
- 蛇形走线
- 盲埋孔
- 阻抗控制
- 3D 预览

## 3. 功能结构

```mermaid
flowchart TD
    PCB[PCB Editor]
    BOARD[Board Outline]
    PLACE[Component Placement]
    ROUTE[Manual Routing]
    VIA[Via Handling]
    ZONE[Zone and Copper]
    LAYER[Layer Visibility]
    DRC[DRC Engine]

    PCB --> BOARD
    PCB --> PLACE
    PCB --> ROUTE
    PCB --> VIA
    PCB --> ZONE
    PCB --> LAYER
    PCB --> DRC
```

## 4. 页面与模块

### 4.1 工作区布局

- 左侧 PCB 工具栏
- 中央板图画布
- 右侧属性面板
- 右下角图层面板
- 底部 DRC 问题面板
- 顶部同步与导出入口

### 4.2 模块划分

- `PcbCanvas`
- `LayerPanel`
- `BoardToolbar`
- `PropertiesPanel`
- `ProblemsPanel`
- `SyncReportPanel`

## 5. 功能点设计

### 5.1 原理图同步进入 PCB

功能：

- 从原理图同步器件、封装引用和网络关系
- 为新同步的封装实例生成初始位置
- 生成同步报告

输入：

- 网表
- 封装映射
- 板文档现有内容

输出：

- 新的或更新后的 `FootprintInstance`
- 板级网络引用
- 同步状态

约束：

- 同步是显式动作，不做后台实时双向联动
- 丢失封装时必须阻止同步完成

### 5.2 板框定义

功能：

- 创建矩形或基础多边形板框
- 编辑板框顶点
- 显示板框尺寸

输出：

- `BoardOutline`

约束：

- 首版只支持单一闭合板框
- 板框必须位于 `Edge.Cuts`

### 5.3 器件摆放

功能：

- 拖拽封装
- 旋转
- 翻面
- 锁定
- 多选移动

状态：

- `selection`
- `placementPreview`
- `activeSide`

约束：

- 锁定器件默认不允许拖动
- 翻面应同步变更器件所在面

### 5.4 手工布线

功能：

- 从 Pad 或已有走线端点开始布线
- 按折线路径创建 `Track`
- 插入 `Via`
- 完成或取消当前走线

输入：

- 当前活动网络
- 起点命中结果
- 当前图层
- 规则参数

输出：

- `Track`
- `Via`

约束：

- 走线对象必须绑定 `netRef`
- 若用户从非合法起点开始，系统不应创建电气走线

### 5.5 铜皮与填充区域

功能：

- 绘制基础闭合区域
- 指定关联网络
- 执行填充或重填

输出：

- `Zone`

约束：

- 首版可先支持简单填充，不强求复杂岛屿处理
- `Zone` 应保留重算入口

### 5.6 图层管理

首版建议支持：

- `F.Cu`
- `B.Cu`
- `F.SilkS`
- `B.SilkS`
- `F.Mask`
- `B.Mask`
- `Edge.Cuts`

功能：

- 图层显隐
- 当前活动层切换
- 层颜色配置

约束：

- 活动层切换不应修改已有对象所属图层

### 5.7 DRC

首版规则：

- 线宽不满足规则
- 不同网络间距不足
- 过孔尺寸非法
- 走线越板框
- 器件或铜皮越界

触发方式：

- 手动运行全量 DRC
- 关键结构变化后标记待刷新

输出：

- 问题列表
- 锚点对象
- 问题定位与说明

## 6. 数据流

### 6.1 同步到 PCB

```mermaid
flowchart LR
    NET[Netlist]
    MAP[Footprint Mapping]
    MERGE[Board Sync Merge]
    PCB[Board State]

    NET --> MAP
    MAP --> MERGE
    MERGE --> PCB
```

### 6.2 布线与规则刷新

```mermaid
flowchart LR
    CMD[Route Command]
    DOC[Board Document]
    DERIVED[Derived Connectivity]
    DRC[DRC Engine]
    UI[Problems and Canvas]

    CMD --> DOC
    DOC --> DERIVED
    DERIVED --> DRC
    DRC --> UI
```

## 7. 关键状态

- `activeBoardId`
- `activeLayer`
- `selection`
- `routingSession`
- `zoneFillState`
- `syncStatus`
- `drcState`

说明：

- `routingSession` 只保存当前走线中的临时路径和合法性提示
- `drcState` 为派生状态，不直接持久化

## 8. 错误与空状态

### 8.1 未同步进入 PCB

- 板工作区可显示空白板框和“先从原理图同步”的提示

### 8.2 缺失封装

- 在同步报告、属性面板和问题面板中同时提示

### 8.3 布线非法

- 允许显示预览，但确认时若不满足最小合法条件则拒绝写入文档

## 9. 性能要求

- 常见器件拖拽与旋转保持即时反馈
- 布线预览不应因全量 DRC 卡顿
- 图层切换应避免全对象重复计算

## 10. 交付标准

- 原理图可成功同步到 PCB
- 可完成器件摆放、旋转、翻面和锁定
- 可完成基础手工布线和 Via 放置
- 可创建基本铜皮区域
- 可运行 DRC 并定位问题
- 可为导出中心提供稳定板文档输入
