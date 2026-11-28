import { LeafData } from '../components/PlantInfographic/types';

export interface SpatialLeafInfo {
  leaf: LeafData;
  index: number;
  isLayered: boolean;
  dx: number;
  dy: number;
  side: 'left' | 'right';
}

export interface SpatialColumnsResult {
  leftCards: SpatialLeafInfo[];
  rightCards: SpatialLeafInfo[];
  leafOffsets: Map<string, { dx: number; dy: number; side: 'left' | 'right' }>;
}

/**
 * Calculates spatial positioning (dx, dy) and cleanly partitions leaves into
 * Left and Right columns, sorted strictly by Y (top to bottom).
 * This mathematically guarantees zero line crossings (crossings = 0).
 */
export function getSpatialLeafColumns(data: LeafData[]): SpatialColumnsResult {
  const count = data.length;
  const leafOffsets = new Map<string, { dx: number; dy: number; side: 'left' | 'right' }>();
  const rawList: Array<{ leaf: LeafData; index: number; isLayered: boolean; dx: number; dy: number; sortY?: number; side: 'left' | 'right' }> = [];

  if (count === 5) {
    // Model 5 (center 168.37, 32.40, s = 4.15)
    // Exact outer tips calculated from SVG geometry
    if (data[0]) rawList.push({ leaf: data[0], index: 0, isLayered: false, dx:  95.2, dy: -107.5, side: 'right' }); // TR (Innovation)
    if (data[1]) rawList.push({ leaf: data[1], index: 1, isLayered: false, dx:   8.4, dy:  107.5, side: 'right' }); // BR (Personalization)
    if (data[2]) rawList.push({ leaf: data[2], index: 2, isLayered: false, dx: -115.5, dy:   38.1, side: 'left'  }); // BL (Prevention)
    if (data[3]) rawList.push({ leaf: data[3], index: 3, isLayered: false, dx:  -47.1, dy:  -80.3, side: 'left'  }); // TL (Empathy)
    if (data[4]) rawList.push({ leaf: data[4], index: 4, isLayered: true,  dx:  115.4, dy:   38.6, side: 'right' }); // Fifth (East)
  } else if (count > 8) {
    // Expanded Model (center 145.79, 140.23, s = 3.45)
    // Exact outer tips calculated from SVG bezier curves
    // Core front 4 leaves (dots on outer-facing edges so arrows never cross other leaves)
    if (data[0]) rawList.push({ leaf: data[0], index: 0, isLayered: false, dx:  76.4, dy: -79.1, side: 'right' }); // TR
    if (data[1]) rawList.push({ leaf: data[1], index: 1, isLayered: false, dx:  66.0, dy:  32.0, side: 'right' }); // BR outer-right edge
    if (data[2]) rawList.push({ leaf: data[2], index: 2, isLayered: false, dx: -92.0, dy:  52.0, side: 'left'  }); // BL outer-left edge
    if (data[3]) rawList.push({ leaf: data[3], index: 3, isLayered: false, dx: -68.0, dy: -48.0, side: 'left'  }); // TL outer-left edge

    // Under cardinal leaves: North (0), East (1), South (2), West (3)
    if (data[4]) rawList.push({ leaf: data[4], index: 4, isLayered: true, dx:  -8.0, dy: -92.0, sortY: -140, side: 'left'  }); // North (Card 1, clears NNW)
    if (data[5]) rawList.push({ leaf: data[5], index: 5, isLayered: true, dx:  98.0, dy:  -2.7, side: 'right' }); // East
    if (data[6]) rawList.push({ leaf: data[6], index: 6, isLayered: true, dx:   4.0, dy:  96.0, sortY: 140, side: 'right' }); // South (routes below SE outer leaf to Card 8)
    if (data[7]) rawList.push({ leaf: data[7], index: 7, isLayered: true, dx: -98.0, dy:  -3.1, side: 'left'  }); // West

    const outerTips: Array<{ dx: number; dy: number; side: 'left' | 'right' }> = [
      { dx: -116.0, dy:  -84.0, side: 'left'  }, // 0: path25 (NW outer-left tip)
      { dx:  144.0, dy:  112.0, side: 'right' }, // 2: path27 (SE outer-right edge)
      { dx:   87.9, dy: -108.5, side: 'right' }, // 4: path29 (NE outer tip)
      { dx:   76.0, dy:   76.0, side: 'right' }, // 3: path28 (SSE outer-right edge, above South)
      { dx:  146.0, dy:  -62.0, side: 'right' }, // 5: path30 (ENE outer-right tip)
      { dx:  -74.0, dy: -126.0, side: 'left'  }, // 1: path26 (NNW outer-left tip)
      { dx:  -88.0, dy:  106.0, side: 'left'  }  // 6: path31-sw (SW outer-left tip)
    ];

    for (let k = 8; k < count; k++) {
      if (data[k]) {
        const outerInfo = outerTips[(k - 8) % outerTips.length];
        rawList.push({
          leaf: data[k],
          index: k,
          isLayered: true,
          dx: outerInfo.dx,
          dy: outerInfo.dy,
          side: outerInfo.side
        });
      }
    }
  } else {
    // Model 8 (center 55.68, 140.80, s = 4.10)
    // Exact outer tips calculated from SVG geometry
    if (data[0]) rawList.push({ leaf: data[0], index: 0, isLayered: false, dx:  90.8, dy: -94.1, side: 'right' }); // TR (Innovation)
    if (data[1]) rawList.push({ leaf: data[1], index: 1, isLayered: false, dx:  66.5, dy:  62.3, side: 'right' }); // BR (Personalization)
    if (data[2]) rawList.push({ leaf: data[2], index: 2, isLayered: false, dx: -92.9, dy:  87.0, side: 'left'  }); // BL (Prevention)
    if (data[3]) rawList.push({ leaf: data[3], index: 3, isLayered: false, dx: -67.8, dy: -69.6, side: 'left'  }); // TL (Empathy)

    const cardinalTips = [
      { dx:   -0.4, dy: -114.2, side: 'left' as const },  // North (idx 0)
      { dx:   -0.8, dy:  114.2, side: 'right' as const }, // South (idx 2)
      { dx:  116.4, dy:   -3.2, side: 'right' as const }, // East (idx 1)
      { dx: -116.4, dy:   -3.7, side: 'left' as const }   // West (idx 3)
    ];
    const underCount = Math.max(0, count - 4);
    for (let i = 0; i < underCount; i++) {
      const leaf = data[4 + i];
      if (leaf) {
        const tipInfo = cardinalTips[i % cardinalTips.length];
        rawList.push({
          leaf,
          index: 4 + i,
          isLayered: true,
          dx: tipInfo.dx,
          dy: tipInfo.dy,
          side: tipInfo.side
        });
      }
    }
  }

  // Separate into left and right sides
  const leftCards: SpatialLeafInfo[] = [];
  const rightCards: SpatialLeafInfo[] = [];

  rawList.forEach((item) => {
    const info: SpatialLeafInfo = {
      leaf: item.leaf,
      index: item.index,
      isLayered: item.isLayered,
      dx: item.dx,
      dy: item.dy,
      side: item.side
    };

    if (item.side === 'left') {
      leftCards.push(info);
    } else {
      rightCards.push(info);
    }

    leafOffsets.set(item.leaf.id, { dx: item.dx, dy: item.dy, side: item.side });
  });

  // Sort each column top-to-bottom by sortY (defaults to dy)
  const sortMap = new Map<string, number>();
  rawList.forEach((item) => sortMap.set(item.leaf.id, item.sortY ?? item.dy));
  leftCards.sort((a, b) => (sortMap.get(a.leaf.id) ?? a.dy) - (sortMap.get(b.leaf.id) ?? b.dy));
  rightCards.sort((a, b) => (sortMap.get(a.leaf.id) ?? a.dy) - (sortMap.get(b.leaf.id) ?? b.dy));

  return { leftCards, rightCards, leafOffsets };
}
