# 数据库与云端协作设计

## 1. 目标

本文档描述平台从本地优先演进到云端项目管理和协作时的数据库设计。第一阶段可以完全不依赖数据库，但从第二阶段开始，项目元数据、库中心、版本快照与协作评论都需要稳定的数据层承接。

## 2. 阶段原则

### 2.1 V0 到 V1

- 不要求数据库作为本地编辑必需依赖
- 工程文件是唯一真实设计源
- 本地文件系统负责持久化设计内容

### 2.2 V2 之后

- 数据库存工程元数据、版本信息、权限与审阅数据
- 大对象文件存对象存储
- 云端不直接替代本地编辑器内存模型

## 3. 总体设计

建议采用：

- `PostgreSQL` 存结构化元数据
- `Object Storage` 存工程快照、导出产物和库附件
- `Redis` 作为会话缓存或任务队列辅助

```mermaid
flowchart LR
    CLIENT[Desktop Client]
    API[API Service]
    DB[(PostgreSQL)]
    OSS[(Object Storage)]
    QUEUE[(Queue/Redis)]

    CLIENT --> API
    API --> DB
    API --> OSS
    API --> QUEUE
```

## 4. 存储边界

### 4.1 PostgreSQL 适合存储

- 用户
- 组织与团队
- 工程元数据
- 工程版本索引
- 权限
- 评论与审阅记录
- 库条目索引
- 导出任务记录

### 4.2 对象存储适合存储

- 工程快照压缩包
- 原理图/PCB 版本文件
- BOM/Gerber/坐标文件导出结果
- 库资源附件，例如 3D 模型和图片

## 5. 逻辑表设计

### 5.1 users

字段建议：

- `id`
- `email`
- `name`
- `avatar_url`
- `status`
- `created_at`
- `updated_at`

### 5.2 organizations

字段建议：

- `id`
- `name`
- `slug`
- `created_at`
- `updated_at`

### 5.3 organization_members

字段建议：

- `id`
- `organization_id`
- `user_id`
- `role`
- `created_at`

### 5.4 projects

字段建议：

- `id`
- `organization_id`
- `name`
- `slug`
- `description`
- `owner_user_id`
- `default_branch`
- `head_version_id`
- `visibility`
- `created_at`
- `updated_at`

### 5.5 project_versions

字段建议：

- `id`
- `project_id`
- `version_no`
- `snapshot_object_key`
- `base_version_id`
- `created_by`
- `message`
- `created_at`

说明：

- `snapshot_object_key` 指向对象存储中的压缩工程包
- `base_version_id` 用于表示该版本基于哪个版本演化

### 5.6 project_branches

字段建议：

- `id`
- `project_id`
- `name`
- `head_version_id`
- `created_by`
- `created_at`

### 5.7 project_permissions

字段建议：

- `id`
- `project_id`
- `subject_type`
- `subject_id`
- `permission`
- `created_at`

### 5.8 libraries

字段建议：

- `id`
- `organization_id`
- `name`
- `type`
- `description`
- `visibility`
- `created_at`
- `updated_at`

### 5.9 library_items

字段建议：

- `id`
- `library_id`
- `item_key`
- `item_type`
- `current_version_id`
- `created_at`
- `updated_at`

### 5.10 library_item_versions

字段建议：

- `id`
- `library_item_id`
- `version_no`
- `data_object_key`
- `created_by`
- `change_note`
- `created_at`

### 5.11 review_threads

字段建议：

- `id`
- `project_id`
- `version_id`
- `anchor_type`
- `anchor_ref`
- `status`
- `created_by`
- `created_at`

### 5.12 review_comments

字段建议：

- `id`
- `thread_id`
- `author_id`
- `content`
- `created_at`

### 5.13 export_jobs

字段建议：

- `id`
- `project_id`
- `version_id`
- `export_type`
- `status`
- `result_object_key`
- `requested_by`
- `created_at`
- `finished_at`

## 6. 关系说明

```mermaid
erDiagram
    users ||--o{ organization_members : joins
    organizations ||--o{ organization_members : has
    organizations ||--o{ projects : owns
    projects ||--o{ project_versions : has
    projects ||--o{ project_branches : has
    projects ||--o{ project_permissions : grants
    organizations ||--o{ libraries : owns
    libraries ||--o{ library_items : has
    library_items ||--o{ library_item_versions : has
    projects ||--o{ review_threads : has
    review_threads ||--o{ review_comments : has
    projects ||--o{ export_jobs : has
```

## 7. API 边界建议

不要直接把数据库 schema 暴露给客户端，应通过服务层提供这些能力：

- 工程列表、版本列表查询
- 上传快照、创建版本
- 下载指定版本工程文件
- 评论审阅
- 元件库检索与发布
- 导出任务提交与结果获取

## 8. 本地与云端同步策略

### 8.1 推荐模型

- 本地工程持续编辑
- 用户主动或自动创建云端版本
- 服务端存版本快照和结构化元数据
- 冲突以版本比对和后续 merge 流程解决

### 8.2 为什么不建议首版实时协作

- 原理图和 PCB 都包含复杂图形与语义状态
- 规则计算和连通性更新存在大量派生数据
- 如果没有成熟的操作模型，实时协作会迅速放大一致性问题

## 9. 安全与审计

建议保留：

- 版本创建人
- 审阅评论历史
- 导出记录
- 权限变更日志

企业场景下，这些信息通常与设计追溯和生产合规有关。

## 10. 数据库设计结论

当前最稳妥的实施方式是：

- 本地编辑不依赖数据库
- 云端数据库只保存协作与版本元数据
- 真正的设计源文件仍以工程快照形式存储

这样可以把编辑器复杂性和云端系统复杂性拆开处理，避免一开始就把平台做成“重后端依赖”的架构。
