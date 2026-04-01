# ECU Demo 文档索引

本仓库用于规划一个面向电路原理图与 PCB 设计的平台，目标是形成一套可以直接进入 MVP 开发的基础文档，而不是停留在概念层面的想法记录。

当前文档包含：

- [产品需求文档](./docs/prd.md)
- [用例文档](./docs/use-cases.md)
- [原理图功能设计](./docs/functional-design-schematic.md)
- [PCB 功能设计](./docs/functional-design-pcb.md)
- [系统架构设计](./docs/system-architecture.md)
- [详细架构设计](./docs/detailed-architecture.md)
- [数据模型与文件格式设计](./docs/data-model-and-file-format.md)
- [数据库与云端协作设计](./docs/database-design.md)
- [交互与命令系统设计](./docs/interaction-and-command-design.md)
- [库设计](./docs/library-design.md)
- [ERC/DRC 规则设计](./docs/rules-design.md)
- [导出中心设计](./docs/export-center-design.md)
- [测试与验收设计](./docs/test-and-acceptance.md)
- [React + Tauri MVP 项目骨架](./docs/mvp-scaffold.md)
- [Mock 与适配器分层策略](./docs/mock-and-adapter-strategy.md)
- [研发资料清单](./docs/reference-materials.md)
- [开源资源与选型建议](./docs/open-source-resources.md)
- [ADR 决策记录](./docs/adr/README.md)

建议阅读顺序：

1. 先看 PRD，确认产品边界和 MVP 范围。
2. 再看用例与原理图功能设计，明确第一阶段具体要做什么。
3. 再看 PCB 功能设计、库设计、规则设计和导出中心设计，补齐各子系统边界。
4. 再看系统架构和详细架构，明确模块边界与接口关系。
5. 然后看数据模型与文件格式，作为编辑器和导入导出的统一契约。
6. 再看交互与命令系统设计、测试与验收设计，确定开发与验证标准。
7. 再看 ADR，固定关键技术决策。
8. 如果要做云端和协作，再看数据库设计。
9. 再看 Mock 与适配器分层策略，确定前期如何用 mock 推进开发。
10. 再看研发资料清单和开源资源选型建议，准备规范、样例和可复用依赖。
11. 最后按 MVP 骨架文档创建工程并开始迭代。

当前版本假设：

- 第一阶段以本地单机为主，优先实现原理图编辑、网表生成、PCB 基础布局和制造输出。
- 协作、自动布线、仿真和 3D 预览均属于后续阶段，不作为首个里程碑阻塞项。
- 技术选型优先考虑 `React + TypeScript + Tauri`，领域内核可逐步下沉到 `Rust/WASM`。

建议后续把外部规范、测试样例和内部沉淀资料统一收敛到 `references/` 目录，避免资料散落在个人网盘或浏览器书签里。

当前已落地的最小代码骨架：

- `packages/shared-types`
- `packages/app-services`
- `apps/desktop`

本地运行命令：

- `pnpm dev:desktop`
- `pnpm build:desktop`
- `npm run typecheck`
