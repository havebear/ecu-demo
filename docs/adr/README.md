# ADR 决策记录

当前目录用于记录关键技术决策，避免随着讨论和实现推进而出现“当初为什么这样选”无人能回答的情况。

建议规则：

- 一个 ADR 只记录一个核心决策
- 记录背景、决策、后果和替代方案
- 决策发生变化时新增 supersede ADR，而不是直接覆盖历史

当前已记录：

- [0001 本地优先工程模型](./0001-local-first-project-model.md)
- [0002 工程文件采用文本 JSON 结构](./0002-json-project-format.md)
- [0003 桌面壳采用 React + Tauri](./0003-react-tauri-shell.md)
- [0004 编辑动作采用命令模式](./0004-command-based-editing.md)
