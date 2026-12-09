import React, { useEffect, useRef } from 'react';
import {
  DropletState,
  DropletPhysicsConfig,
  Vertex,
  NOZZLE_Y,
  NOZZLE_RIM_RADIUS,
} from '../../physics/dropletPhysics';

interface DropletCanvasProps {
  stateRef: React.MutableRefObject<DropletState>;
  configRef: React.MutableRefObject<DropletPhysicsConfig>;
  showAirflowRef: React.MutableRefObject<boolean>;
  width?: number;
  height?: number;
}

/**
 * Traces a smooth closed Catmull-Rom cubic Bezier loop onto a Canvas 2D context
 */
function traceCatmullRomLoop(ctx: CanvasRenderingContext2D, vertices: Vertex[]) {
  const n = vertices.length;
  if (n < 3) return;

  ctx.beginPath();
  ctx.moveTo(vertices[0].x, vertices[0].y);

  for (let i = 0; i < n; i++) {
    const p0 = vertices[(i - 1 + n) % n];
    const p1 = vertices[i];
    const p2 = vertices[(i + 1) % n];
    const p3 = vertices[(i + 2) % n];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
  }
  ctx.closePath();
}

function getBounds(vertices: Vertex[]) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const v of vertices) {
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.y > maxY) maxY = v.y;
  }
  return { minX, maxX, minY, maxY };
}

/**
 * Renders a refractive, glassy 3D water droplet with internal lens distortion,
 * Fresnel rim lighting, caustics, and multi-layered specular highlights.
 */
function drawRefractiveDroplet(
  ctx: CanvasRenderingContext2D,
  vertices: Vertex[],
  cx: number,
  cy: number,
  alpha = 1.0
) {
  if (vertices.length < 3 || alpha <= 0.01) return;
  const { minX, maxX, minY, maxY } = getBounds(vertices);
  const w = Math.max(maxX - minX, 8);
  const h = Math.max(maxY - minY, 8);
  const rApprox = Math.max(w, h) * 0.5;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Soft ambient drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(2, 132, 199, 0.38)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 8;
  traceCatmullRomLoop(ctx, vertices);
  ctx.fillStyle = 'rgba(14, 165, 233, 0.12)';
  ctx.fill();
  ctx.restore();

  // 2. Clip to droplet silhouette for optical interior
  ctx.save();
  traceCatmullRomLoop(ctx, vertices);
  ctx.clip();

  // 2a. Optical Lens Refraction (inverted & magnified studio background lines)
  const refractGrad = ctx.createRadialGradient(
    cx - w * 0.15,
    cy - h * 0.15,
    rApprox * 0.08,
    cx,
    cy,
    rApprox * 1.15
  );
  refractGrad.addColorStop(0, 'rgba(224, 242, 254, 0.22)');
  refractGrad.addColorStop(0.35, 'rgba(56, 189, 248, 0.28)');
  refractGrad.addColorStop(0.75, 'rgba(2, 132, 199, 0.58)');
  refractGrad.addColorStop(1, 'rgba(7, 89, 133, 0.88)');
  ctx.fillStyle = refractGrad;
  ctx.fillRect(minX - 4, minY - 4, w + 8, h + 8);

  // Subtle refracted horizontal light bands (bent like a convex lens)
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.18)';
  ctx.lineWidth = 1.4;
  for (let i = -1; i <= 1; i++) {
    const bandY = cy + i * h * 0.22;
    ctx.beginPath();
    ctx.moveTo(minX - 5, bandY - i * 6);
    ctx.quadraticCurveTo(cx, bandY + i * 10, maxX + 5, bandY - i * 6);
    ctx.stroke();
  }

  // 2b. Bottom Internal Caustic Focus Glow
  const causticGrad = ctx.createRadialGradient(
    cx + w * 0.05,
    maxY - h * 0.18,
    2,
    cx + w * 0.05,
    maxY - h * 0.18,
    w * 0.45
  );
  causticGrad.addColorStop(0, 'rgba(224, 242, 254, 0.72)');
  causticGrad.addColorStop(0.45, 'rgba(125, 211, 252, 0.35)');
  causticGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = causticGrad;
  ctx.beginPath();
  ctx.ellipse(cx + w * 0.04, maxY - h * 0.17, w * 0.36, h * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2c. Fresnel Inner Rim Glow (glassy edge)
  traceCatmullRomLoop(ctx, vertices);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  traceCatmullRomLoop(ctx, vertices);
  ctx.strokeStyle = 'rgba(240, 249, 255, 0.75)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.restore(); // end clip

  // 3. Primary Specular Window Glint (upper-left shoulder)
  ctx.save();
  const hx = cx - w * 0.21;
  const hy = cy - h * 0.18;
  ctx.translate(hx, hy);
  ctx.rotate(-0.48);

  const specGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, w * 0.22);
  specGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  specGrad.addColorStop(0.55, 'rgba(224, 242, 254, 0.55)');
  specGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = specGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, Math.max(w * 0.16, 4), Math.max(h * 0.085, 2.5), 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp studio reflection core
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.ellipse(-w * 0.02, -h * 0.01, Math.max(w * 0.085, 2.2), Math.max(h * 0.042, 1.4), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. Secondary Pinpoint Rim Glint (lower-right internal reflection)
  ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
  ctx.beginPath();
  ctx.ellipse(cx + w * 0.22, maxY - h * 0.22, Math.max(w * 0.035, 1.5), Math.max(h * 0.055, 2), -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawNozzle(ctx: CanvasRenderingContext2D, cx: number, nozzleRecoil: number) {
  ctx.save();

  // Brushed metallic pipette cylinder
  const metalGrad = ctx.createLinearGradient(cx - 22, 0, cx + 22, 0);
  metalGrad.addColorStop(0, '#0f172a');
  metalGrad.addColorStop(0.22, '#334155');
  metalGrad.addColorStop(0.46, '#94a3b8');
  metalGrad.addColorStop(0.58, '#cbd5e1');
  metalGrad.addColorStop(0.78, '#475569');
  metalGrad.addColorStop(1, '#0f172a');

  ctx.beginPath();
  ctx.moveTo(cx - 22, 0);
  ctx.lineTo(cx - 22, 40);
  ctx.lineTo(cx - NOZZLE_RIM_RADIUS, NOZZLE_Y);
  ctx.lineTo(cx + NOZZLE_RIM_RADIUS, NOZZLE_Y);
  ctx.lineTo(cx + 22, 40);
  ctx.lineTo(cx + 22, 0);
  ctx.closePath();

  ctx.fillStyle = metalGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Nozzle bore & rim
  ctx.beginPath();
  ctx.ellipse(cx, NOZZLE_Y, NOZZLE_RIM_RADIUS, 3.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#020617';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Elastic wet meniscus / recoil bead at nozzle tip
  const meniscusSag = Math.max(1.8 + nozzleRecoil * 6.5, 0.8);
  const meniscusGrad = ctx.createRadialGradient(cx - 2, NOZZLE_Y, 1, cx, NOZZLE_Y + meniscusSag * 0.4, NOZZLE_RIM_RADIUS);
  meniscusGrad.addColorStop(0, 'rgba(186, 230, 253, 0.9)');
  meniscusGrad.addColorStop(1, 'rgba(2, 132, 199, 0.75)');

  ctx.beginPath();
  ctx.moveTo(cx - NOZZLE_RIM_RADIUS + 1.5, NOZZLE_Y);
  ctx.quadraticCurveTo(cx, NOZZLE_Y + meniscusSag * 2, cx + NOZZLE_RIM_RADIUS - 1.5, NOZZLE_Y);
  ctx.closePath();
  ctx.fillStyle = meniscusGrad;
  ctx.fill();

  ctx.restore();
}

function drawPoolAndSplash(
  ctx: CanvasRenderingContext2D,
  state: DropletState,
  width: number,
  height: number
) {
  const groundY = height - 45;
  const poolLeft = 25;
  const poolRight = width - 25;
  const poolWidth = poolRight - poolLeft;
  const { heights, impactX, impactStrength, jetProgress } = state.poolWave;
  const n = heights.length;

  ctx.save();

  // 1. Crown Splash & Worthington Rebound Jet (during splashing)
  if (state.lifecycle === 'splashing' && jetProgress > 0) {
    // Crown splash collar (early phase 0..0.48)
    if (jetProgress < 0.48) {
      const p = jetProgress / 0.48;
      const crownR = (16 + p * 38) * Math.sqrt(Math.max(impactStrength, 0.5));
      const crownH = Math.sin(p * Math.PI) * 26 * Math.sqrt(Math.max(impactStrength, 0.5));
      const alpha = (1 - p) * 0.78;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(impactX - crownR, groundY + 2);
      ctx.quadraticCurveTo(impactX - crownR * 0.85, groundY - crownH, impactX - crownR * 0.55, groundY - crownH * 0.65);
      ctx.quadraticCurveTo(impactX, groundY - crownH * 0.15, impactX + crownR * 0.55, groundY - crownH * 0.65);
      ctx.quadraticCurveTo(impactX + crownR * 0.85, groundY - crownH, impactX + crownR, groundY + 2);
      ctx.closePath();

      const crownGrad = ctx.createLinearGradient(0, groundY - crownH, 0, groundY + 2);
      crownGrad.addColorStop(0, 'rgba(186, 230, 253, 0.85)');
      crownGrad.addColorStop(1, 'rgba(14, 165, 233, 0.3)');
      ctx.fillStyle = crownGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
    }

    // Worthington central rebound jet (0.14..0.88)
    if (jetProgress > 0.14 && jetProgress < 0.88) {
      const jp = (jetProgress - 0.14) / 0.74;
      const jetH = Math.sin(jp * Math.PI) * 46 * Math.min(Math.max(impactStrength, 0.5), 1.35);
      const jetW = 7.5 * (1 - jp * 0.35);

      if (jetH > 2) {
        ctx.save();
        ctx.globalAlpha = 0.85 * (1 - jp * 0.3);
        ctx.beginPath();
        ctx.moveTo(impactX - jetW * 1.4, groundY + 2);
        ctx.quadraticCurveTo(impactX - jetW * 0.5, groundY - jetH * 0.6, impactX - jetW * 0.45, groundY - jetH);
        ctx.arc(impactX, groundY - jetH, jetW * 0.45, Math.PI, 0, false);
        ctx.quadraticCurveTo(impactX + jetW * 0.5, groundY - jetH * 0.6, impactX + jetW * 1.4, groundY + 2);
        ctx.closePath();

        const jetGrad = ctx.createLinearGradient(impactX - jetW, 0, impactX + jetW, 0);
        jetGrad.addColorStop(0, 'rgba(14, 165, 233, 0.75)');
        jetGrad.addColorStop(0.35, 'rgba(186, 230, 253, 0.92)');
        jetGrad.addColorStop(1, 'rgba(2, 132, 199, 0.75)');
        ctx.fillStyle = jetGrad;
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // 2. 1D Wave Pool Surface & Subsurface Fill
  ctx.beginPath();
  ctx.moveTo(poolLeft, height - 5);
  ctx.lineTo(poolLeft, groundY + heights[0]);

  for (let i = 0; i < n - 1; i++) {
    const x1 = poolLeft + (i / (n - 1)) * poolWidth;
    const y1 = groundY + heights[i];
    const x2 = poolLeft + ((i + 1) / (n - 1)) * poolWidth;
    const y2 = groundY + heights[i + 1];
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    ctx.quadraticCurveTo(x1, y1, mx, my);
  }
  ctx.lineTo(poolRight, groundY + heights[n - 1]);
  ctx.lineTo(poolRight, height - 5);
  ctx.closePath();

  const poolGrad = ctx.createLinearGradient(0, groundY - 8, 0, height - 5);
  poolGrad.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
  poolGrad.addColorStop(0.35, 'rgba(14, 165, 233, 0.22)');
  poolGrad.addColorStop(1, 'rgba(7, 89, 133, 0.45)');
  ctx.fillStyle = poolGrad;
  ctx.fill();

  // Bright surface meniscus stroke
  ctx.beginPath();
  ctx.moveTo(poolLeft, groundY + heights[0]);
  for (let i = 0; i < n - 1; i++) {
    const x1 = poolLeft + (i / (n - 1)) * poolWidth;
    const y1 = groundY + heights[i];
    const x2 = poolLeft + ((i + 1) / (n - 1)) * poolWidth;
    const y2 = groundY + heights[i + 1];
    ctx.quadraticCurveTo(x1, y1, (x1 + x2) * 0.5, (y1 + y2) * 0.5);
  }
  ctx.lineTo(poolRight, groundY + heights[n - 1]);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // 3. Parabolic Splash Micro-Droplets (motion-stretched)
  for (const p of state.splashParticles) {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    const angle = Math.atan2(p.vy, p.vx);
    const speed = Math.hypot(p.vx, p.vy);
    const stretch = 1 + Math.min(speed / 350, 1.4);

    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    const pGrad = ctx.createRadialGradient(-p.radius * 0.3, -p.radius * 0.3, 0.4, 0, 0, p.radius * stretch);
    pGrad.addColorStop(0, '#ffffff');
    pGrad.addColorStop(0.4, '#bae6fd');
    pGrad.addColorStop(1, 'rgba(14, 165, 233, 0.85)');

    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * stretch, p.radius / Math.sqrt(stretch), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawOverlays(
  ctx: CanvasRenderingContext2D,
  state: DropletState,
  config: DropletPhysicsConfig,
  showAirflow: boolean,
  height: number,
  timeSec: number
) {
  const { x, y, vy, ay, fGravity, fDrag, lifecycle, vertices } = state;
  const isFalling = lifecycle === 'falling';

  // Upward Airflow Streamlines
  if (showAirflow && isFalling && Math.abs(vy) > 65) {
    const streamOffsets = [-82, -52, -26, 26, 52, 82];
    const flowSpeed = Math.min(Math.abs(vy) * 0.08, 25);
    const len = Math.min(Math.abs(vy) * 0.085, 52);

    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.globalAlpha = Math.min(Math.abs(vy) / 600, 0.75);

    streamOffsets.forEach((dx, i) => {
      const sx = x + dx;
      const sy = (((y + i * 48 - timeSec * flowSpeed * 32) % height) + height) % height;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy + len);
      ctx.stroke();
    });
    ctx.restore();
  }

  // Soft-Body Mesh Overlay
  if (config.showMeshOverlay && (isFalling || lifecycle === 'stretching')) {
    ctx.save();
    ctx.globalAlpha = 0.82;

    // Perimeter springs
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    vertices.forEach((v, i) => {
      const next = vertices[(i + 1) % vertices.length];
      ctx.moveTo(v.x, v.y);
      ctx.lineTo(next.x, next.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Spokes
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.38)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (const v of vertices) {
      ctx.moveTo(x, y);
      ctx.lineTo(v.x, v.y);
    }
    ctx.stroke();

    // Nodes
    for (const v of vertices) {
      ctx.beginPath();
      ctx.arc(v.x, v.y, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Physics Force Vectors
  if (config.showForceVectors && isFalling) {
    const drawArrow = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      color: string,
      label?: string
    ) => {
      if (Math.hypot(x2 - x1, y2 - y1) < 3) return;
      const angle = Math.atan2(y2 - y1, x2 - x1);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - 8 * Math.cos(angle - 0.42), y2 - 8 * Math.sin(angle - 0.42));
      ctx.lineTo(x2 - 8 * Math.cos(angle + 0.42), y2 - 8 * Math.sin(angle + 0.42));
      ctx.closePath();
      ctx.fill();

      if (label) {
        ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(label, x2 + 8, y2 + 4);
      }
      ctx.restore();
    };

    const fgLen = Math.min(fGravity * 0.015, 95);
    const fdLen = Math.min(fDrag * 0.015, 95);
    const vyLen = Math.min(Math.abs(vy) * 0.1, 110);

    drawArrow(x, y, x, y + fgLen, '#fbbf24', 'Fg');
    if (fdLen > 3) drawArrow(x, y, x, y - fdLen, '#f43f5e', 'Fdrag');
    if (vyLen > 4) drawArrow(x + 48, y, x + 48, y + vyLen, '#10b981', 'V');
    if (Math.abs(ay) > 5) {
      drawArrow(x - 48, y, x - 48, y + Math.min(ay * 0.08, 70), '#38bdf8', 'a');
    }
  }
}

export const DropletCanvas: React.FC<DropletCanvasProps> = ({
  stateRef,
  configRef,
  showAirflowRef,
  width = 500,
  height = 700,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const render = (now: number) => {
      const dpr = window.devicePixelRatio || 1;
      const targetW = Math.round(width * dpr);
      const targetH = Math.round(height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // 1. Subtle Radial Studio Backdrop
      const bgGrad = ctx.createRadialGradient(width * 0.45, height * 0.35, 30, width * 0.5, height * 0.5, height * 0.72);
      bgGrad.addColorStop(0, '#0f172a');
      bgGrad.addColorStop(0.55, '#060d1b');
      bgGrad.addColorStop(1, '#020617');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Height Guide Grid Lines
      ctx.save();
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.75)';
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 1;
      for (const hLine of [120, 240, 360, 480, 600]) {
        ctx.beginPath();
        ctx.moveTo(55, hLine);
        ctx.lineTo(width - 25, hLine);
        ctx.stroke();
      }
      ctx.restore();

      const state = stateRef.current;
      const config = configRef.current;

      // 2. Pool, Crown Splash, Worthington Jet & Splash Particles
      drawPoolAndSplash(ctx, state, width, height);

      // 3. Nozzle at Top
      drawNozzle(ctx, state.x, state.nozzleRecoil);

      // 4. Trailing Satellite Micro-Droplet (post pinch-off)
      if (state.satellite.active) {
        const sat = state.satellite;
        const satStretch = 1 + Math.sin(sat.wobbleTime * 28) * Math.exp(-sat.wobbleTime * 4) * 0.18;
        ctx.save();
        ctx.translate(sat.x, sat.y);
        const satGrad = ctx.createRadialGradient(
          -sat.radius * 0.3,
          -sat.radius * 0.3,
          0.5,
          0,
          0,
          sat.radius * 1.2
        );
        satGrad.addColorStop(0, '#f0f9ff');
        satGrad.addColorStop(0.45, 'rgba(125, 211, 252, 0.9)');
        satGrad.addColorStop(1, 'rgba(2, 132, 199, 0.85)');
        ctx.fillStyle = satGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, sat.radius / satStretch, sat.radius * satStretch, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 5. Main Refractive Water Droplet (or squash entry during early splash)
      const isDropletVisible =
        state.lifecycle === 'forming' ||
        state.lifecycle === 'stretching' ||
        state.lifecycle === 'falling' ||
        (state.lifecycle === 'splashing' && state.phaseProgress < 0.22);

      if (isDropletVisible) {
        const entryAlpha =
          state.lifecycle === 'splashing' ? Math.max(1 - state.phaseProgress / 0.22, 0) : 1.0;
        drawRefractiveDroplet(ctx, state.vertices, state.x, state.y, entryAlpha);
      }

      // 6. Airflow & Debug Overlays
      drawOverlays(ctx, state, config, showAirflowRef.current, height, now * 0.001);

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [stateRef, configRef, showAirflowRef, width, height]);

  return (
    <div className="relative flex items-center justify-center select-none bg-slate-950/95 rounded-3xl border border-slate-800 shadow-2xl shadow-cyan-950/30 overflow-hidden">
      {/* Background Height Markers (Ruler) */}
      <div className="absolute left-4 top-0 bottom-0 flex flex-col justify-between pt-8 pb-14 text-[10px] font-mono text-slate-500 pointer-events-none select-none z-10">
        <span>0.0 m (Nozzle)</span>
        <span>0.5 m</span>
        <span>1.0 m</span>
        <span>1.5 m</span>
        <span>2.0 m (Ground Pool)</span>
      </div>

      <canvas
        ref={canvasRef}
        style={{ width: `${width}px`, height: `${height}px` }}
        className="block rounded-3xl"
      />
    </div>
  );
};
