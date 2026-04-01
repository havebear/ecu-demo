# Mock 与适配器分层策略

## 1. 文档目标

本文档定义项目在没有独立接口服务的前提下，如何通过统一接口、`mock` 实现和后续 `Tauri` 真实实现推进开发，避免 UI 与底层数据源耦合。

## 2. 核心结论

- 这个项目不需要先做独立接口服务。
- 前期完全可以使用 `mock` 推进 UI、画布和工作流开发。
- 但必须先定义一层稳定的应用服务接口，不能让页面直接依赖 `mock` 数据结构或 `Tauri invoke`。

一句话约束：

- `先做接口抽象，再做 mock，再切真实实现`

## 3. 为什么这条路线更适合当前项目

EDA 桌面产品的首要难点是：

- 编辑器交互
- 对象模型
- 网表和规则
- 文件导出

这些能力本质上是本地编辑问题，不是典型的前后端分离问题。过早引入独立接口服务，收益很低，反而会多出：

- HTTP 协议定义成本
- 本地开发和调试成本
- 数据同步和状态一致性复杂度

而 `mock + 本地适配器` 的方式可以先把真正难的部分做起来。

## 4. 推荐分层

```mermaid
flowchart LR
    UI[React UI]
    APP[Application Services]
    MOCK[Mock Adapters]
    TAURI[Tauri Adapters]
    REMOTE[Remote Adapters]
    CORE[Domain and Core]

    UI --> APP
    APP --> MOCK
    APP --> TAURI
    APP -. future .-> REMOTE
    APP --> CORE
```

说明：

- `UI` 只依赖 `Application Services`
- `Application Services` 负责组织仓储、规则、导出等接口
- `Mock Adapters` 用于前期开发
- `Tauri Adapters` 用于本地真实读写
- `Remote Adapters` 仅作为未来扩展位

## 5. 该抽象哪些接口

建议至少先抽这几组接口：

- `ProjectRepository`
- `LibraryRepository`
- `RuleService`
- `ExportService`
- `RecentProjectService`

### 5.1 ProjectRepository

负责：

- 新建工程
- 打开工程
- 保存工程
- 获取最近项目

示例：

```ts
export interface ProjectRepository {
  createProject(input: CreateProjectInput): Promise<ProjectFile>;
  openProject(path: string): Promise<ProjectFile>;
  saveProject(path: string, project: ProjectFile): Promise<void>;
  listRecentProjects(): Promise<RecentProjectItem[]>;
}
```

### 5.2 LibraryRepository

负责：

- 搜索符号和封装
- 读取库条目
- 保存库条目

```ts
export interface LibraryRepository {
  searchSymbols(query: string): Promise<SymbolSearchResult[]>;
  searchFootprints(query: string): Promise<FootprintSearchResult[]>;
  getSymbol(id: string): Promise<SymbolDefinition | null>;
  getFootprint(id: string): Promise<FootprintDefinition | null>;
}
```

### 5.3 RuleService

负责：

- ERC
- DRC

```ts
export interface RuleService {
  runErc(doc: SchematicDocument): Promise<RuleIssue[]>;
  runDrc(doc: BoardDocument): Promise<RuleIssue[]>;
}
```

### 5.4 ExportService

负责：

- BOM
- Gerber
- Drill
- 坐标文件导出

```ts
export interface ExportService {
  exportBom(input: ExportBomInput): Promise<ExportResult>;
  exportManufacturing(input: ExportManufacturingInput): Promise<ExportResult>;
}
```

## 6. 先用 mock 的模块

这些模块前期最适合 mock：

- 最近项目列表
- 工程打开结果
- 库搜索结果
- ERC / DRC 结果
- 导出完成报告
- 同步报告

原因：

- 这些模块的 UI 价值很高
- 但真实实现并不影响第一阶段页面和交互联调

## 7. 不应长期只停留在 mock 的模块

这些能力必须尽快替换成真实实现：

- 工程保存 / 加载
- schema migration
- 网表生成
- 原理图到 PCB 同步
- Gerber / BOM 导出
- ERC / DRC 核心规则

原因：

- 它们决定产品闭环是否真实成立
- 如果拖太久，UI 会围绕假数据长歪

## 8. Mock 设计方式

### 8.1 原则

- mock 返回值要尽量贴近真实数据结构
- mock 也要模拟错误分支
- mock 不要直接写死在页面组件里

### 8.2 推荐目录

```text
packages/
  app-services/
    src/
      contracts/
      mock/
      tauri/
      remote/
      index.ts
```

### 8.3 推荐组织

- `contracts/` 放接口定义
- `mock/` 放开发期假实现
- `tauri/` 放本地真实实现
- `remote/` 放未来远端实现占位

## 9. Mock 应该模拟什么

除了成功结果，还要主动模拟这些情况：

- 工程打开失败
- 文件保存失败
- 库搜索无结果
- ERC / DRC 返回错误与警告混合结果
- 导出失败或部分成功

如果 mock 只有 happy path，后面切真实实现时 UI 会返工。

## 10. 从 mock 切到 Tauri 的路线

### 10.1 第一阶段

- 先定义接口
- 页面和工作流只调接口
- 默认注入 `mock adapter`

### 10.2 第二阶段

- 替换 `ProjectRepository` 为 `Tauri` 实现
- 打通本地工程创建、打开、保存

### 10.3 第三阶段

- 替换 `LibraryRepository`
- 替换 `ExportService`
- 替换 `RuleService` 中可落地的真实能力

### 10.4 第四阶段

- 若未来需要云端，再增加 `remote adapter`
- 不修改 UI 调用方式，只更换绑定实现

## 11. 依赖注入建议

不要在组件里直接 `new MockProjectRepository()`。

建议：

- 在应用启动时组装一个 `ServiceContainer`
- 页面和 hooks 通过 context 或依赖注入获取服务

示例：

```ts
export interface ServiceContainer {
  projects: ProjectRepository;
  libraries: LibraryRepository;
  rules: RuleService;
  exports: ExportService;
}
```

```ts
const services: ServiceContainer =
  runtimeMode === "mock" ? createMockServices() : createTauriServices();
```

## 12. UI 层约束

页面组件必须遵守：

- 不直接调用 `fetch`
- 不直接调用 `Tauri invoke`
- 不直接 import `mock data`
- 不依赖某个特定 adapter 的返回细节

页面只知道：

- 调哪个服务
- 服务成功时怎么渲染
- 服务失败时怎么提示

## 13. 测试策略

### 13.1 组件测试

- 默认注入 `mock services`
- 重点测界面状态切换和错误分支

### 13.2 集成测试

- 用 `mock -> tauri` 两套实现各跑一次关键路径

### 13.3 回归测试

- 当真实实现替换某个 mock 模块后，保留 mock 用于快速 UI 回归

## 14. 风险与防偏

### 14.1 常见错误

- 页面直接写死假数据
- mock 的数据结构和真实结构不一致
- 切 Tauri 时大量改 UI

### 14.2 防偏措施

- 接口类型放在共享层
- mock 和真实实现共用返回类型
- 每替换一个 adapter，都跑一遍相同的验收用例

## 15. 当前推荐实施顺序

1. 先创建 `app-services/contracts`
2. 定义 `ProjectRepository`、`LibraryRepository`、`RuleService`、`ExportService`
3. 先写 `mock` 实现
4. 用 mock 把工作区、画布和面板交互跑通
5. 优先替换 `ProjectRepository`
6. 再替换 `LibraryRepository`
7. 最后替换 `RuleService` 和 `ExportService`

## 16. 当前结论

对这个项目，正确问题不是“要不要先做接口服务”，而是：

- 有没有统一接口边界
- mock 是否贴近真实能力
- UI 是否已经与具体实现解耦

只要这三点做对，你完全可以在没有独立接口服务的情况下稳定推进开发。
