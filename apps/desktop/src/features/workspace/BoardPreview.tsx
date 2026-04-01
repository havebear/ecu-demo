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

export type BoardTool = "select" | "route" | "via";

interface BoardPreviewProps {
  project: ProjectFile | null;
  tool: BoardTool;
  selectedRef: ObjectRef | null;
  onSelect: (selection: WorkspaceSelection) => void;
  onClearSelection: () => void;
  onMoveComponent: (componentId: string, position: Point) => void;
  onCreateTrack: (points: Point[]) => void;
  onPlaceVia: (position: Point) => void;
}

export function BoardPreview({
  project,
  tool,
  selectedRef,
  onSelect,
  onClearSelection,
  onMoveComponent,
  onCreateTrack,
  onPlaceVia,
}: BoardPreviewProps) {
  const board = project?.project.boards[0];
  const { containerRef, width, height } = useStageSize(420);
  const [viewport, setViewport] = useState<ViewportState>({ x: 24, y: 24, scale: 6 });
  const [stageDraggable, setStageDraggable] = useState(true);
  const [pendingTrackPoints, setPendingTrackPoints] = useState<Point[]>([]);
  const [hoverSnap, setHoverSnap] = useState<SnapResult | null>(null);
  const pendingTrackPointsRef = useRef<Point[]>([]);

  useEffect(() => {
    if (!board) {
      return;
    }

    setViewport(fitBounds(getBoardBounds(board), width, height, 38));
  }, [board?.id, width, height]);

  useEffect(() => {
    if (!board || !selectedRef || selectedRef.domain !== "pcb") {
      return;
    }

    const focus = getBoardFocusPoint(board, selectedRef.objectId);

    if (!focus) {
      return;
    }

    setViewport((current) => focusPoint(focus, width, height, current.scale));
  }, [board, selectedRef, width, height]);

  useEffect(() => {
    if (tool === "select") {
      updatePendingTrackPoints([]);
      setHoverSnap(null);
      return;
    }

    if (tool !== "route") {
      updatePendingTrackPoints([]);
    }
  }, [tool]);

  if (!board) {
    return <p className="empty-state">当前没有可展示的 PCB。</p>;
  }

  const previewTrackPoints = buildPreviewPolyline(pendingTrackPoints, hoverSnap?.point);

  return (
    <div ref={containerRef} className="preview-shell preview-shell-canvas board-canvas-shell">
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

          setHoverSnap(getBoardSnapResult(board, nextPoint));
        }}
        onDblClick={(event) => {
          if (tool !== "route") {
            return;
          }

          event.evt.preventDefault();
          finalizePendingTrack();
        }}
        onContextMenu={(event) => {
          if (tool !== "route") {
            return;
          }

          event.evt.preventDefault();
          finalizePendingTrack();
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

          const snapResult = getBoardSnapResult(board, point);
          const snappedPoint = snapResult.point;

          if (tool === "select") {
            if (clickedOnCanvas) {
              onClearSelection();
            }

            return;
          }

          if (tool === "via") {
            onPlaceVia(snappedPoint);
            setHoverSnap(snapResult);
            return;
          }

          if (tool === "route") {
            updatePendingTrackPoints(
              appendPolylinePoint(pendingTrackPointsRef.current, snappedPoint),
            );
            setHoverSnap(snapResult);
          }
        }}
      >
        <Layer listening={false}>
          <Rect x={-1000} y={-1000} width={2000} height={2000} fill="#17302a" />
        </Layer>

        <Layer>
          {tool !== "select" && hoverSnap ? (
            <Group listening={false} x={hoverSnap.point.x} y={hoverSnap.point.y}>
              <Circle
                radius={0.34}
                fill={hoverSnap.kind === "object" ? "rgba(255, 191, 79, 0.26)" : "rgba(143, 244, 181, 0.18)"}
                stroke={hoverSnap.kind === "object" ? "#ffbf4f" : "#8ff4b5"}
                strokeWidth={0.06}
              />
              <Line points={[-0.72, 0, 0.72, 0]} stroke={hoverSnap.kind === "object" ? "#ffbf4f" : "#8ff4b5"} strokeWidth={0.06} />
              <Line points={[0, -0.72, 0, 0.72]} stroke={hoverSnap.kind === "object" ? "#ffbf4f" : "#8ff4b5"} strokeWidth={0.06} />
              {hoverSnap.kind === "object" ? (
                <>
                  <Rect
                    x={0.92}
                    y={-1.14}
                    width={Math.max(hoverSnap.label.length * 0.72, 4.4)}
                    height={0.92}
                    cornerRadius={0.18}
                    fill="rgba(24, 50, 42, 0.95)"
                    stroke="rgba(255, 191, 79, 0.35)"
                    strokeWidth={0.04}
                  />
                  <Text text={hoverSnap.label} x={1.16} y={-1.02} fontSize={0.42} fill="#ffdd97" />
                </>
              ) : null}
            </Group>
          ) : null}

          {pendingTrackPoints.map((point, index) => (
            <Circle
              key={`pending-track-point-${index}`}
              x={point.x}
              y={point.y}
              radius={0.12}
              fill="rgba(255, 191, 79, 0.26)"
              stroke="#ffbf4f"
              strokeWidth={0.03}
              listening={false}
            />
          ))}

          {previewTrackPoints.length >= 2 ? (
            <Line
              points={previewTrackPoints.flatMap((point) => [point.x, point.y])}
              stroke="#ffbf4f"
              strokeWidth={0.28}
              dash={[0.7, 0.4]}
            />
          ) : null}

          {board.zones.map((zone) => {
            const ref = {
              domain: "pcb" as const,
              documentId: board.id,
              objectId: zone.id,
            };
            const selected = isSameRef(selectedRef, ref);

            return (
              <Line
                key={zone.id}
                className="interactive-shape"
                closed
                points={zone.polygon.flatMap((point) => [point.x, point.y])}
                fill={selected ? "rgba(250, 188, 69, 0.22)" : "rgba(84, 195, 137, 0.16)"}
                stroke={selected ? "rgba(250, 188, 69, 0.6)" : "rgba(100, 239, 171, 0.3)"}
                strokeWidth={0.3}
                onClick={() => {
                  if (tool !== "select") {
                    return;
                  }

                  onSelect({
                    ref,
                    title: "铜皮区域",
                    subtitle: zone.netRef ?? "未绑定网络",
                    detail: `${zone.polygon.length} 个顶点`,
                  });
                }}
              />
            );
          })}

          <Line
            points={board.outline.points.flatMap((point) => [point.x, point.y])}
            closed
            fill="rgba(16, 53, 45, 0.72)"
            stroke={selectedRef?.objectId === board.id ? "#ffd07b" : "#f6c05d"}
            strokeWidth={0.35}
          />

          {board.tracks.map((track) => {
            const ref = {
              domain: "pcb" as const,
              documentId: board.id,
              objectId: track.id,
            };
            const selected = isSameRef(selectedRef, ref);

            return (
              <Line
                key={track.id}
                className="interactive-shape"
                points={track.points.flatMap((point) => [point.x, point.y])}
                stroke={selected ? "#ffbf4f" : "#8ff4b5"}
                strokeWidth={Math.max(track.width, selected ? 0.45 : 0.25)}
                lineCap="round"
                lineJoin="round"
                hitStrokeWidth={6}
                onClick={() => {
                  if (tool !== "select") {
                    return;
                  }

                  onSelect({
                    ref,
                    title: "走线",
                    subtitle: track.netRef ?? "未命名网络",
                    detail: `线宽 ${track.width} mm`,
                  });
                }}
              />
            );
          })}

          {board.vias.map((via) => {
            const ref = {
              domain: "pcb" as const,
              documentId: board.id,
              objectId: via.id,
            };
            const selected = isSameRef(selectedRef, ref);

            return (
              <Group
                key={via.id}
                className="interactive-shape"
                x={via.position.x}
                y={via.position.y}
                onClick={() => {
                  if (tool !== "select") {
                    return;
                  }

                  onSelect({
                    ref,
                    title: "过孔",
                    subtitle: via.netRef ?? "未命名网络",
                    detail: `孔径 ${via.drill} mm / 外径 ${via.diameter} mm`,
                  });
                }}
              >
                <Circle
                  radius={via.diameter * 0.5}
                  fill={selected ? "#ffc865" : "#f9b14d"}
                  stroke={selected ? "rgba(255, 228, 173, 0.8)" : undefined}
                  strokeWidth={selected ? 0.22 : 0}
                />
                <Circle radius={via.drill * 0.5} fill="#17302a" />
              </Group>
            );
          })}

          {board.components.map((component) => {
            const ref = {
              domain: "pcb" as const,
              documentId: board.id,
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
                scaleX={component.side === "bottom" ? -1 : 1}
                draggable={tool === "select" && !component.locked}
                onDragStart={() => setStageDraggable(false)}
                onDragMove={() => {
                  if (!selected) {
                    onSelect({
                      ref,
                      title: component.reference,
                      subtitle: component.footprintRef,
                      detail:
                        `${component.side === "top" ? "顶层" : "底层"} / ${normalizeRotation(component.rotation)}°` +
                        (component.locked ? " / 已锁定" : ""),
                    });
                  }
                }}
                onDragEnd={(event) => {
                  setStageDraggable(true);
                  onMoveComponent(component.id, {
                    x: roundToStep(event.target.x(), 0.05),
                    y: roundToStep(event.target.y(), 0.05),
                  });
                }}
                onClick={() => {
                  if (tool !== "select") {
                    return;
                  }

                  onSelect({
                    ref,
                    title: component.reference,
                    subtitle: component.footprintRef,
                    detail:
                      `${component.side === "top" ? "顶层" : "底层"} / ${normalizeRotation(component.rotation)}°` +
                      (component.locked ? " / 已锁定" : ""),
                  });
                }}
              >
                <Rect
                  x={-2.8}
                  y={-1.9}
                  width={5.6}
                  height={3.8}
                  cornerRadius={0.7}
                  fill={selected ? "#ffd988" : component.side === "top" ? "#fbe6b1" : "#d1ebf7"}
                  stroke={selected ? "rgba(255, 241, 211, 0.85)" : "rgba(18, 35, 31, 0.44)"}
                  strokeWidth={selected ? 0.3 : 0.14}
                />
                <Text
                  text={component.reference}
                  x={-2.1}
                  y={-0.8}
                  fontSize={1.2}
                  fill="#112721"
                />
              </Group>
            );
          })}
        </Layer>
      </Stage>
    </div>
  );

  function updatePendingTrackPoints(nextPoints: Point[]): void {
    pendingTrackPointsRef.current = nextPoints;
    setPendingTrackPoints(nextPoints);
  }

  function finalizePendingTrack(): void {
    const nextPoints = sanitizePolyline(pendingTrackPointsRef.current);

    if (nextPoints.length < 2) {
      updatePendingTrackPoints([]);
      setHoverSnap(null);
      return;
    }

    onCreateTrack(nextPoints);
    updatePendingTrackPoints([]);
    setHoverSnap(null);
  }
}

function getBoardBounds(board: NonNullable<ProjectFile["project"]["boards"][number]>): Bounds {
  const points: Point[] = [
    ...board.outline.points,
    ...board.components.map((component) => component.position),
    ...board.tracks.flatMap((track) => track.points),
    ...board.vias.map((via) => via.position),
    ...board.zones.flatMap((zone) => zone.polygon),
  ];

  if (points.length === 0) {
    return { minX: 0, minY: 0, maxX: 60, maxY: 40 };
  }

  return {
    minX: Math.min(...points.map((point) => point.x)) - 6,
    minY: Math.min(...points.map((point) => point.y)) - 6,
    maxX: Math.max(...points.map((point) => point.x)) + 6,
    maxY: Math.max(...points.map((point) => point.y)) + 6,
  };
}

function getBoardFocusPoint(
  board: NonNullable<ProjectFile["project"]["boards"][number]>,
  objectId: string,
): Point | null {
  const component = board.components.find((item) => item.id === objectId);

  if (component) {
    return component.position;
  }

  const via = board.vias.find((item) => item.id === objectId);

  if (via) {
    return via.position;
  }

  const track = board.tracks.find((item) => item.id === objectId);

  if (track && track.points[0]) {
    return track.points[0];
  }

  const zone = board.zones.find((item) => item.id === objectId);

  if (zone && zone.polygon[0]) {
    return zone.polygon[0];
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

function getBoardSnapResult(
  board: NonNullable<ProjectFile["project"]["boards"][number]>,
  point: Point,
): SnapResult {
  return resolveSnap(point, getBoardSnapCandidates(board), 0.05, 0.8);
}

function getBoardSnapCandidates(
  board: NonNullable<ProjectFile["project"]["boards"][number]>,
): SnapCandidate[] {
  return [
    ...board.components.map((component) => ({
      point: component.position,
      label: `封装 ${component.reference}`,
    })),
    ...board.tracks.flatMap((track) =>
      track.points.map((trackPoint, index) => ({
        point: trackPoint,
        label: `${track.netRef ?? track.id} 节点 ${index + 1}`,
      })),
    ),
    ...board.vias.map((via) => ({
      point: via.position,
      label: `过孔 ${via.netRef ?? via.id}`,
    })),
    ...board.outline.points.map((point, index) => ({
      point,
      label: `板框顶点 ${index + 1}`,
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
