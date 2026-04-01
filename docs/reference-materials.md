# 研发资料清单

## 1. 文档目标

本文档补充项目启动阶段真正需要的研发资料，而不是泛泛而谈的阅读列表。重点覆盖：

- 制造输出与交换格式规范
- EDA 开源参考实现
- 几何与规则引擎资料
- 桌面应用与前端技术栈文档
- 建议本地归档的样例与测试集

如果你要看“哪些开源项目适合直接参考、哪些库可以实际集成、哪些许可证需要特别小心”，请同时阅读：

- [开源资源与选型建议](./open-source-resources.md)

资料按优先级分为：

- `P0`：首阶段必须用到
- `P1`：第二阶段会明显受益
- `P2`：后续扩展或专项优化时再看

## 2. P0 资料：第一阶段必须准备

### 2.1 Gerber / 制造输出规范

这些资料直接影响导出链路，不能靠猜。

1. `Gerber Layer Format Specification - Revision 2024.05`
   链接：https://www.ucamco.com/en/gerber/downloads
   用途：实现 `Gerber` 导出器、理解属性、坐标、绘图命令和图层表达。
   说明：Ucamco 下载页显示该版本发布日期为 `2024-07-03`。

2. `Gerber Job File Schema`
   链接：https://www.ucamco.com/en/gerber/downloads
   用途：如果后续要输出更完整的制造交付描述，这个 schema 很关键。
   说明：下载页显示发布日期为 `2023-08-30`。

3. `XNC Format Specification - Revision 2021.11`
   链接：https://www.ucamco.com/en/gerber/downloads
   用途：钻孔与数控相关输出的实现参考。
   说明：下载页显示发布日期为 `2021-12-06`。

4. `Gerber / XNC Test Files`
   链接：https://www.ucamco.com/en/gerber/downloads
   用途：给导出器和解析器做回归测试，不要自己凭空造测试样例。

建议动作：

- 把上述规范 PDF、schema 和 test files 下载后归档到本仓库的 `references/specs/gerber/`。
- 后续做导出功能时，所有示例和单元测试都优先对齐 Ucamco 样例。

### 2.2 PCB 设计与封装标准

这些标准决定 DRC 默认值、封装生成规则和制造兼容性。需要注意，`IPC` 大部分正式标准是付费文档，项目里至少要明确应采购哪些。

官方入口：

- `IPC Design Standards`
  链接：https://www.ipc.org/ipc-design-standards

建议优先关注：

1. `IPC-2221`
   作用：通用 PCB 设计基础规则。

2. `IPC-2222`
   作用：刚性板设计细则。

3. `IPC-2226`
   作用：HDI 设计规则，当前可先作为扩展预研资料。

4. `IPC-2152`
   作用：导线载流能力相关设计依据。

5. `IPC-7351`
   作用：表贴封装 land pattern 规则，封装库生成非常关键。

6. `IPC-2581`
   作用：制造数据交换标准，首版不必实现，但要知道它是后续可选方向。

7. `IPC-D-356`
   作用：裸板电测试数据交换格式，后续制造集成会用到。

说明：

- IPC 官方标准页当前明确列出了上述标准名称和入口。
- 对 MVP 而言，`IPC-2221`、`IPC-2152`、`IPC-7351` 最值得优先采购或获取。

### 2.3 KiCad 文件格式与官方库约定

KiCad 不是为了照抄，而是为了快速校验你的对象模型是否偏离行业常见做法。

1. `KiCad Developer Documentation - File Formats`
   链接：https://dev-docs.kicad.org/en/file-formats/
   用途：查看其 `S-Expression` 结构、原理图、板文件、符号库、封装库组织方式。
   说明：该页当前列出了 `Board File Format`、`Schematic File Format`、`Symbol Library File Format` 等入口，页面显示最后修改时间为 `2024-05-10`。

2. `KiCad Source Code`
   链接：https://gitlab.com/kicad/code/kicad
   用途：参考编辑器边界、库体系、导出路径和规则实现。

3. `KiCad Libraries`
   链接：https://gitlab.com/kicad/libraries
   用途：参考官方符号库、封装库和 3D 模型库组织方式。

4. `KiCad Library Conventions (KLC)`
   链接：https://klc.kicad.org/
   用途：作为你自己定义符号/封装命名规范、字段约定和库目录策略的外部参照。

建议动作：

- 不要直接复制 KiCad 的文件格式。
- 可以借它验证这些设计决策：
  - 符号库和封装库是否分离
  - 对象命名是否可维护
  - 工程文件是否适合版本管理

### 2.4 本地桌面技术栈资料

1. `Tauri Quick Start`
   链接：https://v2.tauri.app/start/
   用途：桌面容器基础概念、项目结构、前后端边界。

2. `Tauri Prerequisites`
   链接：https://v2.tauri.app/start/prerequisites/
   用途：跨平台开发环境准备，尤其是 Windows 构建链。

3. `Tauri Create a Project`
   链接：https://v2.tauri.app/start/create-project/
   用途：初始化项目和理解官方推荐工程结构。

说明：

- 这些文档是当前 `Tauri v2` 官方入口。
- 如果你后面确实按 `React + Tauri` 开工，这三篇是首个工程初始化前必须过一遍的。

## 3. P1 资料：第二阶段强烈建议补充

### 3.1 开源参考产品

1. `LibrePCB Documentation`
   链接：https://librepcb.org/docs/
   用途：参考一个相对现代、结构清晰的开源 EDA 产品文档体系。

2. `KiCad Download Libraries`
   链接：https://www.kicad.org/libraries/download/
   用途：了解官方库拆分方式、版本兼容和库分发策略。

这些资料的价值主要不在 UI，而在：

- 工程和库如何解耦
- 如何组织封装/符号/3D 模型
- 如何给用户稳定升级库版本

### 3.2 几何与数值稳定性

PCB/CAD 工具很容易在这里翻车。真正难的是数值精度和几何鲁棒性。

1. `Fast Robust Predicates for Computational Geometry`
   链接：https://www.cs.cmu.edu/~quake/robust.html
   用途：理解方向判断、点在线段哪一侧、点是否在圆内等基础几何判断为何会因为浮点误差出错。

2. `Clipper2`
   链接：https://angusj.com/clipper2/Docs/Overview.htm
   用途：铜皮布尔运算、区域裁剪、偏移、外扩和多边形处理的参考库。

建议动作：

- 首版内部坐标系统尽量采用整数基础单位，不要用浮点当主存储。
- 即便不直接用 Clipper2，也要按它解决的问题域来设计你的多边形处理边界。

### 3.3 React 在重型编辑器场景的资料

原理图和 PCB 编辑器不是普通后台管理页面。高频交互和大状态量下，React 使用方式不对会很快卡死。

1. `useEffectEvent`
   链接：https://react.dev/reference/react/useEffectEvent
   用途：减少 effect 与事件逻辑耦合。

2. `useTransition`
   链接：https://react.dev/reference/react/useTransition
   用途：把非关键 UI 更新标记为低优先级，避免大状态切换阻塞交互。

3. `useDeferredValue`
   链接：https://react.dev/reference/react/useDeferredValue
   用途：延迟昂贵面板或列表渲染，保持主编辑操作流畅。

说明：

- 这些不是 EDA 专用资料，但对“属性面板、搜索、层列表、规则面板”这类重 UI 模块很重要。
- 画布渲染仍然应主要放在 `Canvas/WebGL`，不要试图用 React 管所有图元。

### 3.4 Canvas / 绘图基础资料

1. `Canvas API`
   链接：https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API

2. `Canvas tutorial`
   链接：https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial

用途：

- 快速搭建原理图 MVP 的 2D 画布能力
- 验证坐标变换、绘制批次和命中层分离策略

## 4. P2 资料：后续优化与下沉到 Rust/WASM 时使用

### 4.1 Rust 与 WebAssembly

当你把规则计算、几何运算、导出器或大批量对象处理逐步迁移到 `Rust/WASM` 时，再集中引入这组资料。

1. `Rust and WebAssembly Book`
   链接：https://rustwasm.github.io/book/

2. `wasm-bindgen Guide`
   链接：https://wasm-bindgen.github.io/wasm-bindgen/

3. `wasm-bindgen CLI`
   链接：https://wasm-bindgen.github.io/wasm-bindgen/reference/cli.html

用途：

- 理解 Rust 和前端之间的数据边界
- 设计 `WASM` 输出方式和 JS glue code
- 控制类型映射和二进制体积

注意：

- 不建议在第一个月就引入 `Rust/WASM`，否则你会在工程复杂度上提前透支。
- 先用 TypeScript 验证对象模型和命令系统，再迁移热点模块更稳。

## 5. 建议收集的样例与测试资产

光有文档不够，EDA 平台很依赖真实样例。

### 5.1 应该收集的样例类型

- 简单原理图样例：电源、MCU、传感器、接口板
- 简单 PCB 样例：2 层控制板、小型电源板
- Gerber / Drill 输出样例
- 符号库样例
- 封装库样例
- 规则冲突样例

### 5.2 推荐来源

1. `Ucamco Test Files`
   链接：https://www.ucamco.com/en/gerber/downloads

2. `KiCad Libraries / Templates`
   链接：https://www.kicad.org/libraries/download/

3. `LibrePCB 文档与样例工程`
   链接：https://librepcb.org/docs/

### 5.3 用法建议

- 把样例分成 `golden samples` 和 `stress samples`。
- `golden samples` 用于导出结果对比。
- `stress samples` 用于测试大画布、密集封装、复杂铜皮和规则校验。

## 6. 建议本地资料目录

建议后续在仓库下建立如下资料目录，而不是把资料散落在个人环境中：

```text
references/
  specs/
    gerber/
    ipc/
  samples/
    schematics/
    boards/
    gerber/
  libraries/
    symbols/
    footprints/
  notes/
    research-notes.md
```

归档原则：

- 规格文档记录来源网址和下载日期
- 测试样例记录来源、用途和期望结果
- 内部研究笔记与外部原始资料分开存放

## 7. 建议阅读顺序

如果你现在就准备开工，按这个顺序最省时间：

1. 先看 `Tauri` 官方启动文档，明确工程怎么起。
2. 再看 `KiCad File Formats`，校验你的对象模型边界。
3. 同时把 `Gerber` 和 `XNC` 规范下载下来，避免导出链路后面返工。
4. 再补 `IPC-2221 / IPC-2152 / IPC-7351` 这组标准。
5. 进入几何和规则实现前，再看 `Shewchuk` 与 `Clipper2`。
6. 真到性能热点无法承受时，再引入 `Rust/WASM`。

## 8. 当前结论

对这个项目来说，最值得马上补齐的资料不是“某本 CAD 教程”，而是下面这组：

- `Gerber / XNC` 官方规范和测试文件
- `IPC-2221 / IPC-2152 / IPC-7351`
- `KiCad File Formats + KLC + 官方库`
- `Tauri v2` 官方启动文档
- `Shewchuk + Clipper2`

这组资料基本决定了你的平台在以下方面会不会少走弯路：

- 数据模型是否稳
- 导出格式是否可靠
- 库结构是否可维护
- 几何运算是否容易出错
- 工程骨架是否能承接后续扩展
