import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { LeafData, ScaleCalibration } from './types';
import { getSpatialLeafColumns } from '../../utils/leafSpatialLayout';

interface ChartLeaderLinesProps {
  containerRef: React.RefObject<HTMLDivElement>;
  centerRef: React.RefObject<HTMLDivElement>;
  cardRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  data: LeafData[];
  leftCards: Array<{ leaf: LeafData; index: number; isLayered: boolean }>;
  rightCards: Array<{ leaf: LeafData; index: number; isLayered: boolean }>;
  activeLeafId: string | null;
  onHoverLeaf: (id: string | null) => void;
  onClickLeaf: (leaf: LeafData) => void;
  visible: boolean;
  opacity: number;
  dataDrivenSizing?: boolean;
  calibration?: ScaleCalibration;
}

interface CalculatedLine {
  leaf: LeafData;
  x1: number; // Anchor on leaf (circle end)
  y1: number;
  startRunX?: number; // Optional clearance run X before diagonal
  startRunY?: number; // Y at startRunX (defaults to y1 for horizontal exit)
  elbowX: number; // 45-degree angled corner X at y3
  x3: number; // Anchor on card
  y3: number;
  side: 'left' | 'right';
  isActive: boolean;
  isDimmed: boolean;
}

function distPointToSegment(
  px: number, py: number,
  ax: number, ay: number, bx: number, by: number
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-6) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

function segmentsCross(
  ax: number, ay: number, bx: number, by: number,
  cx: number, cy: number, dx: number, dy: number
): boolean {
  const ccw = (p1x: number, p1y: number, p2x: number, p2y: number, p3x: number, p3y: number) =>
    (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
  return (
    ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
    ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy)
  );
}

function buildAngledCalloutPath(
  x1: number,
  y1: number,
  elbowX: number,
  x3: number,
  y3: number,
  radius = 4,
  startRunX?: number,
  startRunY?: number
): string {
  const sx = startRunX ?? x1;
  const sy = startRunY ?? y1;
  const dx = elbowX - sx;
  const dy = y3 - sy;
  const diagLen = Math.hypot(dx, dy);

  if (Math.abs(y3 - y1) < 2 || diagLen < 2) {
    return `M ${x1} ${y1} L ${x3} ${y3}`;
  }

  const ux = dx / diagLen;
  const uy = dy / diagLen;
  const dirH = x3 >= elbowX ? 1 : -1;
  const r = Math.min(radius, diagLen * 0.35, Math.abs(x3 - elbowX) * 0.4);

  const p1x = elbowX - ux * r;
  const p1y = y3 - uy * r;
  const p2x = elbowX + dirH * r;

  if (startRunX !== undefined && Math.abs(startRunX - x1) > 2) {
    const r0 = Math.min(radius, Math.abs(startRunX - x1) * 0.4, diagLen * 0.35);
    const dx0 = startRunX - x1;
    const dy0 = sy - y1;
    const len0 = Math.hypot(dx0, dy0) || 1;
    const ux0 = dx0 / len0;
    const uy0 = dy0 / len0;
    const s0x = startRunX - ux0 * r0;
    const s0y = sy - uy0 * r0;
    const s1x = startRunX + ux * r0;
    const s1y = sy + uy * r0;
    return `M ${x1} ${y1} L ${s0x} ${s0y} Q ${startRunX} ${sy}, ${s1x} ${s1y} L ${p1x} ${p1y} Q ${elbowX} ${y3}, ${p2x} ${y3} L ${x3} ${y3}`;
  }

  return `M ${x1} ${y1} L ${p1x} ${p1y} Q ${elbowX} ${y3}, ${p2x} ${y3} L ${x3} ${y3}`;
}

export const ChartLeaderLines: React.FC<ChartLeaderLinesProps> = ({
  containerRef,
  centerRef,
  cardRefs,
  data,
  leftCards,
  rightCards,
  activeLeafId,
  onHoverLeaf,
  onClickLeaf,
  visible,
  opacity,
  dataDrivenSizing = false,
  calibration = { minScale: 0.65, maxScale: 1.15 }
}) => {
  const [lines, setLines] = useState<CalculatedLine[]>([]);

  // Pre-calculated leaf offset lookup based on spatial layout
  const { leafOffsets } = useMemo(() => {
    return getSpatialLeafColumns(data);
  }, [data]);

  const updateCoordinates = useCallback(() => {
    if (!containerRef.current || !centerRef.current) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const centerRect = centerRef.current.getBoundingClientRect();

    const plantCenterX = centerRect.left + centerRect.width / 2 - containerRect.left;
    const plantCenterY = centerRect.top + centerRect.height / 2 - containerRect.top;

    const newLines: CalculatedLine[] = [];

    const buildSideLines = (
      sideItems: Array<{ leaf: LeafData; index: number; isLayered: boolean }>,
      side: 'left' | 'right'
    ) => {
      const raw = sideItems
        .map((item) => {
          const { leaf } = item;
          const cardEl = cardRefs.current[leaf.id];
          if (!cardEl) return null;

          const cardRect = cardEl.getBoundingClientRect();
          const offset = leafOffsets.get(leaf.id) || { dx: side === 'left' ? -50 : 50, dy: 0 };
          const scaleFactor =
            dataDrivenSizing && leaf.value !== undefined
              ? calibration.minScale +
                (Math.max(0, Math.min(100, Number(leaf.value) || 50)) / 100) *
                  (calibration.maxScale - calibration.minScale)
              : 1.0;

          const x1 = plantCenterX + offset.dx * scaleFactor;
          const y1 = plantCenterY + offset.dy * scaleFactor;
          const cardEdgeX =
            side === 'left' ? cardRect.right - containerRect.left : cardRect.left - containerRect.left;
          const x3 = side === 'left' ? cardEdgeX + 4 : cardEdgeX - 4;
          const y3 = cardRect.top + 28 - containerRect.top;

          return { leaf, x1, y1, x3, y3 };
        })
        .filter((v): v is NonNullable<typeof v> => v !== null);

      if (raw.length === 0) return;

      // Classic 45-degree angled callout elbows:
      // Exit leaf at ~45° to (elbowX, y3), then straight horizontally to (x3, y3).
      // Enforce monotonic non-crossing lane order for same-direction arrows:
      // - Going UP (y3 < y1): top-most arrow turns closest to plant; lower arrows step outward
      // - Going DOWN (y3 >= y1): bottom-most arrow turns closest to plant; upper arrows step outward
      const elbows = raw.map((item) => {
        const dyAbs = Math.abs(item.y3 - item.y1);
        const cardBound = side === 'right' ? item.x3 - 12 : item.x3 + 12;
        const minOut = side === 'right' ? item.x1 + 14 : item.x1 - 14;
        const idealX = side === 'right' ? item.x1 + dyAbs : item.x1 - dyAbs;

        if (side === 'right') {
          return Math.max(Math.min(idealX, cardBound), Math.min(minOut, cardBound));
        }
        return Math.min(Math.max(idealX, cardBound), Math.max(minOut, cardBound));
      });
      const startRuns: Array<number | undefined> = raw.map(() => undefined);
      const startRunYs: Array<number | undefined> = raw.map(() => undefined);

      // For shallow angles where a direct line would look nearly flat (|dy| >= 8 and |x3 - x1| > |dy| * 2.2),
      // add a horizontal exit run before a crisp 45° diagonal so the bend stays balanced.
      raw.forEach((item, idx) => {
        const dyAbs = Math.abs(item.y3 - item.y1);
        const cardBound = side === 'right' ? item.x3 - 12 : item.x3 + 12;
        const availSpan = Math.abs(cardBound - item.x1);
        if (dyAbs >= 8 && dyAbs < 24 && availSpan > dyAbs + 26) {
          const desiredMidX = side === 'right' ? cardBound - dyAbs - 12 : cardBound + dyAbs + 12;
          const minExit = side === 'right' ? item.x1 + 14 : item.x1 - 14;
          const runX = side === 'right' ? Math.max(minExit, desiredMidX) : Math.min(minExit, desiredMidX);
          if (Math.abs(runX - item.x1) >= 14) {
            startRuns[idx] = runX;
            startRunYs[idx] = item.y1;
            elbows[idx] = side === 'right' ? Math.min(cardBound, runX + dyAbs) : Math.max(cardBound, runX - dyAbs);
          }
        }
      });

      // Monotonic separation for UP arrows (top-to-bottom):
      // Reserve 14px per subsequent UP arrow inside cardBound so upper arrows turn closer to the plant
      const upIdx = raw.map((r, idx) => (r.y3 < r.y1 ? idx : -1)).filter((idx) => idx !== -1);
      for (let k = 0; k < upIdx.length; k++) {
        const idx = upIdx[k];
        const remainingUp = upIdx.length - 1 - k;
        const cardBound = side === 'right' ? raw[idx].x3 - 12 : raw[idx].x3 + 12;
        const reservedBound =
          side === 'right'
            ? cardBound - remainingUp * 14
            : cardBound + remainingUp * 14;

        if (side === 'right') {
          elbows[idx] = Math.max(raw[idx].x1 + 12, Math.min(elbows[idx], reservedBound));
          if (k > 0) {
            const prev = upIdx[k - 1];
            elbows[idx] = Math.min(cardBound, Math.max(elbows[idx], elbows[prev] + 18));
          }
        } else {
          elbows[idx] = Math.min(raw[idx].x1 - 12, Math.max(elbows[idx], reservedBound));
          if (k > 0) {
            const prev = upIdx[k - 1];
            elbows[idx] = Math.max(cardBound, Math.min(elbows[idx], elbows[prev] - 18));
          }
        }
      }

      // Monotonic separation for DOWN arrows (bottom-to-top)
      const downIdx = raw.map((r, idx) => (r.y3 >= r.y1 ? idx : -1)).filter((idx) => idx !== -1);
      for (let k = downIdx.length - 2; k >= 0; k--) {
        const next = downIdx[k + 1];
        const curr = downIdx[k];
        const cardBound = side === 'right' ? raw[curr].x3 - 18 : raw[curr].x3 + 18;
        if (side === 'right') {
          elbows[curr] = Math.min(cardBound, Math.max(elbows[curr], elbows[next] + 16));
        } else {
          elbows[curr] = Math.max(cardBound, Math.min(elbows[curr], elbows[next] - 16));
        }
      }

      // Pairwise non-crossing & clearance solver:
      for (let pass = 0; pass < 4; pass++) {
        for (let i = 0; i < raw.length; i++) {
          for (let j = i + 1; j < raw.length; j++) {
            const a = raw[i];
            const b = raw[j];
            const aStartX = startRuns[i] ?? a.x1;
            const bStartX = startRuns[j] ?? b.x1;

            const diagCross =
              segmentsCross(aStartX, a.y1, elbows[i], a.y3, bStartX, b.y1, elbows[j], b.y3) ||
              segmentsCross(aStartX, a.y1, elbows[i], a.y3, elbows[j], b.y3, b.x3, b.y3) ||
              segmentsCross(elbows[i], a.y3, a.x3, a.y3, bStartX, b.y1, elbows[j], b.y3);

            const aDistToBOrigin = distPointToSegment(b.x1, b.y1, aStartX, a.y1, elbows[i], a.y3);
            const bDistToAOrigin = distPointToSegment(a.x1, a.y1, bStartX, b.y1, elbows[j], b.y3);

            if (diagCross) {
              const aIsInner = side === 'right' ? a.x1 < b.x1 - 10 : a.x1 > b.x1 + 10;
              if (aIsInner) {
                const clearX = side === 'right' ? b.x1 + 22 : b.x1 - 22;
                const cardBoundA = side === 'right' ? a.x3 - 18 : a.x3 + 18;
                startRuns[i] = side === 'right' ? Math.min(clearX, cardBoundA - 12) : Math.max(clearX, cardBoundA + 12);
                startRunYs[i] = a.y1 + (a.y3 - a.y1) * 0.25;
                elbows[i] = cardBoundA;
                elbows[j] = side === 'right' ? b.x1 + 12 : b.x1 - 12;
              } else {
                // Pull the upper UP arrow or lower DOWN arrow closer to its origin
                if (a.y3 < a.y1 && b.y3 < b.y1) {
                  elbows[i] = side === 'right' ? a.x1 + 14 : a.x1 - 14;
                } else {
                  elbows[j] = side === 'right' ? b.x1 + 14 : b.x1 - 14;
                }
              }
            } else if (aDistToBOrigin < 10) {
              const mid = (aStartX + elbows[i]) * 0.5;
              elbows[i] = side === 'right' ? Math.max(aStartX + 12, mid) : Math.min(aStartX - 12, mid);
            } else if (bDistToAOrigin < 10) {
              // Push the lower arrow's elbow OUTWARD toward cardBound so it stays below a's origin
              const cardBoundB = side === 'right' ? b.x3 - 12 : b.x3 + 12;
              elbows[j] = side === 'right' ? Math.min(cardBoundB, elbows[j] + 24) : Math.max(cardBoundB, elbows[j] - 24);
            }
          }
        }
      }

      raw.forEach((item, idx) => {
        const isActive = activeLeafId === item.leaf.id;
        const isDimmed = activeLeafId !== null && !isActive;

        newLines.push({
          leaf: item.leaf,
          x1: item.x1,
          y1: item.y1,
          startRunX: startRuns[idx],
          startRunY: startRunYs[idx],
          elbowX: elbows[idx],
          x3: item.x3,
          y3: item.y3,
          side,
          isActive,
          isDimmed,
        });
      });
    };

    buildSideLines(leftCards, 'left');
    buildSideLines(rightCards, 'right');

    setLines(newLines);
  }, [containerRef, centerRef, cardRefs, leafOffsets, leftCards, rightCards, activeLeafId, dataDrivenSizing, calibration]);

  useEffect(() => {
    updateCoordinates();
    window.addEventListener('resize', updateCoordinates);
    const timer = setTimeout(updateCoordinates, 60);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      observer = new ResizeObserver(() => {
        updateCoordinates();
      });
      observer.observe(containerRef.current);
    }

    return () => {
      window.removeEventListener('resize', updateCoordinates);
      clearTimeout(timer);
      observer?.disconnect();
    };
  }, [updateCoordinates, containerRef]);

  if (!visible || opacity <= 0.01) return null;

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none hidden lg:block overflow-visible transition-opacity duration-300"
      style={{ opacity, zIndex: 10 }}
    >
      <defs>
        <filter id="leader-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#10b981" floodOpacity="0.45" />
        </filter>
        {lines.map(line => {
          const { leaf, isActive, isDimmed } = line;
          const color = leaf.color || '#2d6a4f';
          const strokeColor = isActive ? color : isDimmed ? '#cbd5e1' : '#64748b';
          return (
            <marker
              key={`arrow-${leaf.id}`}
              id={`leader-arrow-${leaf.id}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth={isActive ? 6.5 : 5.5}
              markerHeight={isActive ? 6.5 : 5.5}
              orient="auto"
            >
              <path
                d="M 1 1.5 L 8.5 5 L 1 8.5 L 2.8 5 Z"
                fill={strokeColor}
              />
            </marker>
          );
        })}
      </defs>

      {lines.map(line => {
        const { leaf, x1, y1, startRunX, startRunY, elbowX, x3, y3, isActive, isDimmed } = line;
        const color = leaf.color || '#2d6a4f';

        const strokeColor = isActive ? color : isDimmed ? '#cbd5e1' : '#64748b';
        const strokeWidth = isActive ? 2.4 : isDimmed ? 1.1 : 1.6;
        const lineAlpha = isActive ? 1.0 : isDimmed ? 0.25 : 0.72;

        // 45-degree angled straight-line callout with crisp 4px corner
        const pathData = buildAngledCalloutPath(x1, y1, elbowX, x3, y3, 4, startRunX, startRunY);

        return (
          <g key={leaf.id}>
            {/* Invisible thicker hit area for easy hover and click on leader line */}
            <path
              d={pathData}
              fill="none"
              stroke="transparent"
              strokeWidth="14"
              className="pointer-events-auto cursor-pointer"
              onMouseEnter={() => onHoverLeaf(leaf.id)}
              onMouseLeave={() => onHoverLeaf(null)}
              onClick={() => onClickLeaf(leaf)}
            />

            {/* Visible Smooth Curved Connector Line with Directional Arrowhead */}
            <path
              d={pathData}
              fill="none"
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={lineAlpha}
              markerEnd={`url(#leader-arrow-${leaf.id})`}
              filter={isActive ? 'url(#leader-glow)' : undefined}
              className="transition-colors duration-150"
            />

            {/* Circle End at Leaf (Origin Anchor Dot) */}
            <circle
              cx={x1}
              cy={y1}
              r={isActive ? 4.5 : 3.4}
              fill={isActive ? color : '#ffffff'}
              stroke={color}
              strokeWidth={isActive ? 2.0 : 1.8}
              opacity={lineAlpha}
              className="pointer-events-none"
            />
          </g>
        );
      })}
    </svg>
  );
};
