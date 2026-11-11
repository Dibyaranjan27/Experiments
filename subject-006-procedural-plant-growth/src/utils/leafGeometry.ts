// Exact asymmetrical quadrant leaf blade path and two-layer rosette geometry
// Directly matching the corporate healthcare reference design

export interface LeafPosition {
  id: string;
  angleDeg: number;       // 0 = Top-Right, 90 = Bottom-Right, 180 = Bottom-Left, 270 = Top-Left
  isBehind: boolean;      // Whether this leaf sits in the background layer
  centerOffset: { x: number; y: number };
  tipOffset: { x: number; y: number };
  rotationDeg: number;
  scale: number;
  side: 'left' | 'right';
  layerIndex: number;
}

/**
 * Creates the exact asymmetrical quadrant leaf blade SVG path matching Image 1.
 * Local coordinate system:
 * Center of the 4-leaf cross is at (0, 0).
 * This generates the TOP-RIGHT (Quadrant 1) blade.
 * Other blades are simply rotated by 90°, 180°, 270° around (0, 0).
 */
export function createQuadrantLeafPath(
  size = 110,
  crossGap = 10
): string {
  const g = crossGap / 2; // half gap from axis
  const s = size;

  // Key coordinates for the top-right leaf blade:
  // - Inner corner: (g, g) with small fillet
  // - Right-most curve reaches (g + s * 0.95, g + s * 0.25)
  // - Top pointed tip reaches (g + s * 0.55, g + s * 1.05) or sweeps up-right
  // - Outer boundary is smooth, elegant convex leaf shape

  const pInner = { x: g + 3, y: g + 3 };
  const pBottomRight = { x: g + s * 0.88, y: g };
  const pOuterBulge = { x: g + s * 0.98, y: g + s * 0.55 };
  const pTip = { x: g + s * 0.72, y: g + s * 1.06 };
  const pTopLeft = { x: g, y: g + s * 0.85 };

  return [
    `M ${pInner.x} ${g}`,
    // Bottom edge along horizontal cross
    `L ${pBottomRight.x - 8} ${g}`,
    `Q ${pBottomRight.x} ${g}, ${pBottomRight.x} ${g + 8}`,
    // Right outer curve swelling outwards
    `C ${pOuterBulge.x + 8} ${g + s * 0.25}, ${pOuterBulge.x + 4} ${g + s * 0.72}, ${pTip.x} ${pTip.y}`,
    // Inner back curve sweeping down from pointed tip to top-left edge
    `C ${pTip.x - 22} ${pTip.y - 12}, ${g + 18} ${g + s * 0.95}, ${g} ${pTopLeft.y}`,
    // Left edge along vertical cross
    `L ${g} ${pInner.y + 2}`,
    // Inner fillet corner
    `Q ${g} ${g}, ${pInner.x} ${g}`,
    `Z`
  ].join(' ');
}

/**
 * Generates the Two-Layer Rosette layout for N leaves:
 * - 4 primary leaves stay in the FRONT quadrant layer (rotations 0°, 90°, 180°, 270°).
 * - Leaves 5+ are placed in the BEHIND layer at 45° diagonal offsets, peeking out from behind.
 */
export function getTwoLayerRosetteLayout(
  leafCount: number,
  centerX: number,
  centerY: number,
  size = 110,
  _crossGap = 12
): LeafPosition[] {
  const positions: LeafPosition[] = [];

  // Front Layer: 4 primary leaves
  // Reference layout:
  // index 0: Top-Right (Innovation) -> rotation 0°
  // index 1: Bottom-Right (Personalization) -> rotation 90°
  // index 2: Bottom-Left (Prevention) -> rotation 180°
  // index 3: Top-Left (Empathy) -> rotation 270°

  if (leafCount <= 4) {
    const frontRotations = [0, 90, 180, 270];
    const sides: Array<'left' | 'right'> = ['right', 'right', 'left', 'left'];

    for (let i = 0; i < leafCount; i++) {
      const rot = frontRotations[i];
      // Angle in standard Cartesian degrees
      const angleDeg = (rot === 0 ? 45 : rot === 90 ? 315 : rot === 180 ? 225 : 135);

      positions.push({
        id: `leaf-${i}`,
        angleDeg,
        isBehind: false,
        centerOffset: { x: centerX, y: centerY },
        tipOffset: {
          x: centerX + Math.cos((angleDeg * Math.PI) / 180) * (size * 0.9),
          y: centerY - Math.sin((angleDeg * Math.PI) / 180) * (size * 0.9)
        },
        rotationDeg: rot,
        scale: 1.0,
        side: sides[i],
        layerIndex: 20 + i
      });
    }
    return positions;
  }

  // If leafCount > 4:
  // Front 4 stay at 0°, 90°, 180°, 270°
  // Remaining leaves (index 4..N-1) sit BEHIND at 45°, 135°, 225°, 315°
  const frontRotations = [0, 90, 180, 270];
  const frontSides: Array<'left' | 'right'> = ['right', 'right', 'left', 'left'];

  // Add front 4
  for (let i = 0; i < 4; i++) {
    const rot = frontRotations[i];
    const angleDeg = (rot === 0 ? 45 : rot === 90 ? 315 : rot === 180 ? 225 : 135);

    positions.push({
      id: `leaf-${i}`,
      angleDeg,
      isBehind: false,
      centerOffset: { x: centerX, y: centerY },
      tipOffset: {
        x: centerX + Math.cos((angleDeg * Math.PI) / 180) * (size * 0.9),
        y: centerY - Math.sin((angleDeg * Math.PI) / 180) * (size * 0.9)
      },
      rotationDeg: rot,
      scale: 1.0,
      side: frontSides[i],
      layerIndex: 30 + i
    });
  }

  // Behind leaves (offset by 45 degrees, slightly scaled down to peek out from behind)
  const behindRotations = [45, 135, 225, 315];
  const behindSides: Array<'left' | 'right'> = ['right', 'left', 'left', 'right'];

  for (let i = 4; i < leafCount; i++) {
    const behindIdx = (i - 4) % 4;
    const rot = behindRotations[behindIdx];
    const angleDeg = (rot + 45) % 360;

    positions.push({
      id: `leaf-${i}`,
      angleDeg,
      isBehind: true,
      centerOffset: { x: centerX, y: centerY },
      tipOffset: {
        x: centerX + Math.cos((angleDeg * Math.PI) / 180) * (size * 0.85),
        y: centerY - Math.sin((angleDeg * Math.PI) / 180) * (size * 0.85)
      },
      rotationDeg: rot,
      scale: 0.90, // Slightly smaller scale so it peeks naturally from behind
      side: behindSides[behindIdx],
      layerIndex: 10 + (i - 4) // Behind front layer
    });
  }

  return positions;
}
