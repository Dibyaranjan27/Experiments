// ============================================================================
// Subject 007: Aerodynamic Water Droplet Physics & Fluid Simulation Engine
// Incorporating:
// 1. Natural Drip Lifecycle:
//    - Stage 1: Forming (sessile meniscus bead swelling at nozzle)
//    - Stage 2: Stretching (unified Rayleigh-Plateau capillary necking)
//    - Stage 3: Snap Pinch-off (satellite micro-droplet + elastic nozzle recoil)
//    - Stage 4: Free Fall (Rayleigh l=2,3 oscillation + aerodynamic oblate flattening)
//    - Stage 5: Fluid Impact (squash entry, 1D pool wave, crown splash, Worthington jet)
// 2. Real atmospheric aerodynamics (F_drag = 0.5 * rho * Cd * A * v^2)
// 3. Knot-free Catmull-Rom perimeter geometry with Shoelace area preservation
// ============================================================================

export interface Vector2D {
  x: number;
  y: number;
}

export interface DropletPhysicsConfig {
  radius: number;           // Base scale R0 in pixels (default 46)
  gravity: number;          // Gravitational acceleration g in px/s² (default 980)
  airDensity: number;       // Air density factor (default 1.0)
  dragCoefficient: number;  // Base drag coefficient Cd (default 0.47)
  surfaceTension: number;   // Surface tension stiffness sigma (default 240)
  viscosityDamping: number; // Fluid internal damping (default 0.94)
  vertexCount: number;      // Number of perimeter soft-body vertices (default 32)
  showMeshOverlay: boolean; // Render soft-body vertices & distance springs
  showForceVectors: boolean;// Render Fg, Fdrag, V, a vector arrows
}

export interface Vertex {
  x: number;
  y: number;
  originX: number;
  originY: number;
}

export interface SatelliteDroplet {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  radius: number;
  wobbleTime: number;
}

export interface SplashParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface PoolWaveState {
  heights: number[];
  velocities: number[];
  impactX: number;
  impactStrength: number;
  jetProgress: number; // 0..1 for Worthington jet & crown splash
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
  aspectRatio: number;    // Width / Height
  weberNumber: number;    // Aerodynamic inertial vs surface tension ratio
  reynoldsNumber: number; // Turbulence metric
  wobbleTime: number;     // Time since pinch-off for Rayleigh oscillation

  // Soft body mesh
  vertices: Vertex[];

  // Legacy/compatibility SVG path strings (kept populated for inspection)
  svgPath: string;
  neckPath: string;
  highlightPath: string;
  apexHighlightPath: string;
  causticPath: string;

  // State lifecycle
  lifecycle: DropletLifecycle;
  phaseProgress: number;  // 0 to 1
  nozzleRecoil: number;   // 0 to 1 damped spring recoil at nozzle
  nozzleRecoilVel: number;

  // Secondary fluid effects
  satellite: SatelliteDroplet;
  splashParticles: SplashParticle[];
  poolWave: PoolWaveState;
  entrySquash: number;    // 0..1 squash factor during impact entry
}

export const DEFAULT_CONFIG: DropletPhysicsConfig = {
  radius: 46,
  gravity: 980,
  airDensity: 1.0,
  dragCoefficient: 0.47,
  surfaceTension: 240,
  viscosityDamping: 0.94,
  vertexCount: 32,
  showMeshOverlay: false,
  showForceVectors: false,
};

export const NOZZLE_Y = 68;
export const NOZZLE_RIM_RADIUS = 11.5;
const POOL_NODE_COUNT = 64;

function createInitialPoolWave(impactX = 250): PoolWaveState {
  return {
    heights: new Array(POOL_NODE_COUNT).fill(0),
    velocities: new Array(POOL_NODE_COUNT).fill(0),
    impactX,
    impactStrength: 0,
    jetProgress: 0,
  };
}

/**
 * Computes Shoelace enclosed area of a polygon
 */
function computeShoelaceArea(vertices: Vertex[]): number {
  let area = 0;
  const n = vertices.length;
  for (let i = 0; i < n; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % n];
    area += a.x * b.y - b.x * a.y;
  }
  return Math.abs(area) * 0.5;
}

/**
 * Generates a unified, knot-free closed contour for the pendant droplet
 * attached to the nozzle during 'forming' and 'stretching'.
 * Eliminates any separate neck seam by sampling a single continuous perimeter.
 */
export function generatePendantVertices(
  cx: number,
  yNozzle: number,
  R0: number,
  lifecycle: 'forming' | 'stretching',
  progress: number,
  vertexCount = 32
): { vertices: Vertex[]; bulbY: number; waistY: number } {
  const vertices: Vertex[] = [];
  const halfN = Math.floor(vertexCount / 2);

  if (lifecycle === 'forming') {
    const swell = 0.25 + 0.75 * Math.sin((progress * Math.PI) / 2);
    const rBulb = R0 * swell;
    const bulbY = yNozzle + rBulb * (0.35 + 0.48 * progress);
    const yBottom = bulbY + rBulb;
    const rimX = Math.max(NOZZLE_RIM_RADIUS, rBulb * 0.35);

    // Sample right side from top rim (t=0) down to bottom pole (t=1), then left side back up
    const rightPoints: Vector2D[] = [];
    for (let i = 0; i <= halfN; i++) {
      const t = i / halfN; // 0 = nozzle rim, 1 = bottom pole
      const angle = t * Math.PI * 0.5; // 0 -> PI/2
      // Smoothly blend from rimX at top to circular bulb profile
      const y = yNozzle + (yBottom - yNozzle) * Math.pow(Math.sin(angle), 1.15);
      const circleX = rBulb * Math.sin(t * Math.PI);
      const rimBlend = Math.pow(1 - t, 2.2);
      const x = rimX * rimBlend + circleX * (1 - rimBlend * 0.45);
      rightPoints.push({ x, y });
    }

    // Assemble closed loop: top-center/right -> bottom -> left -> top
    for (let i = 0; i < halfN; i++) {
      const pt = rightPoints[i];
      vertices.push({
        x: cx + pt.x,
        y: pt.y,
        originX: pt.x,
        originY: pt.y - bulbY,
      });
    }
    for (let i = halfN; i > 0; i--) {
      const pt = rightPoints[i];
      vertices.push({
        x: cx - pt.x,
        y: pt.y,
        originX: -pt.x,
        originY: pt.y - bulbY,
      });
    }

    return { vertices, bulbY, waistY: yNozzle };
  }

  // STRETCHING: Unified Rayleigh-Plateau capillary necking
  const easeStretch = Math.pow(progress, 1.65);
  const sagDist = 72 * easeStretch;
  const bulbY = yNozzle + R0 * 0.85 + sagDist;
  const bulbRx = R0 * (1 - 0.14 * easeStretch);
  const bulbRy = R0 * (1 + 0.18 * easeStretch);
  const yBottom = bulbY + bulbRy;

  // Waist sits ~38% down from nozzle to bulb center and thins toward pinch-off
  const waistT = 0.28 + 0.08 * easeStretch;
  const waistHalfWidth = Math.max(NOZZLE_RIM_RADIUS * (1 - progress * 0.88), 1.3);
  const waistY = yNozzle + (yBottom - yNozzle) * waistT;

  const rightPoints: Vector2D[] = [];
  for (let i = 0; i <= halfN; i++) {
    const t = i / halfN; // 0 = nozzle rim, 1 = bottom pole
    let x = 0;
    let y = 0;

    if (t <= waistT) {
      // Upper capillary cone from nozzle rim to pinching waist
      const u = t / waistT;
      const smoothU = u * u * (3 - 2 * u);
      y = yNozzle + (waistY - yNozzle) * u;
      x = NOZZLE_RIM_RADIUS * (1 - smoothU) + waistHalfWidth * smoothU;
    } else {
      // Lower bulb from pinching waist around the spherical bottom to the bottom pole
      const u = (t - waistT) / (1 - waistT); // 0 at waist, 1 at bottom pole
      const theta = -Math.PI * 0.5 + u * Math.PI; // -PI/2 (top of bulb) to +PI/2 (bottom of bulb)
      y = waistY + (yBottom - waistY) * ((1 + Math.sin(theta)) * 0.5);
      const bulbWidth = bulbRx * Math.cos(theta);
      // Smoothly blend waist width into bulb width near u=0
      const neckBlend = Math.exp(-u * 6.5);
      x = waistHalfWidth * neckBlend + Math.max(bulbWidth, 0) * (1 - neckBlend * 0.6);
    }

    rightPoints.push({ x, y });
  }

  for (let i = 0; i < halfN; i++) {
    const pt = rightPoints[i];
    vertices.push({
      x: cx + pt.x,
      y: pt.y,
      originX: pt.x,
      originY: pt.y - bulbY,
    });
  }
  for (let i = halfN; i > 0; i--) {
    const pt = rightPoints[i];
    vertices.push({
      x: cx - pt.x,
      y: pt.y,
      originX: -pt.x,
      originY: pt.y - bulbY,
    });
  }

  return { vertices, bulbY, waistY };
}

/**
 * Generates knot-free perimeter vertices during free fall:
 * - Surface-tension circular equilibrium
 * - Damped Rayleigh quadrupole (l=2) & octupole (l=3) oscillations after snap-off
 * - Aerodynamic stagnation pressure bottom flattening ("hamburger bun" oblate spheroid)
 */
export function generateDropletVertices(
  cx: number,
  cy: number,
  R0: number,
  velocity: number,
  wobbleTime: number,
  airDensity: number,
  surfaceTension = 240,
  viscosityDamping = 0.94,
  scaleX = 1.0,
  scaleY = 1.0,
  vertexCount = 32
): Vertex[] {
  const vertices: Vertex[] = [];

  // Dynamic pressure flattening factor (0 to 0.34)
  // Scales with Weber-like ratio (airDensity * v^2 / surfaceTension)
  const tensionFactor = 240 / Math.max(surfaceTension, 40);
  const rawFlatten = Math.pow(velocity / 780, 2) * 0.28 * airDensity * tensionFactor;
  const dragFlatten = Math.min(rawFlatten, 0.34);

  // Rayleigh l=2 quadrupole frequency scales with sqrt(surfaceTension)
  const omega2 = 15.5 * Math.sqrt(Math.max(surfaceTension, 40) / 240);
  const omega3 = omega2 * 1.85;
  const dampRate = 2.6 + (1 - viscosityDamping) * 18;

  // Starts prolate (cos(0) = +1 -> stretches vertically along y via -cos(2*theta))
  const wobble2 = Math.cos(wobbleTime * omega2) * Math.exp(-wobbleTime * dampRate) * 0.22;
  // Subtle octupole asymmetry from top neck snap
  const wobble3 = Math.sin(wobbleTime * omega3) * Math.exp(-wobbleTime * dampRate * 1.35) * 0.055;

  // Volume-preserving lateral bulge as bottom flattens
  const sideBulge = dragFlatten * 0.56;

  for (let i = 0; i < vertexCount; i++) {
    const theta = (i * 2 * Math.PI) / vertexCount;
    let r = R0;

    // Rayleigh l=2 & l=3 fluid modes
    r *= 1 + wobble2 * -Math.cos(2 * theta) + wobble3 * Math.sin(3 * theta);

    // Aerodynamic drag flattening on bottom hemisphere (sin(theta) > 0)
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    if (sinT > 0) {
      r *= 1 - dragFlatten * Math.pow(sinT, 1.35);
    } else {
      // Top hemisphere rounds slightly and lateral sides bulge
      r *= 1 + sideBulge * Math.pow(cosT, 2) - dragFlatten * 0.08 * Math.pow(-sinT, 2);
    }

    const ox = r * Math.cos(theta) * scaleX;
    const oy = r * Math.sin(theta) * scaleY;

    vertices.push({
      x: cx + ox,
      y: cy + oy,
      originX: ox,
      originY: oy,
    });
  }

  return vertices;
}

/**
 * Converts perimeter vertices to a smooth closed cubic Bezier SVG path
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

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }

  return d + ' Z';
}

function computeBounds(vertices: Vertex[]) {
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
 * Steps 1D shallow-water spring-chain pool surface & parabolic splash particles
 */
function stepPoolAndParticles(
  poolWave: PoolWaveState,
  particles: SplashParticle[],
  dt: number,
  gravity: number,
  canvasWidth = 500,
  impactY = 655
): { poolWave: PoolWaveState; splashParticles: SplashParticle[] } {
  const n = poolWave.heights.length;
  const nextHeights = [...poolWave.heights];
  const nextVelocities = [...poolWave.velocities];

  // Spring-coupled wave propagation (stiffness + neighbor spread + damping)
  const tension = 0.032;
  const damping = 0.028;
  const spread = 0.24;

  // Sub-step wave stability
  const subSteps = 2;
  for (let s = 0; s < subSteps; s++) {
    for (let i = 0; i < n; i++) {
      const accel = -tension * nextHeights[i] - damping * nextVelocities[i];
      nextVelocities[i] += accel * (dt * 60 / subSteps);
      nextHeights[i] += nextVelocities[i] * (dt * 60 / subSteps);
    }

    const leftDeltas = new Array(n).fill(0);
    const rightDeltas = new Array(n).fill(0);
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < n; i++) {
        if (i > 0) {
          leftDeltas[i] = spread * (nextHeights[i] - nextHeights[i - 1]);
          nextVelocities[i - 1] += leftDeltas[i];
        }
        if (i < n - 1) {
          rightDeltas[i] = spread * (nextHeights[i] - nextHeights[i + 1]);
          nextVelocities[i + 1] += rightDeltas[i];
        }
      }
      for (let i = 0; i < n; i++) {
        if (i > 0) nextHeights[i - 1] += leftDeltas[i];
        if (i < n - 1) nextHeights[i + 1] += rightDeltas[i];
      }
    }
    // Pin edges cleanly
    nextHeights[0] *= 0.5;
    nextHeights[n - 1] *= 0.5;
  }

  // Update parabolic splash particles under gravity
  const nextParticles: SplashParticle[] = [];
  for (const p of particles) {
    const life = p.life + dt;
    if (life >= p.maxLife) continue;
    const vy = p.vy + gravity * 0.92 * dt;
    const vx = p.vx * (1 - 0.6 * dt);
    const x = p.x + vx * dt;
    const y = p.y + vy * dt;

    // Re-enter pool
    if (y > impactY + 4 && vy > 0) continue;
    if (x < 25 || x > canvasWidth - 25) continue;

    nextParticles.push({
      ...p,
      x,
      y,
      vx,
      vy,
      life,
      alpha: Math.max(1 - Math.pow(life / p.maxLife, 1.6), 0),
    });
  }

  return {
    poolWave: {
      ...poolWave,
      heights: nextHeights,
      velocities: nextVelocities,
    },
    splashParticles: nextParticles,
  };
}

/**
 * Spawns parabolic crown splash droplets and excites the 1D pool wave
 */
function triggerPoolImpact(
  poolWave: PoolWaveState,
  impactX: number,
  impactVy: number,
  radius: number,
  impactY: number
): { poolWave: PoolWaveState; splashParticles: SplashParticle[] } {
  const n = poolWave.heights.length;
  const nextHeights = [...poolWave.heights];
  const nextVelocities = [...poolWave.velocities];

  // Pool spans x = 25 .. 475 (width 450)
  const poolLeft = 25;
  const poolWidth = 450;
  const energy = Math.min(Math.max(impactVy / 650, 0.35), 1.6) * (radius / 46);

  // Gaussian crater impulse on pool surface
  for (let i = 0; i < n; i++) {
    const nodeX = poolLeft + (i / (n - 1)) * poolWidth;
    const dist = (nodeX - impactX) / (radius * 0.95);
    const gaussian = Math.exp(-dist * dist);
    nextVelocities[i] += 11.5 * energy * gaussian;
  }

  // Spawn 20 parabolic splash micro-droplets
  const particles: SplashParticle[] = [];
  const count = 20;
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const spreadFrac = (Math.floor(i / 2) + 0.5) / (count / 2);
    // Angle between 25 deg and 82 deg from horizontal
    const angle = (0.14 + spreadFrac * 0.34) * Math.PI;
    const speed = (170 + spreadFrac * 240) * Math.sqrt(energy);
    const vx = side * Math.cos(angle) * speed * (0.85 + (i % 3) * 0.12);
    const vy = -Math.sin(angle) * speed * (0.9 + (i % 4) * 0.08);
    particles.push({
      x: impactX + side * (radius * 0.25 * spreadFrac),
      y: impactY - 2,
      vx,
      vy,
      radius: 2.0 + ((i * 7) % 5) * 0.65,
      alpha: 1,
      life: 0,
      maxLife: 0.45 + (i % 4) * 0.11,
    });
  }

  return {
    poolWave: {
      heights: nextHeights,
      velocities: nextVelocities,
      impactX,
      impactStrength: energy,
      jetProgress: 0,
    },
    splashParticles: particles,
  };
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
    viscosityDamping,
    vertexCount,
  } = config;

  const mass = Math.PI * radius * radius * 0.001;
  const impactY = canvasHeight - 45;

  // Damped spring oscillator for elastic nozzle meniscus recoil
  let nozzleRecoil = state.nozzleRecoil;
  let nozzleRecoilVel = state.nozzleRecoilVel;
  if (Math.abs(nozzleRecoil) > 0.001 || Math.abs(nozzleRecoilVel) > 0.001) {
    const springK = 220;
    const dampC = 11;
    const accel = -springK * nozzleRecoil - dampC * nozzleRecoilVel;
    nozzleRecoilVel += accel * dt;
    nozzleRecoil += nozzleRecoilVel * dt;
  } else {
    nozzleRecoil = 0;
    nozzleRecoilVel = 0;
  }

  // Always step pool surface waves & splash particles
  const { poolWave: steppedPool, splashParticles: steppedParticles } = stepPoolAndParticles(
    state.poolWave,
    state.splashParticles,
    dt,
    gravity,
    500,
    impactY
  );

  // Step trailing satellite micro-droplet if active
  let satellite = state.satellite;
  if (satellite.active) {
    const satVy = satellite.vy + gravity * dt;
    const satY = satellite.y + satVy * dt;
    if (satY >= impactY) {
      satellite = { ...satellite, active: false };
    } else {
      satellite = {
        ...satellite,
        y: satY,
        vy: satVy,
        wobbleTime: satellite.wobbleTime + dt,
      };
    }
  }

  // =========================================================================
  // LIFECYCLE PHASE 1: FORMING (Sessile meniscus swells at nozzle)
  // =========================================================================
  if (state.lifecycle === 'forming') {
    const nextProgress = state.phaseProgress + dt * 1.25;
    if (nextProgress >= 1.0) {
      return {
        ...state,
        lifecycle: 'stretching',
        phaseProgress: 0,
        nozzleRecoil,
        nozzleRecoilVel,
        poolWave: steppedPool,
        splashParticles: steppedParticles,
        satellite,
      };
    }

    const { vertices, bulbY } = generatePendantVertices(
      state.x,
      NOZZLE_Y,
      radius,
      'forming',
      nextProgress,
      vertexCount
    );
    const { minX, maxX, minY, maxY } = computeBounds(vertices);
    const area = computeShoelaceArea(vertices);

    return {
      ...state,
      y: bulbY,
      vx: 0,
      vy: 0,
      ay: 0,
      fDrag: 0,
      fNet: 0,
      area,
      aspectRatio: (maxX - minX) / Math.max(maxY - minY, 1),
      phaseProgress: nextProgress,
      nozzleRecoil,
      nozzleRecoilVel,
      vertices,
      svgPath: verticesToClosedBezier(vertices),
      neckPath: '',
      poolWave: steppedPool,
      splashParticles: steppedParticles,
      satellite,
    };
  }

  // =========================================================================
  // LIFECYCLE PHASE 2: STRETCHING (Unified Rayleigh-Plateau necking)
  // =========================================================================
  if (state.lifecycle === 'stretching') {
    const nextProgress = state.phaseProgress + dt * 1.65;
    if (nextProgress >= 1.0) {
      const { bulbY, waistY } = generatePendantVertices(
        state.x,
        NOZZLE_Y,
        radius,
        'stretching',
        1.0,
        vertexCount
      );

      // SNAP! Detach main droplet + spawn satellite micro-droplet + recoil nozzle
      const vertices = generateDropletVertices(
        state.x,
        bulbY,
        radius,
        75,
        0,
        airDensity,
        surfaceTension,
        viscosityDamping,
        1.0,
        1.0,
        vertexCount
      );

      return {
        ...state,
        y: bulbY,
        vy: 75,
        ay: gravity,
        lifecycle: 'falling',
        phaseProgress: 0,
        wobbleTime: 0,
        nozzleRecoil: 1.0,
        nozzleRecoilVel: -6.5,
        neckPath: '',
        vertices,
        svgPath: verticesToClosedBezier(vertices),
        satellite: {
          active: true,
          x: state.x,
          y: waistY + 6,
          vy: 28,
          radius: Math.max(radius * 0.11, 3.8),
          wobbleTime: 0,
        },
        poolWave: steppedPool,
        splashParticles: steppedParticles,
      };
    }

    const easeStretch = Math.pow(nextProgress, 1.65);
    const { vertices, bulbY } = generatePendantVertices(
      state.x,
      NOZZLE_Y,
      radius,
      'stretching',
      nextProgress,
      vertexCount
    );
    const { minX, maxX, minY, maxY } = computeBounds(vertices);
    const area = computeShoelaceArea(vertices);

    return {
      ...state,
      y: bulbY,
      vx: 0,
      vy: easeStretch * 58,
      ay: gravity * easeStretch,
      fDrag: 0,
      fNet: mass * gravity * easeStretch,
      area,
      aspectRatio: (maxX - minX) / Math.max(maxY - minY, 1),
      phaseProgress: nextProgress,
      nozzleRecoil,
      nozzleRecoilVel,
      vertices,
      svgPath: verticesToClosedBezier(vertices),
      neckPath: '',
      poolWave: steppedPool,
      splashParticles: steppedParticles,
      satellite,
    };
  }

  // =========================================================================
  // LIFECYCLE PHASE 4: SPLASHING (Squash entry + Crown + Worthington Jet)
  // =========================================================================
  if (state.lifecycle === 'splashing') {
    const nextSplash = state.phaseProgress + dt * 1.45;
    if (nextSplash >= 1.0) {
      return {
        ...state,
        lifecycle: 'pause',
        phaseProgress: 0,
        entrySquash: 0,
        nozzleRecoil,
        nozzleRecoilVel,
        poolWave: { ...steppedPool, jetProgress: 1 },
        splashParticles: steppedParticles,
        satellite,
      };
    }

    // For first 22% of splash, squash the droplet smoothly into the water surface
    let entrySquash = 0;
    let vertices = state.vertices;
    if (nextSplash < 0.22) {
      entrySquash = nextSplash / 0.22;
      const sx = 1 + entrySquash * 0.55;
      const sy = Math.max(1 - entrySquash * 0.65, 0.25);
      const entryY = impactY - radius * 0.45 * (1 - entrySquash * 1.4);
      vertices = generateDropletVertices(
        state.x,
        entryY,
        radius,
        0,
        state.wobbleTime,
        airDensity,
        surfaceTension,
        viscosityDamping,
        sx,
        sy,
        vertexCount
      );
    }

    return {
      ...state,
      phaseProgress: nextSplash,
      entrySquash,
      vertices,
      nozzleRecoil,
      nozzleRecoilVel,
      poolWave: { ...steppedPool, jetProgress: nextSplash },
      splashParticles: steppedParticles,
      satellite,
    };
  }

  // =========================================================================
  // LIFECYCLE PHASE 5: PAUSE (Pool settles before next drip)
  // =========================================================================
  if (state.lifecycle === 'pause') {
    const nextPause = state.phaseProgress + dt * 1.45;
    if (nextPause >= 1.0) {
      const initial = createInitialDropletState(config, state.x, NOZZLE_Y + 12);
      return {
        ...initial,
        lifecycle: 'forming',
        phaseProgress: 0,
        nozzleRecoil,
        nozzleRecoilVel,
        poolWave: steppedPool,
        splashParticles: steppedParticles,
      };
    }
    return {
      ...state,
      phaseProgress: nextPause,
      nozzleRecoil,
      nozzleRecoilVel,
      poolWave: steppedPool,
      splashParticles: steppedParticles,
      satellite,
    };
  }

  // =========================================================================
  // LIFECYCLE PHASE 3: FALLING (Rayleigh Wobble + Aerodynamic Drag)
  // =========================================================================
  const currentWobbleTime = state.wobbleTime + dt;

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

  const vertices = generateDropletVertices(
    state.x,
    newY,
    radius,
    newVy,
    currentWobbleTime,
    airDensity,
    surfaceTension,
    viscosityDamping,
    1.0,
    1.0,
    vertexCount
  );

  const { minX, maxX, minY, maxY } = computeBounds(vertices);

  // Ground pool impact
  if (maxY >= impactY) {
    newY = impactY - (maxY - newY);
    const impactResult = triggerPoolImpact(steppedPool, state.x, newVy, radius, impactY);
    return {
      ...state,
      y: newY,
      vy: 0,
      ay: 0,
      lifecycle: 'splashing',
      phaseProgress: 0,
      entrySquash: 0,
      vertices,
      nozzleRecoil,
      nozzleRecoilVel,
      poolWave: impactResult.poolWave,
      splashParticles: [...steppedParticles, ...impactResult.splashParticles],
      satellite,
    };
  }

  const renderedWidth = maxX - minX;
  const renderedHeight = maxY - minY;
  const aspectRatio = renderedWidth / Math.max(renderedHeight, 1);
  const area = computeShoelaceArea(vertices);

  return {
    ...state,
    y: newY,
    vy: newVy,
    ay,
    fGravity,
    fDrag,
    fNet,
    terminalVelocity,
    area,
    aspectRatio,
    weberNumber,
    reynoldsNumber,
    wobbleTime: currentWobbleTime,
    vertices,
    svgPath: verticesToClosedBezier(vertices),
    neckPath: '',
    nozzleRecoil,
    nozzleRecoilVel,
    poolWave: steppedPool,
    splashParticles: steppedParticles,
    satellite,
  };
}

/**
 * Creates initial droplet at the top spigot nozzle in forming state
 */
export function createInitialDropletState(
  config: DropletPhysicsConfig,
  startX = 250,
  startY = NOZZLE_Y + 12
): DropletState {
  const { vertices, bulbY } = generatePendantVertices(
    startX,
    NOZZLE_Y,
    config.radius,
    'forming',
    0.05,
    config.vertexCount
  );
  const { minX, maxX, minY, maxY } = computeBounds(vertices);
  const width = maxX - minX;
  const height = maxY - minY;

  return {
    x: startX,
    y: bulbY || startY,
    vx: 0,
    vy: 0,
    ax: 0,
    ay: 0,
    mass: Math.PI * config.radius * config.radius * 0.001,
    fGravity: Math.PI * config.radius * config.radius * 0.001 * config.gravity,
    fDrag: 0,
    fNet: 0,
    terminalVelocity: 820,
    area: computeShoelaceArea(vertices),
    restArea: Math.PI * config.radius * config.radius,
    aspectRatio: width / Math.max(height, 1),
    weberNumber: 0,
    reynoldsNumber: 0,
    wobbleTime: 0,
    vertices,
    svgPath: verticesToClosedBezier(vertices),
    neckPath: '',
    highlightPath: '',
    apexHighlightPath: '',
    causticPath: '',
    lifecycle: 'forming',
    phaseProgress: 0,
    nozzleRecoil: 0,
    nozzleRecoilVel: 0,
    satellite: { active: false, x: startX, y: NOZZLE_Y, vy: 0, radius: 4, wobbleTime: 0 },
    splashParticles: [],
    poolWave: createInitialPoolWave(startX),
    entrySquash: 0,
  };
}
