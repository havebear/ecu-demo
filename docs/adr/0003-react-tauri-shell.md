# ADR-0003 桌面壳采用 React + Tauri

## 状态

Accepted

## 背景

平台需要桌面文件访问能力、较现代的 UI 组织方式和跨平台扩展空间，同时希望避免 Electron 级别的运行时负担。

## 决策

桌面应用壳采用 `Tauri`，UI 层采用 `React + TypeScript`。画布绘制使用 `Canvas/WebGL`，而不是 DOM 图元。

## 影响

- 可以较轻量地获取桌面能力
- React 适合复杂面板和状态组织
- 需要明确 Tauri 与前端的边界
- 部分生态和调试方式与 Electron 不同

## 替代方案

- Electron
- Qt/QML
- 纯 Web 浏览器应用

## 不采用原因

- Electron 资源成本更高
- Qt/QML 与当前前端技术栈距离较远
- 纯 Web 不满足本地文件和桌面优先诉求
