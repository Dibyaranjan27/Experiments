import React, { useRef, useEffect } from 'react';
import { LeafData } from './types';
import {
  generateProceduralTree,
  getPinwheelLayout,
  createLeafPath,
  easeInOutCubic,
  easeOutBack,
  clamp
} from '../../utils/proceduralCurves';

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

    // Handle high DPI displays for crisp vector-like rendering
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.resetTransform?.();
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    const centerX = width / 2;
    const groundY = height * 0.85;

    // Procedural tree geometry
    const tree = generateProceduralTree(count, width, height);

    // Target pinwheel positions (center of canvas)
    const pinwheelCenterY = height * 0.48;
    const pinwheelRadius = count === 4 ? 44 : Math.max(34, 48 - count * 1.5);
    const pinwheelLayout = getPinwheelLayout(count, centerX, pinwheelCenterY, pinwheelRadius);

    // --- TIMELINE PHASES ---
    // 0.00 - 0.18: Germination & Roots
    // 0.18 - 0.58: Trunk & Branching Growth
    // 0.58 - 0.85: Stem Dissolve & Leaf Glide into Pinwheel
    // 0.85 - 1.00: Infographic Settle

    const seedProgress = clamp(progress / 0.18, 0, 1);
    const stemProgress = clamp((progress - 0.15) / 0.45, 0, 1);
    const transitionProgress = clamp((progress - 0.55) / 0.3, 0, 1);
    const infographicProgress = clamp((progress - 0.82) / 0.18, 0, 1);

    const stemOpacity = 1 - easeInOutCubic(transitionProgress);

    // 1. Draw Soil Bed & Roots (Fades as we transition to infographic)
    if (stemOpacity > 0.01) {
      ctx.save();
      ctx.globalAlpha = stemOpacity;

      // Subtle ground mound
      ctx.beginPath();
      ctx.ellipse(centerX, groundY + 4, 80, 14, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#e8efe6';
      ctx.fill();

      // Earth particles
      ctx.fillStyle = '#b7cfb2';
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath();
        ctx.arc(centerX + i * 16 + (i % 2) * 5, groundY + 8 + Math.abs(i) * 2, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Roots growing down
      if (seedProgress > 0.2) {
        const rootT = easeInOutCubic((seedProgress - 0.2) / 0.8);
        ctx.strokeStyle = '#5a784d';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';

        tree.roots.forEach((root, idx) => {
          const delay = idx * 0.15;
          const rProg = clamp((rootT - delay) / 0.7, 0, 1);
          if (rProg <= 0) return;

          ctx.beginPath();
          ctx.moveTo(root.start.x, root.start.y);
          const curEnd = {
            x: root.start.x + (root.end.x - root.start.x) * rProg,
            y: root.start.y + (root.end.y - root.start.y) * rProg
          };
          const curC = {
            x: root.start.x + (root.c1.x - root.start.x) * rProg,
            y: root.start.y + (root.c1.y - root.start.y) * rProg
          };
          ctx.quadraticCurveTo(curC.x, curC.y, curEnd.x, curEnd.y);
          ctx.stroke();
        });
      }

      // Seed Pod (splits open as sprout emerges)
      const seedSplit = easeInOutCubic(seedProgress) * 7;
      ctx.fillStyle = '#4a6b40';

      // Left seed shell
      ctx.beginPath();
      ctx.ellipse(centerX - seedSplit, groundY, 7, 11, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Right seed shell
      ctx.beginPath();
      ctx.ellipse(centerX + seedSplit, groundY, 7, 11, 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // 2. Draw Growing Trunk & Branches
    if (stemProgress > 0 && stemOpacity > 0.01) {
      ctx.save();
      ctx.globalAlpha = stemOpacity;

      // Trunk
      const trunkT = easeInOutCubic(stemProgress);
      ctx.strokeStyle = '#3d6132';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(tree.trunk.start.x, tree.trunk.start.y);

      // Bezier curve interpolation along trunk
      const trunkPoints = 30;
      const visiblePoints = Math.floor(trunkPoints * trunkT);

      for (let i = 1; i <= visiblePoints; i++) {
        const t = i / trunkPoints;
        const mt = 1 - t;
        const x = mt * mt * mt * tree.trunk.start.x +
                  3 * mt * mt * t * tree.trunk.c1.x +
                  3 * mt * t * t * tree.trunk.c2.x +
                  t * t * t * tree.trunk.end.x;
        const y = mt * mt * mt * tree.trunk.start.y +
                  3 * mt * mt * t * tree.trunk.c1.y +
                  3 * mt * t * t * tree.trunk.c2.y +
                  t * t * t * tree.trunk.end.y;
        ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Branches
      tree.branches.forEach((branch) => {
        if (stemProgress < branch.maxGrowthProgress * 0.7) return;

        const branchT = clamp(
          (stemProgress - branch.maxGrowthProgress * 0.7) / (1 - branch.maxGrowthProgress * 0.7),
          0,
          1
        );
        const easedBranch = easeInOutCubic(branchT);

        ctx.strokeStyle = '#4e7b41';
        ctx.lineWidth = 3.2;

        ctx.beginPath();
        ctx.moveTo(branch.start.x, branch.start.y);

        const currentEnd = {
          x: branch.start.x + (branch.end.x - branch.start.x) * easedBranch,
          y: branch.start.y + (branch.end.y - branch.start.y) * easedBranch
        };
        const currentC1 = {
          x: branch.start.x + (branch.control1.x - branch.start.x) * easedBranch,
          y: branch.start.y + (branch.control1.y - branch.start.y) * easedBranch
        };
        const currentC2 = {
          x: branch.start.x + (branch.control2.x - branch.start.x) * easedBranch,
          y: branch.start.y + (branch.control2.y - branch.start.y) * easedBranch
        };

        ctx.bezierCurveTo(currentC1.x, currentC1.y, currentC2.x, currentC2.y, currentEnd.x, currentEnd.y);
        ctx.stroke();
      });

      ctx.restore();
    }

    // 3. Draw Leaves (Continuous Transition from Branch Tips to Pinwheel Clover)
    const leafWidth = count <= 4 ? 68 : Math.max(42, 68 - (count - 4) * 4);
    const leafHeight = count <= 4 ? 104 : Math.max(68, 104 - (count - 4) * 5);
    const path2d = new Path2D(createLeafPath(leafWidth, leafHeight));

    data.forEach((leaf, idx) => {
      const branch = tree.branches[idx];
      const target = pinwheelLayout[idx];
      if (!target) return;

      // Determine initial branch bud position
      const branchT = branch
        ? clamp((stemProgress - branch.maxGrowthProgress * 0.7) / (1 - branch.maxGrowthProgress * 0.7), 0, 1)
        : 1;

      if (branchT <= 0.05 && progress < 0.55) return;

      // Start position (at branch tip)
      const startX = branch ? branch.end.x : centerX;
      const startY = branch ? branch.end.y : groundY;
      const startAngle = branch ? branch.tipAngle + Math.PI / 2 : 0;
      const startScale = easeOutBack(clamp(branchT, 0, 1)) * 0.65;

      // Target position (in pinwheel)
      const targetX = target.centerPos.x;
      const targetY = target.centerPos.y;
      // In radians:
      const targetAngle = (target.angleDeg + 90) * (Math.PI / 180);
      const targetScale = 1.0;

      // Interpolate based on transitionProgress (0 -> 1)
      const tGlide = easeInOutCubic(transitionProgress);

      // Lofted trajectory (slight upward arc while flying)
      const arcHeight = Math.sin(tGlide * Math.PI) * 40;

      const currentX = startX + (targetX - startX) * tGlide;
      const currentY = startY + (targetY - startY) * tGlide - arcHeight;

      // Angular interpolation
      let diffAngle = targetAngle - startAngle;
      // Shortest angle path
      while (diffAngle < -Math.PI) diffAngle += Math.PI * 2;
      while (diffAngle > Math.PI) diffAngle -= Math.PI * 2;
      const currentAngle = startAngle + diffAngle * tGlide;

      const currentScale = startScale + (targetScale - startScale) * tGlide;

      // Interactive hover states if settled
      const isActive = activeLeafId === leaf.id;
      const isAnyActive = activeLeafId !== null;
      const isDimmed = isAnyActive && !isActive;

      const finalScale = currentScale * (isActive ? 1.08 : isDimmed ? 0.94 : 1);
      const finalOpacity = isDimmed ? 0.45 : 1;

      ctx.save();
      ctx.translate(currentX, currentY);
      ctx.rotate(currentAngle);
      ctx.scale(finalScale, finalScale);
      ctx.globalAlpha = finalOpacity;

      // Shadow on active/hover
      if (isActive) {
        ctx.shadowColor = 'rgba(23, 62, 33, 0.35)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 6;
      }

      // Draw Leaf Body
      ctx.fillStyle = leaf.color;
      ctx.fill(path2d);

      // Stroke on hover
      if (isActive) {
        ctx.strokeStyle = leaf.accentColor || '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke(path2d);
      }

      // Draw Center Vein
      ctx.beginPath();
      ctx.moveTo(0, -leafHeight * 0.15);
      ctx.lineTo(0, -leafHeight * 0.78);
      ctx.strokeStyle = leaf.accentColor || 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Draw Value text if settled and available
      if (leaf.value && infographicProgress > 0.5) {
        ctx.save();
        ctx.rotate(-currentAngle); // Keep text upright
        ctx.font = `700 ${count <= 4 ? 12 : 10}px 'Plus Jakarta Sans', sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = infographicProgress * (isActive ? 1 : 0.85);
        ctx.fillText(String(leaf.value), 0, -leafHeight * 0.45);
        ctx.restore();
      }

      ctx.restore();
    });

    // 4. Central Botanical Seed Core in settled infographic
    if (infographicProgress > 0.2) {
      const coreScale = easeOutBack(infographicProgress);
      ctx.save();
      ctx.translate(centerX, pinwheelCenterY);
      ctx.scale(coreScale, coreScale);

      ctx.beginPath();
      ctx.arc(0, 0, count === 4 ? 7 : 8, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#3d7a42';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#4e8656';
      ctx.fill();

      ctx.restore();
    }

  }, [data, progress, width, height, activeLeafId, count]);

  // Click & Hover hit detection on the settled leaves
  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (progress < 0.85) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const centerX = width / 2;
    const pinwheelCenterY = height * 0.48;
    const pinwheelRadius = count === 4 ? 44 : Math.max(34, 48 - count * 1.5);
    const layout = getPinwheelLayout(count, centerX, pinwheelCenterY, pinwheelRadius);

    let hoveredId: string | null = null;
    for (let i = 0; i < count; i++) {
      const target = layout[i];
      if (!target) continue;
      const dx = mouseX - target.centerPos.x;
      const dy = mouseY - target.centerPos.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 48) {
        hoveredId = data[i].id;
        break;
      }
    }
    onHoverLeaf(hoveredId);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (progress < 0.85) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const centerX = width / 2;
    const pinwheelCenterY = height * 0.48;
    const pinwheelRadius = count === 4 ? 44 : Math.max(34, 48 - count * 1.5);
    const layout = getPinwheelLayout(count, centerX, pinwheelCenterY, pinwheelRadius);

    for (let i = 0; i < count; i++) {
      const target = layout[i];
      if (!target) continue;
      const dx = mouseX - target.centerPos.x;
      const dy = mouseY - target.centerPos.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 48) {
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
        progress >= 0.85 ? 'cursor-pointer' : 'cursor-default'
      }`}
    />
  );
};
