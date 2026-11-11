// Mathematical helpers for procedural plant growth, Bezier curves, and leaf trajectories

export interface Point {
  x: number;
  y: number;
}

export interface BranchDefinition {
  id: string;
  leafIndex: number;
  start: Point;
  control1: Point;
  control2: Point;
  end: Point;
  tipAngle: number; // in radians
  maxGrowthProgress: number; // at what timeline point this branch fully matures
}

// Ease helpers
export function easeOutQuad(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function clamp(val: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, val));
}

// Cubic Bezier interpolation at parameter t
export function sampleCubicBezier(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const t2 = t * t;
  const t3 = t2 * t;

  return {
    x: mt3 * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t3 * p3.x,
    y: mt3 * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t3 * p3.y,
  };
}

// Generates procedural branching tree nodes tailored to the number of leaves
export function generateProceduralTree(
  leafCount: number,
  canvasWidth: number,
  canvasHeight: number
): {
  trunk: { start: Point; c1: Point; c2: Point; end: Point };
  branches: BranchDefinition[];
  roots: Array<{ start: Point; c1: Point; end: Point }>;
} {
  const centerX = canvasWidth / 2;
  const groundY = canvasHeight * 0.82;
  const trunkTopY = canvasHeight * 0.38;

  // Sinuous central trunk
  const trunk = {
    start: { x: centerX, y: groundY },
    c1: { x: centerX - 18, y: groundY - (groundY - trunkTopY) * 0.4 },
    c2: { x: centerX + 15, y: groundY - (groundY - trunkTopY) * 0.75 },
    end: { x: centerX, y: trunkTopY }
  };

  // Organic roots anchoring into soil
  const roots = [
    {
      start: { x: centerX, y: groundY },
      c1: { x: centerX - 25, y: groundY + 22 },
      end: { x: centerX - 45, y: groundY + 38 }
    },
    {
      start: { x: centerX, y: groundY },
      c1: { x: centerX + 10, y: groundY + 28 },
      end: { x: centerX + 30, y: groundY + 44 }
    },
    {
      start: { x: centerX, y: groundY },
      c1: { x: centerX + 35, y: groundY + 16 },
      end: { x: centerX + 55, y: groundY + 28 }
    }
  ];

  // Distribute branches along the trunk for each leaf
  const branches: BranchDefinition[] = [];

  for (let i = 0; i < leafCount; i++) {
    // Alternate sides: left (-1) or right (+1)
    const side = i % 2 === 0 ? 1 : -1;
    // Relative position along the trunk (0.2 to 0.95)
    const tBranch = 0.25 + (i / Math.max(leafCount - 1, 1)) * 0.65;
    const branchStart = sampleCubicBezier(trunk.start, trunk.c1, trunk.c2, trunk.end, tBranch);

    // Spread outward and upward
    const branchLength = 55 + (1 - tBranch) * 45;
    const baseAngle = side > 0 ? -Math.PI * 0.25 : -Math.PI * 0.75;
    const angleJitter = ((i % 3) - 1) * 0.15;
    const branchAngle = baseAngle + angleJitter;

    const endX = branchStart.x + Math.cos(branchAngle) * branchLength;
    const endY = branchStart.y + Math.sin(branchAngle) * branchLength;

    const c1 = {
      x: branchStart.x + Math.cos(branchAngle) * branchLength * 0.4 + side * 10,
      y: branchStart.y + Math.sin(branchAngle) * branchLength * 0.3
    };
    const c2 = {
      x: branchStart.x + Math.cos(branchAngle) * branchLength * 0.8,
      y: branchStart.y + Math.sin(branchAngle) * branchLength * 0.7 - 8
    };

    branches.push({
      id: `branch-${i}`,
      leafIndex: i,
      start: branchStart,
      control1: c1,
      control2: c2,
      end: { x: endX, y: endY },
      tipAngle: branchAngle,
      maxGrowthProgress: 0.3 + (tBranch * 0.3)
    });
  }

  return { trunk, branches, roots };
}

// Compute target angles and positions for the final radial pinwheel
export function getPinwheelLayout(
  leafCount: number,
  centerX: number,
  centerY: number,
  radius: number
): Array<{
  angleDeg: number;
  angleRad: number;
  centerPos: Point;
  tipPos: Point;
  basePos: Point;
  side: 'left' | 'right';
}> {
  // If count is 4, match the exact 4-quadrant layout from the user's reference image:
  // Top-Right: 45° | Bottom-Right: 315° (-45°) | Bottom-Left: 225° (-135°) | Top-Left: 135°
  if (leafCount === 4) {
    const quadrantAngles = [
      45,   // Innovation (Top-Right)
      315,  // Personalization (Bottom-Right)
      225,  // Prevention (Bottom-Left)
      135   // Empathy (Top-Left)
    ];

    return quadrantAngles.map(angleDeg => {
      const angleRad = (angleDeg * Math.PI) / 180;
      // In SVG coordinates (y goes down):
      // 0 deg = right (+X), 90 deg = down (+Y) or standard trigonometry
      // Let's use screen coordinate math:
      // dx = cos(angle), dy = -sin(angle) so 45° is up-right, 135° is up-left, etc.
      const dirX = Math.cos((angleDeg * Math.PI) / 180);
      const dirY = -Math.sin((angleDeg * Math.PI) / 180);

      // Distance from center to leaf center
      const centerPos = {
        x: centerX + dirX * radius,
        y: centerY + dirY * radius
      };
      const tipPos = {
        x: centerX + dirX * (radius + 68),
        y: centerY + dirY * (radius + 68)
      };
      const basePos = {
        x: centerX + dirX * (radius - 40),
        y: centerY + dirY * (radius - 40)
      };

      return {
        angleDeg,
        angleRad,
        centerPos,
        tipPos,
        basePos,
        side: dirX >= 0 ? 'right' : 'left'
      };
    });
  }

  // Dynamic distribution for any N leaves
  // Distribute symmetrically around 360°
  // Offset so top petal or quadrant starts pleasantly
  const startOffsetDeg = -90; // starts at top (12 o'clock)
  const step = 360 / leafCount;

  return Array.from({ length: leafCount }, (_, i) => {
    const angleDeg = (startOffsetDeg + i * step + 360) % 360;
    const angleRad = (angleDeg * Math.PI) / 180;

    const dirX = Math.cos(angleRad);
    const dirY = Math.sin(angleRad);

    const centerPos = {
      x: centerX + dirX * radius,
      y: centerY + dirY * radius
    };
    const tipPos = {
      x: centerX + dirX * (radius + 68),
      y: centerY + dirY * (radius + 68)
    };
    const basePos = {
      x: centerX + dirX * (radius - 40),
      y: centerY + dirY * (radius - 40)
    };

    return {
      angleDeg,
      angleRad,
      centerPos,
      tipPos,
      basePos,
      side: dirX >= 0 ? 'right' : 'left'
    };
  });
}

// Generate organic SVG path for a single leaf petal
// Petal oriented pointing along +Y in local coordinate space (tip at (0, -height), base at (0, 0))
export function createLeafPath(width = 64, height = 96, roundness = 0.85): string {
  const w = width;
  const h = height;
  const r = roundness;

  // Generates a smooth, curved organic teardrop leaf with a refined tip
  return [
    `M 0 0`,
    `C ${-w * 0.45} ${-h * 0.1}, ${-w * r} ${-h * 0.45}, ${-w * 0.45} ${-h * 0.82}`,
    `C ${-w * 0.22} ${-h * 0.94}, ${-w * 0.08} ${-h * 0.99}, 0 ${-h}`,
    `C ${w * 0.08} ${-h * 0.99}, ${w * 0.22} ${-h * 0.94}, ${w * 0.45} ${-h * 0.82}`,
    `C ${w * r} ${-h * 0.45}, ${w * 0.45} ${-h * 0.1}, 0 0`,
    `Z`
  ].join(' ');
}
