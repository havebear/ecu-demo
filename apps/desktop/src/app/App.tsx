import {
  useDeferredValue,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type ReactNode,
} from "react";
import type {
  BoardDocument,
  ComponentInstance,
  ExportResult,
  FootprintInstance,
  FootprintSearchResult,
  NetLabel,
  ObjectRef,
  Point,
  ProjectFile,
  RecentProjectItem,
  RuleIssue,
  SymbolSearchResult,
  Track,
  Via,
  Wire,
  Zone,
} from "@ecu-demo/shared-types";
import type { RuntimeMode } from "./runtime";
import { useServices } from "./service-context";
import {
  isUserCancelledFilePicker,
  openLocalProjectFile,
  saveLocalProjectFile,
  saveLocalProjectFileAs,
  supportsFileSystemAccess,
  type BrowserFileHandle,
} from "./browser-file-access";
import { seedDemoProject } from "../features/demo/seed-demo-project";
import { BoardPreview, type BoardTool } from "../features/workspace/BoardPreview";
import { SchematicPreview, type SchematicTool } from "../features/workspace/SchematicPreview";
import type { WorkspaceSelection } from "../features/workspace/types";

const DEMO_PROJECT_PATH = "/mock/projects/motor-controller-demo/project.ecu.json";

export function App({ runtimeMode }: { runtimeMode: RuntimeMode }) {
  const services = useServices();
  const [currentProject, setCurrentProject] = useState<ProjectFile | null>(null);
  const [currentProjectPath, setCurrentProjectPath] = useState<string | null>(null);
  const [currentFileHandle, setCurrentFileHandle] = useState<BrowserFileHandle | null>(null);
  const [pastProjects, setPastProjects] = useState<ProjectFile[]>([]);
  const [futureProjects, setFutureProjects] = useState<ProjectFile[]>([]);
  const [recentProjects, setRecentProjects] = useState<RecentProjectItem[]>([]);
  const [statusMessage, setStatusMessage] = useState("模拟运行时已就绪。");
  const [activeView, setActiveView] = useState<"schematic" | "pcb">("schematic");
  const [selection, setSelection] = useState<WorkspaceSelection | null>(null);
  const [schematicTool, setSchematicTool] = useState<SchematicTool>("select");
  const [boardTool, setBoardTool] = useState<BoardTool>("select");
  const [searchQuery, setSearchQuery] = useState("");
  const [symbolResults, setSymbolResults] = useState<SymbolSearchResult[]>([]);
  const [footprintResults, setFootprintResults] = useState<FootprintSearchResult[]>([]);
  const [ercIssues, setErcIssues] = useState<RuleIssue[]>([]);
  const [drcIssues, setDrcIssues] = useState<RuleIssue[]>([]);
  const [lastExport, setLastExport] = useState<ExportResult | null>(null);
  const [isBusy, startTransition] = useTransition();
  const importFileInputRef = useRef<HTMLInputElement | null>(null);
  const fileSystemAccessSupported = supportsFileSystemAccess();

  const deferredSearchQuery = useDeferredValue(searchQuery);

  useEffect(() => {
    void initializeWorkspace();
  }, []);

  useEffect(() => {
    if (!currentProject) {
      return;
    }

    void runSearch(deferredSearchQuery);
  }, [currentProject, deferredSearchQuery]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      const target = event.target;

      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }

      const modifierPressed = event.metaKey || event.ctrlKey;

      if (modifierPressed && event.key.toLowerCase() === "z" && event.shiftKey) {
        event.preventDefault();
        handleRedo();
        return;
      }

      if (modifierPressed && event.key.toLowerCase() === "z") {
        event.preventDefault();
        handleUndo();
        return;
      }

      if (modifierPressed && event.key.toLowerCase() === "y") {
        event.preventDefault();
        handleRedo();
        return;
      }

      if (modifierPressed && event.key.toLowerCase() === "o") {
        event.preventDefault();
        void handleOpenLocalProjectFile();
        return;
      }

      if (modifierPressed && event.key.toLowerCase() === "s" && event.shiftKey) {
        event.preventDefault();
        void handleSaveLocalProjectAs();
        return;
      }

      if (modifierPressed && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void handleSaveLocalProject();
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        setSelection(null);

        if (activeView === "schematic") {
          setSchematicTool("select");
        } else {
          setBoardTool("select");
        }

        setStatusMessage("已取消当前工具并清除选中。");
        return;
      }

      if (!modifierPressed && event.key.toLowerCase() === "r") {
        event.preventDefault();
        handleRotateSelection(event.shiftKey ? -1 : 1);
        return;
      }

      if (!modifierPressed && event.key.toLowerCase() === "f") {
        event.preventDefault();
        handleFlipSelection();
        return;
      }

      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        handleDeleteSelection();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeView, currentFileHandle, currentProject, fileSystemAccessSupported, selection, pastProjects, futureProjects]);

  async function initializeWorkspace(): Promise<void> {
    await refreshRecentProjects();
    await loadDemoProject();
  }

  async function refreshRecentProjects(): Promise<void> {
    const items = await services.recentProjects.list();
    startTransition(() => {
      setRecentProjects(items);
    });
  }

  async function persistProject(path: string, project: ProjectFile): Promise<void> {
    try {
      await services.projects.saveProject(path, project);
      await refreshRecentProjects();
    } catch (error) {
      setStatusMessage(`保存工程失败：${toErrorMessage(error)}`);
    }
  }

  async function loadDemoProject(): Promise<void> {
    try {
      let project: ProjectFile;

      try {
        project = await services.projects.createProject({
          name: "motor-controller-demo",
          path: DEMO_PROJECT_PATH,
          author: "codex",
        });
      } catch {
        project = await services.projects.openProject(DEMO_PROJECT_PATH);
      }

      const seededProject = seedDemoProject(project);
      await services.projects.saveProject(DEMO_PROJECT_PATH, seededProject);

      startTransition(() => {
        setCurrentProject(seededProject);
        setCurrentProjectPath(DEMO_PROJECT_PATH);
        setCurrentFileHandle(null);
        setPastProjects([]);
        setFutureProjects([]);
        setSelection(null);
        setStatusMessage("已载入示例工程，操作区支持选中、高亮和问题定位。");
      });

      await refreshRecentProjects();
      await runSearch(searchQuery);
      await runInitialChecks(seededProject);
    } catch (error) {
      setStatusMessage(toErrorMessage(error));
    }
  }

  async function handleCreateDemoProject(): Promise<void> {
    await loadDemoProject();
  }

  async function handleOpenProject(path: string): Promise<void> {
    try {
      const project = await services.projects.openProject(path);

      startTransition(() => {
        setCurrentProject(project);
        setCurrentProjectPath(path);
        setCurrentFileHandle(null);
        setPastProjects([]);
        setFutureProjects([]);
        setSelection(null);
        setStatusMessage(`已从模拟路径打开工程：${path}`);
      });

      await refreshRecentProjects();
      await runSearch(searchQuery);
      await runInitialChecks(project);
    } catch (error) {
      setStatusMessage(toErrorMessage(error));
    }
  }

  function handleImportProjectClick(): void {
    importFileInputRef.current?.click();
  }

  async function handleImportProjectFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    try {
      const fileText = await file.text();
      const importedProject = parseImportedProject(fileText, file.name);
      const path = createImportedProjectPath(file.name, importedProject.project.name);

      await services.projects.saveProject(path, importedProject);

      startTransition(() => {
        setCurrentProject(importedProject);
        setCurrentProjectPath(path);
        setCurrentFileHandle(null);
        setPastProjects([]);
        setFutureProjects([]);
        setSelection(null);
        setStatusMessage(`已导入工程文件：${file.name}`);
      });

      await refreshRecentProjects();
      await runSearch(searchQuery);
      await runInitialChecks(importedProject);
    } catch (error) {
      setStatusMessage(`导入工程失败：${toErrorMessage(error)}`);
    } finally {
      event.target.value = "";
    }
  }

  function handleExportProjectJson(): void {
    if (!currentProject) {
      return;
    }

    const fileName = `${toFileSafeName(currentProject.project.name)}.ecu.json`;
    const blob = new Blob([JSON.stringify(currentProject, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
    setStatusMessage(`已导出工程文件：${fileName}`);
  }

  async function handleOpenLocalProjectFile(): Promise<void> {
    if (!fileSystemAccessSupported) {
      setStatusMessage("当前环境不支持浏览器文件系统访问。");
      return;
    }

    try {
      const { file, handle } = await openLocalProjectFile();
      const fileText = await file.text();
      const importedProject = parseImportedProject(fileText, file.name);
      const path = createImportedProjectPath(file.name, importedProject.project.name);

      await services.projects.saveProject(path, importedProject);

      startTransition(() => {
        setCurrentProject(importedProject);
        setCurrentProjectPath(path);
        setCurrentFileHandle(handle);
        setPastProjects([]);
        setFutureProjects([]);
        setSelection(null);
        setStatusMessage(`已打开本地工程：${file.name}`);
      });

      await refreshRecentProjects();
      await runSearch(searchQuery);
      await runInitialChecks(importedProject);
    } catch (error) {
      if (isUserCancelledFilePicker(error)) {
        return;
      }

      setStatusMessage(`打开本地工程失败：${toErrorMessage(error)}`);
    }
  }

  async function handleSaveLocalProject(): Promise<void> {
    if (!currentProject) {
      return;
    }

    if (!fileSystemAccessSupported) {
      setStatusMessage("当前环境不支持浏览器文件系统访问。");
      return;
    }

    if (!currentFileHandle) {
      await handleSaveLocalProjectAs();
      return;
    }

    try {
      await saveLocalProjectFile(currentFileHandle, JSON.stringify(currentProject, null, 2));
      setStatusMessage(`已保存到本地文件：${currentFileHandle.name}`);
    } catch (error) {
      if (isUserCancelledFilePicker(error)) {
        return;
      }

      setStatusMessage(`保存本地工程失败：${toErrorMessage(error)}`);
    }
  }

  async function handleSaveLocalProjectAs(): Promise<void> {
    if (!currentProject) {
      return;
    }

    if (!fileSystemAccessSupported) {
      setStatusMessage("当前环境不支持浏览器文件系统访问。");
      return;
    }

    const suggestedName = `${toFileSafeName(currentProject.project.name)}.ecu.json`;

    try {
      const handle = await saveLocalProjectFileAs(
        suggestedName,
        JSON.stringify(currentProject, null, 2),
      );
      const path = createImportedProjectPath(handle.name, currentProject.project.name);

      await services.projects.saveProject(path, currentProject);

      startTransition(() => {
        setCurrentProjectPath(path);
        setCurrentFileHandle(handle);
        setStatusMessage(`已另存为本地工程：${handle.name}`);
      });

      await refreshRecentProjects();
    } catch (error) {
      if (isUserCancelledFilePicker(error)) {
        return;
      }

      setStatusMessage(`另存为失败：${toErrorMessage(error)}`);
    }
  }

  async function runSearch(query: string): Promise<void> {
    const [symbols, footprints] = await Promise.all([
      services.libraries.searchSymbols(query),
      services.libraries.searchFootprints(query),
    ]);

    startTransition(() => {
      setSymbolResults(symbols);
      setFootprintResults(footprints);
    });
  }

  async function handleRunErc(): Promise<void> {
    if (!currentProject) {
      return;
    }

    const schematic = currentProject.project.schematics[0];

    if (!schematic) {
      setStatusMessage("当前没有可用的原理图文档。");
      return;
    }

    const issues = await services.rules.runErc(schematic);
    startTransition(() => {
      setErcIssues(issues);
      setStatusMessage(`ERC 检查完成，共发现 ${issues.length} 个问题。`);
    });
  }

  async function runInitialChecks(project: ProjectFile): Promise<void> {
    const [schematic, board] = [project.project.schematics[0], project.project.boards[0]];

    if (!schematic || !board) {
      return;
    }

    const [nextErcIssues, nextDrcIssues] = await Promise.all([
      services.rules.runErc(schematic),
      services.rules.runDrc(board),
    ]);

    startTransition(() => {
      setErcIssues(nextErcIssues);
      setDrcIssues(nextDrcIssues);
    });
  }

  async function handleRunDrc(): Promise<void> {
    if (!currentProject) {
      return;
    }

    const board = currentProject.project.boards[0];

    if (!board) {
      setStatusMessage("当前没有可用的 PCB 文档。");
      return;
    }

    const issues = await services.rules.runDrc(board);
    startTransition(() => {
      setDrcIssues(issues);
      setStatusMessage(`DRC 检查完成，共发现 ${issues.length} 个问题。`);
    });
  }

  async function handleExportBom(): Promise<void> {
    if (!currentProject) {
      return;
    }

    const result = await services.exports.exportBom({
      project: currentProject,
      outputDir: "/mock/outputs",
    });

    startTransition(() => {
      setLastExport(result);
      setStatusMessage(result.success ? "模拟 BOM 导出完成。" : "模拟 BOM 导出失败。");
    });
  }

  async function handleExportManufacturing(): Promise<void> {
    if (!currentProject) {
      return;
    }

    const board = currentProject.project.boards[0];

    if (!board) {
      setStatusMessage("当前没有可用于制造导出的板文件。");
      return;
    }

    const result = await services.exports.exportManufacturing({
      project: currentProject,
      boardId: board.id,
      outputDir: "/mock/outputs",
    });

    startTransition(() => {
      setLastExport(result);
      setStatusMessage(
        result.success ? "模拟制造文件导出完成。" : "模拟制造文件导出失败。",
      );
    });
  }

  function handleSelectionChange(nextSelection: WorkspaceSelection): void {
    setSelection(nextSelection);
    setStatusMessage(
      `已选中：${nextSelection.title}${nextSelection.subtitle ? ` / ${nextSelection.subtitle}` : ""}`,
    );
  }

  function handleIssueNavigate(issue: RuleIssue): void {
    setActiveView(issue.domain === "erc" ? "schematic" : "pcb");
    setSelection({
      ref: issue.anchorRef,
      title: issue.ruleId,
      subtitle: issue.message,
      detail: `定位对象 ${issue.anchorRef.objectId}`,
    });
    setStatusMessage(`已定位问题：${issue.ruleId}`);
  }

  function handleMoveSchematicComponent(componentId: string, position: Point): void {
    applyProjectUpdate((nextProject) => {
      const schematic = nextProject.project.schematics[0];
      const component = schematic?.components.find((item) => item.id === componentId);

      if (!component) {
        return null;
      }

      component.position = position;

      return {
        selection:
          selection?.ref.objectId === componentId
            ? {
                ...selection,
                detail: `位置 (${position.x}, ${position.y})`,
              }
            : selection,
        status: `已移动原理图器件到 (${position.x}, ${position.y})`,
      };
    });
  }

  function handleMoveBoardComponent(componentId: string, position: Point): void {
    applyProjectUpdate((nextProject) => {
      const board = nextProject.project.boards[0];
      const component = board?.components.find((item) => item.id === componentId);

      if (!component) {
        return null;
      }

      component.position = position;

      return {
        selection:
          selection?.ref.objectId === componentId
            ? {
                ...selection,
                detail: `位置 (${position.x}, ${position.y})`,
              }
            : selection,
        status: `已移动 PCB 封装到 (${position.x}, ${position.y})`,
      };
    });
  }

  function handlePlaceSchematicComponent(kind: "resistor" | "capacitor", position: Point): void {
    applyProjectUpdate((nextProject) => {
      const schematic = nextProject.project.schematics[0];

      if (!schematic) {
        return null;
      }

      const { id, reference, symbolRef, value, footprintRef, statusName } = createSchematicComponent(
        schematic,
        kind,
        position,
      );

      const selectionRef = {
        domain: "schematic" as const,
        documentId: schematic.id,
        objectId: id,
      };

      return {
        selection: {
          ref: selectionRef,
          title: reference,
          subtitle: value,
          detail: footprintRef ? `封装 ${footprintRef}` : "未分配封装",
        },
        status: `已放置${statusName} ${reference}`,
      };
    });
  }

  function handleCreateSchematicWire(points: Point[]): void {
    applyProjectUpdate((nextProject) => {
      const schematic = nextProject.project.schematics[0];

      if (!schematic) {
        return null;
      }

      const nextIndex = schematic.wires.length + 1;
      const id = `wire_${nextIndex}`;
      const netHint = `NET_${nextIndex}`;
      schematic.wires.push({
        id,
        points,
        netHint,
      });

      return {
        selection: {
          ref: {
            domain: "schematic",
            documentId: schematic.id,
            objectId: id,
          },
          title: "导线",
          subtitle: netHint,
          detail: `${points.length} 个端点`,
        },
        status: `已新增导线 ${id}`,
      };
    });
  }

  function handleCreateBoardTrack(points: Point[]): void {
    applyProjectUpdate((nextProject) => {
      const board = nextProject.project.boards[0];

      if (!board) {
        return null;
      }

      const nextIndex = board.tracks.length + 1;
      const id = `track_${nextIndex}`;
      const netRef = `ROUTE_${nextIndex}`;
      board.tracks.push({
        id,
        layer: "F.Cu",
        netRef,
        width: 0.2,
        points,
      });

      return {
        selection: {
          ref: {
            domain: "pcb",
            documentId: board.id,
            objectId: id,
          },
          title: "走线",
          subtitle: netRef,
          detail: "线宽 0.2 mm",
        },
        status: `已新增走线 ${id}`,
      };
    });
  }

  function handlePlaceBoardVia(position: Point): void {
    applyProjectUpdate((nextProject) => {
      const board = nextProject.project.boards[0];

      if (!board) {
        return null;
      }

      const nextIndex = board.vias.length + 1;
      const id = `via_${nextIndex}`;
      const netRef = `ROUTE_${nextIndex}`;
      board.vias.push({
        id,
        netRef,
        position,
        diameter: 0.45,
        drill: 0.2,
      });

      return {
        selection: {
          ref: {
            domain: "pcb",
            documentId: board.id,
            objectId: id,
          },
          title: "过孔",
          subtitle: netRef,
          detail: `位置 (${position.x}, ${position.y})`,
        },
        status: `已放置过孔 ${id}`,
      };
    });
  }

  function handlePatchSelection(patch: SelectionPatch): void {
    if (!selection) {
      return;
    }

    applyProjectUpdate((nextProject) => {
      const target = getSelectionTarget(nextProject, selection.ref);

      if (!target) {
        return null;
      }

      switch (target.kind) {
        case "schematic-component": {
          if (patch.kind !== target.kind) {
            return null;
          }

          const component = target.component;
          component.reference = patch.reference ?? component.reference;
          component.value = patch.value ?? component.value;

          if (patch.footprintRef !== undefined) {
            component.footprintRef = normalizeOptionalText(patch.footprintRef);
          }

          component.position = {
            x: patch.positionX ?? component.position.x,
            y: patch.positionY ?? component.position.y,
          };
          component.rotation = patch.rotation ?? component.rotation;
          component.mirror = patch.mirror ?? component.mirror;

          for (const board of nextProject.project.boards) {
            const linkedComponent = board.components.find((item) => item.componentRef === component.id);

            if (!linkedComponent) {
              continue;
            }

            linkedComponent.reference = component.reference;

            if (patch.footprintRef !== undefined) {
              linkedComponent.footprintRef = component.footprintRef ?? linkedComponent.footprintRef;
            }
          }

          break;
        }

        case "schematic-wire": {
          if (patch.kind !== target.kind) {
            return null;
          }

          target.wire.netHint = normalizeOptionalText(patch.netHint);
          break;
        }

        case "schematic-label": {
          if (patch.kind !== target.kind) {
            return null;
          }

          target.label.name = patch.name ?? target.label.name;
          target.label.position = {
            x: patch.positionX ?? target.label.position.x,
            y: patch.positionY ?? target.label.position.y,
          };
          break;
        }

        case "pcb-component": {
          if (patch.kind !== target.kind) {
            return null;
          }

          const component = target.component;
          component.reference = patch.reference ?? component.reference;
          component.footprintRef = patch.footprintRef ?? component.footprintRef;
          component.side = patch.side ?? component.side;
          component.locked = patch.locked ?? component.locked;
          component.position = {
            x: patch.positionX ?? component.position.x,
            y: patch.positionY ?? component.position.y,
          };
          component.rotation = patch.rotation ?? component.rotation;

          const linkedComponent = nextProject.project.schematics
            .flatMap((schematic) => schematic.components)
            .find((item) => item.id === component.componentRef);

          if (linkedComponent) {
            linkedComponent.reference = component.reference;
            linkedComponent.footprintRef = component.footprintRef;
          }

          break;
        }

        case "pcb-track": {
          if (patch.kind !== target.kind) {
            return null;
          }

          target.track.netRef = normalizeOptionalText(patch.netRef);
          target.track.width = patch.width ?? target.track.width;
          break;
        }

        case "pcb-via": {
          if (patch.kind !== target.kind) {
            return null;
          }

          target.via.netRef = normalizeOptionalText(patch.netRef);
          target.via.diameter = patch.diameter ?? target.via.diameter;
          target.via.drill = patch.drill ?? target.via.drill;
          target.via.position = {
            x: patch.positionX ?? target.via.position.x,
            y: patch.positionY ?? target.via.position.y,
          };
          break;
        }

        case "pcb-zone": {
          if (patch.kind !== target.kind) {
            return null;
          }

          target.zone.netRef = normalizeOptionalText(patch.netRef);
          break;
        }
      }

      return {
        selection: getWorkspaceSelection(nextProject, selection.ref),
        status: `已更新 ${getSelectionTargetLabel(target)}`,
      };
    });
  }

  function handleRotateSelection(direction: -1 | 1): void {
    if (!selection) {
      return;
    }

    applyProjectUpdate((nextProject) => {
      const target = getSelectionTarget(nextProject, selection.ref);

      if (!target) {
        return null;
      }

      switch (target.kind) {
        case "schematic-component": {
          target.component.rotation = normalizeRotation(target.component.rotation + direction * 90);
          break;
        }

        case "pcb-component": {
          target.component.rotation = normalizeRotation(target.component.rotation + direction * 90);
          break;
        }

        default:
          return null;
      }

      return {
        selection: getWorkspaceSelection(nextProject, selection.ref),
        status: `已旋转 ${getSelectionTargetLabel(target)} 到 ${getRotationValue(target)}°`,
      };
    });
  }

  function handleFlipSelection(): void {
    if (!selection) {
      return;
    }

    applyProjectUpdate((nextProject) => {
      const target = getSelectionTarget(nextProject, selection.ref);

      if (!target) {
        return null;
      }

      switch (target.kind) {
        case "schematic-component": {
          target.component.mirror = !target.component.mirror;
          break;
        }

        case "pcb-component": {
          target.component.side = target.component.side === "top" ? "bottom" : "top";
          break;
        }

        default:
          return null;
      }

      return {
        selection: getWorkspaceSelection(nextProject, selection.ref),
        status: `已${getFlipActionLabel(target)} ${getSelectionTargetLabel(target)}`,
      };
    });
  }

  function handleDeleteSelection(): void {
    if (!selection) {
      return;
    }

    applyProjectUpdate((nextProject) => {
      const { ref } = selection;

      if (ref.domain === "schematic") {
        const schematic = nextProject.project.schematics.find((item) => item.id === ref.documentId);

        if (!schematic) {
          return null;
        }

        const beforeCounts = [
          schematic.components.length,
          schematic.wires.length,
          schematic.labels.length,
          schematic.junctions.length,
        ];

        schematic.components = schematic.components.filter((item) => item.id !== ref.objectId);
        schematic.wires = schematic.wires.filter((item) => item.id !== ref.objectId);
        schematic.labels = schematic.labels.filter((item) => item.id !== ref.objectId);
        schematic.junctions = schematic.junctions.filter((item) => item.id !== ref.objectId);

        const afterCounts = [
          schematic.components.length,
          schematic.wires.length,
          schematic.labels.length,
          schematic.junctions.length,
        ];

        if (beforeCounts.every((count, index) => count === afterCounts[index])) {
          return null;
        }

        const board = nextProject.project.boards[0];

        if (board) {
          board.components = board.components.filter(
            (item) => item.componentRef !== ref.objectId && item.id !== ref.objectId,
          );
        }

        return {
          selection: null,
          status: `已删除原理图对象 ${ref.objectId}`,
        };
      }

      if (ref.domain === "pcb") {
        const board = nextProject.project.boards.find((item) => item.id === ref.documentId);

        if (!board) {
          return null;
        }

        const beforeCounts = [
          board.components.length,
          board.tracks.length,
          board.vias.length,
          board.zones.length,
        ];

        board.components = board.components.filter((item) => item.id !== ref.objectId);
        board.tracks = board.tracks.filter((item) => item.id !== ref.objectId);
        board.vias = board.vias.filter((item) => item.id !== ref.objectId);
        board.zones = board.zones.filter((item) => item.id !== ref.objectId);

        const afterCounts = [
          board.components.length,
          board.tracks.length,
          board.vias.length,
          board.zones.length,
        ];

        if (beforeCounts.every((count, index) => count === afterCounts[index])) {
          return null;
        }

        return {
          selection: null,
          status: `已删除 PCB 对象 ${ref.objectId}`,
        };
      }

      return null;
    });
  }

  function handleUndo(): void {
    if (!currentProject || !currentProjectPath || pastProjects.length === 0) {
      return;
    }

    const previous = pastProjects[pastProjects.length - 1];
    const nextPast = pastProjects.slice(0, -1);

    setPastProjects(nextPast);
    setFutureProjects((currentFuture) => [structuredClone(currentProject), ...currentFuture].slice(0, 50));
    setCurrentProject(structuredClone(previous));
    setSelection(null);
    setStatusMessage("已撤销上一步操作。");
    void persistProject(currentProjectPath, previous);
    void runInitialChecks(previous);
  }

  function handleRedo(): void {
    if (futureProjects.length === 0 || !currentProject || !currentProjectPath) {
      return;
    }

    const [nextProject, ...restFuture] = futureProjects;

    setFutureProjects(restFuture);
    setPastProjects((currentPast) => [...currentPast, structuredClone(currentProject)].slice(-50));
    setCurrentProject(structuredClone(nextProject));
    setSelection(null);
    setStatusMessage("已重做操作。");
    void persistProject(currentProjectPath, nextProject);
    void runInitialChecks(nextProject);
  }

  function applyProjectUpdate(
    updater: (
      nextProject: ProjectFile,
    ) => { selection?: WorkspaceSelection | null; status?: string } | null,
  ): void {
    if (!currentProject || !currentProjectPath) {
      return;
    }

    const nextProject = structuredClone(currentProject);
    const result = updater(nextProject);

    if (!result) {
      return;
    }

    setPastProjects((currentPast) => [...currentPast, structuredClone(currentProject)].slice(-50));
    setFutureProjects([]);
    setCurrentProject(nextProject);

    if (result.selection !== undefined) {
      setSelection(result.selection);
    }

    if (result.status) {
      setStatusMessage(result.status);
    }

    void persistProject(currentProjectPath, nextProject);
    void runInitialChecks(nextProject);
  }

  const selectedTarget =
    currentProject && selection ? getSelectionTarget(currentProject, selection.ref) : null;
  const canRotateSelection = isTransformableSelectionTarget(selectedTarget);
  const canFlipSelection = isTransformableSelectionTarget(selectedTarget);

  return (
    <div className="shell">
      <header className="hero">
        <div>
          <p className="eyebrow">ECU Demo</p>
          <h1>默认中文的桌面 EDA 原型</h1>
          <p className="hero-copy">
            当前版本仍然由 mock 适配器驱动，但页面已经按真实工作区组织：操作区可切换原理图和 PCB，可点击对象进行选中和高亮，后续只需要替换底层适配器，不必重写界面结构。
          </p>
        </div>

        <div className="runtime-card">
          <span className="runtime-pill">{runtimeMode === "mock" ? "模拟模式" : "Tauri 模式"}</span>
          <strong>状态</strong>
          <p>{statusMessage}</p>
          <button className="primary-button" onClick={() => void handleCreateDemoProject()}>
            重新载入示例工程
          </button>
          <div className="runtime-file-meta">
            <span>本地文件</span>
            <strong>{currentFileHandle?.name ?? "未绑定"}</strong>
          </div>
          <div className="runtime-actions">
            <button
              className="secondary-button"
              onClick={() => void handleOpenLocalProjectFile()}
              disabled={!fileSystemAccessSupported}
            >
              打开本地文件
            </button>
            <button
              className="secondary-button"
              onClick={() => void handleSaveLocalProject()}
              disabled={!currentProject || !fileSystemAccessSupported}
            >
              保存到当前文件
            </button>
            <button
              className="secondary-button"
              onClick={() => void handleSaveLocalProjectAs()}
              disabled={!currentProject || !fileSystemAccessSupported}
            >
              另存为本地文件
            </button>
            <button className="secondary-button" onClick={handleImportProjectClick}>
              导入工程 JSON
            </button>
            <button
              className="secondary-button"
              onClick={handleExportProjectJson}
              disabled={!currentProject}
            >
              导出工程 JSON
            </button>
          </div>
        </div>
      </header>

      <main className="workspace-grid">
        <section className="panel panel-preview">
          <div className="panel-header">
            <h2>操作区</h2>
            <div className="view-switch">
              <button
                className={activeView === "schematic" ? "view-chip active" : "view-chip"}
                onClick={() => setActiveView("schematic")}
              >
                原理图
              </button>
              <button
                className={activeView === "pcb" ? "view-chip active" : "view-chip"}
                onClick={() => setActiveView("pcb")}
              >
                PCB
              </button>
            </div>
          </div>

          <div className="tool-strip">
            {(activeView === "schematic" ? SCHEMATIC_TOOLS : BOARD_TOOLS).map((tool) => (
              <button
                key={tool.id}
                className={
                  (activeView === "schematic" ? schematicTool : boardTool) === tool.id
                    ? "tool-chip active"
                    : "tool-chip"
                }
                onClick={() => {
                  if (activeView === "schematic") {
                    setSchematicTool(tool.id as SchematicTool);
                  } else {
                    setBoardTool(tool.id as BoardTool);
                  }
                }}
              >
                {tool.label}
              </button>
            ))}
          </div>

          <div className="tool-strip tool-strip-secondary">
            <button className="tool-chip" onClick={handleUndo} disabled={pastProjects.length === 0}>
              撤销
            </button>
            <button className="tool-chip" onClick={handleRedo} disabled={futureProjects.length === 0}>
              重做
            </button>
            <button
              className="tool-chip"
              onClick={() => handleRotateSelection(-1)}
              disabled={!canRotateSelection}
            >
              左转 90°
            </button>
            <button
              className="tool-chip"
              onClick={() => handleRotateSelection(1)}
              disabled={!canRotateSelection}
            >
              右转 90°
            </button>
            <button className="tool-chip" onClick={handleFlipSelection} disabled={!canFlipSelection}>
              {selectedTarget?.kind === "pcb-component" ? "翻面" : "镜像"}
            </button>
            <button className="tool-chip" onClick={handleDeleteSelection} disabled={!selection}>
              删除选中
            </button>
          </div>

          <p className="panel-note">
            支持滚轮缩放、拖动画布平移、拖拽元件移动；连线、走线和过孔会优先吸附到已有对象，再回落到网格，并默认按正交折线补拐角。布线工具使用左键连续加点，双击或右键结束。快捷键：
            <code>Delete</code>
            删除，
            <code>Ctrl/Cmd+Z</code>
            撤销，
            <code>Ctrl/Cmd+Shift+Z</code>
            /
            <code>Ctrl/Cmd+Y</code>
            重做，
            <code>Ctrl/Cmd+O</code>
            打开本地文件，
            <code>Ctrl/Cmd+S</code>
            保存，
            <code>Ctrl/Cmd+Shift+S</code>
            另存为，
            <code>R</code>
            旋转，
            <code>Shift+R</code>
            反向旋转，
            <code>F</code>
            镜像/翻面，
            <code>Esc</code>
            返回选择工具。
          </p>

          {activeView === "schematic" ? (
            <SchematicPreview
              project={currentProject}
              tool={schematicTool}
              selectedRef={selection?.ref ?? null}
              onSelect={handleSelectionChange}
              onClearSelection={() => setSelection(null)}
              onMoveComponent={handleMoveSchematicComponent}
              onPlaceComponent={handlePlaceSchematicComponent}
              onCreateWire={handleCreateSchematicWire}
            />
          ) : (
            <BoardPreview
              project={currentProject}
              tool={boardTool}
              selectedRef={selection?.ref ?? null}
              onSelect={handleSelectionChange}
              onClearSelection={() => setSelection(null)}
              onMoveComponent={handleMoveBoardComponent}
              onCreateTrack={handleCreateBoardTrack}
              onPlaceVia={handlePlaceBoardVia}
            />
          )}
        </section>

        <section className="panel panel-recent">
          <div className="panel-header">
            <h2>最近工程</h2>
            <span className="panel-meta">{recentProjects.length} 个</span>
          </div>

          <div className="recent-list">
            {recentProjects.length === 0 ? (
              <p className="empty-state">还没有最近工程，先载入示例工程。</p>
            ) : (
              recentProjects.map((item) => (
                <button
                  key={item.path}
                  className="recent-item"
                  onClick={() => void handleOpenProject(item.path)}
                >
                  <strong>{item.name}</strong>
                  <span>{item.path}</span>
                  <span>{item.lastOpenedAt}</span>
                </button>
              ))
            )}
          </div>
        </section>

        <section className="panel panel-summary">
          <div className="panel-header">
            <h2>工程概览</h2>
            <span className="panel-meta">{currentProject ? "已加载" : "空"}</span>
          </div>

          {currentProject ? (
            <div className="project-summary">
              <article className="metric-card">
                <span>原理图</span>
                <strong>{currentProject.project.schematics.length}</strong>
              </article>
              <article className="metric-card">
                <span>板文件</span>
                <strong>{currentProject.project.boards.length}</strong>
              </article>
              <article className="metric-card">
                <span>器件</span>
                <strong>{currentProject.project.schematics[0]?.components.length ?? 0}</strong>
              </article>
              <article className="metric-card">
                <span>封装实例</span>
                <strong>{currentProject.project.boards[0]?.components.length ?? 0}</strong>
              </article>
            </div>
          ) : (
            <p className="empty-state">载入示例工程后，这里会显示工程概览。</p>
          )}

          <div className="selection-card">
            <div className="panel-header selection-header">
              <h3>当前选中</h3>
              <span className="panel-meta">
                {selection?.ref.domain === "schematic"
                  ? "原理图"
                  : selection?.ref.domain === "pcb"
                    ? "PCB"
                    : "未选中"}
              </span>
            </div>

            {!selection ? (
              <p className="empty-state">点击操作区中的对象，或点击问题列表进行定位。</p>
            ) : (
              <div className="selection-body">
                <strong>{selection.title}</strong>
                {selection.subtitle ? <span>{selection.subtitle}</span> : null}
                <span>{selection.detail ?? "无更多详情"}</span>
                <span>对象 ID：{selection.ref.objectId}</span>
              </div>
            )}
          </div>

          <div className="selection-card inspector-card">
            <div className="panel-header selection-header">
              <h3>属性面板</h3>
              <span className="panel-meta">{selectedTarget ? "可编辑" : "空闲"}</span>
            </div>
            <SelectionInspector
              target={selectedTarget}
              onPatch={handlePatchSelection}
            />
          </div>

          <div className="action-row">
            <button onClick={() => void handleRunErc()} disabled={!currentProject || isBusy}>
              运行 ERC
            </button>
            <button onClick={() => void handleRunDrc()} disabled={!currentProject || isBusy}>
              运行 DRC
            </button>
            <button onClick={() => void handleExportBom()} disabled={!currentProject || isBusy}>
              导出 BOM
            </button>
            <button
              onClick={() => void handleExportManufacturing()}
              disabled={!currentProject || isBusy}
            >
              导出制造文件
            </button>
          </div>
        </section>

        <section className="panel panel-library">
          <div className="panel-header">
            <h2>库搜索</h2>
            <span className="panel-meta">模拟仓库</span>
          </div>

          <label className="search-field">
            <span>搜索符号和封装</span>
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="例如：resistor、capacitor、qfn"
            />
          </label>

          <div className="dual-list">
            <div>
              <h3>符号</h3>
              <ul className="resource-list">
                {symbolResults.map((item) => (
                  <li key={item.id}>
                    <strong>{item.name}</strong>
                    <span>{item.id}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3>封装</h3>
              <ul className="resource-list">
                {footprintResults.map((item) => (
                  <li key={item.id}>
                    <strong>{item.name}</strong>
                    <span>{item.id}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="panel panel-rules">
          <div className="panel-header">
            <h2>规则结果</h2>
            <span className="panel-meta">{ercIssues.length + drcIssues.length} 个问题</span>
          </div>

          <div className="dual-list">
            <IssueList title="ERC" issues={ercIssues} onSelectIssue={handleIssueNavigate} />
            <IssueList title="DRC" issues={drcIssues} onSelectIssue={handleIssueNavigate} />
          </div>
        </section>

        <section className="panel panel-export">
          <div className="panel-header">
            <h2>最近一次导出</h2>
            <span className="panel-meta">{lastExport?.success ? "成功" : "空闲"}</span>
          </div>

          {!lastExport ? (
            <p className="empty-state">执行一次模拟导出后，这里会显示生成文件和告警。</p>
          ) : (
            <div className="export-result">
              <div className="result-block">
                <h3>文件</h3>
                <ul className="resource-list">
                  {lastExport.files.map((file) => (
                    <li key={file}>
                      <strong>{file}</strong>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="result-block">
                <h3>告警</h3>
                <ul className="resource-list">
                  {lastExport.warnings.length === 0 ? <li>无</li> : null}
                  {lastExport.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </div>
              <div className="result-block">
                <h3>错误</h3>
                <ul className="resource-list">
                  {lastExport.errors.length === 0 ? <li>无</li> : null}
                  {lastExport.errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      </main>

      <input
        ref={importFileInputRef}
        className="hidden-file-input"
        type="file"
        accept=".json,.ecu.json,application/json"
        onChange={(event) => void handleImportProjectFile(event)}
      />
    </div>
  );
}

type SelectionTarget =
  | {
      kind: "schematic-component";
      ref: ObjectRef;
      schematicId: string;
      component: ComponentInstance;
    }
  | {
      kind: "schematic-wire";
      ref: ObjectRef;
      schematicId: string;
      wire: Wire;
    }
  | {
      kind: "schematic-label";
      ref: ObjectRef;
      schematicId: string;
      label: NetLabel;
    }
  | {
      kind: "pcb-component";
      ref: ObjectRef;
      boardId: string;
      component: FootprintInstance;
    }
  | {
      kind: "pcb-track";
      ref: ObjectRef;
      boardId: string;
      track: Track;
    }
  | {
      kind: "pcb-via";
      ref: ObjectRef;
      boardId: string;
      via: Via;
    }
  | {
      kind: "pcb-zone";
      ref: ObjectRef;
      boardId: string;
      zone: Zone;
    };

type SelectionPatch =
  | {
      kind: "schematic-component";
      reference?: string;
      value?: string;
      footprintRef?: string;
      positionX?: number;
      positionY?: number;
      rotation?: number;
      mirror?: boolean;
    }
  | {
      kind: "schematic-wire";
      netHint?: string;
    }
  | {
      kind: "schematic-label";
      name?: string;
      positionX?: number;
      positionY?: number;
    }
  | {
      kind: "pcb-component";
      reference?: string;
      footprintRef?: string;
      positionX?: number;
      positionY?: number;
      rotation?: number;
      side?: FootprintInstance["side"];
      locked?: boolean;
    }
  | {
      kind: "pcb-track";
      netRef?: string;
      width?: number;
    }
  | {
      kind: "pcb-via";
      netRef?: string;
      positionX?: number;
      positionY?: number;
      diameter?: number;
      drill?: number;
    }
  | {
      kind: "pcb-zone";
      netRef?: string;
    };

function SelectionInspector({
  target,
  onPatch,
}: {
  target: SelectionTarget | null;
  onPatch: (patch: SelectionPatch) => void;
}) {
  if (!target) {
    return <p className="empty-state">选中对象后，可在这里直接编辑基础属性。</p>;
  }

  switch (target.kind) {
    case "schematic-component":
      return (
        <div className="inspector-form">
          <InspectorField label="位号">
            <input
              value={target.component.reference}
              onChange={(event) =>
                onPatch({ kind: target.kind, reference: event.target.value })
              }
            />
          </InspectorField>
          <InspectorField label="参数值">
            <input
              value={target.component.value}
              onChange={(event) => onPatch({ kind: target.kind, value: event.target.value })}
            />
          </InspectorField>
          <InspectorField label="封装">
            <input
              value={target.component.footprintRef ?? ""}
              onChange={(event) =>
                onPatch({ kind: target.kind, footprintRef: event.target.value })
              }
            />
          </InspectorField>
          <div className="inspector-grid">
            <InspectorField label="X">
              <input
                type="number"
                step="0.5"
                value={target.component.position.x}
                onChange={(event) =>
                  handleNumberInputChange(event.target.value, (value) =>
                    onPatch({ kind: target.kind, positionX: value }),
                  )
                }
              />
            </InspectorField>
            <InspectorField label="Y">
              <input
                type="number"
                step="0.5"
                value={target.component.position.y}
                onChange={(event) =>
                  handleNumberInputChange(event.target.value, (value) =>
                    onPatch({ kind: target.kind, positionY: value }),
                  )
                }
              />
            </InspectorField>
          </div>
          <div className="inspector-grid">
            <InspectorField label="旋转">
              <select
                value={normalizeRotation(target.component.rotation)}
                onChange={(event) =>
                  handleNumberInputChange(event.target.value, (value) =>
                    onPatch({ kind: target.kind, rotation: normalizeRotation(value) }),
                  )
                }
              >
                <option value="0">0°</option>
                <option value="90">90°</option>
                <option value="180">180°</option>
                <option value="270">270°</option>
              </select>
            </InspectorField>
            <InspectorField label="镜像">
              <label className="checkbox-field">
                <input
                  type="checkbox"
                  checked={target.component.mirror}
                  onChange={(event) =>
                    onPatch({ kind: target.kind, mirror: event.target.checked })
                  }
                />
                <span>{target.component.mirror ? "已镜像" : "正常"}</span>
              </label>
            </InspectorField>
          </div>
        </div>
      );

    case "schematic-wire":
      return (
        <div className="inspector-form">
          <InspectorField label="网络名">
            <input
              value={target.wire.netHint ?? ""}
              onChange={(event) => onPatch({ kind: target.kind, netHint: event.target.value })}
            />
          </InspectorField>
          <p className="inspector-hint">折线点数：{target.wire.points.length}</p>
        </div>
      );

    case "schematic-label":
      return (
        <div className="inspector-form">
          <InspectorField label="标签名">
            <input
              value={target.label.name}
              onChange={(event) => onPatch({ kind: target.kind, name: event.target.value })}
            />
          </InspectorField>
          <div className="inspector-grid">
            <InspectorField label="X">
              <input
                type="number"
                step="0.5"
                value={target.label.position.x}
                onChange={(event) =>
                  handleNumberInputChange(event.target.value, (value) =>
                    onPatch({ kind: target.kind, positionX: value }),
                  )
                }
              />
            </InspectorField>
            <InspectorField label="Y">
              <input
                type="number"
                step="0.5"
                value={target.label.position.y}
                onChange={(event) =>
                  handleNumberInputChange(event.target.value, (value) =>
                    onPatch({ kind: target.kind, positionY: value }),
                  )
                }
              />
            </InspectorField>
          </div>
        </div>
      );

    case "pcb-component":
      return (
        <div className="inspector-form">
          <InspectorField label="位号">
            <input
              value={target.component.reference}
              onChange={(event) =>
                onPatch({ kind: target.kind, reference: event.target.value })
              }
            />
          </InspectorField>
          <InspectorField label="封装">
            <input
              value={target.component.footprintRef}
              onChange={(event) =>
                onPatch({ kind: target.kind, footprintRef: event.target.value })
              }
            />
          </InspectorField>
          <div className="inspector-grid">
            <InspectorField label="X">
              <input
                type="number"
                step="0.05"
                value={target.component.position.x}
                onChange={(event) =>
                  handleNumberInputChange(event.target.value, (value) =>
                    onPatch({ kind: target.kind, positionX: value }),
                  )
                }
              />
            </InspectorField>
            <InspectorField label="Y">
              <input
                type="number"
                step="0.05"
                value={target.component.position.y}
                onChange={(event) =>
                  handleNumberInputChange(event.target.value, (value) =>
                    onPatch({ kind: target.kind, positionY: value }),
                  )
                }
              />
            </InspectorField>
          </div>
          <div className="inspector-grid">
            <InspectorField label="层面">
              <select
                value={target.component.side}
                onChange={(event) =>
                  onPatch({
                    kind: target.kind,
                    side: event.target.value as FootprintInstance["side"],
                  })
                }
              >
                <option value="top">顶层</option>
                <option value="bottom">底层</option>
              </select>
            </InspectorField>
            <InspectorField label="锁定">
              <label className="checkbox-field">
                <input
                  type="checkbox"
                  checked={target.component.locked}
                  onChange={(event) =>
                    onPatch({ kind: target.kind, locked: event.target.checked })
                  }
                />
                <span>{target.component.locked ? "已锁定" : "可移动"}</span>
              </label>
            </InspectorField>
          </div>
          <InspectorField label="旋转">
            <select
              value={normalizeRotation(target.component.rotation)}
              onChange={(event) =>
                handleNumberInputChange(event.target.value, (value) =>
                  onPatch({ kind: target.kind, rotation: normalizeRotation(value) }),
                )
              }
            >
              <option value="0">0°</option>
              <option value="90">90°</option>
              <option value="180">180°</option>
              <option value="270">270°</option>
            </select>
          </InspectorField>
        </div>
      );

    case "pcb-track":
      return (
        <div className="inspector-form">
          <InspectorField label="网络名">
            <input
              value={target.track.netRef ?? ""}
              onChange={(event) => onPatch({ kind: target.kind, netRef: event.target.value })}
            />
          </InspectorField>
          <InspectorField label="线宽 (mm)">
            <input
              type="number"
              step="0.05"
              value={target.track.width}
              onChange={(event) =>
                handleNumberInputChange(event.target.value, (value) =>
                  onPatch({ kind: target.kind, width: value }),
                )
              }
            />
          </InspectorField>
          <p className="inspector-hint">折线点数：{target.track.points.length}</p>
        </div>
      );

    case "pcb-via":
      return (
        <div className="inspector-form">
          <InspectorField label="网络名">
            <input
              value={target.via.netRef ?? ""}
              onChange={(event) => onPatch({ kind: target.kind, netRef: event.target.value })}
            />
          </InspectorField>
          <div className="inspector-grid">
            <InspectorField label="X">
              <input
                type="number"
                step="0.05"
                value={target.via.position.x}
                onChange={(event) =>
                  handleNumberInputChange(event.target.value, (value) =>
                    onPatch({ kind: target.kind, positionX: value }),
                  )
                }
              />
            </InspectorField>
            <InspectorField label="Y">
              <input
                type="number"
                step="0.05"
                value={target.via.position.y}
                onChange={(event) =>
                  handleNumberInputChange(event.target.value, (value) =>
                    onPatch({ kind: target.kind, positionY: value }),
                  )
                }
              />
            </InspectorField>
          </div>
          <div className="inspector-grid">
            <InspectorField label="外径 (mm)">
              <input
                type="number"
                step="0.05"
                value={target.via.diameter}
                onChange={(event) =>
                  handleNumberInputChange(event.target.value, (value) =>
                    onPatch({ kind: target.kind, diameter: value }),
                  )
                }
              />
            </InspectorField>
            <InspectorField label="钻孔 (mm)">
              <input
                type="number"
                step="0.05"
                value={target.via.drill}
                onChange={(event) =>
                  handleNumberInputChange(event.target.value, (value) =>
                    onPatch({ kind: target.kind, drill: value }),
                  )
                }
              />
            </InspectorField>
          </div>
        </div>
      );

    case "pcb-zone":
      return (
        <div className="inspector-form">
          <InspectorField label="网络名">
            <input
              value={target.zone.netRef ?? ""}
              onChange={(event) => onPatch({ kind: target.kind, netRef: event.target.value })}
            />
          </InspectorField>
          <p className="inspector-hint">多边形顶点：{target.zone.polygon.length}</p>
        </div>
      );
  }
}

function InspectorField({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <label className="inspector-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function handleNumberInputChange(value: string, onValue: (nextValue: number) => void): void {
  const nextValue = Number(value);

  if (Number.isFinite(nextValue)) {
    onValue(nextValue);
  }
}

function normalizeOptionalText(value: string | undefined): string | undefined {
  const nextValue = value?.trim() ?? "";
  return nextValue.length > 0 ? nextValue : undefined;
}

function getSelectionTarget(project: ProjectFile, ref: ObjectRef): SelectionTarget | null {
  if (ref.domain === "schematic") {
    const schematic = project.project.schematics.find((item) => item.id === ref.documentId);

    if (!schematic) {
      return null;
    }

    const component = schematic.components.find((item) => item.id === ref.objectId);

    if (component) {
      return {
        kind: "schematic-component",
        ref,
        schematicId: schematic.id,
        component,
      };
    }

    const wire = schematic.wires.find((item) => item.id === ref.objectId);

    if (wire) {
      return {
        kind: "schematic-wire",
        ref,
        schematicId: schematic.id,
        wire,
      };
    }

    const label = schematic.labels.find((item) => item.id === ref.objectId);

    if (label) {
      return {
        kind: "schematic-label",
        ref,
        schematicId: schematic.id,
        label,
      };
    }

    return null;
  }

  if (ref.domain === "pcb") {
    const board = project.project.boards.find((item) => item.id === ref.documentId);

    if (!board) {
      return null;
    }

    return getPcbSelectionTarget(board, ref);
  }

  return null;
}

function getPcbSelectionTarget(board: BoardDocument, ref: ObjectRef): SelectionTarget | null {
  const component = board.components.find((item) => item.id === ref.objectId);

  if (component) {
    return {
      kind: "pcb-component",
      ref,
      boardId: board.id,
      component,
    };
  }

  const track = board.tracks.find((item) => item.id === ref.objectId);

  if (track) {
    return {
      kind: "pcb-track",
      ref,
      boardId: board.id,
      track,
    };
  }

  const via = board.vias.find((item) => item.id === ref.objectId);

  if (via) {
    return {
      kind: "pcb-via",
      ref,
      boardId: board.id,
      via,
    };
  }

  const zone = board.zones.find((item) => item.id === ref.objectId);

  if (zone) {
    return {
      kind: "pcb-zone",
      ref,
      boardId: board.id,
      zone,
    };
  }

  return null;
}

function getWorkspaceSelection(project: ProjectFile, ref: ObjectRef): WorkspaceSelection | null {
  const target = getSelectionTarget(project, ref);

  if (!target) {
    return null;
  }

  switch (target.kind) {
    case "schematic-component":
      return {
        ref,
        title: target.component.reference,
        subtitle: target.component.value,
        detail: target.component.footprintRef
          ? `封装 ${target.component.footprintRef} / 位置 (${target.component.position.x}, ${target.component.position.y}) / ${normalizeRotation(target.component.rotation)}°${target.component.mirror ? " / 镜像" : ""}`
          : `位置 (${target.component.position.x}, ${target.component.position.y}) / ${normalizeRotation(target.component.rotation)}°${target.component.mirror ? " / 镜像" : ""}`,
      };

    case "schematic-wire":
      return {
        ref,
        title: "导线",
        subtitle: target.wire.netHint ?? "未命名网络",
        detail: `${target.wire.points.length} 个折线点`,
      };

    case "schematic-label":
      return {
        ref,
        title: "网络标签",
        subtitle: target.label.name,
        detail: `位置 (${target.label.position.x}, ${target.label.position.y})`,
      };

    case "pcb-component":
      return {
        ref,
        title: target.component.reference,
        subtitle: target.component.footprintRef,
        detail: `位置 (${target.component.position.x}, ${target.component.position.y}) / ${target.component.side === "top" ? "顶层" : "底层"} / ${normalizeRotation(target.component.rotation)}°`,
      };

    case "pcb-track":
      return {
        ref,
        title: "走线",
        subtitle: target.track.netRef ?? "未命名网络",
        detail: `线宽 ${target.track.width} mm`,
      };

    case "pcb-via":
      return {
        ref,
        title: "过孔",
        subtitle: target.via.netRef ?? "未命名网络",
        detail: `孔径 ${target.via.drill} mm / 外径 ${target.via.diameter} mm`,
      };

    case "pcb-zone":
      return {
        ref,
        title: "铜皮区域",
        subtitle: target.zone.netRef ?? "未绑定网络",
        detail: `${target.zone.polygon.length} 个顶点`,
      };
  }
}

function getSelectionTargetLabel(target: SelectionTarget): string {
  switch (target.kind) {
    case "schematic-component":
      return `原理图器件 ${target.component.reference}`;
    case "schematic-wire":
      return "原理图导线";
    case "schematic-label":
      return `网络标签 ${target.label.name}`;
    case "pcb-component":
      return `封装 ${target.component.reference}`;
    case "pcb-track":
      return "PCB 走线";
    case "pcb-via":
      return "PCB 过孔";
    case "pcb-zone":
      return "铜皮区域";
  }
}

function getRotationValue(target: Extract<SelectionTarget, { kind: "schematic-component" | "pcb-component" }>): number {
  return normalizeRotation(target.component.rotation);
}

function getFlipActionLabel(target: SelectionTarget): string {
  if (target.kind === "pcb-component") {
    return target.component.side === "top" ? "翻到顶层" : "翻到底层";
  }

  if (target.kind === "schematic-component") {
    return target.component.mirror ? "镜像" : "取消镜像";
  }

  return "更新";
}

function isTransformableSelectionTarget(target: SelectionTarget | null): boolean {
  return target?.kind === "schematic-component" || target?.kind === "pcb-component";
}

function normalizeRotation(value: number): number {
  const normalized = value % 360;
  return normalized < 0 ? normalized + 360 : normalized;
}

function parseImportedProject(fileText: string, fileName: string): ProjectFile {
  let parsedValue: unknown;

  try {
    parsedValue = JSON.parse(fileText);
  } catch {
    throw new Error("文件不是合法的 JSON。");
  }

  if (!isProjectFileLike(parsedValue)) {
    throw new Error("文件内容不是可识别的工程文件。");
  }

  const project = structuredClone(parsedValue);
  const fallbackName = stripProjectFileExtension(fileName);

  project.schemaVersion = project.schemaVersion || "0.1.0";
  project.documentType = "project";
  project.project.name = project.project.name.trim() || fallbackName;
  project.project.meta.updatedAt = new Date().toISOString();

  return project;
}

function createImportedProjectPath(fileName: string, projectName: string): string {
  const baseName = stripProjectFileExtension(fileName) || projectName;
  return `/mock/imports/${toFileSafeName(baseName)}.ecu.json`;
}

function stripProjectFileExtension(fileName: string): string {
  return fileName
    .replace(/\.ecu\.json$/i, "")
    .replace(/\.json$/i, "")
    .trim();
}

function toFileSafeName(value: string): string {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "_")
    .replace(/^_+|_+$/g, "");

  return normalized || "project";
}

function isProjectFileLike(value: unknown): value is ProjectFile {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<ProjectFile>;

  return (
    candidate.documentType === "project" &&
    typeof candidate.schemaVersion === "string" &&
    typeof candidate.project === "object" &&
    candidate.project !== null &&
    typeof candidate.project.name === "string" &&
    Array.isArray(candidate.project.schematics) &&
    Array.isArray(candidate.project.boards) &&
    typeof candidate.project.meta === "object" &&
    candidate.project.meta !== null
  );
}

function IssueList({
  issues,
  title,
  onSelectIssue,
}: {
  issues: RuleIssue[];
  title: string;
  onSelectIssue: (issue: RuleIssue) => void;
}) {
  return (
    <div>
      <h3>{title}</h3>
      <ul className="issue-list">
        {issues.length === 0 ? <li className="empty-state">暂无问题。</li> : null}
        {issues.map((issue) => (
          <li key={issue.id}>
            <button
              className={`issue-card severity-${issue.severity}`}
              onClick={() => onSelectIssue(issue)}
            >
              <span className="issue-rule">{issue.ruleId}</span>
              <strong>{issue.message}</strong>
              <span>{issue.anchorRef.objectId}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "未知错误";
}

const SCHEMATIC_TOOLS: Array<{ id: SchematicTool; label: string }> = [
  { id: "select", label: "选择" },
  { id: "place-resistor", label: "放置电阻" },
  { id: "place-capacitor", label: "放置电容" },
  { id: "wire", label: "多段连线" },
];

const BOARD_TOOLS: Array<{ id: BoardTool; label: string }> = [
  { id: "select", label: "选择" },
  { id: "route", label: "多段走线" },
  { id: "via", label: "放置过孔" },
];

function createSchematicComponent(
  schematic: NonNullable<ProjectFile["project"]["schematics"][number]>,
  kind: "resistor" | "capacitor",
  position: Point,
): {
  id: string;
  reference: string;
  symbolRef: string;
  value: string;
  footprintRef: string;
  statusName: string;
} {
  const nextIndex =
    schematic.components.filter((component) =>
      kind === "resistor" ? component.reference.startsWith("R") : component.reference.startsWith("C"),
    ).length + 1;

  const reference = kind === "resistor" ? `R${nextIndex}` : `C${nextIndex}`;
  const id = `cmp_${kind}_${nextIndex}`;
  const symbolRef = kind === "resistor" ? "sym_resistor" : "sym_capacitor";
  const value = kind === "resistor" ? "10k" : "100nF";
  const footprintRef = kind === "resistor" ? "fp_r_0603" : "fp_c_0603";
  const statusName = kind === "resistor" ? "电阻" : "电容";

  schematic.components.push({
    id,
    symbolRef,
    reference,
    value,
    footprintRef,
    position,
    rotation: 0,
    mirror: false,
    fields: {},
  });

  return {
    id,
    reference,
    symbolRef,
    value,
    footprintRef,
    statusName,
  };
}
