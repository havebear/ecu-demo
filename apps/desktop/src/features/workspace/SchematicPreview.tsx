import { useEffect, useRef, useState } from "react";
import { Circle, Group, Layer, Line, Rect, Stage, Text } from "react-konva";
import type { Stage as KonvaStage } from "konva/lib/Stage";
import type { ObjectRef, Point, ProjectFile } from "@ecu-demo/shared-types";
import type { WorkspaceSelection } from "./types";
import { isSameRef } from "./types";
import { fitBounds, focusPoint, useStageSize, zoomAtPoint, type Bounds, type ViewportState } from "./stage-utils";
import {
  resolveSnap,
  roundToStep,
  type SnapCandidate,
  type SnapResult,
} from "./snap-utils";

export type SchematicTool = "select" | "place-resistor" | "place-capacitor" | "wire";

interface SchematicPreviewProps {
  project: ProjectFile | null;
  tool: SchematicTool;
  selectedRef: ObjectRef | null;
  onSelect: (selection: WorkspaceSelection) => void;
  onClearSelection: () => void;
  onMoveComponent: (componentId: string, position: Point) => void;
  onPlaceComponent: (kind: "resistor" | "capacitor", position: Point) => void;
  onCreateWire: (points: Point[]) => void;
}

export function SchematicPreview({
  project,
  tool,
  selectedRef,
  onSelect,
  onClearSelection,
  onMoveComponent,
  onPlaceComponent,
  onCreateWire,
}: SchematicPreviewProps) {
  const schematic = project?.project.schematics[0];
  const { containerRef, width, height } = useStageSize(420);
  const [viewport, setViewport] = useState<ViewportState>({ x: 48, y: 48, scale: 4 });
  const [stageDraggable, setStageDraggable] = useState(true);
  const [pendingWirePoints, setPendingWirePoints] = useState<Point[]>([]);
  const [hoverSnap, setHoverSnap] = useState<SnapResult | null>(null);
  const pendingWirePointsRef = useRef<Point[]>([]);

  useEffect(() => {
    if (!schematic) {
      return;
    }

    setViewport(fitBounds(getSchematicBounds(schematic), width, height, 42));
  }, [schematic?.id, width, height]);

  useEffect(() => {
    if (!schematic || !selectedRef || selectedRef.domain !== "schematic") {
      return;
    }

    const focus = getSchematicFocusPoint(schematic, selectedRef.objectId);

    if (!focus) {
      return;
    }

    setViewport((current) => focusPoint(focus, width, height, current.scale));
  }, [schematic, selectedRef, width, height]);

  useEffect(() => {
    if (tool === "select") {
      updatePendingWirePoints([]);
      setHoverSnap(null);
      return;
    }

    if (tool !== "wire") {
      updatePendingWirePoints([]);
    }
  }, [tool]);

  if (!schematic) {
    return <p className="empty-state">当前没有可展示的原理图。</p>;
  }

  const previewWirePoints = buildPreviewPolyline(pendingWirePoints, hoverSnap?.point);

  return (
    <div ref={containerRef} className="preview-shell preview-shell-canvas">
      <Stage
        width={width}
        height={height}
        x={viewport.x}
        y={viewport.y}
        scaleX={viewport.scale}
        scaleY={viewport.scale}
        draggable={tool === "select" && stageDraggable}
        onDragEnd={(event) => {
          setViewport((current) => ({
            ...current,
            x: event.target.x(),
            y: event.target.y(),
          }));
        }}
        onWheel={(event) => {
          event.evt.preventDefault();

          const pointer = event.target.getStage()?.getPointerPosition();

          if (!pointer) {
            return;
          }

          setViewport((current) => zoomAtPoint(current, pointer, event.evt.deltaY));
        }}
        onMouseMove={(event) => {
          if (tool === "select") {
            return;
          }

          const nextPoint = getWorldPoint(event.target.getStage(), viewport);

          if (!nextPoint) {
            return;
          }

          setHoverSnap(getSchematicSnapResult(schematic, nextPoint));
        }}
        onDblClick={(event) => {
          if (tool !== "wire") {
            return;
          }

          event.evt.preventDefault();
          finalizePendingWire();
        }}
        onContextMenu={(event) => {
          if (tool !== "wire") {
            return;
          }

          event.evt.preventDefault();
          finalizePendingWire();
        }}
        onMouseLeave={() => {
          if (tool !== "select") {
            setHoverSnap(null);
          }
        }}
        onMouseDown={(event) => {
          if (event.evt.button !== 0) {
            return;
          }

          const point = getWorldPoint(event.target.getStage(), viewport);
          const clickedOnCanvas = event.target === event.target.getStage();

          if (!point) {
            return;
          }

          const snapResult = getSchematicSnapResult(schematic, point);
          const snappedPoint = snapResult.point;

          if (tool === "select") {
            if (clickedOnCanvas) {
              onClearSelection();
            }

            return;
          }

          if (tool === "place-resistor") {
            onPlaceComponent("resistor", snappedPoint);
            setHoverSnap(snapResult);
            return;
          }

          if (tool === "place-capacitor") {
            onPlaceComponent("capacitor", snappedPoint);
            setHoverSnap(snapResult);
            return;
          }

          if (tool === "wire") {
            updatePendingWirePoints(
              appendPolylinePoint(pendingWirePointsRef.current, snappedPoint),
            );
            setHoverSnap(snapResult);
          }
        }}
      >
        <Layer listening={false}>
          <Rect x={-2000} y={-2000} width={4000} height={4000} fill="#fcf7ef" />
          {renderGrid(-2000, 2000, -2000, 2000, 8).map((gridLine) => (
            <Line
              key={gridLine.key}
              points={gridLine.points}
              stroke="rgba(104, 88, 70, 0.10)"
              strokeWidth={0.4}
            />
          ))}
        </Layer>

        <Layer>
          {tool !== "select" && hoverSnap ? (
            <Group listening={false} x={hoverSnap.point.x} y={hoverSnap.point.y}>
              <Circle
                radius={1.4}
                fill={hoverSnap.kind === "object" ? "rgba(210, 111, 24, 0.24)" : "rgba(57, 92, 121, 0.18)"}
                stroke={hoverSnap.kind === "object" ? "#d26f18" : "#395c79"}
                strokeWidth={0.35}
              />
              <Line points={[-2.4, 0, 2.4, 0]} stroke={hoverSnap.kind === "object" ? "#d26f18" : "#395c79"} strokeWidth={0.28} />
              <Line points={[0, -2.4, 0, 2.4]} stroke={hoverSnap.kind === "object" ? "#d26f18" : "#395c79"} strokeWidth={0.28} />
              {hoverSnap.kind === "object" ? (
                <>
                  <Rect
                    x={2.8}
                    y={-4.4}
                    width={Math.max(hoverSnap.label.length * 2.4, 10)}
                    height={4}
                    cornerRadius={1}
                    fill="rgba(255, 248, 235, 0.95)"
                    stroke="rgba(192, 110, 19, 0.35)"
                    strokeWidth={0.2}
                  />
                  <Text text={hoverSnap.label} x={3.8} y={-3.5} fontSize={1.8} fill="#7b4a1f" />
                </>
              ) : null}
            </Group>
          ) : null}

          {pendingWirePoints.map((point, index) => (
            <Circle
              key={`pending-wire-point-${index}`}
              x={point.x}
              y={point.y}
              radius={0.78}
              fill="rgba(210, 111, 24, 0.20)"
              stroke="#d26f18"
              strokeWidth={0.24}
              listening={false}
            />
          ))}

          {previewWirePoints.length >= 2 ? (
            <Line
              points={previewWirePoints.flatMap((point) => [point.x, point.y])}
              stroke="#d26f18"
              strokeWidth={0.6}
              dash={[1.2, 0.8]}
            />
          ) : null}

          {schematic.wires.map((wire) => {
            const ref = {
              domain: "schematic" as const,
              documentId: schematic.id,
              objectId: wire.id,
            };
            const selected = isSameRef(selectedRef, ref);

            return (
              <Line
                key={wire.id}
                className="interactive-shape"
                points={wire.points.flatMap((point) => [point.x, point.y])}
                stroke={selected ? "#d26f18" : "#395c79"}
                strokeWidth={selected ? 1.1 : 0.7}
                lineCap="round"
                lineJoin="round"
                hitStrokeWidth={8}
                onClick={() => {
                  if (tool !== "select") {
                    return;
                  }

                  onSelect({
                    ref,
                    title: "导线",
                    subtitle: wire.netHint ?? "未命名网络",
                    detail: `${wire.points.length} 个折线点`,
                  });
                }}
              />
            );
          })}

          {schematic.labels.map((label) => {
            const ref = {
              domain: "schematic" as const,
              documentId: schematic.id,
              objectId: label.id,
            };
            const selected = isSameRef(selectedRef, ref);

            return (
              <Group
                key={label.id}
                className="interactive-shape"
                x={label.position.x}
                y={label.position.y}
                onClick={() => {
                  if (tool !== "select") {
                    return;
                  }

                  onSelect({
                    ref,
                    title: "网络标签",
                    subtitle: label.name,
                    detail: `位置 (${label.position.x}, ${label.position.y})`,
                  });
                }}
              >
                <Rect
                  x={-2}
                  y={-4}
                  width={16}
                  height={6}
                  cornerRadius={1.6}
                  fill={selected ? "#ffe8bc" : "rgba(255, 248, 235, 0.92)"}
                  stroke={selected ? "rgba(192, 110, 19, 0.55)" : "rgba(138, 95, 39, 0.28)"}
                  strokeWidth={0.4}
                />
                <Text text={label.name} x={1} y={-2.5} fontSize={2.2} fill="#5d4b3a" />
              </Group>
            );
          })}

          {schematic.components.map((component) => {
            const ref = {
              domain: "schematic" as const,
              documentId: schematic.id,
              objectId: component.id,
            };
            const selected = isSameRef(selectedRef, ref);

            return (
              <Group
                key={component.id}
                className="interactive-shape"
                x={component.position.x}
                y={component.position.y}
                rotation={component.rotation}
                scaleX={component.mirror ? -1 : 1}
                draggable={tool === "select"}
                onDragStart={() => setStageDraggable(false)}
                onDragMove={() => {
                  if (!selected) {
                    onSelect({
                      ref,
                      title: component.reference,
                      subtitle: component.value,
                      detail: component.footprintRef
                        ? `封装 ${component.footprintRef} / ${normalizeRotation(component.rotation)}°${component.mirror ? " / 镜像" : ""}`
                        : `未分配封装，ERC 会报错 / ${normalizeRotation(component.rotation)}°${component.mirror ? " / 镜像" : ""}`,
                    });
                  }
                }}
                onDragEnd={(event) => {
                  setStageDraggable(true);
                  onMoveComponent(component.id, {
                    x: roundToStep(event.target.x(), 0.5),
                    y: roundToStep(event.target.y(), 0.5),
                  });
                }}
                onClick={() => {
                  if (tool !== "select") {
                    return;
                  }

                  onSelect({
                    ref,
                    title: component.reference,
                    subtitle: component.value,
                    detail: component.footprintRef
                      ? `封装 ${component.footprintRef} / ${normalizeRotation(component.rotation)}°${component.mirror ? " / 镜像" : ""}`
                      : `未分配封装，ERC 会报错 / ${normalizeRotation(component.rotation)}°${component.mirror ? " / 镜像" : ""}`,
                  });
                }}
              >
                <Rect
                  x={-6}
                  y={-5}
                  width={18}
                  height={10}
                  cornerRadius={1.6}
                  fill={selected ? "#fff1d8" : "#fffaf3"}
                  stroke={selected ? "rgba(192, 110, 19, 0.55)" : "rgba(73, 54, 35, 0.24)"}
                  strokeWidth={selected ? 0.8 : 0.35}
                />
                <Text text={component.reference} x={-3.8} y={-2.6} fontSize={2.5} fill="#392b22" />
                <Text text={component.value} x={-3.8} y={0.9} fontSize={2.1} fill="#5d4b3a" />
                {!component.footprintRef ? (
                  <Circle x={9.4} y={-2.8} radius={1.1} fill="#b74229" stroke="rgba(110, 30, 18, 0.4)" strokeWidth={0.2} />
                ) : null}
              </Group>
            );
          })}
        </Layer>
      </Stage>
    </div>
  );

  function updatePendingWirePoints(nextPoints: Point[]): void {
    pendingWirePointsRef.current = nextPoints;
    setPendingWirePoints(nextPoints);
  }

  function finalizePendingWire(): void {
    const nextPoints = sanitizePolyline(pendingWirePointsRef.current);

    if (nextPoints.length < 2) {
      updatePendingWirePoints([]);
      setHoverSnap(null);
      return;
    }

    onCreateWire(nextPoints);
    updatePendingWirePoints([]);
    setHoverSnap(null);
  }
}

function renderGrid(
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  step: number,
): Array<{ key: string; points: number[] }> {
  const lines: Array<{ key: string; points: number[] }> = [];

  for (let x = minX; x <= maxX; x += step) {
    lines.push({
      key: `vx-${x}`,
      points: [x, minY, x, maxY],
    });
  }

  for (let y = minY; y <= maxY; y += step) {
    lines.push({
      key: `hy-${y}`,
      points: [minX, y, maxX, y],
    });
  }

  return lines;
}

function getSchematicBounds(schematic: NonNullable<ProjectFile["project"]["schematics"][number]>): Bounds {
  const points: Point[] = [
    ...schematic.components.map((component) => component.position),
    ...schematic.wires.flatMap((wire) => wire.points),
    ...schematic.labels.map((label) => label.position),
  ];

  if (points.length === 0) {
    return { minX: 0, minY: 0, maxX: 80, maxY: 40 };
  }

  return {
    minX: Math.min(...points.map((point) => point.x)) - 12,
    minY: Math.min(...points.map((point) => point.y)) - 12,
    maxX: Math.max(...points.map((point) => point.x)) + 24,
    maxY: Math.max(...points.map((point) => point.y)) + 16,
  };
}

function getSchematicFocusPoint(
  schematic: NonNullable<ProjectFile["project"]["schematics"][number]>,
  objectId: string,
): Point | null {
  const component = schematic.components.find((item) => item.id === objectId);

  if (component) {
    return component.position;
  }

  const label = schematic.labels.find((item) => item.id === objectId);

  if (label) {
    return label.position;
  }

  const wire = schematic.wires.find((item) => item.id === objectId);

  if (wire && wire.points[0]) {
    return wire.points[0];
  }

  return null;
}

function getWorldPoint(stage: KonvaStage | null, viewport: ViewportState): Point | null {
  const pointer = stage?.getPointerPosition();

  if (!pointer) {
    return null;
  }

  return {
    x: (pointer.x - viewport.x) / viewport.scale,
    y: (pointer.y - viewport.y) / viewport.scale,
  };
}

function getSchematicSnapResult(
  schematic: NonNullable<ProjectFile["project"]["schematics"][number]>,
  point: Point,
): SnapResult {
  return resolveSnap(point, getSchematicSnapCandidates(schematic), 0.5, 2);
}

function getSchematicSnapCandidates(
  schematic: NonNullable<ProjectFile["project"]["schematics"][number]>,
): SnapCandidate[] {
  return [
    ...schematic.components.map((component) => ({
      point: component.position,
      label: `器件 ${component.reference}`,
    })),
    ...schematic.wires.flatMap((wire) =>
      wire.points.map((wirePoint, index) => ({
        point: wirePoint,
        label: `${wire.netHint ?? wire.id} 节点 ${index + 1}`,
      })),
    ),
    ...schematic.labels.map((label) => ({
      point: label.position,
      label: `标签 ${label.name}`,
    })),
    ...schematic.junctions.map((junction) => ({
      point: junction.position,
      label: `连接点 ${junction.id}`,
    })),
  ];
}

function appendPolylinePoint(points: Point[], nextPoint: Point): Point[] {
  if (points.length === 0) {
    return [nextPoint];
  }

  const lastPoint = points[points.length - 1]!;
  const nextSegmentPoints = buildOrthogonalSegment(points, lastPoint, nextPoint);
  return sanitizePolyline([...points, ...nextSegmentPoints]);
}

function buildPreviewPolyline(points: Point[], hoverPoint: Point | undefined): Point[] {
  if (!hoverPoint) {
    return points;
  }

  return appendPolylinePoint(points, hoverPoint);
}

function sanitizePolyline(points: Point[]): Point[] {
  const normalizedPoints: Point[] = [];

  for (const point of points) {
    if (normalizedPoints.length > 0 && isSamePoint(normalizedPoints[normalizedPoints.length - 1]!, point)) {
      continue;
    }

    normalizedPoints.push(point);

    while (normalizedPoints.length >= 3) {
      const a = normalizedPoints[normalizedPoints.length - 3]!;
      const b = normalizedPoints[normalizedPoints.length - 2]!;
      const c = normalizedPoints[normalizedPoints.length - 1]!;

      if ((a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y)) {
        normalizedPoints.splice(normalizedPoints.length - 2, 1);
        continue;
      }

      break;
    }
  }

  return normalizedPoints;
}

function isSamePoint(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

function buildOrthogonalSegment(points: Point[], from: Point, to: Point): Point[] {
  if (isSamePoint(from, to)) {
    return [];
  }

  if (from.x === to.x || from.y === to.y) {
    return [to];
  }

  const preferredAxis = getPreferredAxis(points);

  if (preferredAxis === "horizontal") {
    return [{ x: to.x, y: from.y }, to];
  }

  if (preferredAxis === "vertical") {
    return [{ x: from.x, y: to.y }, to];
  }

  return Math.abs(to.x - from.x) >= Math.abs(to.y - from.y)
    ? [{ x: to.x, y: from.y }, to]
    : [{ x: from.x, y: to.y }, to];
}

function getPreferredAxis(points: Point[]): "horizontal" | "vertical" | null {
  if (points.length < 2) {
    return null;
  }

  const previousPoint = points[points.length - 2]!;
  const lastPoint = points[points.length - 1]!;

  if (previousPoint.y === lastPoint.y) {
    return "horizontal";
  }

  if (previousPoint.x === lastPoint.x) {
    return "vertical";
  }

  return null;
}

function normalizeRotation(value: number): number {
  const normalized = value % 360;
  return normalized < 0 ? normalized + 360 : normalized;
}
