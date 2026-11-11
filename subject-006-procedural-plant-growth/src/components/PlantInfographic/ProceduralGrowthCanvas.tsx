import React, { useRef, useEffect } from 'react';
import { LeafData } from './types';
import { renderBotanicalPlant } from '../../utils/botanicalArt';
import { createQuadrantLeafPath, getTwoLayerRosetteLayout } from '../../utils/leafGeometry';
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
    const groundY = height * 0.86;
    const pinwheelCenterY = height * 0.48;

    // --- TIMELINE PHASES ---
    // 0.00 - 0.58: 5-Stage Botanical Growth (Image 2)
    // 0.58 - 0.68: Tree Drops downward & Leaves Detach
    // 0.62 - 0.85: Leaves Swirl in a Circular Vortex
    // 0.85 - 1.00: Settle into Pristine Asymmetrical Quadrant Pie Chart (Image 1)

    const growthProgress = clamp(progress / 0.58, 0, 1);
    const dropProgress = clamp((progress - 0.56) / 0.12, 0, 1);
    const swirlProgress = clamp((progress - 0.60) / 0.25, 0, 1);
    const settleProgress = clamp((progress - 0.82) / 0.18, 0, 1);

    // 1. Draw the Botanical Tree & Soil Mound
    const treeDropY = easeInOutCubic(dropProgress) * 130;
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
    // Only render swirling/settling leaves once detachment starts (progress > 0.58)
    if (progress > 0.56) {
      const bladeSize = 100;
      const crossGap = 12;
      const rosetteLayout = getTwoLayerRosetteLayout(count, centerX, pinwheelCenterY, bladeSize, crossGap);
      const quadrantPath = new Path2D(createQuadrantLeafPath(bladeSize, crossGap));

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

        // Swirl dynamics:
        // As swirlProgress goes 0 -> 1:
        // Radius contracts from 140px down to 0
        // Angle spins by ~2 full revolutions (4*PI) + target angle
        const tSwirl = easeInOutCubic(swirlProgress);
        const spinRevolutions = 1.5;
        const startSpinAngle = (index / count) * Math.PI * 2;
        const vortexRadius = (1 - tSwirl) * 145;

        // Current orbital angle
        const currentSpinAngle = startSpinAngle + (1 - tSwirl) * (spinRevolutions * Math.PI * 2);

        // Interpolated position:
        // Center position shifts from vortex orbit to exact pie chart center
        const orbitX = centerX + Math.cos(currentSpinAngle) * vortexRadius;
        const orbitY = pinwheelCenterY + Math.sin(currentSpinAngle) * vortexRadius;

        const currentX = orbitX * (1 - tSwirl) + targetPos.centerOffset.x * tSwirl;
        const currentY = orbitY * (1 - tSwirl) + targetPos.centerOffset.y * tSwirl;

        // Rotation: spins with orbit, then settles into targetPos.rotationDeg
        const targetRotRad = (targetPos.rotationDeg * Math.PI) / 180;
        const currentRotRad = currentSpinAngle * (1 - tSwirl) + targetRotRad * tSwirl;

        // Scale: emerges at 0.6x during detachment, scales to target scale
        const targetScale = targetPos.scale;
        const currentScale = 0.65 + (targetScale - 0.65) * tSwirl;

        // Interactive focus once settled
        const isActive = activeLeafId === leaf.id && settleProgress > 0.5;
        const isAnyActive = activeLeafId !== null && settleProgress > 0.5;
        const isDimmed = isAnyActive && !isActive;

        const finalScale = currentScale * (isActive ? 1.08 : isDimmed ? 0.94 : 1);
        const finalOpacity = isDimmed ? 0.4 : 1;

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

        // Draw Pristine Asymmetrical Quadrant Leaf Blade
        ctx.fillStyle = leaf.color;
        ctx.fill(quadrantPath);

        // Highlight stroke if active
        if (isActive) {
          ctx.strokeStyle = leaf.accentColor || '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.stroke(quadrantPath);
        }

        ctx.restore();
      });

      // NOTE: ZERO seed circle drawn here! Center stays purely clean white cross space!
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
    const pinwheelCenterY = height * 0.48;
    const bladeSize = 100;
    const crossGap = 12;
    const rosetteLayout = getTwoLayerRosetteLayout(count, centerX, pinwheelCenterY, bladeSize, crossGap);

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
    const pinwheelCenterY = height * 0.48;
    const bladeSize = 100;
    const crossGap = 12;
    const rosetteLayout = getTwoLayerRosetteLayout(count, centerX, pinwheelCenterY, bladeSize, crossGap);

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
