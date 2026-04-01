import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface ViewportState {
  x: number;
  y: number;
  scale: number;
}

export function useStageSize(defaultHeight = 420): {
  containerRef: RefObject<HTMLDivElement | null>;
  width: number;
  height: number;
} {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(960);

  useEffect(() => {
    const element = containerRef.current;

    if (!element) {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const nextWidth = entries[0]?.contentRect.width ?? 960;
      setWidth(Math.max(nextWidth, 320));
    });

    observer.observe(element);
    setWidth(Math.max(element.getBoundingClientRect().width, 320));

    return () => observer.disconnect();
  }, []);

  return {
    containerRef,
    width,
    height: defaultHeight,
  };
}

export function fitBounds(bounds: Bounds, width: number, height: number, padding = 48): ViewportState {
  const contentWidth = Math.max(bounds.maxX - bounds.minX, 1);
  const contentHeight = Math.max(bounds.maxY - bounds.minY, 1);
  const scale = clampScale(
    Math.min((width - padding * 2) / contentWidth, (height - padding * 2) / contentHeight),
  );

  const centerX = (bounds.minX + bounds.maxX) * 0.5;
  const centerY = (bounds.minY + bounds.maxY) * 0.5;

  return {
    scale,
    x: width * 0.5 - centerX * scale,
    y: height * 0.5 - centerY * scale,
  };
}

export function focusPoint(
  point: { x: number; y: number },
  width: number,
  height: number,
  scale: number,
): ViewportState {
  return {
    scale,
    x: width * 0.5 - point.x * scale,
    y: height * 0.5 - point.y * scale,
  };
}

export function zoomAtPoint(
  viewport: ViewportState,
  pointer: { x: number; y: number },
  deltaY: number,
): ViewportState {
  const scaleBy = 1.08;
  const nextScale = clampScale(deltaY > 0 ? viewport.scale / scaleBy : viewport.scale * scaleBy);
  const mousePointTo = {
    x: (pointer.x - viewport.x) / viewport.scale,
    y: (pointer.y - viewport.y) / viewport.scale,
  };

  return {
    scale: nextScale,
    x: pointer.x - mousePointTo.x * nextScale,
    y: pointer.y - mousePointTo.y * nextScale,
  };
}

export function clampScale(scale: number): number {
  return Math.min(Math.max(scale, 0.5), 18);
}
