import React, { useRef, useEffect, useMemo, useCallback } from 'react';
import { createTimeline, spring } from 'animejs';
import { LeafData } from './types';
import {
  USER_INFO_CENTER,
  USER_TREE_BASE,
  USER_STAGE_SPROUT,
  USER_STAGE_SEEDLING,
  USER_STAGE_YOUNG,
  USER_TREE_TRUNK,
  USER_TREE_LEAVES,
  USER_INFOGRAPHIC_LEAVES
} from '../../utils/userSvgExtractor';
import { INTERSTITIAL_LEAF_COLORS } from '../../utils/colorPalettes';

// Symmetrical leaf path whose base starts at origin (0, -3) and tip points to (0, -105).
// When rotated by 0° (North), 90° (East), 180° (South), 270° (West) around (centerX, centerGraphicY),
// its inner 50% base and flanks are covered by the two front leaves, while its outer half emerges between them.
const UNDER_LEAF_PATH =
  "M 0 -105 C 18 -90, 28 -68, 26 -46 C 24 -24, 12 -8, 0 -3 C -12 -8, -24 -24, -26 -46 C -28 -68, -18 -90, 0 -105 Z";

const UNDER_LEAF_GAPS = [
  { slot: 'north', angle: 0, defaultColor: INTERSTITIAL_LEAF_COLORS[0].color },   // Between Top-Left and Top-Right
  { slot: 'east',  angle: 90, defaultColor: INTERSTITIAL_LEAF_COLORS[1].color },  // Between Top-Right and Bottom-Right
  { slot: 'south', angle: 180, defaultColor: INTERSTITIAL_LEAF_COLORS[2].color }, // Between Bottom-Right and Bottom-Left
  { slot: 'west',  angle: 270, defaultColor: INTERSTITIAL_LEAF_COLORS[3].color }, // Between Bottom-Left and Top-Left
];

interface ProceduralGrowthCanvasProps {
  data: LeafData[];
  progress: number; // 0 to 1
  width: number;
  height: number;
  activeLeafId: string | null;
  onHoverLeaf: (id: string | null) => void;
  onClickLeaf: (leaf: LeafData) => void;
  onTimelineProgress?: (prog: number) => void;
}

export const ProceduralGrowthCanvas: React.FC<ProceduralGrowthCanvasProps> = ({
  data,
  progress,
  width,
  height,
  activeLeafId,
  onHoverLeaf,
  onClickLeaf
}) => {
  const count = data.length;
  const centerX = width / 2;
  const groundY = height * 0.88;
  const centerGraphicY = height / 2;

  const treeScale = 2.45;
  const infoScale = 4.05;

  // DOM node references for hardware-accelerated SVG updates
  const sproutRef = useRef<SVGGElement | null>(null);
  const seedlingRef = useRef<SVGGElement | null>(null);
  const youngRef = useRef<SVGGElement | null>(null);
  const trunkRef = useRef<SVGGElement | null>(null);
  const treeLeafRefs = useRef<(SVGGElement | null)[]>([]);
  const coreLeafRefs = useRef<Record<string, SVGGElement | null>>({});
  const petalLeafRefs = useRef<(SVGGElement | null)[]>([]);

  // Anime.js v4 Timeline reference & DOM updater
  const timelineRef = useRef<ReturnType<typeof createTimeline> | null>(null);
  const applyDOMUpdatesRef = useRef<(() => void) | null>(null);

  // Precomputed branch positions on the tree for each of the 21 leaves
  const branchPositions = useMemo(() => {
    return USER_TREE_LEAVES.map(leaf => ({
      x: centerX + (leaf.bounds.cx - USER_TREE_BASE.x) * treeScale,
      y: groundY + (leaf.bounds.cy - USER_TREE_BASE.y) * treeScale,
      cx: leaf.bounds.cx,
      cy: leaf.bounds.cy
    }));
  }, [centerX, groundY, treeScale]);

  // Target coordinates for the 4 core infographic leaves
  const infoTargets = useMemo(() => {
    return {
      tr: {
        x: centerX + (USER_INFOGRAPHIC_LEAVES.tr.bounds.cx - USER_INFO_CENTER.x) * infoScale,
        y: centerGraphicY + (USER_INFOGRAPHIC_LEAVES.tr.bounds.cy - USER_INFO_CENTER.y) * infoScale,
        id: data[0]?.id || 'innovation'
      },
      br: {
        x: centerX + (USER_INFOGRAPHIC_LEAVES.br.bounds.cx - USER_INFO_CENTER.x) * infoScale,
        y: centerGraphicY + (USER_INFOGRAPHIC_LEAVES.br.bounds.cy - USER_INFO_CENTER.y) * infoScale,
        id: data[1]?.id || 'personalization'
      },
      bl: {
        x: centerX + (USER_INFOGRAPHIC_LEAVES.bl.bounds.cx - USER_INFO_CENTER.x) * infoScale,
        y: centerGraphicY + (USER_INFOGRAPHIC_LEAVES.bl.bounds.cy - USER_INFO_CENTER.y) * infoScale,
        id: data[2]?.id || 'prevention'
      },
      tl: {
        x: centerX + (USER_INFOGRAPHIC_LEAVES.tl.bounds.cx - USER_INFO_CENTER.x) * infoScale,
        y: centerGraphicY + (USER_INFOGRAPHIC_LEAVES.tl.bounds.cy - USER_INFO_CENTER.y) * infoScale,
        id: data[3]?.id || 'empathy'
      }
    };
  }, [centerX, centerGraphicY, infoScale, data]);

  // Initialize and build the master Anime.js v4 timeline
  useEffect(() => {
    const totalDuration = 7500; // 7.5s natural & cinematic duration

    // Animated proxy state objects
    const stageStates = {
      sprout: { opacity: 0, scale: 0 },
      seedling: { opacity: 0, scale: 0 },
      young: { opacity: 0, scale: 0 },
      trunk: { opacity: 0, scale: 0, y: 0 }
    };

    // 21 animated leaf states
    const leafStates = USER_TREE_LEAVES.map((_, i) => ({
      x: branchPositions[i].x,
      y: branchPositions[i].y,
      rotate: 0,
      scale: 0,
      opacity: 0,
      vortexT: 0,
      settleT: 0
    }));

    // Precalculate swing parameters for organic falling leaf flutter
    const leafSwingProps = USER_TREE_LEAVES.map((_, idx) => ({
      amp1: 42 + (idx % 5) * 5,
      amp2: -(38 + (idx % 4) * 6),
      rot1: 36 + (idx % 3) * 4,
      rot2: -(32 + (idx % 4) * 5),
      startOrbitAngle: Math.atan2(branchPositions[idx].y + 120 - centerGraphicY, branchPositions[idx].x - centerX),
      startOrbitDist: Math.hypot(branchPositions[idx].x - centerX, branchPositions[idx].y + 120 - centerGraphicY)
    }));

    // Mapping of 4 tree leaves to the core infographic quadrants
    const primaryIndices = { tr: 1, br: 3, bl: 0, tl: 5 };

    const applyDOMUpdates = () => {
      // 1. Sprout
      if (sproutRef.current) {
        const s = stageStates.sprout;
        sproutRef.current.setAttribute('opacity', String(s.opacity));
        sproutRef.current.setAttribute(
          'transform',
          `translate(${centerX} ${groundY}) scale(${treeScale * s.scale}) translate(-40.75 -277.6)`
        );
        sproutRef.current.style.display = s.opacity <= 0.005 ? 'none' : '';
      }

      // 2. Seedling
      if (seedlingRef.current) {
        const s = stageStates.seedling;
        seedlingRef.current.setAttribute('opacity', String(s.opacity));
        seedlingRef.current.setAttribute(
          'transform',
          `translate(${centerX} ${groundY}) scale(${treeScale * s.scale}) translate(-71.7 -277.6)`
        );
        seedlingRef.current.style.display = s.opacity <= 0.005 ? 'none' : '';
      }

      // 3. Young Plant
      if (youngRef.current) {
        const s = stageStates.young;
        youngRef.current.setAttribute('opacity', String(s.opacity));
        youngRef.current.setAttribute(
          'transform',
          `translate(${centerX} ${groundY}) scale(${treeScale * s.scale}) translate(-108.95 -277.6)`
        );
        youngRef.current.style.display = s.opacity <= 0.005 ? 'none' : '';
      }

      // 4. Tree Trunk
      if (trunkRef.current) {
        const s = stageStates.trunk;
        trunkRef.current.setAttribute('opacity', String(s.opacity));
        trunkRef.current.setAttribute(
          'transform',
          `translate(${centerX} ${groundY + s.y}) scale(${treeScale * s.scale}) translate(-${USER_TREE_BASE.x} -${USER_TREE_BASE.y})`
        );
        trunkRef.current.style.display = s.opacity <= 0.005 ? 'none' : '';
      }

      // 5. 21 Tree Leaves
      USER_TREE_LEAVES.forEach((_, idx) => {
        const el = treeLeafRefs.current[idx];
        if (!el) return;

        const s = leafStates[idx];
        const props = leafSwingProps[idx];

        let curX = s.x;
        let curY = s.y;
        let curRot = s.rotate;
        let curScale = s.scale;
        let curOpacity = s.opacity;

        // If in vortex swirl phase
        if (s.vortexT > 0 && s.settleT < 1) {
          const vT = s.vortexT;
          const isPrimary = idx === primaryIndices.tr || idx === primaryIndices.br || idx === primaryIndices.bl || idx === primaryIndices.tl;

          let petalIdx = -1;
          if (!isPrimary && count > 4) {
            const cand = idx - 8;
            if (cand >= 0 && cand < (count - 4)) petalIdx = cand;
          }

          const targetDockRadius = isPrimary || petalIdx >= 0 ? 38 : 22;
          const currentRadius = props.startOrbitDist * (1 - vT) + targetDockRadius * vT;

          // Strictly clockwise rotation: positive delta angle
          const currentAngle = props.startOrbitAngle + vT * (2.5 * Math.PI * 2);

          const vortexX = centerX + Math.cos(currentAngle) * currentRadius;
          const vortexY = centerGraphicY + Math.sin(currentAngle) * currentRadius;
          const vortexRot = (currentAngle + Math.PI * 0.5) * (180 / Math.PI);

          curX = curX * (1 - vT) + vortexX * vT;
          curY = curY * (1 - vT) + vortexY * vT;
          curRot = curRot * (1 - vT) + vortexRot * vT;

          // Docking phase
          if (s.settleT > 0) {
            const setT = s.settleT;
            if (isPrimary) {
              let tQuad = infoTargets.tr;
              if (idx === primaryIndices.br) tQuad = infoTargets.br;
              else if (idx === primaryIndices.bl) tQuad = infoTargets.bl;
              else if (idx === primaryIndices.tl) tQuad = infoTargets.tl;

              curX = curX * (1 - setT) + tQuad.x * setT;
              curY = curY * (1 - setT) + tQuad.y * setT;
              curScale = curScale * (1 - setT) + infoScale * setT;
              curRot = curRot * (1 - setT); // upright
            } else if (petalIdx >= 0) {
              const gap = UNDER_LEAF_GAPS[petalIdx % 4];
              // Interstitial leaves dock directly into rosette center behind front leaves
              curX = curX * (1 - setT) + centerX * setT;
              curY = curY * (1 - setT) + centerGraphicY * setT;
              curScale = curScale * (1 - setT) + infoScale * setT;
              curRot = curRot * (1 - setT) + gap.angle * setT;
            } else {
              // Non-docked tree leaves dissolve
              curOpacity = curOpacity * (1 - setT);
              curScale = curScale * (1 - setT * 0.6);
            }

            // Smoothly dissolve the animated tree leaves during final settling
            // so the pristine vector overlay takes over without double rendering
            if (setT >= 0.7) {
              curOpacity = curOpacity * (1 - (setT - 0.7) / 0.3);
            }
          }
        }

        el.setAttribute('transform', `translate(${curX} ${curY}) rotate(${curRot}) scale(${curScale})`);
        el.setAttribute('opacity', String(curOpacity));
        el.style.display = curOpacity <= 0.005 ? 'none' : '';
      });

      // 6. Infographic Settled Overlays (for hover/click crispness at t >= 6.8s)
      const isSettled = leafStates[0].settleT >= 0.85;
      const coreGroup = document.getElementById('core-infographic-overlay');
      if (coreGroup) {
        coreGroup.style.opacity = isSettled ? '1' : '0';
        coreGroup.style.pointerEvents = isSettled ? 'auto' : 'none';
      }
    };

    // Instantiate Anime.js v4 timeline
    const tl = createTimeline({
      duration: totalDuration,
      autoplay: false,
      onUpdate: () => {
        applyDOMUpdates();
      }
    });

    // ========================================================
    // PHASE 1: BOTANICAL GROWTH (0ms - 2400ms, NO SOIL)
    // ========================================================

    // Stage 1: Sprout emerges
    tl.add(stageStates.sprout, {
      opacity: [0, 1],
      scale: [0.1, 1],
      duration: 500,
      ease: 'outBack'
    }, 0);
    tl.add(stageStates.sprout, {
      opacity: 0,
      duration: 350,
      ease: 'inQuad'
    }, 550);

    // Stage 2: Seedling grows
    tl.add(stageStates.seedling, {
      opacity: [0, 1],
      scale: [0.6, 1],
      duration: 500,
      ease: 'outQuad'
    }, 500);
    tl.add(stageStates.seedling, {
      opacity: 0,
      duration: 350,
      ease: 'inQuad'
    }, 1100);

    // Stage 3: Young plant branches
    tl.add(stageStates.young, {
      opacity: [0, 1],
      scale: [0.7, 1],
      duration: 550,
      ease: 'outQuad'
    }, 1050);
    tl.add(stageStates.young, {
      opacity: 0,
      duration: 350,
      ease: 'inQuad'
    }, 1650);

    // Stage 4: Mature tree trunk strokes up
    tl.add(stageStates.trunk, {
      opacity: [0, 1],
      scale: [0.8, 1],
      duration: 650,
      ease: 'outQuad'
    }, 1550);

    // 21 Mature tree leaves blossom with spring stagger
    USER_TREE_LEAVES.forEach((_, idx) => {
      tl.add(leafStates[idx], {
        opacity: [0, 1],
        scale: [0, treeScale],
        duration: 650,
        ease: spring({ mass: 0.8, stiffness: 130, damping: 11 })
      }, 1700 + (idx % 6) * 40);
    });

    // ========================================================
    // PHASE 2: TREE STANDING & FLUTTER (2400ms - 3000ms)
    // ========================================================
    USER_TREE_LEAVES.forEach((_, idx) => {
      tl.add(leafStates[idx], {
        rotate: idx % 2 === 0 ? 5 : -5,
        duration: 550,
        ease: 'inOutSine'
      }, 2400);
    });

    // ========================================================
    // PHASE 3: DETACHMENT & FALLING LEAF SWAY (3000ms - 4800ms)
    // ========================================================

    // Trunk drops and dissolves away
    tl.add(stageStates.trunk, {
      y: 140,
      opacity: 0,
      duration: 900,
      ease: 'inQuad'
    }, 3000);

    // 21 Leaves flutter and sway left-right like real falling leaves
    USER_TREE_LEAVES.forEach((_, idx) => {
      const p = leafSwingProps[idx];
      const startT = 3000 + (idx % 7) * 45;

      // Swing 1: sways right
      tl.add(leafStates[idx], {
        x: branchPositions[idx].x + p.amp1,
        y: branchPositions[idx].y + 45,
        rotate: p.rot1,
        duration: 600,
        ease: 'inOutSine'
      }, startT);

      // Swing 2: sways left
      tl.add(leafStates[idx], {
        x: branchPositions[idx].x + p.amp2,
        y: branchPositions[idx].y + 95,
        rotate: p.rot2,
        duration: 650,
        ease: 'inOutSine'
      }, startT + 580);

      // Swing 3: sways center-right
      tl.add(leafStates[idx], {
        x: branchPositions[idx].x + (p.amp1 * 0.4),
        y: branchPositions[idx].y + 140,
        rotate: p.rot1 * 0.4,
        duration: 550,
        ease: 'inOutSine'
      }, startT + 1200);
    });

    // ========================================================
    // PHASE 4: CLOCKWISE CIRCULAR SWIRLING VORTEX (4800ms - 6400ms)
    // ========================================================
    USER_TREE_LEAVES.forEach((_, idx) => {
      tl.add(leafStates[idx], {
        vortexT: 1,
        duration: 1600,
        ease: 'inOutCubic'
      }, 4800);
    });

    // ========================================================
    // PHASE 5: FLOWER / INFOGRAPHIC DOCKING (6400ms - 7500ms)
    // ========================================================
    USER_TREE_LEAVES.forEach((_, idx) => {
      tl.add(leafStates[idx], {
        settleT: 1,
        duration: 1100,
        ease: 'outBack'
      }, 6400);
    });

    timelineRef.current = tl;
    applyDOMUpdatesRef.current = applyDOMUpdates;

    // Apply initial state
    applyDOMUpdates();

    return () => {
      tl.pause();
    };
  }, [branchPositions, centerX, groundY, centerGraphicY, infoTargets, count, treeScale, infoScale]);

  // Synchronize scrubber / progress with Anime.js timeline
  useEffect(() => {
    const tl = timelineRef.current;
    if (!tl) return;
    const seekTime = Math.min(Math.max(progress * tl.duration, 0), tl.duration);
    tl.seek(seekTime);
    applyDOMUpdatesRef.current?.();
  }, [progress]);

  // Primary quadrants configuration for the settled SVG overlay
  const primaryQuadrants = useMemo(() => [
    { quad: 'tr', dataIndex: 0, pathDef: USER_INFOGRAPHIC_LEAVES.tr },
    { quad: 'br', dataIndex: 1, pathDef: USER_INFOGRAPHIC_LEAVES.br },
    { quad: 'bl', dataIndex: 2, pathDef: USER_INFOGRAPHIC_LEAVES.bl },
    { quad: 'tl', dataIndex: 3, pathDef: USER_INFOGRAPHIC_LEAVES.tl },
  ], []);

  const handleLeafMouseEnter = useCallback((id: string) => {
    if (progress >= 0.85) onHoverLeaf(id);
  }, [progress, onHoverLeaf]);

  const handleLeafMouseLeave = useCallback(() => {
    if (progress >= 0.85) onHoverLeaf(null);
  }, [progress, onHoverLeaf]);

  const handleLeafClick = useCallback((leaf: LeafData) => {
    if (progress >= 0.85) onClickLeaf(leaf);
  }, [progress, onClickLeaf]);

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full overflow-visible"
      >
        <defs />

        {/* 1. BOTANICAL GROWTH STAGES (NO SOIL) */}
        <g id="botanical-growth-group">
          {/* Sprout */}
          <g ref={sproutRef} id="stage-sprout" style={{ opacity: 0 }}>
            <path
              d={USER_STAGE_SPROUT[0].d}
              stroke="#76a759"
              strokeWidth="2.3"
              strokeLinecap="round"
              fill="none"
            />
            <path d={USER_STAGE_SPROUT[1].d} fill="#488543" />
          </g>

          {/* Seedling */}
          <g ref={seedlingRef} id="stage-seedling" style={{ opacity: 0 }}>
            <path
              d={USER_STAGE_SEEDLING[0].d}
              stroke="#76a759"
              strokeWidth="2.3"
              strokeLinecap="round"
              fill="none"
            />
            <path d={USER_STAGE_SEEDLING[1].d} fill="#488543" />
            <path d={USER_STAGE_SEEDLING[2].d} fill="#488543" />
          </g>

          {/* Young Plant */}
          <g ref={youngRef} id="stage-young" style={{ opacity: 0 }}>
            <path
              d={USER_STAGE_YOUNG[0].d}
              stroke="#76a759"
              strokeWidth="2.3"
              strokeLinecap="round"
              fill="none"
            />
            {USER_STAGE_YOUNG.slice(1).map(p => (
              <path key={p.id} d={p.d} fill={p.fill} />
            ))}
          </g>

          {/* Mature Tree Trunk & Limbs */}
          <g ref={trunkRef} id="stage-tree-trunk" style={{ opacity: 0 }}>
            {USER_TREE_TRUNK.map(p => (
              <path
                key={p.id}
                d={p.d}
                stroke="#8c5529"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ))}
          </g>
        </g>

        {/* 2. 21 MATURE TREE LEAVES (ANIMATED BY ANIME.JS V4) */}
        <g id="animated-tree-leaves-group">
          {USER_TREE_LEAVES.map((leaf, idx) => (
            <g
              key={leaf.id}
              ref={el => treeLeafRefs.current[idx] = el}
              id={`tree-leaf-${idx}`}
              style={{ opacity: 0 }}
            >
              <g transform={`translate(${-leaf.bounds.cx} ${-leaf.bounds.cy})`}>
                <path d={leaf.d} fill={leaf.fill} />
              </g>
            </g>
          ))}
        </g>

        {/* 3. SETTLED INFOGRAPHIC & UNDER-LEAVES OVERLAY (FOR CRISP HOVER/CLICK) */}
        <g
          id="core-infographic-overlay"
          style={{ opacity: 0, transition: 'opacity 0.3s ease' }}
        >
          {/* ========================================================================= */}
          {/* LAYER 1: UNDER-LAYER LEAVES (N > 4)                                       */}
          {/* Positioned in gaps between front leaves, tucked 50% behind them           */}
          {/* ========================================================================= */}
          {count > 4 && (
            <g id="under-leaves-layer">
              {data.slice(4).map((leaf, i) => {
                const gap = UNDER_LEAF_GAPS[i % 4];
                const isActive = activeLeafId === leaf.id;
                const isAnyActive = activeLeafId !== null;
                const isDimmed = isAnyActive && !isActive;

                const leafColor = leaf.color || gap.defaultColor;
                const scaleVal = isActive ? 1.06 : isDimmed ? 0.94 : 1.0;
                const leafAlpha = isDimmed ? 0.35 : 1.0;

                return (
                  <g
                    key={leaf.id}
                    ref={el => petalLeafRefs.current[i] = el}
                    id={`under-leaf-${leaf.id}`}
                    className="cursor-pointer transition-all duration-300 ease-out"
                    style={{
                      opacity: leafAlpha
                    }}
                    onMouseEnter={() => handleLeafMouseEnter(leaf.id)}
                    onMouseLeave={handleLeafMouseLeave}
                    onClick={() => handleLeafClick(leaf)}
                    transform={`translate(${centerX} ${centerGraphicY}) rotate(${gap.angle}) scale(${scaleVal})`}
                  >
                    <path
                      d={UNDER_LEAF_PATH}
                      fill={leafColor}
                      stroke={isActive ? '#ffffff' : 'none'}
                      strokeWidth={isActive ? 2 : 0}
                      className="transition-all duration-300 ease-out"
                    />
                  </g>
                );
              })}
            </g>
          )}

          {/* ========================================================================= */}
          {/* LAYER 2: FRONT 4 PRIMARY LEAVES                                           */}
          {/* Elevated above the under-leaves with a drop shadow cast onto them         */}
          {/* ========================================================================= */}
          <g
            id="front-leaves-layer"
            style={{
              filter: count > 4 ? 'drop-shadow(0px 3.5px 5px rgba(5, 25, 10, 0.45))' : undefined
            }}
          >
            {primaryQuadrants.map(({ dataIndex, pathDef }) => {
              const leaf = data[dataIndex];
              if (!leaf) return null;

              const isActive = activeLeafId === leaf.id;
              const isAnyActive = activeLeafId !== null;
              const isDimmed = isAnyActive && !isActive;

              const activeScale = isActive ? 1.07 : isDimmed ? 0.94 : 1.0;
              const leafAlpha = isDimmed ? 0.35 : 1.0;

              const relX = pathDef.bounds.cx - USER_INFO_CENTER.x;
              const relY = pathDef.bounds.cy - USER_INFO_CENTER.y;

              return (
                <g
                  key={leaf.id}
                  ref={el => coreLeafRefs.current[leaf.id] = el}
                  id={`core-leaf-${leaf.id}`}
                  className="cursor-pointer transition-all duration-300 ease-out"
                  style={{
                    opacity: leafAlpha
                  }}
                  onMouseEnter={() => handleLeafMouseEnter(leaf.id)}
                  onMouseLeave={handleLeafMouseLeave}
                  onClick={() => handleLeafClick(leaf)}
                  transform={`
                    translate(${centerX} ${centerGraphicY})
                    scale(${infoScale})
                    ${isActive ? `translate(${relX} ${relY}) scale(${activeScale}) translate(${-relX} ${-relY})` : ''}
                    translate(${-USER_INFO_CENTER.x} ${-USER_INFO_CENTER.y})
                  `}
                >
                  <path
                    d={pathDef.d}
                    fill={leaf.color || pathDef.fill}
                    stroke={isActive ? '#ffffff' : 'none'}
                    strokeWidth={isActive ? 1.5 / infoScale : 0}
                    className="transition-all duration-300 ease-out"
                  />
                </g>
              );
            })}
          </g>
        </g>
      </svg>
    </div>
  );
};
