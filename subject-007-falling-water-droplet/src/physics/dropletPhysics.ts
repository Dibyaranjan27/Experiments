// ============================================================================
// Subject 007: Aerodynamic Water Droplet Physics & Soft-Body Simulation Engine
// Incorporating:
// 1. Natural Drip Lifecycle:
//    - Stage 1: Forming (accumulation bead swelling at nozzle)
//    - Stage 2: Stretching (Taylor cone liquid neck elongating under gravity)
//    - Stage 3: Snap Pinch-off (Rayleigh-Plateau instability, elastic nozzle recoil)
//    - Stage 4: Free Fall (Rayleigh quadrupole fluid oscillation + quadratic air drag)
//    - Stage 5: Ground Impact Splash & Calming Pause
// 2. Real atmospheric aerodynamics (F_drag = 0.5 * rho * Cd * A * v^2)
// 3. Robust polar geometry guaranteeing zero self-intersections or knotting
// ============================================================================

export interface Vector2D {
  x: number;
  y: number;
}

export interface DropletPhysicsConfig {
  radius: number;          // Base scale R0 in pixels (default 46 for Hero size ~110px tall)
  gravity: number;         // Gravitational acceleration g in px/s² (default 980)
  airDensity: number;      // Air density factor (default 1.0)
  dragCoefficient: number; // Base drag coefficient Cd (default 0.47)
  surfaceTension: number;  // Surface tension stiffness sigma (default 240)
  viscosityDamping: number;// Fluid internal damping (default 0.94)
  vertexCount: number;     // Number of perimeter soft-body vertices (default 24)
  showMeshOverlay: boolean;// Render soft-body vertices & distance springs (default false)
  showForceVectors: boolean;// Render Fg, Fdrag, V, a vector arrows (default false)
}

export interface Vertex {
  x: number;       // Global position x
  y: number;       // Global position y
  originX: number; // Equilibrium offset from center
  originY: number;
}

export type DropletLifecycle = 'forming' | 'stretching' | 'falling' | 'splashing' | 'pause';

export interface DropletState {
  // Center of mass kinematics
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;

  // Physical forces
  mass: number;
  fGravity: number;
  fDrag: number;
  fNet: number;
  terminalVelocity: number;

  // Fluid dynamics metrics
  area: number;
  restArea: number;
  aspectRatio: number;   // Width / Height
  weberNumber: number;   // Aerodynamic inertial vs surface tension ratio
  reynoldsNumber: number;// Turbulence metric
  wobbleTime: number;    // Time since pinch-off for Rayleigh oscillation

  // Soft body mesh
  vertices: Vertex[];

  // Rendered SVG paths
  svgPath: string;
  neckPath: string;      // Liquid neck bridge during 'stretching'
  highlightPath: string;
  apexHighlightPath: string;
  causticPath: string;

  // State lifecycle
  lifecycle: DropletLifecycle;
  phaseProgress: number; // 0 to 1
  nozzleRecoil: number;  // 0 to 1 spring recoil at nozzle
}

export const DEFAULT_CONFIG: DropletPhysicsConfig = {
  radius: 46,              // Hero scale ~110px tall
  gravity: 980,
  airDensity: 1.0,
  dragCoefficient: 0.47,
  surfaceTension: 240,
  viscosityDamping: 0.94,
  vertexCount: 24,         // 24 smooth nodes along teardrop perimeter
  showMeshOverlay: false,  // Clean default
  showForceVectors: false, // Clean default
};

/**
 * Calculates resting teardrop radius along fixed polar ray theta.
 * theta = -PI/2 (or 3PI/2) is top apex; theta = PI/2 is bottom bulb.
 */
function getTeardropRadius(theta: number, R0: number): number {
  const s = (1 + Math.sin(theta)) / 2; // 0 at top apex, 1 at bottom bulb
  const widthFactor = Math.pow(s, 0.45) + 0.08;
  const x = R0 * Math.cos(theta) * widthFactor;
  const y = R0 * 1.30 * Math.sin(theta);
  return Math.hypot(x, y);
}

/**
 * Generates knot-free perimeter vertices using Rayleigh quadrupole fluid oscillation
 * and aerodynamic stagnation pressure bottom flattening.
 */
export function generateDropletVertices(
  cx: number,
  cy: number,
  R0: number,
  velocity: number,
  wobbleTime: number,
  airDensity: number,
  scale = 1.0,
  vertexCount = 24
): Vertex[] {
  const vertices: Vertex[] = [];

  // Dynamic pressure flattening factor (0 to 0.32)
  const dragFlatten = Math.min(Math.pow(velocity / 850, 2) * 0.28 * airDensity, 0.32);

  // Lord Rayleigh quadrupole liquid droplet oscillation mode (l=2)
  // Decays over ~0.8s as surface tension and internal viscosity dampen the snap recoil
  const wobble = Math.sin(wobbleTime * 17) * Math.exp(-wobbleTime * 3.2) * 0.24;

  // Volume preservation: as bottom flattens, lateral sides bulge outward
  const sideBulge = dragFlatten * 0.62;

  for (let i = 0; i < vertexCount; i++) {
    const theta = (i * 2 * Math.PI) / vertexCount;
    let r = getTeardropRadius(theta, R0) * scale;

    // Apply Rayleigh oscillation (stretches along y when wobble > 0, widens along x when wobble < 0)
    const rayleighFactor = -Math.cos(2 * theta);
    r *= (1 + wobble * rayleighFactor);

    // Apply aerodynamic drag flattening against bottom hemisphere (sin(theta) > 0)
    if (Math.sin(theta) > 0) {
      r *= (1 - dragFlatten * Math.sin(theta));
    } else {
      // Lateral expansion preserving enclosed volume (Shoelace principle)
      r *= (1 + sideBulge * Math.pow(Math.cos(theta), 2));
    }

    const vx = cx + r * Math.cos(theta);
    const vy = cy + r * Math.sin(theta);

    vertices.push({
      x: vx,
      y: vy,
      originX: r * Math.cos(theta),
      originY: r * Math.sin(theta),
    });
  }

  return vertices;
}

/**
 * Converts perimeter vertices to a silky smooth closed cubic Bezier SVG path
 * using Catmull-Rom spline control point derivation.
 */
export function verticesToClosedBezier(vertices: Vertex[]): string {
  const n = vertices.length;
  if (n < 3) return '';

  let d = `M ${vertices[0].x.toFixed(2)} ${vertices[0].y.toFixed(2)}`;

  for (let i = 0; i < n; i++) {
    const p0 = vertices[(i - 1 + n) % n];
    const p1 = vertices[i];
    const p2 = vertices[(i + 1) % n];
    const p3 = vertices[(i + 2) % n];

    // Catmull-Rom to Cubic Bezier control points (tension = 1/6)
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    const endX = p2.x;
    const endY = p2.y;

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${endX.toFixed(2)} ${endY.toFixed(2)}`;
  }

  return d + ' Z';
}

/**
 * Generates the stretching liquid capillary neck connecting the nozzle rim to the bulb
 */
export function generateNeckPath(
  x: number,
  yNozzle: number,
  yBulbTop: number,
  stretchProgress: number
): string {
  const topWidth = 10;
  // Waist narrows as stretchProgress increases (Rayleigh-Plateau necking)
  const waistWidth = Math.max(topWidth * (1 - stretchProgress * 0.74), 2.5);
  const waistY = yNozzle + (yBulbTop - yNozzle) * 0.46;
  const bulbTopWidth = Math.max(12 * (1 - stretchProgress * 0.5), 3.5);

  return (
    `M ${x - topWidth} ${yNozzle} ` +
    `C ${x - topWidth} ${waistY - 8}, ${x - waistWidth} ${waistY}, ${x - bulbTopWidth} ${yBulbTop} ` +
    `L ${x + bulbTopWidth} ${yBulbTop} ` +
    `C ${x + waistWidth} ${waistY}, ${x + topWidth} ${waistY - 8}, ${x + topWidth} ${yNozzle} Z`
  );
}

/**
 * Primary Specular Highlight: Curved crescent glint locked to upper-left shoulder
 */
export function generateHighlightPath(minX: number, maxX: number, minY: number, maxY: number, cx: number, cy: number): string {
  const width = Math.max(maxX - minX, 10);
  const height = Math.max(maxY - minY, 10);
  const rx = width * 0.18;
  const ry = height * 0.14;
  const hx = cx - width * 0.16;
  const hy = cy - height * 0.12;

  return `M ${hx - rx} ${hy} C ${hx - rx} ${hy - ry}, ${hx + rx * 0.4} ${hy - ry * 0.8}, ${hx + rx} ${hy - ry * 0.2} C ${hx + rx * 0.5} ${hy - ry * 0.1}, ${hx - rx * 0.4} ${hy - ry * 0.15}, ${hx - rx} ${hy} Z`;
}

/**
 * Secondary Apex Highlight: Small crisp reflection near the tapered droplet tip
 */
export function generateApexHighlight(minX: number, maxX: number, minY: number, cx: number): string {
  const width = Math.max(maxX - minX, 10);
  const r = Math.max(width * 0.05, 2.5);
  const ax = cx - 2;
  const ay = minY + r * 2.2;

  return `M ${ax - r} ${ay} A ${r} ${r * 1.5} 0 1 0 ${ax + r} ${ay} A ${r} ${r * 1.5} 0 1 0 ${ax - r} ${ay} Z`;
}

/**
 * Bottom Inner Caustic Refraction: Soft glowing illumination arc inside the bulb
 */
export function generateCausticPath(minX: number, maxX: number, minY: number, maxY: number, cx: number): string {
  const width = Math.max(maxX - minX, 10);
  const height = Math.max(maxY - minY, 10);
  const rx = width * 0.26;
  const ry = height * 0.08;
  const cyPos = maxY - ry * 1.8;

  return `M ${cx - rx} ${cyPos} C ${cx - rx * 0.5} ${cyPos + ry}, ${cx + rx * 0.5} ${cyPos + ry}, ${cx + rx} ${cyPos} C ${cx + rx * 0.4} ${cyPos + ry * 0.4}, ${cx - rx * 0.4} ${cyPos + ry * 0.4}, ${cx - rx} ${cyPos} Z`;
}

/**
 * Advanced Physics Step simulating the complete natural dripping and falling cycle
 */
export function stepDropletPhysics(
  state: DropletState,
  config: DropletPhysicsConfig,
  dt: number,
  canvasHeight = 700
): DropletState {
  const {
    radius,
    gravity,
    airDensity,
    dragCoefficient,
    surfaceTension,
    vertexCount,
  } = config;

  const yNozzle = 68;
  const mass = Math.PI * radius * radius * 0.001; // scaled kg
  const decayNozzleRecoil = Math.max(state.nozzleRecoil - dt * 4.0, 0);

  // =========================================================================
  // LIFECYCLE PHASE 1: FORMING (Water gathers at nozzle, swelling from bead)
  // =========================================================================
  if (state.lifecycle === 'forming') {
    const nextProgress = state.phaseProgress + dt * 1.35;
    if (nextProgress >= 1.0) {
      return {
        ...state,
        lifecycle: 'stretching',
        phaseProgress: 0,
        nozzleRecoil: 0,
      };
    }

    const swellScale = 0.28 + 0.72 * Math.sin((nextProgress * Math.PI) / 2);
    const bulbY = yNozzle + radius * 0.55 * swellScale;
    const vertices = generateDropletVertices(state.x, bulbY, radius, 0, 0, airDensity, swellScale, vertexCount);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    vertices.forEach(v => {
      if (v.x < minX) minX = v.x;
      if (v.x > maxX) maxX = v.x;
      if (v.y < minY) minY = v.y;
      if (v.y > maxY) maxY = v.y;
    });

    return {
      ...state,
      y: bulbY,
      vx: 0,
      vy: 0,
      ay: 0,
      fDrag: 0,
      fNet: 0,
      phaseProgress: nextProgress,
      nozzleRecoil: 0,
      vertices,
      svgPath: verticesToClosedBezier(vertices),
      neckPath: '',
      highlightPath: generateHighlightPath(minX, maxX, minY, maxY, state.x, bulbY),
      apexHighlightPath: generateApexHighlight(minX, maxX, minY, state.x),
      causticPath: generateCausticPath(minX, maxX, minY, maxY, state.x),
    };
  }

  // =========================================================================
  // LIFECYCLE PHASE 2: STRETCHING (Gravity pulls bulb, neck thins out)
  // =========================================================================
  if (state.lifecycle === 'stretching') {
    const nextProgress = state.phaseProgress + dt * 1.75;
    if (nextProgress >= 1.0) {
      // SNAP! Detachment occurs
      return {
        ...state,
        lifecycle: 'falling',
        phaseProgress: 0,
        wobbleTime: 0,
        vy: 65, // Initial velocity boost
        ay: gravity,
        nozzleRecoil: 1.0, // Trigger elastic nozzle recoil
        neckPath: '',
      };
    }

    const easeStretch = Math.pow(nextProgress, 1.8);
    const bulbY = yNozzle + radius * 0.55 + easeStretch * 62;
    const vertices = generateDropletVertices(state.x, bulbY, radius, easeStretch * 50, 0, airDensity, 1.0, vertexCount);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    vertices.forEach(v => {
      if (v.x < minX) minX = v.x;
      if (v.x > maxX) maxX = v.x;
      if (v.y < minY) minY = v.y;
      if (v.y > maxY) maxY = v.y;
    });

    const neckPath = generateNeckPath(state.x, yNozzle, minY + 6, nextProgress);

    return {
      ...state,
      y: bulbY,
      vx: 0,
      vy: easeStretch * 45,
      ay: gravity * easeStretch,
      fDrag: 0,
      fNet: mass * gravity * easeStretch,
      phaseProgress: nextProgress,
      nozzleRecoil: 0,
      vertices,
      svgPath: verticesToClosedBezier(vertices),
      neckPath,
      highlightPath: generateHighlightPath(minX, maxX, minY, maxY, state.x, bulbY),
      apexHighlightPath: generateApexHighlight(minX, maxX, minY, state.x),
      causticPath: generateCausticPath(minX, maxX, minY, maxY, state.x),
    };
  }

  // =========================================================================
  // LIFECYCLE PHASE 4: SPLASHING (Hits ground pool, ripples expand)
  // =========================================================================
  if (state.lifecycle === 'splashing') {
    const nextSplash = state.phaseProgress + dt * 2.2;
    if (nextSplash >= 1.0) {
      return {
        ...state,
        lifecycle: 'pause',
        phaseProgress: 0,
        nozzleRecoil: decayNozzleRecoil,
      };
    }
    return {
      ...state,
      phaseProgress: nextSplash,
      nozzleRecoil: decayNozzleRecoil,
    };
  }

  // =========================================================================
  // LIFECYCLE PHASE 5: PAUSE (Calm delay before next drip begins)
  // =========================================================================
  if (state.lifecycle === 'pause') {
    const nextPause = state.phaseProgress + dt * 1.6;
    if (nextPause >= 1.0) {
      const initial = createInitialDropletState(config, state.x, yNozzle + 15);
      return {
        ...initial,
        lifecycle: 'forming',
        phaseProgress: 0,
        nozzleRecoil: 0,
      };
    }
    return {
      ...state,
      phaseProgress: nextPause,
      nozzleRecoil: decayNozzleRecoil,
    };
  }

  // =========================================================================
  // LIFECYCLE PHASE 3: FALLING (Accelerating with Aerodynamic Drag & Wobble)
  // =========================================================================
  const currentWobbleTime = state.wobbleTime + dt;

  // Frontal cross section width
  const currentWidth = radius * 1.5;
  const fGravity = mass * gravity;
  const effectiveCd = dragCoefficient;
  const fDrag = 0.5 * airDensity * effectiveCd * currentWidth * state.vy * Math.abs(state.vy) * 0.0006;

  const fNet = fGravity - fDrag;
  const ay = fNet / mass;

  const denom = airDensity * effectiveCd * currentWidth * 0.0006;
  const terminalVelocity = denom > 0 ? Math.sqrt((2 * fGravity) / denom) : 9999;

  const newVy = state.vy + ay * dt;
  let newY = state.y + newVy * dt;

  const weberNumber = (airDensity * newVy * newVy * (2 * radius * 0.01)) / Math.max(surfaceTension * 0.01, 0.1);
  const reynoldsNumber = (airDensity * Math.abs(newVy) * (2 * radius * 0.01)) / 0.018;

  // Compute clean knot-free vertices
  const vertices = generateDropletVertices(state.x, newY, radius, newVy, currentWobbleTime, airDensity, 1.0, vertexCount);

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  vertices.forEach(v => {
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.y > maxY) maxY = v.y;
  });

  // Ground pool impact
  const impactY = canvasHeight - 45;
  if (maxY >= impactY) {
    newY = impactY - (maxY - newY);
    return {
      ...state,
      y: newY,
      vy: 0,
      ay: 0,
      lifecycle: 'splashing',
      phaseProgress: 0,
      nozzleRecoil: decayNozzleRecoil,
    };
  }

  const renderedWidth = maxX - minX;
  const renderedHeight = maxY - minY;
  const aspectRatio = renderedWidth / Math.max(renderedHeight, 1);

  return {
    ...state,
    y: newY,
    vy: newVy,
    ay,
    fGravity,
    fDrag,
    fNet,
    terminalVelocity,
    area: Math.PI * (renderedWidth / 2) * (renderedHeight / 2),
    aspectRatio,
    weberNumber,
    reynoldsNumber,
    wobbleTime: currentWobbleTime,
    vertices,
    svgPath: verticesToClosedBezier(vertices),
    neckPath: '',
    highlightPath: generateHighlightPath(minX, maxX, minY, maxY, state.x, newY),
    apexHighlightPath: generateApexHighlight(minX, maxX, minY, state.x),
    causticPath: generateCausticPath(minX, maxX, minY, maxY, state.x),
    nozzleRecoil: decayNozzleRecoil,
  };
}

/**
 * Creates initial droplet at the top spigot nozzle in forming state
 */
export function createInitialDropletState(
  config: DropletPhysicsConfig,
  startX = 250,
  startY = 85
): DropletState {
  const vertices = generateDropletVertices(startX, startY, config.radius, 0, 0, config.airDensity, 0.35, config.vertexCount);

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  vertices.forEach(v => {
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.y > maxY) maxY = v.y;
  });

  const width = maxX - minX;
  const height = maxY - minY;

  return {
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    ax: 0,
    ay: 0,
    mass: Math.PI * config.radius * config.radius * 0.001,
    fGravity: Math.PI * config.radius * config.radius * 0.001 * config.gravity,
    fDrag: 0,
    fNet: 0,
    terminalVelocity: 820,
    area: Math.PI * (width / 2) * (height / 2),
    restArea: Math.PI * config.radius * (config.radius * 1.3),
    aspectRatio: width / height,
    weberNumber: 0,
    reynoldsNumber: 0,
    wobbleTime: 0,
    vertices,
    svgPath: verticesToClosedBezier(vertices),
    neckPath: '',
    highlightPath: generateHighlightPath(minX, maxX, minY, maxY, startX, startY),
    apexHighlightPath: generateApexHighlight(minX, maxX, minY, startX),
    causticPath: generateCausticPath(minX, maxX, minY, maxY, startX),
    lifecycle: 'forming',
    phaseProgress: 0,
    nozzleRecoil: 0,
  };
}
