# 导出中心设计

## 1. 文档目标

本文档定义导出中心在 MVP 阶段的输入、输出、流程、失败处理和测试边界，覆盖 `BOM`、`Gerber`、`Drill` 和坐标文件导出。

## 2. 设计原则

- 导出器只消费规范化文档模型，不直接读取 UI 状态
- 导出前执行最小必要条件检查
- 导出结果应可追踪来源工程、版本和时间
- 导出失败必须给出明确原因，不能只返回空文件

## 3. 导出对象

### 3.1 BOM

输入来源：

- 原理图器件实例
- 封装映射
- 自定义字段

输出格式：

- `CSV`
- 后续可扩展 `XLSX`

### 3.2 Gerber

输入来源：

- 板框
- 图层对象
- 铜层几何
- 丝印和阻焊图层

输出格式：

- 每层一个 `Gerber` 文件

### 3.3 Drill

输入来源：

- `Via`
- `Pad` 钻孔定义

输出格式：

- `Excellon` 或兼容钻孔输出

### 3.4 Pick and Place

输入来源：

- 封装实例位置
- 旋转角度
- 所在面

输出格式：

- `CSV`

## 4. 模块结构

```mermaid
flowchart TD
    EXPORT[Export Center]
    PRE[Pre-check]
    BOM[BOM Exporter]
    GERBER[Gerber Exporter]
    DRILL[Drill Exporter]
    PNP[Pick and Place Exporter]
    REPORT[Export Report]

    EXPORT --> PRE
    EXPORT --> BOM
    EXPORT --> GERBER
    EXPORT --> DRILL
    EXPORT --> PNP
    EXPORT --> REPORT
```

## 5. 导出前检查

### 5.1 BOM 检查

- 是否存在器件实例
- 位号是否完整
- 封装字段是否缺失

### 5.2 制造导出检查

- 板框是否存在
- 铜层和必要图层是否可访问
- 钻孔对象是否有效
- 是否存在阻塞级 DRC 问题

建议策略：

- `error` 级问题阻止导出
- `warning` 级问题允许导出，但需写入报告

## 6. BOM 导出设计

### 6.1 字段建议

- `Reference`
- `Value`
- `Footprint`
- `Quantity`
- `Comment`
- `PartNumber`
- `Manufacturer`

### 6.2 聚合规则

- 默认按 `Value + Footprint + PartNumber` 聚合
- 保留 `Reference` 列表
- 允许后续扩展自定义聚合规则

### 6.3 异常处理

- 某些字段缺失时允许导出，但报告缺失字段

## 7. Gerber 导出设计

### 7.1 输入边界

导出器消费的应是已解析好的板图几何，而不是界面显示对象。

### 7.2 输出图层

首版建议至少支持：

- `F.Cu`
- `B.Cu`
- `F.SilkS`
- `B.SilkS`
- `F.Mask`
- `B.Mask`
- `Edge.Cuts`

### 7.3 产物组织

建议导出目录：

```text
outputs/
  gerber/
    project-F_Cu.gbr
    project-B_Cu.gbr
    project-Edge_Cuts.gbr
  drill/
    project.drl
  assembly/
    project-pos.csv
  bom/
    project-bom.csv
  report/
    export-report.json
```

### 7.4 导出报告

记录：

- 导出时间
- 工程名
- 文档版本
- 导出图层列表
- 告警与错误

## 8. Drill 导出设计

规则：

- 统计所有需要钻孔的对象
- 输出孔径、位置、工具信息
- 保证孔位与板文档对象一一对应

异常：

- 非法孔径或缺失钻孔参数时阻止导出

## 9. 坐标文件导出设计

字段建议：

- `Reference`
- `X`
- `Y`
- `Rotation`
- `Side`
- `Footprint`

规则：

- 仅导出已参与布局的封装实例
- 被标记为不贴片的器件可排除

## 10. 接口草案

```ts
export interface ExportRequest {
  projectId: string;
  boardId: string;
  outputDir: string;
  targets: ExportTarget[];
}

export interface ExportResult {
  success: boolean;
  files: string[];
  warnings: string[];
  errors: string[];
}
```

## 11. 失败处理

- 单个导出器失败时，应明确指出失败模块
- 若用户选择批量导出，允许返回部分成功结果
- 所有失败应写入导出报告

## 12. 验收标准

- BOM 字段与聚合逻辑稳定
- Gerber 图层导出完整
- Drill 孔位与板对象一致
- 坐标文件位置、旋转和面别正确
- 导出报告能说明成功与失败原因
