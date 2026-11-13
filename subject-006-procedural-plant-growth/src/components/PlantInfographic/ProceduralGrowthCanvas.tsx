import React, { useRef, useEffect, useMemo } from 'react';
import { LeafData } from './types';
import { clamp, easeInOutCubic } from '../../utils/proceduralCurves';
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
import { drawSoilMound } from '../../utils/botanicalArt';

interface ProceduralGrowthCanvasProps {
  data: LeafData[];
  progress: number; // 0 to 1
  width: number;
  height: number;
  activeLeafId: string | null;
  onHoverLeaf: (id: string | null) => void;
  onClickLeaf: (leaf: LeafData) => void;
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
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const count = data.length;

  // Pre-instantiate Path2D objects once so 60fps rendering is completely stutter-free
  const paths = useMemo(() => {
    return {
      sprout: USER_STAGE_SPROUT.map(p => ({ ...p, p2d: new Path2D(p.d) })),
      seedling: USER_STAGE_SEEDLING.map(p => ({ ...p, p2d: new Path2D(p.d) })),
      young: USER_STAGE_YOUNG.map(p => ({ ...p, p2d: new Path2D(p.d) })),
      trunk: USER_TREE_TRUNK.map(p => ({ ...p, p2d: new Path2D(p.d) })),
      treeLeaves: USER_TREE_LEAVES.map(p => ({ ...p, p2d: new Path2D(p.d) })),
      infographic: {
        tl: { ...USER_INFOGRAPHIC_LEAVES.tl, p2d: new Path2D(USER_INFOGRAPHIC_LEAVES.tl.d) },
        tr: { ...USER_INFOGRAPHIC_LEAVES.tr, p2d: new Path2D(USER_INFOGRAPHIC_LEAVES.tr.d) },
        bl: { ...USER_INFOGRAPHIC_LEAVES.bl, p2d: new Path2D(USER_INFOGRAPHIC_LEAVES.bl.d) },
        br: { ...USER_INFOGRAPHIC_LEAVES.br, p2d: new Path2D(USER_INFOGRAPHIC_LEAVES.br.d) },
      }
    };
  }, []);

  // Mapping from data leaf items to the 4 primary infographic quadrants
  // Index 0: Innovation (Top-Right, 'tr')
  // Index 1: Personalization (Bottom-Right, 'br')
  // Index 2: Prevention (Bottom-Left, 'bl')
  // Index 3: Empathy (Top-Left, 'tl')
  const quadrantMap: Record<number, 'tr' | 'br' | 'bl' | 'tl'> = useMemo(() => ({
    0: 'tr',
    1: 'br',
    2: 'bl',
    3: 'tl'
  }), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // High-DPI Retina display sharpness
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.resetTransform?.();
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    const centerX = width / 2;
    const groundY = height * 0.86;
    const centerGraphicY = height / 2;

    const treeScale = 2.45;
    const infoScale = 4.05;

    // --- TIMELINE MILESTONES ---
    // 0.00 - 0.14: Sprout emerging from soil
    // 0.12 - 0.26: Seedling expanding
    // 0.24 - 0.38: Young Plant branching
    // 0.36 - 0.54: Mature Tree in full bloom (wind flutter)
    // 0.54 - 0.65: Detachment & Pendulum Falling
    // 0.64 - 0.82: CLOCKWISE Swirling Vortex
    // 0.82 - 1.00: Infographic Convergence & Interactive Settle

    const t = clamp(progress, 0, 1);

    // ==========================================
    // 1. SOIL MOUND
    // ==========================================
    if (t < 0.66) {
      const soilDropT = clamp((t - 0.54) / 0.12, 0, 1);
      const soilDropY = easeInOutCubic(soilDropT) * 70;
      const soilOpacity = 1 - easeInOutCubic(soilDropT);

      ctx.save();
      ctx.globalAlpha = soilOpacity;
      drawSoilMound(ctx, centerX, groundY + soilDropY, 160, 32);
      ctx.restore();
    }

    // ==========================================
    // 2. BOTANICAL GROWTH STAGES (0.00 to 0.54)
    // ==========================================
    if (t < 0.66) {
      const dropT = clamp((t - 0.54) / 0.11, 0, 1);
      const dropY = easeInOutCubic(dropT) * 140;
      const trunkOpacity = 1 - easeInOutCubic(dropT);

      // Helper to position botanical growth stage at base (centerX, groundY)
      const drawStage = (
        items: Array<{ p2d: Path2D; fill: string; stroke: string; strokeWidth: string }>,
        baseX: number,
        baseY: number,
        stageScale: number,
        opacity: number,
        yShift = 0
      ) => {
        if (opacity <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = opacity;
        ctx.translate(centerX, groundY + yShift);
        ctx.scale(stageScale, stageScale);
        ctx.translate(-baseX, -baseY);

        items.forEach(p => {
          if (p.stroke && p.stroke !== 'none') {
            ctx.strokeStyle = p.stroke;
            ctx.lineWidth = parseFloat(p.strokeWidth || '1') || 1;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke(p.p2d);
          }
          if (p.fill && p.fill !== 'none') {
            ctx.fillStyle = p.fill;
            ctx.fill(p.p2d);
          }
        });
        ctx.restore();
      };

      // Stage 1: Sprout (path33 stem + path35 leaf)
      if (t < 0.20) {
        const sproutGrow = easeInOutCubic(clamp(t / 0.12, 0, 1));
        const sproutFade = 1 - clamp((t - 0.14) / 0.06, 0, 1);
        drawStage(paths.sprout, 40.75, 277.6, treeScale * sproutGrow, sproutFade);
      }

      // Stage 2: Seedling (path31 stem + path3-5 leaf + path32 leaf)
      if (t >= 0.12 && t < 0.32) {
        const seedlingGrow = easeInOutCubic(clamp((t - 0.12) / 0.10, 0, 1));
        const seedlingFade = t < 0.24 ? 1 : 1 - clamp((t - 0.24) / 0.08, 0, 1);
        drawStage(paths.seedling, 71.7, 277.6, treeScale * (0.8 + 0.2 * seedlingGrow), seedlingFade);
      }

      // Stage 3: Young Plant (path36 stem + path37-42 leaves)
      if (t >= 0.24 && t < 0.44) {
        const youngGrow = easeInOutCubic(clamp((t - 0.24) / 0.10, 0, 1));
        const youngFade = t < 0.36 ? 1 : 1 - clamp((t - 0.36) / 0.08, 0, 1);
        drawStage(paths.young, 108.95, 277.6, treeScale * (0.85 + 0.15 * youngGrow), youngFade);
      }

      // Stage 4: Mature Tree Trunk & Limbs (path43-46)
      if (t >= 0.36) {
        const matureGrow = easeInOutCubic(clamp((t - 0.36) / 0.10, 0, 1));
        drawStage(paths.trunk, USER_TREE_BASE.x, USER_TREE_BASE.y, treeScale * (0.9 + 0.1 * matureGrow), trunkOpacity, dropY);
      }
    }

    // ==========================================
    // 3. TREE LEAVES: MATURITY, FALL, & CLOCKWISE SWIRL
    // ==========================================

    // At tree maturity before detachment (t: 0.36 to 0.54)
    if (t >= 0.36 && t < 0.54) {
      const treeLeafAppear = easeInOutCubic(clamp((t - 0.36) / 0.12, 0, 1));

      ctx.save();
      ctx.translate(centerX, groundY);
      ctx.scale(treeScale * treeLeafAppear, treeScale * treeLeafAppear);
      ctx.translate(-USER_TREE_BASE.x, -USER_TREE_BASE.y);

      paths.treeLeaves.forEach((leaf, idx) => {
        // Subtle natural wind flutter
        const flutter = Math.sin(t * 30 + idx * 0.7) * 0.04;
        const cx = leaf.bounds.cx;
        const cy = leaf.bounds.cy;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(flutter);
        ctx.translate(-cx, -cy);

        ctx.fillStyle = leaf.fill;
        ctx.fill(leaf.p2d);
        ctx.restore();
      });

      ctx.restore();
    }

    // ==========================================
    // 4. DETACHMENT, FALL, CLOCKWISE VORTEX & SETTLE (t >= 0.54)
    // ==========================================
    if (t >= 0.54) {
      const fallT = clamp((t - 0.54) / 0.10, 0, 1);
      const swirlT = clamp((t - 0.62) / 0.22, 0, 1);
      const settleT = clamp((t - 0.82) / 0.18, 0, 1);

      // Calculate initial branch world coordinate for each of the 21 leaves
      const branchPositions = USER_TREE_LEAVES.map(leaf => {
        const dx = (leaf.bounds.cx - USER_TREE_BASE.x) * treeScale;
        const dy = (leaf.bounds.cy - USER_TREE_BASE.y) * treeScale;
        return {
          x: centerX + dx,
          y: groundY + dy,
          color: leaf.fill
        };
      });

      // Target dock positions for the 4 infographic leaves in canvas pixels
      const infoTargets: Record<'tr' | 'br' | 'bl' | 'tl', { x: number; y: number; id: string }> = {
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

      // Assign 4 specific tree leaves out of 21 to transition into the 4 infographic quadrants
      const primaryLeafIndices: Record<'tr' | 'br' | 'bl' | 'tl', number> = {
        tr: 1,  // path52 (#83ca82 / sage)
        br: 3,  // path54 (#83ca82 / mint)
        bl: 0,  // path51 (#488543 / deep emerald)
        tl: 5   // path56 (#488543 / forest)
      };

      // Behind layer targets for N > 4 (e.g. 5L, 6L, 8L)
      const behindAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
      const behindRadius = 78;

      // Draw all 21 leaves through Fall -> Clockwise Swirl -> Dock
      USER_TREE_LEAVES.forEach((leaf, idx) => {
        const branch = branchPositions[idx];
        const isPrimaryTr = idx === primaryLeafIndices.tr;
        const isPrimaryBr = idx === primaryLeafIndices.br;
        const isPrimaryBl = idx === primaryLeafIndices.bl;
        const isPrimaryTl = idx === primaryLeafIndices.tl;
        const isPrimary = isPrimaryTr || isPrimaryBr || isPrimaryBl || isPrimaryTl;

        let primaryQuad: 'tr' | 'br' | 'bl' | 'tl' | null = null;
        if (isPrimaryTr) primaryQuad = 'tr';
        else if (isPrimaryBr) primaryQuad = 'br';
        else if (isPrimaryBl) primaryQuad = 'bl';
        else if (isPrimaryTl) primaryQuad = 'tl';

        // Check if this leaf serves as a behind leaf for N > 4
        let behindIndex = -1;
        if (!isPrimary && count > 4) {
          const behindCandidateIndex = idx - 7;
          if (behindCandidateIndex >= 0 && behindCandidateIndex < (count - 4)) {
            behindIndex = behindCandidateIndex;
          }
        }

        // 1. PENDULUM FALL MOTION (0.54 - 0.65)
        const fallEase = easeInOutCubic(fallT);
        const swingFreq = 2.2 + (idx % 4) * 0.4;
        const swingAmp = 18 + (idx % 5) * 4;
        const swingPhase = (idx * 0.95);

        const fallY = branch.y + fallEase * 85 + fallEase * fallEase * 45;
        const fallX = branch.x + Math.sin(fallT * Math.PI * swingFreq + swingPhase) * swingAmp * (1 + fallEase * 0.5);
        const fallRot = Math.cos(fallT * Math.PI * swingFreq + swingPhase) * 0.45;

        // 2. CLOCKWISE SWIRLING VORTEX MOTION (0.62 - 0.84)
        // Strictly Clockwise: theta increases with time!
        const swirlEase = easeInOutCubic(swirlT);
        const vortexStartAngle = Math.atan2(fallY - centerGraphicY, fallX - centerX);
        const initialOrbitDist = Math.hypot(fallX - centerX, fallY - centerGraphicY);

        // Orbit radius contracts smoothly from entry distance to docking distance
        const dockRadius = isPrimary ? 38 : (behindIndex >= 0 ? behindRadius : 20);
        const currentRadius = initialOrbitDist * (1 - swirlEase) + dockRadius * swirlEase;

        // Clockwise rotation: positive delta angle (1.8 to 2.2 full revolutions)
        const totalClockwiseRevs = 2.2;
        const currentAngle = vortexStartAngle + swirlEase * (totalClockwiseRevs * Math.PI * 2);

        const vortexX = centerX + Math.cos(currentAngle) * currentRadius;
        const vortexY = centerGraphicY + Math.sin(currentAngle) * currentRadius;
        const vortexRot = currentAngle + Math.PI * 0.5; // Tangential orientation in clockwise stream

        // Smooth transition from Fall to Swirl
        const posAfterFallX = fallX * (1 - swirlEase) + vortexX * swirlEase;
        const posAfterFallY = fallY * (1 - swirlEase) + vortexY * swirlEase;
        const rotAfterFall = fallRot * (1 - swirlEase) + vortexRot * swirlEase;

        // 3. SETTLE & DOCKING (0.82 - 1.00)
        const settleEase = easeInOutCubic(settleT);

        let finalX = posAfterFallX;
        let finalY = posAfterFallY;
        let finalScale = treeScale;
        let finalRot = rotAfterFall;
        let finalOpacity = 1;

        if (isPrimary && primaryQuad) {
          const target = infoTargets[primaryQuad];
          finalX = posAfterFallX * (1 - settleEase) + target.x * settleEase;
          finalY = posAfterFallY * (1 - settleEase) + target.y * settleEase;
          finalScale = treeScale * (1 - settleEase) + infoScale * settleEase;
          finalRot = rotAfterFall * (1 - settleEase); // Settle into upright orientation
          finalOpacity = 1;
        } else if (behindIndex >= 0) {
          const bAngle = behindAngles[behindIndex % 4];
          const bTargetX = centerX + Math.cos(bAngle) * behindRadius;
          const bTargetY = centerGraphicY + Math.sin(bAngle) * behindRadius;
          finalX = posAfterFallX * (1 - settleEase) + bTargetX * settleEase;
          finalY = posAfterFallY * (1 - settleEase) + bTargetY * settleEase;
          finalScale = treeScale * (1 - settleEase) + (infoScale * 0.82) * settleEase;
          finalRot = rotAfterFall * (1 - settleEase) + (bAngle - Math.PI * 0.25) * settleEase;
          finalOpacity = 1;
        } else {
          // Excess leaves gently dissolve into misty green particles
          const dissolveT = clamp((t - 0.78) / 0.12, 0, 1);
          finalOpacity = 1 - easeInOutCubic(dissolveT);
          finalScale = treeScale * (1 - dissolveT * 0.6);
        }

        // Draw swirling / docking leaf if visible
        if (finalOpacity > 0.01 && settleT < 0.95) {
          ctx.save();
          ctx.globalAlpha = finalOpacity;
          ctx.translate(finalX, finalY);
          ctx.rotate(finalRot);
          ctx.scale(finalScale, finalScale);
          ctx.translate(-leaf.bounds.cx, -leaf.bounds.cy);

          ctx.fillStyle = leaf.fill;
          ctx.fill(paths.treeLeaves[idx].p2d);
          ctx.restore();
        }
      });

      // ==========================================
      // 5. PRISTINE SETTLED INFOGRAPHIC (t >= 0.82)
      // ==========================================
      if (settleT > 0.05) {
        const infoAlpha = easeInOutCubic(settleT);

        ctx.save();
        ctx.globalAlpha = infoAlpha;

        // Draw Behind Layer leaves if N > 4
        if (count > 4) {
          for (let i = 4; i < count; i++) {
            const behindIdx = (i - 4) % 4;
            const bAngle = behindAngles[behindIdx];
            const leafData = data[i];
            const isBehindActive = activeLeafId === leafData?.id;
            const isDimmed = activeLeafId !== null && !isBehindActive;

            const bScale = infoScale * 0.85 * (isBehindActive ? 1.08 : isDimmed ? 0.92 : 1);
            const bAlpha = isDimmed ? 0.35 : 1;

            ctx.save();
            ctx.globalAlpha = infoAlpha * bAlpha;
            ctx.translate(centerX, centerGraphicY);
            ctx.rotate(bAngle - Math.PI * 0.25);
            ctx.scale(bScale, bScale);
            ctx.translate(-USER_INFO_CENTER.x, -USER_INFO_CENTER.y);

            if (isBehindActive) {
              ctx.shadowColor = 'rgba(20, 50, 25, 0.4)';
              ctx.shadowBlur = 16;
              ctx.shadowOffsetY = 4;
            }

            // Behind leaves use large leaf path2
            ctx.fillStyle = leafData?.color || '#385846';
            ctx.fill(paths.infographic.tr.p2d);
            ctx.restore();
          }
        }

        // Draw the 4 Pristine Infographic Leaves (Direct User Vector Graphics)
        const primaryQuadrants: Array<{
          quad: 'tr' | 'br' | 'bl' | 'tl';
          dataIndex: number;
          pathDef: typeof paths.infographic.tr;
        }> = [
          { quad: 'tr', dataIndex: 0, pathDef: paths.infographic.tr },
          { quad: 'br', dataIndex: 1, pathDef: paths.infographic.br },
          { quad: 'bl', dataIndex: 2, pathDef: paths.infographic.bl },
          { quad: 'tl', dataIndex: 3, pathDef: paths.infographic.tl },
        ];

        primaryQuadrants.forEach(({ dataIndex, pathDef }) => {
          const leafData = data[dataIndex];
          if (!leafData) return;

          const isActive = activeLeafId === leafData.id;
          const isAnyActive = activeLeafId !== null;
          const isDimmed = isAnyActive && !isActive;

          const activeScaleFactor = isActive ? 1.07 : isDimmed ? 0.94 : 1.0;
          const leafAlpha = isDimmed ? 0.35 : 1.0;

          const leafCx = pathDef.bounds.cx;
          const leafCy = pathDef.bounds.cy;

          ctx.save();
          ctx.globalAlpha = infoAlpha * leafAlpha;

          // Shadow when hovered or selected
          if (isActive) {
            ctx.shadowColor = 'rgba(25, 55, 30, 0.38)';
            ctx.shadowBlur = 18;
            ctx.shadowOffsetY = 5;
          }

          // Transform: center -> scale -> relative leaf offset for active pop
          ctx.translate(centerX, centerGraphicY);
          ctx.scale(infoScale, infoScale);

          // Pop outward from leaf center when active
          if (isActive) {
            const relX = leafCx - USER_INFO_CENTER.x;
            const relY = leafCy - USER_INFO_CENTER.y;
            ctx.translate(relX, relY);
            ctx.scale(activeScaleFactor, activeScaleFactor);
            ctx.translate(-relX, -relY);
          }

          ctx.translate(-USER_INFO_CENTER.x, -USER_INFO_CENTER.y);

          // Fill leaf with its exact color
          ctx.fillStyle = leafData.color || pathDef.fill;
          ctx.fill(pathDef.p2d);

          ctx.restore();
        });

        ctx.restore();
      }
    }
  }, [data, progress, width, height, activeLeafId, count, paths, quadrantMap]);

  // Interactive Hit Testing for Hover & Click (when settled, t >= 0.80)
  const getLeafAtCoords = (mouseX: number, mouseY: number): LeafData | null => {
    if (progress < 0.80) return null;
    const centerX = width / 2;
    const centerGraphicY = height / 2;

    const dx = mouseX - centerX;
    const dy = mouseY - centerGraphicY;
    const dist = Math.hypot(dx, dy);

    // Front 4 leaves radius ~ 110px
    if (dist < 115 && dist > 8) {
      // Determine quadrant:
      // Top-Right: dx > 0, dy < 0 => index 0 (Innovation)
      // Bottom-Right: dx > 0, dy > 0 => index 1 (Personalization)
      // Bottom-Left: dx < 0, dy > 0 => index 2 (Prevention)
      // Top-Left: dx < 0, dy < 0 => index 3 (Empathy)
      if (dx >= 0 && dy < 0) return data[0] || null;
      if (dx >= 0 && dy >= 0) return data[1] || null;
      if (dx < 0 && dy >= 0) return data[2] || null;
      if (dx < 0 && dy < 0) return data[3] || null;
    }

    // Behind leaves for N > 4
    if (count > 4 && dist >= 85 && dist <= 145) {
      const angle = (Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2);
      // Behind angles: 45° (PI*0.25), 135° (PI*0.75), 225° (PI*1.25), 315° (PI*1.75)
      const behindAngleStep = Math.PI * 0.5;
      for (let i = 4; i < count; i++) {
        const targetAngle = Math.PI * 0.25 + ((i - 4) % 4) * behindAngleStep;
        let diff = Math.abs(angle - targetAngle);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 0.35) {
          return data[i] || null;
        }
      }
    }

    return null;
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (progress < 0.80) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const hovered = getLeafAtCoords(mouseX, mouseY);
    onHoverLeaf(hovered ? hovered.id : null);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (progress < 0.80) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const clicked = getLeafAtCoords(mouseX, mouseY);
    if (clicked) {
      onClickLeaf(clicked);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      style={{ width: `${width}px`, height: `${height}px` }}
      onMouseMove={handleCanvasMouseMove}
      onMouseLeave={() => onHoverLeaf(null)}
      onClick={handleCanvasClick}
      className={`mx-auto transition-transform duration-300 ${
        progress >= 0.80 ? 'cursor-pointer' : 'cursor-default'
      }`}
    />
  );
};
