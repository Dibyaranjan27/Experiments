// Botanical Vector Art rendering for the 5 growth stages
// Matching the VectorStock reference chart (Image 2)

export interface RenderPlantOptions {
  ctx: CanvasRenderingContext2D;
  centerX: number;
  groundY: number;
  stageProgress: number; // 0 to 1 (0 = seed, 1 = full mature tree)
  treeDropY?: number;    // Shift downwards when dropping
  opacity?: number;      // Fading out during drop
  leafDetachedT?: number; // 0 = attached, 1 = fully detached
}

export interface DetachedLeafData {
  index: number;
  branchTipX: number;
  branchTipY: number;
  angle: number;
  scale: number;
  color: string;
}

/**
 * Draws the rich earthy soil mound with natural dirt textures.
 */
export function drawSoilMound(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  groundY: number,
  width = 170,
  height = 36
): void {
  ctx.save();

  // Dark soil base
  ctx.beginPath();
  ctx.moveTo(centerX - width * 0.5, groundY);
  ctx.bezierCurveTo(
    centerX - width * 0.35, groundY - height * 0.6,
    centerX - width * 0.15, groundY - height,
    centerX, groundY - height
  );
  ctx.bezierCurveTo(
    centerX + width * 0.15, groundY - height,
    centerX + width * 0.35, groundY - height * 0.6,
    centerX + width * 0.5, groundY
  );
  ctx.closePath();

  ctx.fillStyle = '#4a2e19';
  ctx.fill();

  // Highlight layer of soil
  ctx.beginPath();
  ctx.moveTo(centerX - width * 0.38, groundY - 2);
  ctx.bezierCurveTo(
    centerX - width * 0.2, groundY - height * 0.75,
    centerX + width * 0.2, groundY - height * 0.75,
    centerX + width * 0.38, groundY - 2
  );
  ctx.closePath();
  ctx.fillStyle = '#653f22';
  ctx.fill();

  // Textured dirt clumps & pebbles
  const clumps = [
    { x: -35, y: -8, r: 4 },
    { x: -18, y: -18, r: 5 },
    { x: 5, y: -22, r: 6 },
    { x: 26, y: -14, r: 4.5 },
    { x: 42, y: -6, r: 3.5 },
    { x: -55, y: -2, r: 3 },
    { x: 58, y: -2, r: 3 },
  ];

  ctx.fillStyle = '#372010';
  clumps.forEach(c => {
    ctx.beginPath();
    ctx.arc(centerX + c.x, groundY + c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

/**
 * Draws a single botanical oval leaf with petiole (stalk).
 */
export function drawBotanicalLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleRad: number,
  scale = 1,
  color = '#4ea437'
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.scale(scale, scale);

  // Short petiole (stalk)
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(8, -2);
  ctx.strokeStyle = '#3d822a';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Oval leaf blade
  ctx.translate(8, -2);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(8, -10, 24, -8, 30, 0);
  ctx.bezierCurveTo(24, 8, 8, 10, 0, 0);
  ctx.closePath();

  ctx.fillStyle = color;
  ctx.fill();

  // Subtle center rib
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.lineTo(26, 0);
  ctx.strokeStyle = '#357124';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  ctx.restore();
}

/**
 * Main procedural botanical plant drawing across the 5 stages.
 * Collects leaf tip coordinates so they can detach into the swirl.
 */
export function renderBotanicalPlant(
  options: RenderPlantOptions
): DetachedLeafData[] {
  const { ctx, centerX, groundY, stageProgress, treeDropY = 0, opacity = 1 } = options;

  if (opacity <= 0.001) return [];

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(0, treeDropY);

  // Always draw the earthy soil mound
  drawSoilMound(ctx, centerX, groundY);

  const leafPositions: DetachedLeafData[] = [];

  // STAGE 1: Seed Sprout (0.0 to 0.15)
  if (stageProgress < 0.18) {
    const t = Math.min(stageProgress / 0.15, 1);
    // Seed pod
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(centerX - 8, groundY - 14, 7, 10, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = '#5c3a1e';
    ctx.fill();

    // Curved arched tender green sprout emerging
    ctx.beginPath();
    ctx.moveTo(centerX - 8, groundY - 14);
    const archHeight = 22 * t;
    ctx.bezierCurveTo(
      centerX - 8, groundY - 14 - archHeight * 1.2,
      centerX + 12, groundY - 14 - archHeight * 1.4,
      centerX + 10, groundY - 14 - archHeight * 0.4
    );
    ctx.strokeStyle = '#5cb83f';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Little curled cotyledon head
    if (t > 0.4) {
      ctx.beginPath();
      ctx.arc(centerX + 10, groundY - 14 - archHeight * 0.4, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#6ecb4e';
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
    return [];
  }

  // STAGE 2: Seedling with 2 leaves (0.18 to 0.35)
  if (stageProgress < 0.38) {
    const t = (stageProgress - 0.18) / 0.20;
    const stemH = 30 + t * 35;

    // Green stem
    ctx.beginPath();
    ctx.moveTo(centerX, groundY - 16);
    ctx.lineTo(centerX, groundY - 16 - stemH);
    ctx.strokeStyle = '#4ea437';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // 2 opposite leaves
    const leafScale = 0.5 + t * 0.5;
    drawBotanicalLeaf(ctx, centerX, groundY - 16 - stemH * 0.8, -Math.PI * 0.75, leafScale, '#4ea437');
    drawBotanicalLeaf(ctx, centerX, groundY - 16 - stemH * 0.8, -Math.PI * 0.25, leafScale, '#5cb83f');

    ctx.restore();
    return [];
  }

  // STAGE 3, 4, 5: Maturing Plant to Full Bushy Tree (0.38 to 1.0)
  const tMaturing = Math.min((stageProgress - 0.38) / 0.62, 1);

  // Height and thickness scale up
  const trunkHeight = 85 + tMaturing * 125;
  const trunkTopY = groundY - 16 - trunkHeight;
  const trunkBaseWidth = 6 + tMaturing * 7;
  const trunkTopWidth = 3 + tMaturing * 3;

  // Bark color transitions from fresh green/brown to deep rich tree bark
  const barkColor = tMaturing > 0.4 ? '#5c3d22' : '#4d6935';

  // Draw main trunk
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(centerX - trunkBaseWidth / 2, groundY - 16);
  ctx.quadraticCurveTo(centerX - 4, groundY - 16 - trunkHeight * 0.5, centerX - trunkTopWidth / 2, trunkTopY);
  ctx.lineTo(centerX + trunkTopWidth / 2, trunkTopY);
  ctx.quadraticCurveTo(centerX + 6, groundY - 16 - trunkHeight * 0.5, centerX + trunkBaseWidth / 2, groundY - 16);
  ctx.closePath();
  ctx.fillStyle = barkColor;
  ctx.fill();

  // Branch definitions for Stage 4 & 5
  // Branches diverge and hold the leaves
  const branches = [
    { startT: 0.45, length: 38 + tMaturing * 30, angle: -Math.PI * 0.78, side: -1 },
    { startT: 0.58, length: 42 + tMaturing * 32, angle: -Math.PI * 0.22, side: 1 },
    { startT: 0.72, length: 34 + tMaturing * 26, angle: -Math.PI * 0.82, side: -1 },
    { startT: 0.82, length: 36 + tMaturing * 28, angle: -Math.PI * 0.18, side: 1 },
    { startT: 0.95, length: 28 + tMaturing * 24, angle: -Math.PI * 0.60, side: -1 },
    { startT: 0.98, length: 30 + tMaturing * 24, angle: -Math.PI * 0.40, side: 1 },
  ];

  const paletteGreens = ['#3d7c43', '#4e8656', '#82c982', '#214732', '#5cb83f', '#366e3b'];

  branches.forEach((b, idx) => {
    if (tMaturing < b.startT * 0.5) return;

    const bProg = Math.min((tMaturing - b.startT * 0.5) / 0.5, 1);
    const branchStartY = groundY - 16 - trunkHeight * b.startT;
    const curLen = b.length * bProg;

    const endX = centerX + Math.cos(b.angle) * curLen;
    const endY = branchStartY + Math.sin(b.angle) * curLen;

    // Draw branch limb
    ctx.beginPath();
    ctx.moveTo(centerX, branchStartY);
    ctx.quadraticCurveTo(
      centerX + Math.cos(b.angle) * curLen * 0.5 + b.side * 4,
      branchStartY + Math.sin(b.angle) * curLen * 0.5 - 6,
      endX,
      endY
    );
    ctx.strokeStyle = barkColor;
    ctx.lineWidth = Math.max(2, (trunkTopWidth - 1) * bProg);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Attach leaves along branch and at tip
    if (bProg > 0.3) {
      const leafScale = 0.5 + bProg * 0.5;
      const leafColor = paletteGreens[idx % paletteGreens.length];

      // Leaves along the branch
      drawBotanicalLeaf(ctx, endX, endY, b.angle + 0.1, leafScale, leafColor);

      // Record tip for detached swirl transition
      leafPositions.push({
        index: idx,
        branchTipX: endX,
        branchTipY: endY,
        angle: b.angle,
        scale: leafScale,
        color: leafColor
      });
    }
  });

  // Top crown leaves
  if (tMaturing > 0.3) {
    const crownLeaves = [
      { x: centerX - 12, y: trunkTopY - 15, angle: -Math.PI * 0.65 },
      { x: centerX + 12, y: trunkTopY - 15, angle: -Math.PI * 0.35 },
    ];
    crownLeaves.forEach((cl, i) => {
      drawBotanicalLeaf(ctx, cl.x, cl.y, cl.angle, 0.9, paletteGreens[(i + 2) % paletteGreens.length]);
      leafPositions.push({
        index: branches.length + i,
        branchTipX: cl.x,
        branchTipY: cl.y,
        angle: cl.angle,
        scale: 0.9,
        color: paletteGreens[(i + 2) % paletteGreens.length]
      });
    });
  }

  ctx.restore();
  ctx.restore();

  return leafPositions;
}
