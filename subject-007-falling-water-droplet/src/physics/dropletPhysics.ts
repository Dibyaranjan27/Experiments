// ============================================================================
// Subject 007: Aerodynamic Water Droplet Physics & Soft-Body Simulation Engine
// Based on real atmospheric fluid dynamics (Pruppacher-Pitter formulation)
// and constraint-based soft-body techniques from Argonaut's tutorials:
// 1. "A simple procedural animation technique" (distance constraints & chains)
// 2. "Simulating soft body animals" (area/volume preservation & pressure forces)
// ============================================================================

export interface Vector2D {
  x: number;
  y: number;
}

export interface DropletPhysicsConfig {
  radius: number;          // Base radius R0 in pixels (default 26)
  gravity: number;         // Gravitational acceleration g in px/s² (default 980)
  airDensity: number;      // Air density factor (default 1.0)
  dragCoefficient: number; // Base drag coefficient Cd (default 0.47)
  surfaceTension: number;  // Surface tension stiffness sigma (default 180)
  viscosityDamping: number;// Fluid internal damping (default 0.94)
  vertexCount: number;     // Number of perimeter soft-body vertices (default 16)
  showMeshOverlay: boolean;// Render soft-body vertices & distance springs
  showForceVectors: boolean;// Render Fg, Fdrag, V, a vector arrows
}

export interface Vertex {
  x: number;       // Position relative to droplet center
  y: number;
  prevX: number;   // For Verlet integration
  prevY: number;
  vx: number;      // Velocity relative to center
  vy: number;
  restDist: number;// Target distance to next vertex
}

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
  aspectRatio: number;   // Width / Height (> 1 means flattened oblate)
  weberNumber: number;   // Aerodynamic inertial vs surface tension ratio
  reynoldsNumber: number;// Turbulence metric
  wobblePhase: number;

  // Soft body mesh
  vertices: Vertex[];

  // Rendered SVG paths
  svgPath: string;
  highlightPath: string;
  causticPath: string;

  // State lifecycle: 'dripping' | 'falling' | 'splashing' | 'resetting'
  lifecycle: 'dripping' | 'falling' | 'splashing';
  splashProgress: number; // 0 to 1
}

export const DEFAULT_CONFIG: DropletPhysicsConfig = {
  radius: 26,
  gravity: 980,
  airDensity: 1.0,
  dragCoefficient: 0.47,
  surfaceTension: 220,
  viscosityDamping: 0.95,
  vertexCount: 16,
  showMeshOverlay: false,
  showForceVectors: true,
};

/**
 * Initializes the 16 soft-body perimeter vertices in a resting circle
 */
export function createInitialVertices(radius: number, vertexCount = 16): Vertex[] {
  const vertices: Vertex[] = [];
  const angleStep = (Math.PI * 2) / vertexCount;
  const restDist = 2 * radius * Math.sin(Math.PI / vertexCount);

  for (let i = 0; i < vertexCount; i++) {
    const angle = i * angleStep;
    // Initial shape: slightly tapered at top for a gentle droplet profile
    const r = radius * (1 - 0.08 * Math.cos(angle));
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;

    vertices.push({
      x,
      y,
      prevX: x,
      prevY: y,
      vx: 0,
      vy: 0,
      restDist,
    });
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
 * Derives the specular highlight reflection glint path along top shoulder
 */
export function generateHighlightPath(width: number, height: number, offsetX: number, offsetY: number): string {
  const rx = width * 0.28;
  const ry = height * 0.16;
  const cx = offsetX - width * 0.22;
  const cy = offsetY - height * 0.24;

  return `M ${cx - rx} ${cy} C ${cx - rx} ${cy - ry}, ${cx + rx} ${cy - ry}, ${cx + rx} ${cy} C ${cx + rx * 0.7} ${cy - ry * 0.4}, ${cx - rx * 0.7} ${cy - ry * 0.4}, ${cx - rx} ${cy} Z`;
}

/**
 * Derives the bottom inner caustic refraction reflection arc
 */
export function generateCausticPath(width: number, height: number, offsetX: number, offsetY: number): string {
  const rx = width * 0.32;
  const ry = height * 0.12;
  const cx = offsetX;
  const cy = offsetY + height * 0.30;

  return `M ${cx - rx} ${cy} C ${cx - rx * 0.5} ${cy + ry}, ${cx + rx * 0.5} ${cy + ry}, ${cx + rx} ${cy} C ${cx + rx * 0.5} ${cy + ry * 0.5}, ${cx - rx * 0.5} ${cy + ry * 0.5}, ${cx - rx} ${cy} Z`;
}

/**
 * Advanced Physics Step combining:
 * 1. Translational Kinematics (Gravity, Quadratic Aerodynamic Drag, Terminal Velocity)
 * 2. Soft-Body Stagnation Pressure (flattening the leading lower surface)
 * 3. Area / Volume Conservation Dilation (Argonaut's Shoelace pressure response)
 * 4. Distance Constraints & Surface Tension Curvature Smoothing (Argonaut's chain solver)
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

  // Mass proportional to 2D area (or 3D volume ~ R^3)
  const mass = Math.PI * radius * radius * 0.001; // kg scaled

  // Handle splash state
  if (state.lifecycle === 'splashing') {
    const nextSplash = state.splashProgress + dt * 2.5;
    if (nextSplash >= 1.0) {
      // Reset droplet to top nozzle
      return createInitialDropletState(config);
    }
    return {
      ...state,
      splashProgress: nextSplash,
    };
  }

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
  const crossSection = currentWidth; // Frontal projection facing airflow

  // =========================================================================
  // 1. TRANSLATIONAL AERODYNAMICS & ACCELERATION
  // =========================================================================
  // Upward drag force: F_drag = 0.5 * rho * Cd * A * v^2
  const fGravity = mass * gravity;
  const effectiveCd = dragCoefficient * (currentWidth / (2 * radius)); // Flatter shape increases Cd!
  const fDrag = 0.5 * airDensity * effectiveCd * crossSection * state.vy * Math.abs(state.vy) * 0.001;

  const fNet = fGravity - fDrag;
  const ay = fNet / mass;

  // Terminal velocity: v_term = sqrt(2 * m * g / (rho * Cd * A))
  const denom = airDensity * effectiveCd * crossSection * 0.001;
  const terminalVelocity = denom > 0 ? Math.sqrt((2 * fGravity) / denom) : 9999;

  // Integrate center of mass position
  let newVy = state.vy + ay * dt;
  let newY = state.y + newVy * dt;

  // Fluid dynamics metrics
  const weberNumber = (airDensity * newVy * newVy * (2 * radius * 0.01)) / Math.max(surfaceTension * 0.01, 0.1);
  const reynoldsNumber = (airDensity * Math.abs(newVy) * (2 * radius * 0.01)) / 0.018;

  // Check ground impact (splash)
  const impactY = canvasHeight - 40;
  if (newY + maxY >= impactY) {
    newY = impactY - maxY;
    return {
      ...state,
      y: newY,
      vy: 0,
      ay: 0,
      lifecycle: 'splashing',
      splashProgress: 0,
    };
  }

  // =========================================================================
  // 2. SOFT-BODY PERIMETER DEFORMATION (ARGONAUT'S METHOD)
  // =========================================================================
  const nextVertices = state.vertices.map(v => ({ ...v }));
  const n = nextVertices.length;
  const restArea = state.restArea;

  // A. Apply dynamic stagnation pressure from oncoming airflow
  // Bottom vertices (y > 0) face oncoming airflow and are pushed upward!
  const dynamicPressureScale = 0.5 * airDensity * newVy * Math.abs(newVy) * 0.00035;

  for (let i = 0; i < n; i++) {
    const v = nextVertices[i];
    const prev = nextVertices[(i - 1 + n) % n];
    const next = nextVertices[(i + 1) % n];

    // Compute outward surface normal: n = (dy, -dx) / len
    const edgX = next.x - prev.x;
    const edgY = next.y - prev.y;
    const edgLen = Math.hypot(edgX, edgY) || 1;
    const nx = edgY / edgLen;
    const ny = -edgX / edgLen;

    // Upward drag pressure against downward facing vertices (ny > 0)
    if (ny > 0) {
      const normalDrag = dynamicPressureScale * (ny * ny);
      // Push bottom upward & slightly along normal
      v.vy -= normalDrag * dt * 60;
      v.vx -= normalDrag * nx * dt * 20;
    }

    // Surface tension: spring restoring force pulling toward circular equilibrium
    const angle = (i * Math.PI * 2) / n;
    // Equilibrium target: spherical radius modified by resting teardrop
    const targetX = Math.cos(angle) * radius;
    const targetY = Math.sin(angle) * radius;

    const springFx = (targetX - v.x) * (surfaceTension * 0.02);
    const springFy = (targetY - v.y) * (surfaceTension * 0.02);

    v.vx = (v.vx + springFx * dt) * viscosityDamping;
    v.vy = (v.vy + springFy * dt) * viscosityDamping;

    // Position integration
    v.x += v.vx * dt * 60;
    v.y += v.vy * dt * 60;
  }

  // B. Constraint Solver Iterations (Argonaut Video 1 & 2)
  const solverIterations = 4;
  for (let iter = 0; iter < solverIterations; iter++) {
    // 1. Distance constraints between adjacent vertices
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const v1 = nextVertices[i];
      const v2 = nextVertices[j];

      const dx = v2.x - v1.x;
      const dy = v2.y - v1.y;
      const dist = Math.hypot(dx, dy) || 1;
      const diff = (dist - v1.restDist) / dist;

      // Project vertices to satisfy distance
      v1.x += dx * diff * 0.5 * 0.7;
      v1.y += dy * diff * 0.5 * 0.7;
      v2.x -= dx * diff * 0.5 * 0.7;
      v2.y -= dy * diff * 0.5 * 0.7;
    }

    // 2. Area (Volume) Conservation (Argonaut Video 2, Shoelace formula)
    const currentArea = calculatePolygonArea(nextVertices);
    const areaDiff = restArea - currentArea; // If flattened, currentArea < restArea => areaDiff > 0

    if (Math.abs(areaDiff) > 1) {
      // Dilation pressure pushes all vertices along normal vectors
      const dilationFactor = (areaDiff / restArea) * 0.35;
      for (let i = 0; i < n; i++) {
        const v = nextVertices[i];
        const prev = nextVertices[(i - 1 + n) % n];
        const next = nextVertices[(i + 1) % n];

        const edgX = next.x - prev.x;
        const edgY = next.y - prev.y;
        const edgLen = Math.hypot(edgX, edgY) || 1;
        const nx = edgY / edgLen;
        const ny = -edgX / edgLen;

        // Push along normal (horizontal vertices push outward!)
        v.x += nx * dilationFactor * radius;
        v.y += ny * dilationFactor * radius;
      }
    }
  }

  // Aspect ratio (Width / Height)
  const aspectRatio = currentWidth / Math.max(currentHeight, 1);

  // Generate SVG Bezier Path
  const svgPath = verticesToClosedBezier(nextVertices, state.x, newY);
  const highlightPath = generateHighlightPath(currentWidth, currentHeight, state.x, newY);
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
    vertices: nextVertices,
    svgPath,
    highlightPath,
    causticPath,
  };
}

/**
 * Creates initial droplet at the top faucet/spigot
 */
export function createInitialDropletState(config: DropletPhysicsConfig, startX = 250, startY = 80): DropletState {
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
    ay: config.gravity,
    mass: Math.PI * config.radius * config.radius * 0.001,
    fGravity: Math.PI * config.radius * config.radius * 0.001 * config.gravity,
    fDrag: 0,
    fNet: Math.PI * config.radius * config.radius * 0.001 * config.gravity,
    terminalVelocity: 850,
    area: restArea,
    restArea,
    aspectRatio: width / height,
    weberNumber: 0,
    reynoldsNumber: 0,
    wobblePhase: 0,
    vertices,
    svgPath: verticesToClosedBezier(vertices, startX, startY),
    highlightPath: generateHighlightPath(width, height, startX, startY),
    causticPath: generateCausticPath(width, height, startX, startY),
    lifecycle: 'falling',
    splashProgress: 0,
  };
}
