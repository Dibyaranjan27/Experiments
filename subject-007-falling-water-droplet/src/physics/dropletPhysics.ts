// ============================================================================
// Subject 007: Aerodynamic Water Droplet Physics & Soft-Body Simulation Engine
// Incorporating:
// 1. Full natural drip lifecycle: Forming -> Neck Stretching -> Snap Pinch-Off
//    -> Freefall with Post-Snap Fluid Wobble -> Splash -> Calming Pause
// 2. Real atmospheric aerodynamics (Quadratic Drag F_drag = 0.5 * rho * Cd * A * v^2)
// 3. Argonaut's Procedural Techniques:
//    - Video 1: Distance constraints & chain physics for fluid contour smoothness
//    - Video 2: Shoelace formula area preservation for authentic oblate flattening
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
  x: number;       // Current offset from droplet center
  y: number;
  originX: number; // Resting equilibrium teardrop position
  originY: number;
  prevX: number;   // For Verlet integration
  prevY: number;
  vx: number;      // Velocity relative to center
  vy: number;
  restDist: number;// Target distance to next adjacent vertex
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
  wobblePhase: number;
  wobbleTime: number;    // Time since detachment for post-snap oscillation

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
  phaseProgress: number; // 0 to 1 for forming, stretching, splashing, pause
  nozzleRecoil: number;  // 0 to 1 spring recoil at nozzle after snap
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
 * Initializes perimeter vertices in an unmistakable, elegant teardrop silhouette
 * with a tapered pointed top apex and a smooth rounded bulb at the bottom.
 */
export function createInitialVertices(radius: number, vertexCount = 24): Vertex[] {
  const vertices: Vertex[] = [];

  for (let i = 0; i < vertexCount; i++) {
    const theta = (i * 2 * Math.PI) / vertexCount;

    // Width factor: tapers sharply at top (sin = -1), broadens into bulb at bottom (sin = 1)
    const normalizedSin = (1 + Math.sin(theta)) / 2; // 0 at top, 1 at bottom
    const widthFactor = Math.pow(normalizedSin, 0.42) + 0.06;

    const x = radius * Math.cos(theta) * widthFactor;
    const y = radius * 1.30 * Math.sin(theta);

    vertices.push({
      x,
      y,
      originX: x,
      originY: y,
      prevX: x,
      prevY: y,
      vx: 0,
      vy: 0,
      restDist: 0,
    });
  }

  // Calculate exact rest distance to next neighbor along the resting teardrop contour
  for (let i = 0; i < vertexCount; i++) {
    const next = vertices[(i + 1) % vertexCount];
    vertices[i].restDist = Math.hypot(next.x - vertices[i].x, next.y - vertices[i].y);
  }

  return vertices;
}

/**
 * Calculates the polygon area using the 2D Shoelace formula (Argonaut Video 2)
 */
export function calculatePolygonArea(vertices: Vertex[]): number {
  const n = vertices.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += vertices[i].x * vertices[j].y - vertices[j].x * vertices[i].y;
  }
  return Math.abs(area) * 0.5;
}

/**
 * Converts perimeter vertices to a silky smooth closed cubic Bezier SVG path
 * using Catmull-Rom spline control point derivation.
 */
export function verticesToClosedBezier(vertices: Vertex[], offsetX = 0, offsetY = 0): string {
  const n = vertices.length;
  if (n < 3) return '';

  let d = `M ${(vertices[0].x + offsetX).toFixed(2)} ${(vertices[0].y + offsetY).toFixed(2)}`;

  for (let i = 0; i < n; i++) {
    const p0 = vertices[(i - 1 + n) % n];
    const p1 = vertices[i];
    const p2 = vertices[(i + 1) % n];
    const p3 = vertices[(i + 2) % n];

    // Catmull-Rom to Cubic Bezier control points (tension = 1/6)
    const cp1x = p1.x + (p2.x - p0.x) / 6 + offsetX;
    const cp1y = p1.y + (p2.y - p0.y) / 6 + offsetY;
    const cp2x = p2.x - (p3.x - p1.x) / 6 + offsetX;
    const cp2y = p2.y - (p3.y - p1.y) / 6 + offsetY;
    const endX = p2.x + offsetX;
    const endY = p2.y + offsetY;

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
  yBulb: number,
  bulbRadius: number,
  stretchProgress: number
): string {
  const topWidth = 10;
  // Waist narrows as stretchProgress increases (necking instability)
  const waistWidth = Math.max(topWidth * (1 - stretchProgress * 0.72), 2.8);
  const waistY = yNozzle + (yBulb - yNozzle) * 0.44;
  const bulbTopY = yBulb - bulbRadius * 0.88;
  const bulbTopWidth = Math.max(bulbRadius * 0.38 * (1 - stretchProgress * 0.45), 3.5);

  return (
    `M ${x - topWidth} ${yNozzle} ` +
    `C ${x - topWidth} ${waistY - 8}, ${x - waistWidth} ${waistY}, ${x - bulbTopWidth} ${bulbTopY} ` +
    `L ${x + bulbTopWidth} ${bulbTopY} ` +
    `C ${x + waistWidth} ${waistY}, ${x + topWidth} ${waistY - 8}, ${x + topWidth} ${yNozzle} Z`
  );
}

/**
 * Primary Specular Highlight: Curved crescent glint on upper-left shoulder
 */
export function generateHighlightPath(width: number, height: number, offsetX: number, offsetY: number): string {
  const rx = width * 0.20;
  const ry = height * 0.15;
  const cx = offsetX - width * 0.16;
  const cy = offsetY - height * 0.10;

  return `M ${cx - rx} ${cy} C ${cx - rx} ${cy - ry}, ${cx + rx * 0.4} ${cy - ry * 0.8}, ${cx + rx} ${cy - ry * 0.2} C ${cx + rx * 0.5} ${cy - ry * 0.1}, ${cx - rx * 0.4} ${cy - ry * 0.15}, ${cx - rx} ${cy} Z`;
}

/**
 * Secondary Apex Highlight: Small crisp reflection near the tapered droplet tip
 */
export function generateApexHighlight(width: number, height: number, offsetX: number, offsetY: number): string {
  const cx = offsetX - width * 0.05;
  const cy = offsetY - height * 0.36;
  const r = Math.max(width * 0.06, 2.5);

  return `M ${cx - r} ${cy} A ${r} ${r * 1.5} 0 1 0 ${cx + r} ${cy} A ${r} ${r * 1.5} 0 1 0 ${cx - r} ${cy} Z`;
}

/**
 * Bottom Inner Caustic Refraction: Soft glowing illumination arc inside the bulb
 */
export function generateCausticPath(width: number, height: number, offsetX: number, offsetY: number): string {
  const rx = width * 0.28;
  const ry = height * 0.09;
  const cx = offsetX;
  const cy = offsetY + height * 0.30;

  return `M ${cx - rx} ${cy} C ${cx - rx * 0.5} ${cy + ry}, ${cx + rx * 0.5} ${cy + ry}, ${cx + rx} ${cy} C ${cx + rx * 0.4} ${cy + ry * 0.4}, ${cx - rx * 0.4} ${cy + ry * 0.4}, ${cx - rx} ${cy} Z`;
}

/**
 * Advanced Physics Step simulating the complete natural dripping and falling cycle:
 * 1. Forming (gathering and swelling at nozzle)
 * 2. Stretching (Taylor cone neck stretching under gravity)
 * 3. Snap Pinch-Off & Freefall (with post-snap elastic surface tension oscillation)
 * 4. Quadratic Aerodynamic Drag & Shoelace Area Preservation
 * 5. Splash on ground pool & Calming Pause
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
    viscosityDamping,
  } = config;

  const yNozzle = 68;
  const mass = Math.PI * radius * radius * 0.001; // scaled kg
  const decayNozzleRecoil = Math.max(state.nozzleRecoil - dt * 3.5, 0);

  // =========================================================================
  // LIFECYCLE PHASE 1: FORMING (Water gathers at nozzle, swelling from bead)
  // =========================================================================
  if (state.lifecycle === 'forming') {
    const nextProgress = state.phaseProgress + dt * 1.35; // ~0.75s to accumulate
    if (nextProgress >= 1.0) {
      // Transition to stretching phase
      return {
        ...state,
        lifecycle: 'stretching',
        phaseProgress: 0,
        nozzleRecoil: 0,
      };
    }

    // Scale from 0.28 up to 1.0
    const swellScale = 0.28 + 0.72 * Math.sin((nextProgress * Math.PI) / 2);
    const bulbY = yNozzle + radius * 0.55 * swellScale;
    const scaledVertices = state.vertices.map(v => ({
      ...v,
      x: v.originX * swellScale,
      y: v.originY * swellScale,
    }));

    const width = radius * 1.4 * swellScale;
    const height = radius * 2.2 * swellScale;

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
      svgPath: verticesToClosedBezier(scaledVertices, state.x, bulbY),
      neckPath: '',
      highlightPath: generateHighlightPath(width, height, state.x, bulbY),
      apexHighlightPath: generateApexHighlight(width, height, state.x, bulbY),
      causticPath: generateCausticPath(width, height, state.x, bulbY),
    };
  }

  // =========================================================================
  // LIFECYCLE PHASE 2: STRETCHING (Gravity pulls bulb, neck thins out)
  // =========================================================================
  if (state.lifecycle === 'stretching') {
    const nextProgress = state.phaseProgress + dt * 1.7; // ~0.58s to stretch and snap
    if (nextProgress >= 1.0) {
      // SNAP! Pinch-off occurs
      return {
        ...state,
        lifecycle: 'falling',
        phaseProgress: 0,
        wobbleTime: 0,
        vy: 65, // Initial velocity boost upon snap
        ay: gravity,
        nozzleRecoil: 1.0, // Trigger elastic nozzle recoil
        neckPath: '',
      };
    }

    // Ease-in acceleration of the stretching bulb
    const easeStretch = Math.pow(nextProgress, 1.8);
    const bulbY = yNozzle + radius * 0.55 + easeStretch * 62;

    // Slight elongation along y-axis as neck pulls on it
    const stretchedVertices = state.vertices.map(v => ({
      ...v,
      x: v.originX * (1 - easeStretch * 0.12),
      y: v.originY * (1 + (v.originY < 0 ? easeStretch * 0.28 : 0)),
    }));

    const width = radius * 1.4;
    const height = radius * 2.4;
    const neckPath = generateNeckPath(state.x, yNozzle, bulbY, radius, nextProgress);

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
      vertices: stretchedVertices,
      svgPath: verticesToClosedBezier(stretchedVertices, state.x, bulbY),
      neckPath,
      highlightPath: generateHighlightPath(width, height, state.x, bulbY),
      apexHighlightPath: generateApexHighlight(width, height, state.x, bulbY),
      causticPath: generateCausticPath(width, height, state.x, bulbY),
    };
  }

  // =========================================================================
  // LIFECYCLE PHASE 4: SPLASHING (Hits ground pool, ripples expand)
  // =========================================================================
  if (state.lifecycle === 'splashing') {
    const nextSplash = state.phaseProgress + dt * 2.2;
    if (nextSplash >= 1.0) {
      // Enter brief calming pause before next drip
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
    const nextPause = state.phaseProgress + dt * 1.6; // ~0.62s natural pause
    if (nextPause >= 1.0) {
      // Begin forming next droplet at nozzle!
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

  // Post-snap elastic surface tension oscillation (decays over ~0.8s)
  const snapWobble = Math.sin(currentWobbleTime * 17) * Math.exp(-currentWobbleTime * 3.2) * 0.22;

  // Current physical dimensions
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  state.vertices.forEach(v => {
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.y > maxY) maxY = v.y;
  });

  const currentWidth = Math.max(maxX - minX, radius * 0.5);
  const currentHeight = Math.max(maxY - minY, radius * 0.5);
  const crossSection = currentWidth;

  // Upward aerodynamic drag force: F_drag = 0.5 * rho * Cd * A * v^2
  const fGravity = mass * gravity;
  const effectiveCd = dragCoefficient * (currentWidth / (1.5 * radius));
  const fDrag = 0.5 * airDensity * effectiveCd * crossSection * state.vy * Math.abs(state.vy) * 0.0006;

  const fNet = fGravity - fDrag;
  const ay = fNet / mass;

  // Terminal velocity
  const denom = airDensity * effectiveCd * crossSection * 0.0006;
  const terminalVelocity = denom > 0 ? Math.sqrt((2 * fGravity) / denom) : 9999;

  // Integrate center of mass position
  const newVy = state.vy + ay * dt;
  let newY = state.y + newVy * dt;

  // Non-dimensional numbers
  const weberNumber = (airDensity * newVy * newVy * (2 * radius * 0.01)) / Math.max(surfaceTension * 0.01, 0.1);
  const reynoldsNumber = (airDensity * Math.abs(newVy) * (2 * radius * 0.01)) / 0.018;

  // Ground pool impact
  const impactY = canvasHeight - 45;
  if (newY + maxY >= impactY) {
    newY = impactY - maxY;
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

  // Soft-body perimeter deformation (Argonaut's Method)
  const nextVertices = state.vertices.map(v => ({ ...v }));
  const n = nextVertices.length;
  const restArea = state.restArea;

  // Dynamic stagnation pressure against oncoming airflow
  const dynamicPressureScale = 0.5 * airDensity * newVy * Math.abs(newVy) * 0.00028;

  for (let i = 0; i < n; i++) {
    const v = nextVertices[i];
    const prev = nextVertices[(i - 1 + n) % n];
    const next = nextVertices[(i + 1) % n];

    // Outward surface normal
    const edgX = next.x - prev.x;
    const edgY = next.y - prev.y;
    const edgLen = Math.hypot(edgX, edgY) || 1;
    const nx = edgY / edgLen;
    const ny = -edgX / edgLen;

    // Upward aerodynamic drag against bottom-facing vertices (ny > 0)
    if (ny > 0) {
      const normalDrag = dynamicPressureScale * (ny * ny);
      v.vy -= normalDrag * dt * 60;
      v.vx -= normalDrag * nx * dt * 15;
    }

    // Target shape incorporating post-snap fluid oscillation
    const targetX = v.originX * (1 - snapWobble * 0.85);
    const targetY = v.originY * (1 + snapWobble);

    const springFx = (targetX - v.x) * (surfaceTension * 0.018);
    const springFy = (targetY - v.y) * (surfaceTension * 0.018);

    v.vx = (v.vx + springFx * dt) * viscosityDamping;
    v.vy = (v.vy + springFy * dt) * viscosityDamping;

    v.x += v.vx * dt * 60;
    v.y += v.vy * dt * 60;
  }

  // Constraint Solver Iterations (Argonaut Videos 1 & 2)
  const solverIterations = 4;
  for (let iter = 0; iter < solverIterations; iter++) {
    // A. Distance constraints (Video 1)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const v1 = nextVertices[i];
      const v2 = nextVertices[j];

      const dx = v2.x - v1.x;
      const dy = v2.y - v1.y;
      const dist = Math.hypot(dx, dy) || 1;
      const diff = (dist - v1.restDist) / dist;

      v1.x += dx * diff * 0.5 * 0.65;
      v1.y += dy * diff * 0.5 * 0.65;
      v2.x -= dx * diff * 0.5 * 0.65;
      v2.y -= dy * diff * 0.5 * 0.65;
    }

    // B. Area (Volume) Conservation via Shoelace Formula (Video 2)
    const currentArea = calculatePolygonArea(nextVertices);
    const areaDiff = restArea - currentArea;

    if (Math.abs(areaDiff) > 1) {
      const dilationFactor = (areaDiff / restArea) * 0.32;
      for (let i = 0; i < n; i++) {
        const v = nextVertices[i];
        const prev = nextVertices[(i - 1 + n) % n];
        const next = nextVertices[(i + 1) % n];

        const edgX = next.x - prev.x;
        const edgY = next.y - prev.y;
        const edgLen = Math.hypot(edgX, edgY) || 1;
        const nx = edgY / edgLen;
        const ny = -edgX / edgLen;

        v.x += nx * dilationFactor * radius;
        v.y += ny * dilationFactor * radius;
      }
    }
  }

  const aspectRatio = currentWidth / Math.max(currentHeight, 1);
  const svgPath = verticesToClosedBezier(nextVertices, state.x, newY);
  const highlightPath = generateHighlightPath(currentWidth, currentHeight, state.x, newY);
  const apexHighlightPath = generateApexHighlight(currentWidth, currentHeight, state.x, newY);
  const causticPath = generateCausticPath(currentWidth, currentHeight, state.x, newY);

  return {
    ...state,
    y: newY,
    vy: newVy,
    ay,
    fGravity,
    fDrag,
    fNet,
    terminalVelocity,
    area: calculatePolygonArea(nextVertices),
    aspectRatio,
    weberNumber,
    reynoldsNumber,
    wobblePhase: state.wobblePhase + dt * 8,
    wobbleTime: currentWobbleTime,
    vertices: nextVertices,
    svgPath,
    neckPath: '',
    highlightPath,
    apexHighlightPath,
    causticPath,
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
  const vertices = createInitialVertices(config.radius, config.vertexCount);
  const restArea = calculatePolygonArea(vertices);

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
    area: restArea,
    restArea,
    aspectRatio: width / height,
    weberNumber: 0,
    reynoldsNumber: 0,
    wobblePhase: 0,
    wobbleTime: 0,
    vertices,
    svgPath: verticesToClosedBezier(vertices, startX, startY),
    neckPath: '',
    highlightPath: generateHighlightPath(width, height, startX, startY),
    apexHighlightPath: generateApexHighlight(width, height, startX, startY),
    causticPath: generateCausticPath(width, height, startX, startY),
    lifecycle: 'forming',
    phaseProgress: 0,
    nozzleRecoil: 0,
  };
}
