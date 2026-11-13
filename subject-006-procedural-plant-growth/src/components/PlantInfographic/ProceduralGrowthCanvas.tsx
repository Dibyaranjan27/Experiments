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

  // Pre-instantiate Path2D objects once for high-performance 60fps rendering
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
    const groundY = height * 0.88;
    const centerGraphicY = height / 2;

    const treeScale = 2.45;
    const infoScale = 4.05;

    // --- REFINED TIMELINE MILESTONES ---
    // 0.00 - 0.46: Botanical Growth through user's SVG stages (Sprout -> Seedling -> Young -> Mature Tree, NO soil)
    // 0.46 - 0.68: Detachment & Realistic Falling Leaf Side-to-Side Swing (swaying left and right)
    // 0.66 - 0.84: All leaves gather into a Clockwise Swirling Vortex
    // 0.84 - 1.00: Settle into Infographic Clover / Flower (extra leaves in corner petal openings, NOT hidden!)

    const t = clamp(progress, 0, 1);

    // ==========================================
    // 1. BOTANICAL GROWTH STAGES (0.00 to 0.46, NO SOIL)
    // ==========================================
    if (t < 0.62) {
      const dropT = clamp((t - 0.46) / 0.12, 0, 1);
      const dropY = easeInOutCubic(dropT) * 160;
      const trunkOpacity = 1 - easeInOutCubic(dropT);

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
      if (t < 0.16) {
        const sproutGrow = easeInOutCubic(clamp(t / 0.10, 0, 1));
        const sproutFade = 1 - clamp((t - 0.10) / 0.06, 0, 1);
        drawStage(paths.sprout, 40.75, 277.6, treeScale * sproutGrow, sproutFade);
      }

      // Stage 2: Seedling (path31 stem + path3-5 leaf + path32 leaf)
      if (t >= 0.08 && t < 0.26) {
        const seedlingGrow = easeInOutCubic(clamp((t - 0.08) / 0.10, 0, 1));
        const seedlingFade = t < 0.18 ? 1 : 1 - clamp((t - 0.18) / 0.08, 0, 1);
        drawStage(paths.seedling, 71.7, 277.6, treeScale * (0.8 + 0.2 * seedlingGrow), seedlingFade);
      }

      // Stage 3: Young Plant (path36 stem + path37-42 leaves)
      if (t >= 0.18 && t < 0.36) {
        const youngGrow = easeInOutCubic(clamp((t - 0.18) / 0.10, 0, 1));
        const youngFade = t < 0.28 ? 1 : 1 - clamp((t - 0.28) / 0.08, 0, 1);
        drawStage(paths.young, 108.95, 277.6, treeScale * (0.85 + 0.15 * youngGrow), youngFade);
      }

      // Stage 4: Mature Tree Trunk & Limbs (path43-46)
      if (t >= 0.28) {
        const matureGrow = easeInOutCubic(clamp((t - 0.28) / 0.10, 0, 1));
        drawStage(paths.trunk, USER_TREE_BASE.x, USER_TREE_BASE.y, treeScale * (0.9 + 0.1 * matureGrow), trunkOpacity, dropY);
      }
    }

    // ==========================================
    // 2. TREE LEAVES: MATURITY BEFORE DETACHMENT (0.30 to 0.46)
    // ==========================================
    if (t >= 0.30 && t < 0.46) {
      const treeLeafAppear = easeInOutCubic(clamp((t - 0.30) / 0.10, 0, 1));

      ctx.save();
      ctx.translate(centerX, groundY);
      ctx.scale(treeScale * treeLeafAppear, treeScale * treeLeafAppear);
      ctx.translate(-USER_TREE_BASE.x, -USER_TREE_BASE.y);

      paths.treeLeaves.forEach((leaf, idx) => {
        const flutter = Math.sin(t * 24 + idx * 0.8) * 0.04;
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
    // 3. DETACHMENT: FALLING LEAF SIDE-TO-SIDE SWING (0.46 to 0.68)
    //    & CLOCKWISE SWIRLING VORTEX (0.66 to 0.84)
    //    & FLOWER / CLOVER SETTLE (0.84 to 1.00)
    // ==========================================
    if (t >= 0.46) {
      const fallT = clamp((t - 0.46) / 0.22, 0, 1);
      const swirlT = clamp((t - 0.66) / 0.18, 0, 1);
      const settleT = clamp((t - 0.84) / 0.16, 0, 1);

      // Branch world coordinates for all 21 leaves
      const branchPositions = USER_TREE_LEAVES.map(leaf => {
        const dx = (leaf.bounds.cx - USER_TREE_BASE.x) * treeScale;
        const dy = (leaf.bounds.cy - USER_TREE_BASE.y) * treeScale;
        return {
          x: centerX + dx,
          y: groundY + dy,
          color: leaf.fill
        };
      });

      // Target dock coordinates for the 4 core infographic leaves
      const infoTargets: Record<'tr' | 'br' | 'bl' | 'tl', { x: number; y: number }> = {
        tr: {
          x: centerX + (USER_INFOGRAPHIC_LEAVES.tr.bounds.cx - USER_INFO_CENTER.x) * infoScale,
          y: centerGraphicY + (USER_INFOGRAPHIC_LEAVES.tr.bounds.cy - USER_INFO_CENTER.y) * infoScale
        },
        br: {
          x: centerX + (USER_INFOGRAPHIC_LEAVES.br.bounds.cx - USER_INFO_CENTER.x) * infoScale,
          y: centerGraphicY + (USER_INFOGRAPHIC_LEAVES.br.bounds.cy - USER_INFO_CENTER.y) * infoScale
        },
        bl: {
          x: centerX + (USER_INFOGRAPHIC_LEAVES.bl.bounds.cx - USER_INFO_CENTER.x) * infoScale,
          y: centerGraphicY + (USER_INFOGRAPHIC_LEAVES.bl.bounds.cy - USER_INFO_CENTER.y) * infoScale
        },
        tl: {
          x: centerX + (USER_INFOGRAPHIC_LEAVES.tl.bounds.cx - USER_INFO_CENTER.x) * infoScale,
          y: centerGraphicY + (USER_INFOGRAPHIC_LEAVES.tl.bounds.cy - USER_INFO_CENTER.y) * infoScale
        }
      };

      const primaryIndices: Record<'tr' | 'br' | 'bl' | 'tl', number> = {
        tr: 1,  // path52
        br: 3,  // path54
        bl: 0,  // path51
        tl: 5   // path56
      };

      // Corner flower petal angles for N > 4 (in the openings like flower petals: North, South, East, West)
      const petalAngles = [
        Math.PI * 1.5, // North (top opening between TL and TR)
        Math.PI * 0.5, // South (bottom opening between BL and BR)
        0,             // East (right opening between TR and BR)
        Math.PI        // West (left opening between TL and BL)
      ];
      const petalRadius = 88;

      // Render all 21 leaves through the dynamic phases
      USER_TREE_LEAVES.forEach((leaf, idx) => {
        const branch = branchPositions[idx];
        const isPrimaryTr = idx === primaryIndices.tr;
        const isPrimaryBr = idx === primaryIndices.br;
        const isPrimaryBl = idx === primaryIndices.bl;
        const isPrimaryTl = idx === primaryIndices.tl;
        const isPrimary = isPrimaryTr || isPrimaryBr || isPrimaryBl || isPrimaryTl;

        let primaryQuad: 'tr' | 'br' | 'bl' | 'tl' | null = null;
        if (isPrimaryTr) primaryQuad = 'tr';
        else if (isPrimaryBr) primaryQuad = 'br';
        else if (isPrimaryBl) primaryQuad = 'bl';
        else if (isPrimaryTl) primaryQuad = 'tl';

        // Check if this leaf serves as a flower petal for N > 4
        let petalIndex = -1;
        if (!isPrimary && count > 4) {
          const candidate = idx - 8;
          if (candidate >= 0 && candidate < (count - 4)) {
            petalIndex = candidate;
          }
        }

        // ----------------------------------------------------
        // A. TRUE FALLING LEAF MOTION (SWINGING LEFT AND RIGHT)
        // ----------------------------------------------------
        // Aerodynamic flutter: leaf drifts downwards while oscillating widely side-to-side
        // Banking angle tilts into the glide direction
        const fallEase = easeInOutCubic(fallT);
        const swingFreq = 2.4 + (idx % 3) * 0.5; // oscillation rate
        const swingAmp = 42 + (idx % 5) * 6;     // wide side-to-side swing (42px to 66px!)
        const swingPhase = (idx * 1.1);

        const currentSwing = Math.sin(fallT * Math.PI * swingFreq + swingPhase);
        const currentSwingVel = Math.cos(fallT * Math.PI * swingFreq + swingPhase);

        // Falling down smoothly
        const fallY = branch.y + fallEase * 115 + fallEase * fallEase * 50;
        // Swaying side to side (left - right)
        const fallX = branch.x + currentSwing * swingAmp * (0.8 + fallEase * 0.5);
        // Tilting into the direction of glide (when moving right, banks right; when moving left, banks left)
        const fallRot = currentSwingVel * 0.65;

        // ----------------------------------------------------
        // B. CLOCKWISE SWIRLING VORTEX MOTION
        // ----------------------------------------------------
        // Wind gusts in, curling all falling leaves into a unified clockwise circular vortex
        const swirlEase = easeInOutCubic(swirlT);
        const vortexStartAngle = Math.atan2(fallY - centerGraphicY, fallX - centerX);
        const initialOrbitDist = Math.hypot(fallX - centerX, fallY - centerGraphicY);

        // Orbit radius contracts smoothly toward dock position
        const dockRadius = isPrimary ? 38 : (petalIndex >= 0 ? petalRadius : 22);
        const currentRadius = initialOrbitDist * (1 - swirlEase) + dockRadius * swirlEase;

        // STRICTLY CLOCKWISE (positive delta angle)
        const totalClockwiseRevs = 2.5;
        const currentAngle = vortexStartAngle + swirlEase * (totalClockwiseRevs * Math.PI * 2);

        const vortexX = centerX + Math.cos(currentAngle) * currentRadius;
        const vortexY = centerGraphicY + Math.sin(currentAngle) * currentRadius;
        const vortexRot = currentAngle + Math.PI * 0.5; // tangential orientation along wind stream

        // Blend from falling sway into clockwise swirl
        const motionX = fallX * (1 - swirlEase) + vortexX * swirlEase;
        const motionY = fallY * (1 - swirlEase) + vortexY * swirlEase;
        const motionRot = fallRot * (1 - swirlEase) + vortexRot * swirlEase;

        // ----------------------------------------------------
        // C. FLOWER / CLOVER DOCKING
        // ----------------------------------------------------
        const settleEase = easeInOutCubic(settleT);

        let finalX = motionX;
        let finalY = motionY;
        let finalScale = treeScale;
        let finalRot = motionRot;
        let finalOpacity = 1;

        if (isPrimary && primaryQuad) {
          const target = infoTargets[primaryQuad];
          finalX = motionX * (1 - settleEase) + target.x * settleEase;
          finalY = motionY * (1 - settleEase) + target.y * settleEase;
          finalScale = treeScale * (1 - settleEase) + infoScale * settleEase;
          finalRot = motionRot * (1 - settleEase);
          finalOpacity = 1;
        } else if (petalIndex >= 0) {
          const pAngle = petalAngles[petalIndex % 4];
          const pTargetX = centerX + Math.cos(pAngle) * petalRadius;
          const pTargetY = centerGraphicY + Math.sin(pAngle) * petalRadius;
          finalX = motionX * (1 - settleEase) + pTargetX * settleEase;
          finalY = motionY * (1 - settleEase) + pTargetY * settleEase;
          finalScale = treeScale * (1 - settleEase) + (infoScale * 0.92) * settleEase;
          finalRot = motionRot * (1 - settleEase) + (pAngle + Math.PI * 0.25) * settleEase;
          finalOpacity = 1;
        } else {
          // Excess leaves dissolve into subtle green air sparkle
          const dissolveT = clamp((t - 0.78) / 0.12, 0, 1);
          finalOpacity = 1 - easeInOutCubic(dissolveT);
          finalScale = treeScale * (1 - dissolveT * 0.5);
        }

        // Draw leaf during fall / swirl / transition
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
      // 4. SETTLED INFOGRAPHIC & FLOWER PETALS (t >= 0.84)
      // ==========================================
      if (settleT > 0.05) {
        const infoAlpha = easeInOutCubic(settleT);

        ctx.save();
        ctx.globalAlpha = infoAlpha;

        // Draw Extra Flower Petals in corner openings for N > 4 (FULLY VISIBLE, NOT HIDDEN!)
        if (count > 4) {
          for (let i = 4; i < count; i++) {
            const pIdx = (i - 4) % 4;
            const pAngle = petalAngles[pIdx];
            const leafData = data[i];
            const isPetalActive = activeLeafId === leafData?.id;
            const isDimmed = activeLeafId !== null && !isPetalActive;

            const pScale = infoScale * 0.94 * (isPetalActive ? 1.08 : isDimmed ? 0.92 : 1);
            const pAlpha = isDimmed ? 0.35 : 1.0;

            ctx.save();
            ctx.globalAlpha = infoAlpha * pAlpha;
            ctx.translate(centerX, centerGraphicY);
            ctx.rotate(pAngle + Math.PI * 0.25);
            ctx.scale(pScale, pScale);
            ctx.translate(-USER_INFO_CENTER.x, -USER_INFO_CENTER.y);

            if (isPetalActive) {
              ctx.shadowColor = 'rgba(20, 50, 25, 0.45)';
              ctx.shadowBlur = 18;
              ctx.shadowOffsetY = 4;
            }

            // Petals use the user's authentic large leaf vector
            ctx.fillStyle = leafData?.color || (pIdx % 2 === 0 ? '#385846' : '#558D51');
            ctx.fill(paths.infographic.tr.p2d);
            ctx.restore();
          }
        }

        // Draw the 4 Core Infographic Leaves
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

          if (isActive) {
            ctx.shadowColor = 'rgba(25, 55, 30, 0.38)';
            ctx.shadowBlur = 18;
            ctx.shadowOffsetY = 5;
          }

          ctx.translate(centerX, centerGraphicY);
          ctx.scale(infoScale, infoScale);

          if (isActive) {
            const relX = leafCx - USER_INFO_CENTER.x;
            const relY = leafCy - USER_INFO_CENTER.y;
            ctx.translate(relX, relY);
            ctx.scale(activeScaleFactor, activeScaleFactor);
            ctx.translate(-relX, -relY);
          }

          ctx.translate(-USER_INFO_CENTER.x, -USER_INFO_CENTER.y);
          ctx.fillStyle = leafData.color || pathDef.fill;
          ctx.fill(pathDef.p2d);

          ctx.restore();
        });

        ctx.restore();
      }
    }
  }, [data, progress, width, height, activeLeafId, count, paths]);

  // Interactive Hit Testing for Hover & Click (t >= 0.82)
  const getLeafAtCoords = (mouseX: number, mouseY: number): LeafData | null => {
    if (progress < 0.82) return null;
    const centerX = width / 2;
    const centerGraphicY = height / 2;

    const dx = mouseX - centerX;
    const dy = mouseY - centerGraphicY;
    const dist = Math.hypot(dx, dy);

    // Front 4 leaves radius ~ 110px
    if (dist < 115 && dist > 8) {
      if (dx >= 0 && dy < 0) return data[0] || null; // TR: Innovation
      if (dx >= 0 && dy >= 0) return data[1] || null; // BR: Personalization
      if (dx < 0 && dy >= 0) return data[2] || null; // BL: Prevention
      if (dx < 0 && dy < 0) return data[3] || null; // TL: Empathy
    }

    // Flower petals for N > 4 in corner/cardinal openings
    if (count > 4 && dist >= 70 && dist <= 145) {
      const angle = (Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2);
      const petalAngles = [Math.PI * 1.5, Math.PI * 0.5, 0, Math.PI]; // North, South, East, West
      for (let i = 4; i < count; i++) {
        const targetAngle = petalAngles[(i - 4) % 4];
        let diff = Math.abs(angle - targetAngle);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 0.42) {
          return data[i] || null;
        }
      }
    }

    return null;
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (progress < 0.82) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const hovered = getLeafAtCoords(mouseX, mouseY);
    onHoverLeaf(hovered ? hovered.id : null);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (progress < 0.82) return;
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
        progress >= 0.82 ? 'cursor-pointer' : 'cursor-default'
      }`}
    />
  );
};
