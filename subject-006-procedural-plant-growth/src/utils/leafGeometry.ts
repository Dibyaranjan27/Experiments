// Pixel-perfect leaf paths and geometry extracted directly from the reference image

export interface LeafPosition {
  id: string;
  isBehind: boolean;
  color: string;
  rotationDeg: number;
  scale: number;
  side: 'left' | 'right';
  layerIndex: number;
  pathD: string;
  tipOffset: { x: number; y: number };
}

// Exact cross gap matching reference image (14px total gap => half gap = 7px)
export const HALF_GAP = 7;

/**
 * Exact Large Leaf Path (Top-Right quadrant, Innovation):
 * Width: ~78px, Height: ~88px
 */
export const LARGE_LEAF_PATH = `M ${HALF_GAP} ${-HALF_GAP} L ${HALF_GAP} -52 C ${HALF_GAP} -82, 42 -95, 77 -95 C 85 -57, 79 -27, 47 ${-HALF_GAP} L ${HALF_GAP} ${-HALF_GAP} Z`;

/**
 * Exact Small Leaf Path (Top-Left quadrant, Empathy):
 * Width: ~58px, Height: ~54px
 */
export const SMALL_LEAF_PATH = `M ${-HALF_GAP} ${-HALF_GAP} L -39 ${-HALF_GAP} C -59 -13, -75 -35, -75 -63 C -55 -69, -29 -65, ${-HALF_GAP} -45 L ${-HALF_GAP} ${-HALF_GAP} Z`;

/**
 * Bottom-Left Leaf Path (Prevention):
 * Exact 180° point reflection of Large Leaf
 */
export const BOTTOM_LEFT_LARGE_PATH = `M ${-HALF_GAP} ${HALF_GAP} L ${-HALF_GAP} 52 C ${-HALF_GAP} 82, -42 95, -77 95 C -85 57, -79 27, -47 ${HALF_GAP} L ${-HALF_GAP} ${HALF_GAP} Z`;

/**
 * Bottom-Right Leaf Path (Personalization):
 * Exact 180° point reflection of Small Leaf
 */
export const BOTTOM_RIGHT_SMALL_PATH = `M ${HALF_GAP} ${HALF_GAP} L 39 ${HALF_GAP} C 59 13, 75 35, 75 63 C 55 69, 29 65, ${HALF_GAP} 45 L ${HALF_GAP} ${HALF_GAP} Z`;

/**
 * Reference exact 4-leaf configuration
 */
export const REFERENCE_LEAVES = [
  {
    id: 'innovation',
    title: 'Innovation',
    pathD: LARGE_LEAF_PATH,
    color: '#8FB78D', // Soft Sage Green
    accentColor: '#a8d1a6',
    side: 'right' as const,
    tipOffset: { x: 77, y: -95 }
  },
  {
    id: 'personalization',
    title: 'Personalization',
    pathD: BOTTOM_RIGHT_SMALL_PATH,
    color: '#8CCD8B', // Bright Mint Green
    accentColor: '#a9e8a8',
    side: 'right' as const,
    tipOffset: { x: 75, y: 63 }
  },
  {
    id: 'prevention',
    title: 'Prevention',
    pathD: BOTTOM_LEFT_LARGE_PATH,
    color: '#385846', // Deep Dark Emerald Green
    accentColor: '#4f7860',
    side: 'left' as const,
    tipOffset: { x: -77, y: 95 }
  },
  {
    id: 'empathy',
    title: 'Empathy',
    pathD: SMALL_LEAF_PATH,
    color: '#558D51', // Rich Forest Green
    accentColor: '#72b26d',
    side: 'left' as const,
    tipOffset: { x: -75, y: -63 }
  }
];

/**
 * Generates layout positions for arbitrary N leaves:
 * - When N = 4: Returns the EXACT reference configuration.
 * - When N > 4: Extra leaves are positioned in the BEHIND layer (at 45° offset).
 */
export function getTwoLayerRosetteLayout(
  leafCount: number,
  centerX: number,
  centerY: number,
  _size = 110
): LeafPosition[] {
  const positions: LeafPosition[] = [];

  // Front 4 leaves
  for (let i = 0; i < Math.min(leafCount, 4); i++) {
    const ref = REFERENCE_LEAVES[i];
    positions.push({
      id: ref.id,
      isBehind: false,
      color: ref.color,
      rotationDeg: 0,
      scale: 1.0,
      side: ref.side,
      layerIndex: 20 + i,
      pathD: ref.pathD,
      tipOffset: {
        x: centerX + ref.tipOffset.x,
        y: centerY + ref.tipOffset.y
      }
    });
  }

  // Behind leaves for N > 4
  if (leafCount > 4) {
    const behindAngles = [45, 135, 225, 315];
    for (let i = 4; i < leafCount; i++) {
      const idx = (i - 4) % 4;
      const angleDeg = behindAngles[idx];
      const rad = (angleDeg * Math.PI) / 180;
      const isRight = Math.cos(rad) >= 0;

      // Behind leaves use LargeLeaf scaled down slightly (0.88x) to peek out gracefully
      positions.push({
        id: `behind-${i}`,
        isBehind: true,
        color: idx % 2 === 0 ? '#385846' : '#558D51',
        rotationDeg: angleDeg - 45,
        scale: 0.88,
        side: isRight ? 'right' : 'left',
        layerIndex: 10 + (i - 4),
        pathD: LARGE_LEAF_PATH,
        tipOffset: {
          x: centerX + Math.cos(rad) * 90,
          y: centerY + Math.sin(rad) * 90
        }
      });
    }
  }

  return positions;
}
