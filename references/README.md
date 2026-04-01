# 资料归档目录

当前目录用于后续收敛外部规范、测试样例和内部研究资料。

建议结构：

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
```

归档规则：

- 每份外部资料都记录来源链接、版本号和下载日期。
- 付费标准不要直接混入公共仓库，改为记录采购信息和访问方式。
- 样例文件需要标注用途，例如 `gerber-export-golden`、`drc-conflict-case`。
- 内部结论沉淀到 `notes/`，不要修改原始规范文件。
