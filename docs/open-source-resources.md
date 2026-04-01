# 开源资源与选型建议

## 1. 文档目标

本文档整理项目可用的开源资源，并明确它们更适合：

- 作为完整产品参考
- 作为可直接集成的基础库
- 作为测试样例和验证工具

本文档不讨论“是否另起接口服务”，只关注 EDA 平台本身可借鉴和可复用的开源资源。

## 2. 使用原则

### 2.1 先分清“参考对象”和“可嵌入依赖”

- `完整 EDA 项目` 更适合研究架构、交互、对象模型和文件格式。
- `基础算法/工具库` 更适合直接进入你的代码栈。

### 2.2 先看许可证，再决定复用方式

- `GPL` 或类似强 copyleft 项目，更适合研究设计与行为，不适合未经评估直接拷进闭源产品。
- `MIT / Apache-2.0 / ISC / BSL-1.0 / CC0` 这类更适合实际集成或商业项目使用。

### 2.3 不要把完整 EDA 工具当成 SDK

像 `KiCad`、`LibrePCB`、`Horizon EDA` 这种项目，最有价值的是：

- 看分层和模块边界
- 看文件结构和库体系
- 看规则和导出链路

而不是直接把大量代码搬进你的仓库。

## 3. 总览

| 资源 | 类型 | 主要用途 | 复用建议 | 许可提示 |
| --- | --- | --- | --- | --- |
| KiCad | 完整 EDA | 参考完整工作流、文件结构、路由与库体系 | 适合参考，不建议随便嵌代码 | 程序主体多数为 GPLv3+；官方库 CC-BY-SA 4.0 |
| LibrePCB | 完整 EDA | 参考现代工程组织、项目文件、自包含库策略 | 适合参考；测试数据和官方库更容易复用 | 应用 GPLv3；官方库 CC0-1.0 |
| Horizon EDA | 完整 EDA | 参考统一编辑器、JSON 落盘、UUID 引用、规则式 DRC | 适合参考设计思路 | 代码复用前应再次核对仓库许可证 |
| gerbv / libgerbv | 查看器/验证工具 | 验证 Gerber/Drill 输出 | 更适合做对拍与验证链路 | GPL-2.0 |
| tracespace | Gerber 工具链 | Gerber/Drill 解析、识别、渲染 | 前端工具链中很实用 | MIT |
| Clipper2 | 几何库 | 铜皮、多边形布尔、offset、裁剪 | 强烈推荐作为基础几何依赖候选 | BSL-1.0 |
| robust | 几何谓词 | 鲁棒 `orient2d` / `incircle` 判断 | 适合 Rust 内核 | MIT / Apache-2.0 |
| petgraph | 图算法 | 连通图、网表、网络遍历 | 适合 Rust 内核 | MIT / Apache-2.0 |
| rstar | 空间索引 | 命中测试、DRC 粗筛、邻近查询 | 适合 Rust 内核 | MIT / Apache-2.0 |
| Flatbush | 空间索引 | 前期 TypeScript 命中与查询 | 适合前端 MVP | ISC |
| Earcut | 三角化 | WebGL/Canvas 填充和面渲染 | 适合渲染层 | ISC |
| GeoRust `geo` | 几何算法 | 几何原语与通用算法 | 可选，适合 Rust 中层能力 | MIT / Apache-2.0 |

## 4. 完整 EDA 参考项目

### 4.1 KiCad

链接：

- 官网：https://www.kicad.org/
- 文件格式文档：https://dev-docs.kicad.org/en/file-formats/
- 源码：https://gitlab.com/kicad/code/kicad
- 库：https://gitlab.com/kicad/libraries
- KLC：https://klc.kicad.org/
- 许可证说明：https://www.kicad.org/about/licenses/

适合研究：

- 原理图、PCB、路由、库、导出的完整链路
- 文件结构和行业常见对象拆分方式
- 库命名与组织规范

当前查到的结论：

- KiCad 官方许可证页明确说明，程序主体的大部分源码以 `GPL v3 or greater` 发布。
- 同一页明确说明官方库采用 `CC-BY-SA 4.0`。
- 文件格式文档页当前仍在维护，适合作为模型边界校验资料。

建议：

- 把 KiCad 当“参考标准系”，不要当成你内部模型的直接模板。
- 如果你的产品未来可能闭源，KiCad 代码更适合学习，不适合未经评估直接复用。

### 4.2 LibrePCB

链接：

- 官网文档：https://librepcb.org/docs/
- 文件格式说明：https://librepcb.org/features/file-format/
- 许可证页：https://librepcb.org/license/
- 源码：https://github.com/LibrePCB/LibrePCB
- 测试数据：https://github.com/LibrePCB/librepcb-test-data

适合研究：

- 自包含工程文件
- 项目与库如何一起分发
- 稳定版本化文件格式如何设计

当前查到的结论：

- LibrePCB 官方文件格式页强调其格式是 `human-readable`、`self-contained`、`strictly stable & versioned`。
- 官方许可证页明确说明应用源码为 `GPLv3`。
- 同一页明确说明官方库使用 `CC0-1.0`，这对测试和库资产参考很友好。
- GitHub 组织页显示 `librepcb-test-data` 为公开测试数据仓库，许可为 `CC0-1.0`。

建议：

- 非常值得参考它的“自包含工程”思路，尤其适合本地优先产品。
- 官方库和测试数据比应用源码更容易安全复用。

### 4.3 Horizon EDA

链接：

- 文档：https://docs.horizon-eda.org/
- 稳定文档入口：https://docs.horizon-eda.org/en/stable/
- 功能概览：https://docs.horizon-eda.org/en/latest/feature-overview.html
- 源码：https://github.com/horizon-eda/horizon

适合研究：

- 统一编辑器思路
- 零散对象如何通过 UUID 串起来
- 规则式 DRC
- 池化库管理

当前查到的结论：

- GitHub 仓库介绍中明确提到：使用 `JSON` 作为 on-disk format、所有对象通过 `UUID` 引用、采用 `OpenGL 3` 渲染、具有 `rule-based DRC`。
- 文档功能页明确展示了 pool 管理、IPC 合规模板封装、BOM 与 pick-and-place 导出等能力。

建议：

- 如果你关心“统一编辑器 + 库池 + 规则驱动”的路线，它很值得深入研究。
- 代码复用前仍应再次核对仓库许可证和第三方依赖边界。

### 4.4 gerbv / libgerbv

链接：

- 项目主页：https://gerbv.github.io/
- 源码：https://github.com/gerbv/gerbv

适合研究：

- Gerber / Excellon / CSV pick-and-place 查看和校验
- 导出结果人工对拍

当前查到的结论：

- 项目说明明确它是 `Gerber RS-274X`、`Excellon drill` 和 `CSV pick-and-place` 的查看工具。
- 仓库页明确许可证为 `GPL-2.0`。
- 文档中还明确提示：更适合作为查看可信文件的工具，处理不可信输入时应做隔离。

建议：

- 更适合作为验证链路和调试工具，而不是直接嵌入主产品。

## 5. 可直接集成的基础库

### 5.1 几何与布尔运算

#### Clipper2

链接：

- 文档：https://angusj.com/clipper2/Docs/Overview.htm
- 许可证说明：https://angusj.com/clipper2/Docs/License.htm
- 仓库：https://github.com/AngusJohnson/Clipper2

适合做：

- 铜皮布尔运算
- Keepout / Polygon 裁剪
- Offset
- 多边形简化和填充前处理

当前查到的结论：

- 官方文档明确其支持 clipping、offsetting、triangulating。
- 文档明确说明可用于商业应用。
- 官方仓库与许可证页均显示为 `Boost Software License 1.0`。

建议：

- 这是 PCB/CAD 项目里最值得优先评估的几何依赖之一。

#### GeoRust `robust`

链接：

- 仓库：https://github.com/georust/robust

适合做：

- 鲁棒几何谓词
- `orient2d`、`incircle` 等判定

当前查到的结论：

- 仓库说明明确其实现来自 Shewchuk 的 canonical predicates。
- GitHub 仓库页显示许可证为 `MIT / Apache-2.0` 双许可。

建议：

- 如果几何核心用 Rust，这个库非常值得优先纳入候选。

#### GeoRust `geo`

链接：

- 仓库：https://github.com/georust/geo

适合做：

- 一般几何原语与算法
- 中层几何能力，而不是最底层鲁棒谓词

当前查到的结论：

- 仓库页明确为 Rust geospatial primitives & algorithms。
- 许可证为 `MIT / Apache-2.0` 双许可。

建议：

- 适合补全通用算法，但不要指望它直接替代 EDA 专用几何逻辑。

### 5.2 图与连通性

#### petgraph

链接：

- 仓库：https://github.com/petgraph/petgraph

适合做：

- 网表图
- 连通性分析
- 网络遍历

当前查到的结论：

- 仓库说明其提供多种图结构和算法。
- GitHub 仓库页显示许可证为 `MIT / Apache-2.0`。

建议：

- 对 Rust 内核来说，这是网表与连接图层很实用的候选。

### 5.3 空间索引

#### rstar

链接：

- 仓库：https://github.com/georust/rstar

适合做：

- 命中测试
- 最近邻搜索
- DRC 前置候选筛选

当前查到的结论：

- 仓库说明其是 Rust 的 `R*-tree` 空间索引实现。
- 仓库页显示许可证为 `MIT / Apache-2.0`。

建议：

- 如果几何内核在 Rust，这个库优先级很高。

#### Flatbush

链接：

- 仓库：https://github.com/mourner/flatbush

适合做：

- 前端 MVP 阶段的静态空间索引
- 命中测试和矩形查询

当前查到的结论：

- 仓库说明其是非常快的静态 2D 空间索引。
- 它基于 packed Hilbert R-tree，适合大量静态对象查询。
- 仓库页显示许可证为 `ISC`。

建议：

- 前期若先用 TypeScript 做画布命中和查询，比自己手写索引更稳。

### 5.4 渲染与三角化

#### Earcut

链接：

- 仓库：https://github.com/mapbox/earcut

适合做：

- WebGL 面填充
- 多边形三角化

当前查到的结论：

- 仓库页说明其是轻量、快速的 polygon triangulation 库。
- 许可证为 `ISC`。

建议：

- 适合画布和 WebGL 填充层，不适合承担复杂布尔几何本身。

### 5.5 Gerber 工具链

#### tracespace

链接：

- 仓库：https://github.com/tracespace/tracespace

适合做：

- Gerber / Drill 识别
- 前端预览
- SVG 渲染
- 导出结果校验

当前查到的结论：

- 仓库页说明它用于生成准确的 PCB SVG 渲染。
- GitHub 仓库页显示许可证为 `MIT`。

建议：

- 对 `React + TypeScript` 技术栈很友好，适合前期快速做预览与验证工具。

## 6. 样例与测试资源

### 6.1 Ucamco Test Files

链接：

- https://www.ucamco.com/en/gerber/downloads

适合做：

- Gerber / XNC 导出结果对拍

建议：

- 这是导出链路测试最权威的样例来源。

### 6.2 LibrePCB Test Data

链接：

- https://github.com/LibrePCB/librepcb-test-data

适合做：

- 单元测试和回归测试
- 文件迁移、格式稳定性测试

当前查到的结论：

- GitHub 组织页显示该仓库是 LibrePCB 的 unit/integration test data 仓库，许可为 `CC0-1.0`。

### 6.3 KiCad Libraries / KLC

链接：

- https://gitlab.com/kicad/libraries
- https://klc.kicad.org/

适合做：

- 命名规范参考
- 库结构参考
- 人工对照样例

建议：

- 更适合做“规范参照系”，不要未经筛选直接把整套库当产品内置资产。

## 7. 对当前项目的实际建议

如果你的技术栈是 `React + Tauri + TypeScript`，并计划后续把热点模块迁到 `Rust`，最实际的组合是：

### 7.1 第一阶段

- `Ucamco`：规范和测试文件
- `tracespace`：Gerber 预览或校验辅助
- `Flatbush`：前端命中与空间查询
- `Earcut`：填充渲染

### 7.2 第二阶段

- `Clipper2`：铜皮、布尔和 offset
- `robust`：鲁棒几何谓词
- `petgraph`：网表与连通图
- `rstar`：空间索引与 DRC 粗筛

### 7.3 全程参考

- `KiCad`
- `LibrePCB`
- `Horizon EDA`

## 8. 许可证风险提示

对当前项目最重要的边界：

- `KiCad / LibrePCB / gerbv` 这类 GPL 项目更适合作为参考实现和行为对照。
- `Clipper2 / tracespace / robust / petgraph / rstar / Flatbush / Earcut / LibrePCB 官方库与测试数据` 更适合作为可复用资源候选。

如果你未来要做闭源商业产品，建议在实际引入代码前做一次单独的许可证审查。

## 9. 当前结论

最值得你马上用起来的，不是完整 EDA 大项目的源码，而是这几类资源：

- `KiCad / LibrePCB / Horizon EDA` 作为架构和对象模型参考
- `Clipper2 + robust + petgraph + rstar` 作为后续 Rust 内核候选
- `Flatbush + Earcut + tracespace` 作为前期前端工具链候选
- `Ucamco Test Files + LibrePCB Test Data` 作为测试样例来源

这样既能少走弯路，也能避免一开始就把自己绑进不合适的许可证或过重的依赖里。
