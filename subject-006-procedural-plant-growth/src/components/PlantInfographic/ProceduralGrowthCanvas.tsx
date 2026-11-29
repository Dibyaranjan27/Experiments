import React, { useCallback, useMemo } from 'react';
import { LeafData, AnimationMode, ScaleCalibration } from './types';
import {
  USER_5_LEAF_MODEL,
  USER_8_LEAF_MODEL,
  USER_EXPANDED_LEAF_MODEL,
  USER_TREE_LEAVES,
  SvgPathDef
} from '../../utils/userSvgExtractor';
import {
  STAGE_CENTER,
  GROUND_Y,
  REF_TREE_BASE,
  REF_TREE_SCALE,
  REF_TREE_BRANCHES,
  REF_TREE_TAPER_FILLS,
  refToStagePoint,
  WATER_DROPLET_PATH,
  WIND_STREAK_PATHS
} from '../../utils/plantGrowthVectors';

// Elastic out-back easing for organic botanical unfurl
function easeOutBack(t: number, overshoot = 1.25): number {
  const c1 = overshoot;
  const c3 = c1 + 1;
  const clamped = Math.min(1.0, Math.max(0, t));
  return 1 + c3 * Math.pow(clamped - 1, 3) + c1 * Math.pow(clamped - 1, 2);
}

function easeInOutCubic(t: number): number {
  const x = Math.min(1.0, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeInQuad(t: number): number {
  const x = Math.min(1.0, Math.max(0, t));
  return x * x;
}

function clamp01(v: number): number {
  return Math.min(1.0, Math.max(0, v));
}

interface ProceduralGrowthCanvasProps {
  data: LeafData[];
  progress: number; // 0 to 1
  width: number;
  height: number;
  activeLeafId: string | null;
  onHoverLeaf: (id: string | null) => void;
  onClickLeaf: (leaf: LeafData) => void;
  onTimelineProgress?: (prog: number) => void;
  animationMode?: AnimationMode;
  dataDrivenSizing?: boolean;
  calibration?: ScaleCalibration;
}

export const ProceduralGrowthCanvas: React.FC<ProceduralGrowthCanvasProps> = ({
  data,
  progress,
  width,
  height,
  activeLeafId,
  onHoverLeaf,
  onClickLeaf,
  animationMode = 'swirl',
  dataDrivenSizing = false,
  calibration = { minScale: 0.65, maxScale: 1.15 }
}) => {
  const count = data.length;
  const centerX = width / 2;
  const centerGraphicY = height / 2;

  // Proportional scale calculation helper (if user enables dataDrivenSizing)
  const getLeafScaleFactor = useCallback((leaf: LeafData | undefined): number => {
    if (!dataDrivenSizing || !leaf || leaf.value === undefined) {
      return 1.0;
    }
    const val = typeof leaf.value === 'number' ? leaf.value : parseFloat(leaf.value as unknown as string) || 50;
    const pct = Math.max(0, Math.min(100, val)) / 100;
    return calibration.minScale + pct * (calibration.maxScale - calibration.minScale);
  }, [dataDrivenSizing, calibration.minScale, calibration.maxScale]);

  // =========================================================================
  // MODEL SELECTION BASED ON LEAF COUNT
  // - count === 5: USER_5_LEAF_MODEL (Cluster 9: 4 front + 5th East leaf)
  // - count in [6, 8]: USER_8_LEAF_MODEL (Cluster 2: 4 front + up to 4 cardinal under-leaves)
  // - count > 8: USER_EXPANDED_LEAF_MODEL (Cluster 10 & 11: 8 base + small outer accent leaves)
  // - count <= 4: USER_8_LEAF_MODEL front leaves
  // =========================================================================

  const modelConfig = useMemo(() => {
    if (count === 5) {
      const m = USER_5_LEAF_MODEL;
      return {
        type: '5-leaf' as const,
        center: m.center,
        baseScale: 4.15,
        frontLeaves: [
          { leaf: data[0], pathDef: m.leaves.tr, label: 'TR' },
          { leaf: data[1], pathDef: m.leaves.br, label: 'BR' },
          { leaf: data[2], pathDef: m.leaves.bl, label: 'BL' },
          { leaf: data[3], pathDef: m.leaves.tl, label: 'TL' },
        ],
        underLeaves: [] as Array<{ leaf: LeafData; pathDef: SvgPathDef; label: string }>,
        fifthLeaf: data[4] ? { leaf: data[4], pathDef: m.leaves.fifth, label: 'East' } : null,
        smallOuterLeaves: [] as Array<{ leaf: LeafData; pathDef: SvgPathDef; label: string }>
      };
    }

    if (count > 8) {
      const m = USER_EXPANDED_LEAF_MODEL;
      const smallOuterIndices = [0, 2, 4, 3, 5, 1, 6]; // NW, SE, NE, SSE, ENE, NNW, SW (max 15 leaves)
      const smallOuterItems: Array<{ leaf: LeafData; pathDef: SvgPathDef; label: string }> = [];

      for (let k = 8; k < count; k++) {
        const outerIdx = smallOuterIndices[(k - 8) % smallOuterIndices.length];
        const pathDef = m.smallOuter[outerIdx] || m.smallOuter[0];
        if (data[k]) {
          smallOuterItems.push({
            leaf: data[k],
            pathDef,
            label: `Outer-${k - 7}`
          });
        }
      }

      return {
        type: 'expanded' as const,
        center: m.center,
        baseScale: 3.45,
        frontLeaves: [
          { leaf: data[0], pathDef: m.front.tr, label: 'TR' },
          { leaf: data[1], pathDef: m.front.br, label: 'BR' },
          { leaf: data[2], pathDef: m.front.bl, label: 'BL' },
          { leaf: data[3], pathDef: m.front.tl, label: 'TL' },
        ],
        underLeaves: [
          { leaf: data[4], pathDef: m.under[0].path, label: 'North' },
          { leaf: data[5], pathDef: m.under[1].path, label: 'East' },
          { leaf: data[6], pathDef: m.under[2].path, label: 'South' },
          { leaf: data[7], pathDef: m.under[3].path, label: 'West' },
        ].filter(item => item.leaf !== undefined),
        fifthLeaf: null,
        smallOuterLeaves: smallOuterItems
      };
    }

    // Default: count <= 4 or count in [6, 8]
    const m = USER_8_LEAF_MODEL;
    const underCount = Math.max(0, count - 4);
    // Cardinal order: North (0), South (2), East (1), West (3) for natural balance
    const cardinalOrder = [0, 2, 1, 3];
    const underItems: Array<{ leaf: LeafData; pathDef: SvgPathDef; label: string }> = [];

    for (let i = 0; i < underCount; i++) {
      const cardIdx = cardinalOrder[i % cardinalOrder.length];
      const underDef = m.under[cardIdx];
      const leaf = data[4 + i];
      if (underDef && leaf) {
        underItems.push({
          leaf,
          pathDef: underDef.path,
          label: underDef.id
        });
      }
    }

    return {
      type: '8-leaf' as const,
      center: m.center,
      baseScale: 4.10,
      frontLeaves: [
        { leaf: data[0], pathDef: m.front.tr, label: 'TR' },
        { leaf: data[1], pathDef: m.front.br, label: 'BR' },
        { leaf: data[2], pathDef: m.front.bl, label: 'BL' },
        { leaf: data[3], pathDef: m.front.tl, label: 'TL' },
      ].filter(item => item.leaf !== undefined),
      underLeaves: underItems,
      fifthLeaf: null,
      smallOuterLeaves: [] as Array<{ leaf: LeafData; pathDef: SvgPathDef; label: string }>
    };
  }, [count, data]);

  // =========================================================================
  // UNIFIED 4-PHASE TIMELINE
  // Full mode ('swirl'):
  //   Phase 1 (0.00 - 0.14): Water droplet falls on flat brown ground
  //   Phase 2 (0.14 - 0.54): Smooth SVG stem, branches & leaves grow
  //   Phase 3 (0.54 - 0.78): Wind sweeps leaves to center & vanish; trunk/ground fade
  //   Phase 4 (0.78 - 1.00): Reference infographic leaves bloom from center
  // Quick mode ('bloom'): maps progress directly to Phase 4
  // =========================================================================
  const isFullSequence = animationMode === 'swirl';
  const bloomProgress = isFullSequence
    ? clamp01((progress - 0.76) / 0.24)
    : progress;

  // Phase 1: Ground, Droplet & Splash (only in full sequence)
  // Ground & tree structure fade out at 0.50 -> 0.58 BEFORE leaves fall and swirl (0.58 -> 0.78)
  const groundOpacity = isFullSequence
    ? progress < 0.04
      ? clamp01(progress / 0.04)
      : progress > 0.50
      ? clamp01(1 - (progress - 0.50) / 0.08)
      : 1
    : 0;

  const dropletT = isFullSequence ? clamp01((progress - 0.01) / 0.09) : 0;
  const dropletActive = isFullSequence && progress >= 0.01 && progress <= 0.105;
  const dropletY = 24 + easeInQuad(dropletT) * (GROUND_Y - 12 - 24);
  const dropletScaleX = dropletT > 0.85 ? 1 + (dropletT - 0.85) * 2.2 : 0.92;
  const dropletScaleY = dropletT > 0.85 ? 1 - (dropletT - 0.85) * 1.8 : 1.15;
  const dropletOpacity = dropletActive ? clamp01(progress / 0.03) * (dropletT > 0.92 ? (1 - dropletT) / 0.08 : 1) : 0;

  const splashT = isFullSequence ? clamp01((progress - 0.095) / 0.055) : 0;
  const splashActive = isFullSequence && progress >= 0.095 && progress <= 0.155;

  // Phase 2 & 3: Trunk/Branch Fade Out (0.50 -> 0.58) BEFORE leaves fall and swirl
  const treeStructureOpacity = isFullSequence
    ? progress < 0.13
      ? 0
      : progress > 0.50
      ? clamp01(1 - (progress - 0.50) / 0.08)
      : 1
    : 0;

  // Phase 4: Central Bud Pulse & Dissolve (bloomProgress 0.0 -> 0.22)
  let budScale = 0;
  let budOpacity = 0;
  if (bloomProgress > 0.001 && bloomProgress <= 0.10) {
    const t = bloomProgress / 0.10;
    budScale = t * 1.15;
    budOpacity = t;
  } else if (bloomProgress > 0.10 && bloomProgress <= 0.24) {
    const t = (bloomProgress - 0.10) / 0.14;
    budScale = 1.15 + t * 0.25;
    budOpacity = 1 - t;
  }

  // Primary 4 Front Leaves Growth (bloomProgress 0.04 -> 0.44)
  const frontGrowths = modelConfig.frontLeaves.map((_, idx) => {
    const start = 0.04 + idx * 0.055;
    const duration = 0.22;
    const end = start + duration;

    if (bloomProgress <= start) return { scale: 0, opacity: 0 };
    if (bloomProgress >= end) return { scale: 1.0, opacity: 1.0 };

    const t = (bloomProgress - start) / duration;
    return {
      scale: clamp01(easeOutBack(t, 1.2)),
      opacity: clamp01(t * 1.6)
    };
  });

  // 5th East Leaf Growth (bloomProgress 0.42 -> 0.74)
  const fifthLeafGrowth = useMemo(() => {
    if (!modelConfig.fifthLeaf) return { scale: 0, opacity: 0 };
    const start = 0.42;
    const duration = 0.30;
    const end = start + duration;

    if (bloomProgress <= start) return { scale: 0, opacity: 0 };
    if (bloomProgress >= end) return { scale: 1.0, opacity: 1.0 };

    const t = (bloomProgress - start) / duration;
    return {
      scale: clamp01(easeOutBack(t, 1.25)),
      opacity: clamp01(t * 1.6)
    };
  }, [modelConfig.fifthLeaf, bloomProgress]);

  // Under-Leaves Growth (bloomProgress 0.42 -> 0.78)
  const underGrowths = modelConfig.underLeaves.map((_, i) => {
    const start = 0.42 + i * 0.055;
    const duration = 0.24;
    const end = start + duration;

    if (bloomProgress <= start) return { scale: 0, opacity: 0 };
    if (bloomProgress >= end) return { scale: 1.0, opacity: 1.0 };

    const t = (bloomProgress - start) / duration;
    return {
      scale: clamp01(easeOutBack(t, 1.25)),
      opacity: clamp01(t * 1.6)
    };
  });

  // Small Outer Leaves Growth (bloomProgress 0.60 -> 0.95)
  const outerGrowths = modelConfig.smallOuterLeaves.map((_, k) => {
    const start = 0.60 + k * 0.04;
    const duration = 0.22;
    const end = start + duration;

    if (bloomProgress <= start) return { scale: 0, opacity: 0 };
    if (bloomProgress >= end) return { scale: 1.0, opacity: 1.0 };

    const t = (bloomProgress - start) / duration;
    return {
      scale: clamp01(easeOutBack(t, 1.3)),
      opacity: clamp01(t * 1.6)
    };
  });

  const isInteractive = bloomProgress >= 0.68;
  const hasBackgroundLeaves =
    modelConfig.underLeaves.length > 0 ||
    modelConfig.fifthLeaf !== null ||
    modelConfig.smallOuterLeaves.length > 0;

  // Flatten all leaves to quickly find the active/hovered leaf for dynamic elevation
  const allLeafItems = useMemo(() => {
    const list: Array<{
      leaf: LeafData;
      pathDef: SvgPathDef;
      growth: { scale: number; opacity: number };
      isFront: boolean;
    }> = [];

    modelConfig.frontLeaves.forEach((item, idx) => {
      if (item.leaf) {
        list.push({ leaf: item.leaf, pathDef: item.pathDef, growth: frontGrowths[idx] || { scale: 1, opacity: 1 }, isFront: true });
      }
    });

    modelConfig.underLeaves.forEach((item, i) => {
      if (item.leaf) {
        list.push({ leaf: item.leaf, pathDef: item.pathDef, growth: underGrowths[i] || { scale: 1, opacity: 1 }, isFront: false });
      }
    });

    if (modelConfig.fifthLeaf) {
      list.push({ leaf: modelConfig.fifthLeaf.leaf, pathDef: modelConfig.fifthLeaf.pathDef, growth: fifthLeafGrowth, isFront: false });
    }

    modelConfig.smallOuterLeaves.forEach((item, k) => {
      if (item.leaf) {
        list.push({ leaf: item.leaf, pathDef: item.pathDef, growth: outerGrowths[k] || { scale: 1, opacity: 1 }, isFront: false });
      }
    });

    return list;
  }, [modelConfig, frontGrowths, underGrowths, fifthLeafGrowth, outerGrowths]);

  const activeLeafItem = isInteractive && activeLeafId
    ? allLeafItems.find(item => item.leaf.id === activeLeafId)
    : null;

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full overflow-visible"
      >
        <defs>
          {/* Dual-layer elevation shadow for front 4 leaves */}
          <filter id="front-leaves-elevation" x="-30%" y="-30%" width="160%" height="160%">
            {/* Soft ambient diffusion */}
            <feDropShadow dx="0" dy="2" stdDeviation="3.5" floodColor="#041a0d" floodOpacity="0.25" />
            {/* Directional downward depth shadow */}
            <feDropShadow dx="0" dy="6" stdDeviation="5.5" floodColor="#02140a" floodOpacity="0.40" />
          </filter>

          {/* Elevated active leaf shadow and subtle glow */}
          <filter id="active-leaf-elevation" x="-35%" y="-35%" width="170%" height="170%">
            <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#02140a" floodOpacity="0.55" />
            <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#10b981" floodOpacity="0.40" />
          </filter>

          {/* Black water droplet gradient */}
          <linearGradient id="water-droplet-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#374151" />
            <stop offset="55%" stopColor="#111827" />
            <stop offset="100%" stopColor="#000000" />
          </linearGradient>

          {/* Upward reveal clip for tapered thick-to-thin trunk/branch fills */}
          <clipPath id="tree-taper-clip">
            {(() => {
              const riseT = easeInOutCubic(clamp01((progress - 0.13) / 0.29));
              const clipHeight = 265 * riseT;
              return (
                <rect
                  x={0}
                  y={GROUND_Y - clipHeight}
                  width={width}
                  height={clipHeight + 10}
                />
              );
            })()}
          </clipPath>
        </defs>

        {/* ========================================================================= */}
        {/* PHASE 1: FLAT BROWN GROUND, BLACK WATER DROPLET & SPLASH RIPPLE           */}
        {/* ========================================================================= */}
        {isFullSequence && groundOpacity > 0.005 && (
          <g id="phase1-ground-layer" opacity={groundOpacity} style={{ pointerEvents: 'none' }}>
            {/* Flat brown ground bar matching leaves.svg (#573508) */}
            <rect
              x={STAGE_CENTER.x - 72}
              y={GROUND_Y}
              width={144}
              height={6.5}
              rx={3.25}
              fill="#573508"
            />

            {/* Splash ripple on droplet impact */}
            {splashActive && (
              <g opacity={1 - splashT}>
                <ellipse
                  cx={STAGE_CENTER.x}
                  cy={GROUND_Y - 1}
                  rx={6 + splashT * 26}
                  ry={2 + splashT * 5}
                  fill="none"
                  stroke="#111827"
                  strokeWidth={2 * (1 - splashT * 0.6)}
                />
                <circle
                  cx={STAGE_CENTER.x - 10 - splashT * 12}
                  cy={GROUND_Y - 4 - Math.sin(splashT * Math.PI) * 14}
                  r={2.2 * (1 - splashT * 0.7)}
                  fill="#111827"
                />
                <circle
                  cx={STAGE_CENTER.x + 10 + splashT * 12}
                  cy={GROUND_Y - 4 - Math.sin(splashT * Math.PI) * 14}
                  r={2.2 * (1 - splashT * 0.7)}
                  fill="#111827"
                />
              </g>
            )}

            {/* Falling black water droplet */}
            {dropletActive && dropletOpacity > 0.005 && (
              <g
                transform={`translate(${STAGE_CENTER.x} ${dropletY}) scale(${dropletScaleX}, ${dropletScaleY})`}
                opacity={dropletOpacity}
              >
                <path d={WATER_DROPLET_PATH} fill="url(#water-droplet-grad)" />
                <ellipse
                  cx={-2.3}
                  cy={3.2}
                  rx={1.5}
                  ry={2.8}
                  fill="#ffffff"
                  opacity={0.35}
                  transform="rotate(-15 -2.3 3.2)"
                />
              </g>
            )}
          </g>
        )}

        {/* ========================================================================= */}
        {/* PHASE 2 & 3: REFERENCE TREE (THICK-TO-THIN) & WIND-SWEPT VORTEX TO CENTER */}
        {/* ========================================================================= */}
        {isFullSequence && progress >= 0.13 && progress <= 0.80 && (
          <g id="phase2-3-plant-growth-layer" style={{ pointerEvents: 'none' }}>
            {/* Tapered Trunk & Branches from leaves.svg */}
            {treeStructureOpacity > 0.005 && (
              <g opacity={treeStructureOpacity}>
                {/* Thick-bottom-to-thin-top tapered fills clipped upward with trunk growth */}
                <g clipPath="url(#tree-taper-clip)">
                  <g
                    transform={`translate(${STAGE_CENTER.x} ${GROUND_Y}) scale(${REF_TREE_SCALE}) translate(${-REF_TREE_BASE.x} ${-REF_TREE_BASE.y})`}
                  >
                    {REF_TREE_TAPER_FILLS.map((fillDef) => (
                      <path
                        key={fillDef.id}
                        d={fillDef.d}
                        fill={fillDef.fill}
                        transform={fillDef.transform}
                      />
                    ))}
                  </g>
                </g>

                {/* Main trunk & branches drawing smoothly from trunk junction to tip */}
                <g
                  transform={`translate(${STAGE_CENTER.x} ${GROUND_Y}) scale(${REF_TREE_SCALE}) translate(${-REF_TREE_BASE.x} ${-REF_TREE_BASE.y})`}
                >
                  {REF_TREE_BRANCHES.map((branch) => {
                    const drawT = easeInOutCubic(
                      clamp01((progress - branch.startT) / (branch.endT - branch.startT))
                    );
                    if (drawT <= 0.001) return null;
                    return (
                      <path
                        key={branch.id}
                        d={branch.d}
                        fill="none"
                        stroke={branch.stroke}
                        strokeWidth={branch.strokeWidth}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        pathLength={100}
                        strokeDasharray={100}
                        strokeDashoffset={100 * (1 - drawT)}
                      />
                    );
                  })}
                </g>
              </g>
            )}

            {/* Subtle Wind Streaks sweeping inward during Phase 3 (after branches disappear) */}
            {progress >= 0.56 && progress <= 0.78 && (
              <g>
                {WIND_STREAK_PATHS.map((streak) => {
                  const wt = clamp01((progress - streak.startT) / (streak.endT - streak.startT));
                  if (wt <= 0.001 || wt >= 0.999) return null;
                  const fade = Math.sin(wt * Math.PI);
                  return (
                    <path
                      key={streak.id}
                      d={streak.d}
                      fill="none"
                      stroke="#6ee7b7"
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      opacity={fade * 0.45}
                      pathLength={100}
                      strokeDasharray="34 100"
                      strokeDashoffset={100 * (1 - wt * 1.15)}
                    />
                  );
                })}
              </g>
            )}

            {/* 21 Reference Tree Leaves (path51-path71): Unfurl at exact leaves.svg spots, then swirl to center */}
            {USER_TREE_LEAVES.map((leafDef, idx) => {
              // Stagger bottom-to-top based on leaves.svg y position (244 at bottom -> 188 at top)
              const heightNorm = clamp01((246 - leafDef.bounds.cy) / 60);
              const unfurlStart = 0.21 + heightNorm * 0.21;
              const unfurlEnd = unfurlStart + 0.09;
              const unfurlT = clamp01((progress - unfurlStart) / (unfurlEnd - unfurlStart));
              if (unfurlT <= 0.001) return null;

              const unfurlScale = clamp01(easeOutBack(unfurlT, 1.25));
              const windStart = 0.58 + (idx % 5) * 0.006;
              const windDuration = 0.155;
              const windT = clamp01((progress - windStart) / windDuration);

              // Subtle gentle breeze sway once unfurled before detaching
              const swayAngle =
                progress > unfurlEnd && windT === 0
                  ? Math.sin(progress * 26 + idx * 0.8) * 3.5
                  : 0;

              // Stage coordinates of this leaf's centroid
              const stagePt = refToStagePoint(leafDef.bounds.cx, leafDef.bounds.cy);
              // Converge to exact STAGE_CENTER (160, 160) by windT = 0.85, then vanish at center
              const travelT = clamp01(windT / 0.85);
              const easedWind = easeInOutCubic(travelT);
              const dx = stagePt.x - STAGE_CENTER.x;
              const dy = stagePt.y - STAGE_CENTER.y;
              const startRadius = Math.hypot(dx, dy);
              const startAngle = Math.atan2(dy, dx);

              const spiralTurns = 0.85 + (idx % 4) * 0.12;
              const currentRadius = startRadius * (1 - easedWind);
              const currentTheta = startAngle + easedWind * spiralTurns * Math.PI * 2;
              const gustArc = Math.sin(travelT * Math.PI);
              const gustOffsetX = (idx % 2 === 0 ? 1 : -1) * 16 * gustArc;
              const gustOffsetY = -10 * gustArc;

              const targetCenterX =
                windT > 0
                  ? STAGE_CENTER.x + Math.cos(currentTheta) * currentRadius + gustOffsetX
                  : stagePt.x;
              const targetCenterY =
                windT > 0
                  ? STAGE_CENTER.y + Math.sin(currentTheta) * currentRadius + gustOffsetY
                  : stagePt.y;

              const rot = swayAngle + easedWind * 400;
              const vanishScale = windT > 0.80 ? clamp01(1 - (windT - 0.80) / 0.20) : 1;
              const finalScale = REF_TREE_SCALE * unfurlScale * vanishScale;
              const leafOpacity = windT > 0.85 ? clamp01(1 - (windT - 0.85) / 0.15) : clamp01(unfurlT * 2);

              if (leafOpacity <= 0.005 || finalScale <= 0.005) return null;

              return (
                <g
                  key={leafDef.id}
                  transform={`translate(${targetCenterX} ${targetCenterY}) rotate(${rot}) scale(${finalScale}) translate(${-leafDef.bounds.cx} ${-leafDef.bounds.cy})`}
                  opacity={leafOpacity}
                >
                  <path d={leafDef.d} fill={leafDef.fill} />
                </g>
              );
            })}
          </g>
        )}

        {/* ========================================================================= */}
        {/* PHASE 4: CENTRAL BOTANICAL BUD                                            */}
        {/* ========================================================================= */}
        {budOpacity > 0.01 && (
          <g
            id="bloom-bud"
            transform={`translate(${centerX} ${centerGraphicY}) scale(${budScale})`}
            opacity={budOpacity}
            style={{ pointerEvents: 'none' }}
          >
            <circle r="18" fill="#a3e635" opacity="0.35" filter="blur(3px)" />
            <circle r="11" fill="#1b4332" />
            <circle r="7" fill="#52b788" />
            <circle r="3" fill="#fef08a" />
          </g>
        )}

        {/* ========================================================================= */}
        {/* 2. LAYER 1: UNDER-LEAVES                                                  */}
        {/* ========================================================================= */}
        {modelConfig.underLeaves.length > 0 && (
          <g id="under-leaves-layer">
            {modelConfig.underLeaves.map((item, i) => {
              const { leaf, pathDef } = item;
              const growth = underGrowths[i] || { scale: 1, opacity: 1 };
              if (growth.opacity <= 0.005) return null;

              const isCurrentActive = activeLeafId === leaf.id;
              const isDimmed = activeLeafId !== null && !isCurrentActive;
              // If currently active, hidden in base layer because rendered in elevated top layer
              const finalAlpha = isCurrentActive ? 0 : isDimmed ? 0.35 : growth.opacity;

              const dynamicFactor = getLeafScaleFactor(leaf);
              const totalScale =
                modelConfig.baseScale *
                growth.scale *
                (dataDrivenSizing ? dynamicFactor : 1.0);

              return (
                <g
                  key={leaf.id}
                  id={`under-leaf-${leaf.id}`}
                  className="cursor-pointer transition-opacity duration-200"
                  style={{
                    opacity: finalAlpha,
                    pointerEvents: isInteractive ? 'auto' : 'none'
                  }}
                  onMouseEnter={() => isInteractive && onHoverLeaf(leaf.id)}
                  onMouseLeave={() => isInteractive && onHoverLeaf(null)}
                  onClick={() => isInteractive && onClickLeaf(leaf)}
                  transform={`
                    translate(${centerX} ${centerGraphicY})
                    scale(${totalScale})
                    translate(${-modelConfig.center.x} ${-modelConfig.center.y})
                  `}
                >
                  <path
                    d={pathDef.d}
                    fill={leaf.color || pathDef.fill}
                    className="transition-colors duration-200"
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* 5th East Leaf (Model 5) */}
        {modelConfig.fifthLeaf && (
          <g id="fifth-leaf-layer">
            {(() => {
              const { leaf, pathDef } = modelConfig.fifthLeaf;
              const growth = fifthLeafGrowth;
              if (growth.opacity <= 0.005) return null;

              const isCurrentActive = activeLeafId === leaf.id;
              const isDimmed = activeLeafId !== null && !isCurrentActive;
              const finalAlpha = isCurrentActive ? 0 : isDimmed ? 0.35 : growth.opacity;

              const dynamicFactor = getLeafScaleFactor(leaf);
              const totalScale =
                modelConfig.baseScale *
                growth.scale *
                (dataDrivenSizing ? dynamicFactor : 1.0);

              return (
                <g
                  key={leaf.id}
                  id={`fifth-leaf-${leaf.id}`}
                  className="cursor-pointer transition-opacity duration-200"
                  style={{
                    opacity: finalAlpha,
                    pointerEvents: isInteractive ? 'auto' : 'none'
                  }}
                  onMouseEnter={() => isInteractive && onHoverLeaf(leaf.id)}
                  onMouseLeave={() => isInteractive && onHoverLeaf(null)}
                  onClick={() => isInteractive && onClickLeaf(leaf)}
                  transform={`
                    translate(${centerX} ${centerGraphicY})
                    scale(${totalScale})
                    translate(${-modelConfig.center.x} ${-modelConfig.center.y})
                  `}
                >
                  <path
                    d={pathDef.d}
                    fill={leaf.color || pathDef.fill}
                    className="transition-colors duration-200"
                  />
                </g>
              );
            })()}
          </g>
        )}

        {/* ========================================================================= */}
        {/* 3. LAYER 2: SMALL OUTER ACCENT LEAVES                                     */}
        {/* ========================================================================= */}
        {modelConfig.smallOuterLeaves.length > 0 && (
          <g id="small-outer-leaves-layer">
            {modelConfig.smallOuterLeaves.map((item, k) => {
              const { leaf, pathDef } = item;
              const growth = outerGrowths[k] || { scale: 1, opacity: 1 };
              if (growth.opacity <= 0.005) return null;

              const isCurrentActive = activeLeafId === leaf.id;
              const isDimmed = activeLeafId !== null && !isCurrentActive;
              const finalAlpha = isCurrentActive ? 0 : isDimmed ? 0.35 : growth.opacity;

              const dynamicFactor = getLeafScaleFactor(leaf);
              const totalScale =
                modelConfig.baseScale *
                growth.scale *
                (dataDrivenSizing ? dynamicFactor : 1.0);

              return (
                <g
                  key={leaf.id}
                  id={`outer-leaf-${leaf.id}`}
                  className="cursor-pointer transition-opacity duration-200"
                  style={{
                    opacity: finalAlpha,
                    pointerEvents: isInteractive ? 'auto' : 'none'
                  }}
                  onMouseEnter={() => isInteractive && onHoverLeaf(leaf.id)}
                  onMouseLeave={() => isInteractive && onHoverLeaf(null)}
                  onClick={() => isInteractive && onClickLeaf(leaf)}
                  transform={`
                    translate(${centerX} ${centerGraphicY})
                    scale(${totalScale})
                    translate(${-modelConfig.center.x} ${-modelConfig.center.y})
                  `}
                >
                  <path
                    d={pathDef.d}
                    fill={leaf.color || pathDef.fill}
                    className="transition-colors duration-200"
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* ========================================================================= */}
        {/* 4. LAYER 3: FRONT 4 PRIMARY LEAVES                                        */}
        {/* Elevated above under-leaves with soft natural depth shadow                */}
        {/* ========================================================================= */}
        <g
          id="front-leaves-layer"
          style={{
            filter: hasBackgroundLeaves
              ? 'drop-shadow(0px 8px 14px rgba(2, 20, 10, 0.50)) drop-shadow(0px 2px 4px rgba(2, 20, 10, 0.35))'
              : 'drop-shadow(0px 6px 10px rgba(2, 20, 10, 0.32)) drop-shadow(0px 2px 4px rgba(2, 20, 10, 0.22))'
          }}
        >
          {modelConfig.frontLeaves.map((item, idx) => {
            const { leaf, pathDef } = item;
            if (!leaf) return null;

            const growth = frontGrowths[idx] || { scale: 1, opacity: 1 };
            if (growth.opacity <= 0.005) return null;

            const isCurrentActive = activeLeafId === leaf.id;
            const isDimmed = activeLeafId !== null && !isCurrentActive;
            const finalAlpha = isCurrentActive ? 0 : isDimmed ? 0.35 : growth.opacity;

            const dynamicFactor = getLeafScaleFactor(leaf);
            const totalScale =
              modelConfig.baseScale *
              growth.scale *
              (dataDrivenSizing ? dynamicFactor : 1.0);

            return (
              <g
                key={leaf.id}
                id={`core-leaf-${leaf.id}`}
                className="cursor-pointer transition-opacity duration-200"
                style={{
                  opacity: finalAlpha,
                  pointerEvents: isInteractive ? 'auto' : 'none'
                }}
                onMouseEnter={() => isInteractive && onHoverLeaf(leaf.id)}
                onMouseLeave={() => isInteractive && onHoverLeaf(null)}
                onClick={() => isInteractive && onClickLeaf(leaf)}
                transform={`
                  translate(${centerX} ${centerGraphicY})
                  scale(${totalScale})
                  translate(${-modelConfig.center.x} ${-modelConfig.center.y})
                `}
              >
                <path
                  d={pathDef.d}
                  fill={leaf.color || pathDef.fill}
                  className="transition-colors duration-200"
                />
              </g>
            );
          })}
        </g>

        {/* ========================================================================= */}
        {/* 5. DYNAMIC TOP ELEVATED LAYER FOR ACTIVE / HOVERED LEAF                   */}
        {/* Elevates the hovered leaf to the very top z-index with centroid scaling,  */}
        {/* shadow depth, and white outline. Completely avoids clipping & collisions! */}
        {/* ========================================================================= */}
        {activeLeafItem && (
          <g
            id="active-elevated-leaf-layer"
            style={{
              filter: 'drop-shadow(0px 8px 16px rgba(2, 20, 10, 0.55)) drop-shadow(0px 0px 6px rgba(16, 185, 129, 0.45))',
              pointerEvents: 'none'
            }}
          >
            {(() => {
              const { leaf, pathDef, growth } = activeLeafItem;
              const dynamicFactor = getLeafScaleFactor(leaf);
              const totalBaseScale =
                modelConfig.baseScale *
                growth.scale *
                (dataDrivenSizing ? dynamicFactor : 1.0);

              const localCx = pathDef.bounds.cx - modelConfig.center.x;
              const localCy = pathDef.bounds.cy - modelConfig.center.y;

              return (
                <g
                  key={`elevated-${leaf.id}`}
                  id={`elevated-leaf-${leaf.id}`}
                  className="transition-all duration-200 ease-out"
                  style={{ pointerEvents: 'none' }}
                  transform={`
                    translate(${centerX} ${centerGraphicY})
                    scale(${totalBaseScale})
                    translate(${localCx} ${localCy})
                    scale(1.06)
                    translate(${-localCx} ${-localCy})
                    translate(${-modelConfig.center.x} ${-modelConfig.center.y})
                  `}
                >
                  <path
                    d={pathDef.d}
                    fill={leaf.color || pathDef.fill}
                    stroke="#ffffff"
                    strokeWidth={2.0 / modelConfig.baseScale}
                    className="transition-colors duration-200"
                  />
                </g>
              );
            })()}
          </g>
        )}
      </svg>
    </div>
  );
};
