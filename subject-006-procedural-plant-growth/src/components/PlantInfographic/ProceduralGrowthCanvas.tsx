import React, { useRef, useEffect } from 'react';
import { LeafData } from './types';
import { renderBotanicalPlant } from '../../utils/botanicalArt';
import { getTwoLayerRosetteLayout } from '../../utils/leafGeometry';
import { clamp, easeInOutCubic } from '../../utils/proceduralCurves';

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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Retina display scaling
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.resetTransform?.();
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    const centerX = width / 2;
    const groundY = height * 0.88;
    const pinwheelCenterY = height / 2;

    // --- TIMELINE PHASES ---
    // 0.00 - 0.58: 5-Stage Botanical Growth (Soil & Plant)
    // 0.58 - 0.68: Tree Drops downward & Leaves Detach
    // 0.62 - 0.85: Leaves Swirl in a Circular Orbit
    // 0.85 - 1.00: Settle into Pristine Reference Leaf Pattern

    const growthProgress = clamp(progress / 0.58, 0, 1);
    const dropProgress = clamp((progress - 0.56) / 0.12, 0, 1);
    const swirlProgress = clamp((progress - 0.60) / 0.25, 0, 1);
    const settleProgress = clamp((progress - 0.82) / 0.18, 0, 1);

    // 1. Draw the Botanical Tree & Soil Mound
    const treeDropY = easeInOutCubic(dropProgress) * 140;
    const treeOpacity = 1 - easeInOutCubic(dropProgress);

    renderBotanicalPlant({
      ctx,
      centerX,
      groundY,
      stageProgress: growthProgress,
      treeDropY,
      opacity: treeOpacity
    });

    // 2. Leaf Swirl Vortex & Transition to Pie Chart
    if (progress > 0.56) {
      const rosetteLayout = getTwoLayerRosetteLayout(count, centerX, pinwheelCenterY);

      // Draw leaves in layer order (Behind leaves first, Front leaves on top, Active leaf last)
      const sortedIndices = data.map((_, i) => i).sort((a, b) => {
        const isAActive = activeLeafId === data[a].id;
        const isBActive = activeLeafId === data[b].id;
        if (isAActive) return 1;
        if (isBActive) return -1;
        return (rosetteLayout[a]?.layerIndex || 0) - (rosetteLayout[b]?.layerIndex || 0);
      });

      sortedIndices.forEach((index) => {
        const leaf = data[index];
        const targetPos = rosetteLayout[index];
        if (!leaf || !targetPos) return;

        // Path2D for this leaf's exact geometry
        const leafPath2D = new Path2D(targetPos.pathD);

        // Swirl dynamics:
        const tSwirl = easeInOutCubic(swirlProgress);
        const spinRevolutions = 1.5;
        const startSpinAngle = (index / count) * Math.PI * 2;
        const vortexRadius = (1 - tSwirl) * 140;

        const currentSpinAngle = startSpinAngle + (1 - tSwirl) * (spinRevolutions * Math.PI * 2);

        // Center position shifts from vortex orbit to exact pie chart center
        const orbitX = centerX + Math.cos(currentSpinAngle) * vortexRadius;
        const orbitY = pinwheelCenterY + Math.sin(currentSpinAngle) * vortexRadius;

        const currentX = orbitX * (1 - tSwirl) + centerX * tSwirl;
        const currentY = orbitY * (1 - tSwirl) + pinwheelCenterY * tSwirl;

        // Rotation: spins with orbit, then settles into target rotation
        const targetRotRad = (targetPos.rotationDeg * Math.PI) / 180;
        const currentRotRad = currentSpinAngle * (1 - tSwirl) + targetRotRad * tSwirl;

        // Scale
        const targetScale = targetPos.scale;
        const currentScale = 0.65 + (targetScale - 0.65) * tSwirl;

        // Interactive focus once settled
        const isActive = activeLeafId === leaf.id && settleProgress > 0.5;
        const isAnyActive = activeLeafId !== null && settleProgress > 0.5;
        const isDimmed = isAnyActive && !isActive;

        const finalScale = currentScale * (isActive ? 1.08 : isDimmed ? 0.94 : 1);
        const finalOpacity = isDimmed ? 0.35 : 1;

        ctx.save();
        ctx.translate(currentX, currentY);
        ctx.rotate(currentRotRad);
        ctx.scale(finalScale, finalScale);
        ctx.globalAlpha = finalOpacity;

        // Shadow on active or behind leaves
        if (isActive) {
          ctx.shadowColor = 'rgba(20, 43, 23, 0.35)';
          ctx.shadowBlur = 14;
          ctx.shadowOffsetY = 4;
        } else if (targetPos.isBehind && settleProgress > 0.5) {
          ctx.shadowColor = 'rgba(20, 43, 23, 0.2)';
          ctx.shadowBlur = 6;
          ctx.shadowOffsetY = 2;
        }

        // Draw Pristine Leaf
        ctx.fillStyle = leaf.color || targetPos.color;
        ctx.fill(leafPath2D);

        ctx.restore();
      });

      // ZERO seed circle in the center!
    }

  }, [data, progress, width, height, activeLeafId, count]);

  // Hit testing for hover/click on settled pie chart
  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (progress < 0.82) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const centerX = width / 2;
    const pinwheelCenterY = height / 2;
    const rosetteLayout = getTwoLayerRosetteLayout(count, centerX, pinwheelCenterY);

    let hoveredId: string | null = null;
    for (let i = 0; i < count; i++) {
      const target = rosetteLayout[i];
      if (!target) continue;
      const dx = mouseX - target.tipOffset.x;
      const dy = mouseY - target.tipOffset.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 55) {
        hoveredId = data[i].id;
        break;
      }
    }
    onHoverLeaf(hoveredId);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (progress < 0.82) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const centerX = width / 2;
    const pinwheelCenterY = height / 2;
    const rosetteLayout = getTwoLayerRosetteLayout(count, centerX, pinwheelCenterY);

    for (let i = 0; i < count; i++) {
      const target = rosetteLayout[i];
      if (!target) continue;
      const dx = mouseX - target.tipOffset.x;
      const dy = mouseY - target.tipOffset.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 55) {
        onClickLeaf(data[i]);
        break;
      }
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
