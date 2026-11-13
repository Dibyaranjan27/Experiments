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

  // 4 corner petal angles for N > 4 (North, South, East, West)
  const petalAngles = useMemo(() => [
    Math.PI * 1.5, // North (top opening between TL and TR)
    Math.PI * 0.5, // South (bottom opening between BL and BR)
    0,             // East (right opening between TR and BR)
    Math.PI        // West (left opening between TL and BL)
  ], []);
  const petalRadius = 88;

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

          const targetDockRadius = isPrimary ? 38 : (petalIdx >= 0 ? petalRadius : 22);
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
              const pAngle = petalAngles[petalIdx % 4];
              const pTargetX = centerX + Math.cos(pAngle) * petalRadius;
              const pTargetY = centerGraphicY + Math.sin(pAngle) * petalRadius;

              curX = curX * (1 - setT) + pTargetX * setT;
              curY = curY * (1 - setT) + pTargetY * setT;
              curScale = curScale * (1 - setT) + (infoScale * 0.94) * setT;
              curRot = curRot * (1 - setT) + ((pAngle + Math.PI * 0.25) * (180 / Math.PI)) * setT;
            } else {
              // Non-docked tree leaves dissolve
              curOpacity = curOpacity * (1 - setT);
              curScale = curScale * (1 - setT * 0.6);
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
  }, [branchPositions, centerX, groundY, centerGraphicY, infoTargets, petalAngles, count, treeScale, infoScale]);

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
        <defs>
          <filter id="leaf-glow" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="4" stdDeviation="6" floodOpacity="0.35" floodColor="#1e3a1e" />
          </filter>
        </defs>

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

        {/* 3. SETTLED INFOGRAPHIC & FLOWER PETALS OVERLAY (FOR CRISP HOVER/CLICK) */}
        <g
          id="core-infographic-overlay"
          style={{ opacity: 0, transition: 'opacity 0.3s ease' }}
        >
          {/* Flower Petals in corner openings for N > 4 (FULLY VISIBLE, NOT HIDDEN!) */}
          {count > 4 &&
            data.slice(4).map((leaf, i) => {
              const pIdx = i % 4;
              const pAngle = petalAngles[pIdx];
              const pTargetX = centerX + Math.cos(pAngle) * petalRadius;
              const pTargetY = centerGraphicY + Math.sin(pAngle) * petalRadius;

              const isActive = activeLeafId === leaf.id;
              const isAnyActive = activeLeafId !== null;
              const isDimmed = isAnyActive && !isActive;

              const pScale = infoScale * 0.94 * (isActive ? 1.08 : isDimmed ? 0.92 : 1.0);
              const pAlpha = isDimmed ? 0.35 : 1.0;

              return (
                <g
                  key={leaf.id}
                  ref={el => petalLeafRefs.current[i] = el}
                  id={`petal-${leaf.id}`}
                  className="cursor-pointer transition-all duration-300 ease-out"
                  style={{
                    opacity: pAlpha,
                    filter: isActive ? 'url(#leaf-glow)' : 'none'
                  }}
                  onMouseEnter={() => handleLeafMouseEnter(leaf.id)}
                  onMouseLeave={handleLeafMouseLeave}
                  onClick={() => handleLeafClick(leaf)}
                  transform={`
                    translate(${pTargetX} ${pTargetY})
                    rotate(${(pAngle + Math.PI * 0.25) * (180 / Math.PI)})
                    scale(${pScale})
                    translate(${-USER_INFO_CENTER.x} ${-USER_INFO_CENTER.y})
                  `}
                >
                  <path
                    d={USER_INFOGRAPHIC_LEAVES.tr.d}
                    fill={leaf.color || '#385846'}
                  />
                </g>
              );
            })}

          {/* 4 Core Infographic Leaves */}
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
                  opacity: leafAlpha,
                  filter: isActive ? 'url(#leaf-glow)' : 'none'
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
                />
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
};
