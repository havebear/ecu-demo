# 数据模型与文件格式设计

## 1. 目标

本文档定义平台的核心领域对象、对象间关系、工程文件组织方式以及版本化策略。第一目标不是数据库建模，而是建立一个可支撑编辑器、规则引擎和导出链路的统一文档模型。

## 2. 设计原则

- 图形属性和电气属性同时存在于模型中。
- 原理图与 PCB 使用共享的项目根模型，但拥有各自的子文档结构。
- 所有对象使用稳定 `id`，避免通过数组下标引用。
- 文件格式必须可读、可 diff、可迁移。
- 派生数据尽量不持久化，能算出的尽量运行时计算。

## 3. 顶层模型

```json
{
  "schemaVersion": "0.1.0",
  "project": {
    "id": "proj_01",
    "name": "motor-controller",
    "units": {
      "length": "mm",
      "grid": 1.27
    },
    "meta": {
      "author": "team-a",
      "createdAt": "2026-04-01T00:00:00Z",
      "updatedAt": "2026-04-01T00:00:00Z"
    },
    "schematics": [],
    "boards": [],
    "libraries": [],
    "settings": {}
  }
}
```

## 4. 领域对象

### 4.1 Project

字段建议：

- `id`
- `name`
- `description`
- `units`
- `meta`
- `schematics`
- `boards`
- `libraryRefs`
- `settings`

### 4.2 SchematicDocument

代表一张原理图页面。

字段建议：

- `id`
- `name`
- `pageSize`
- `grid`
- `components`
- `wires`
- `junctions`
- `labels`
- `graphics`

### 4.3 ComponentInstance

表示某个符号在原理图中的一次实例化。

字段建议：

- `id`
- `symbolRef`
- `reference`
- `value`
- `footprintRef`
- `position`
- `rotation`
- `mirror`
- `fields`
- `pinOverrides`

### 4.4 Wire

字段建议：

- `id`
- `points`
- `netHint`
- `style`

### 4.5 Net

建议把 `Net` 视为派生对象，而不是人工直接编辑对象。

字段建议：

- `id`
- `name`
- `memberRefs`
- `classRef`

### 4.6 BoardDocument

字段建议：

- `id`
- `name`
- `outline`
- `stackup`
- `components`
- `tracks`
- `vias`
- `zones`
- `text`
- `rules`

### 4.7 FootprintInstance

字段建议：

- `id`
- `componentRef`
- `footprintRef`
- `position`
- `rotation`
- `side`
- `locked`

### 4.8 Track / Via / Pad / Zone

这些对象都应至少具备：

- `id`
- `layer`
- `netRef`
- `geometry`
- `ruleOverrides`

## 5. 对象关系

```mermaid
classDiagram
    class Project
    class SchematicDocument
    class BoardDocument
    class ComponentInstance
    class SymbolDefinition
    class FootprintDefinition
    class Net

    Project --> SchematicDocument
    Project --> BoardDocument
    SchematicDocument --> ComponentInstance
    ComponentInstance --> SymbolDefinition
    ComponentInstance --> FootprintDefinition
    SchematicDocument --> Net
    BoardDocument --> Net
```

## 6. 原理图模型细节

### 6.1 引脚

引脚定义应保存在符号定义中，而不是实例上直接复制。实例只存与该次放置有关的重写字段。

示例：

```json
{
  "id": "pin_1",
  "name": "VCC",
  "number": "1",
  "type": "power_in",
  "position": { "x": 0, "y": 0 },
  "orientation": "right"
}
```

### 6.2 节点与连通性

建议运行时根据以下信息推导网络：

- 导线端点重合
- 导线与节点重合
- 导线与引脚命中
- 同名网络标签

不要把所有网表关系都人工写入文件，否则容易导致编辑后脏数据残留。

## 7. PCB 模型细节

### 7.1 坐标与单位

- 内部统一使用 `nm` 或 `um` 级整数坐标，避免浮点误差。
- UI 层负责显示为 `mm` 或 `mil`。
- 文件格式可序列化为整数基础单位，并带显示单位元数据。

### 7.2 层模型

首版建议固定支持：

- `F.Cu`
- `B.Cu`
- `F.SilkS`
- `B.SilkS`
- `F.Mask`
- `B.Mask`
- `Edge.Cuts`

示例：

```json
{
  "stackup": {
    "layers": [
      { "id": "F.Cu", "kind": "copper", "index": 0 },
      { "id": "B.Cu", "kind": "copper", "index": 1 }
    ]
  }
}
```

### 7.3 规则绑定

规则应支持三层作用域：

- 全局规则
- 网络类规则
- 对象级覆盖规则

## 8. 库文件设计

建议将符号库和封装库分离：

- `*.symbollib.json`
- `*.footprintlib.json`

### 8.1 符号库示例

```json
{
  "schemaVersion": "0.1.0",
  "libraryType": "symbol",
  "name": "base-symbols",
  "items": [
    {
      "id": "sym_resistor_0603",
      "name": "Resistor",
      "pins": []
    }
  ]
}
```

### 8.2 封装库示例

```json
{
  "schemaVersion": "0.1.0",
  "libraryType": "footprint",
  "name": "base-footprints",
  "items": [
    {
      "id": "fp_resistor_0603",
      "name": "R_0603",
      "pads": []
    }
  ]
}
```

## 9. 工程目录结构建议

```text
project-root/
  project.ecu.json
  schematics/
    main.sch.json
  boards/
    main.pcb.json
  libraries/
    project.symbollib.json
    project.footprintlib.json
  outputs/
  assets/
```

其中：

- `project.ecu.json` 存工程级元数据和索引
- 子文档按功能拆分，避免单文件过大
- 输出文件和工程源文件分离

## 10. 文件版本化与迁移

每个文件必须包含：

- `schemaVersion`
- `documentType`
- `createdWith`

迁移策略建议：

- 仅支持从旧版本自动升级到当前版本
- 尽量避免自动降级
- 每个 schema 版本升级写独立 migration

示例：

```json
{
  "schemaVersion": "0.2.0",
  "documentType": "schematic",
  "createdWith": "ecu-demo/0.2.1"
}
```

## 11. 命令与持久化边界

编辑时使用命令对象，不直接把命令存到工程文件中。

推荐边界：

- 工程文件只保存结果状态
- 会话层可保存短期 undo/redo 历史
- 若未来要做协作，再把命令日志或操作事件转为独立同步层数据

## 12. 派生数据

建议不写入工程文件的内容：

- 原理图解析后的 Netlist
- ERC/DRC 即时结果
- 命中缓存
- 渲染缓存

建议仅在导出或缓存文件中出现。

## 13. TypeScript 接口草案

```ts
export interface ProjectFile {
  schemaVersion: string;
  documentType: "project";
  project: Project;
}

export interface Project {
  id: string;
  name: string;
  units: UnitSettings;
  meta: ProjectMeta;
  schematics: SchematicRef[];
  boards: BoardRef[];
  libraryRefs: LibraryRef[];
  settings: ProjectSettings;
}

export interface SchematicDocument {
  id: string;
  name: string;
  pageSize: string;
  grid: number;
  components: ComponentInstance[];
  wires: Wire[];
  junctions: Junction[];
  labels: NetLabel[];
}

export interface BoardDocument {
  id: string;
  name: string;
  outline: BoardOutline;
  stackup: LayerStack;
  components: FootprintInstance[];
  tracks: Track[];
  vias: Via[];
  zones: Zone[];
  rules: RuleSet;
}
```

## 14. 当前阶段必须先冻结的契约

在开始编码前，至少先冻结以下内容：

- 顶层工程目录结构
- 原理图组件、导线、标签的数据结构
- PCB 中组件、走线、过孔、层的数据结构
- 对象 `id` 规则
- 单位系统
- schema version 写法

如果这些不先固定，后续 UI、规则和导出都会反复返工。
