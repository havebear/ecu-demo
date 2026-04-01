import type { Point } from "@ecu-demo/shared-types";

export interface SnapCandidate {
  point: Point;
  label: string;
}

export interface SnapResult {
  point: Point;
  label: string;
  kind: "grid" | "object";
}

export function roundToStep(value: number, step: number): number {
  return Math.round(value / step) * step;
}

export function snapPointToGrid(point: Point, grid: number): Point {
  return {
    x: roundToStep(point.x, grid),
    y: roundToStep(point.y, grid),
  };
}

export function resolveSnap(
  point: Point,
  candidates: SnapCandidate[],
  grid: number,
  maxDistance: number,
): SnapResult {
  const gridPoint = snapPointToGrid(point, grid);
  let nearestCandidate: SnapCandidate | null = null;
  let nearestDistanceSquared = maxDistance * maxDistance;

  for (const candidate of candidates) {
    const dx = candidate.point.x - point.x;
    const dy = candidate.point.y - point.y;
    const distanceSquared = dx * dx + dy * dy;

    if (distanceSquared <= nearestDistanceSquared) {
      nearestCandidate = candidate;
      nearestDistanceSquared = distanceSquared;
    }
  }

  if (nearestCandidate) {
    return {
      point: nearestCandidate.point,
      label: nearestCandidate.label,
      kind: "object",
    };
  }

  return {
    point: gridPoint,
    label: `网格 ${grid}`,
    kind: "grid",
  };
}
