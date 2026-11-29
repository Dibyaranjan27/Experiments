// Vector assets and deterministic trajectory definitions for the 4-phase SVG animation:
// Phase 1: Black water droplet falling onto flat brown ground (#573508)
// Phase 2: Exact reference tree from leaves.svg (tapered thick-to-thin trunk + 21 leaves)
// Phase 3: Wind-swept leaves swirling inward to center (160, 160) and vanishing
// Phase 4: Reference infographic leaves blooming from center (handled in ProceduralGrowthCanvas)

export interface GrowthBranchDef {
  id: string;
  d: string;
  stroke: string;
  strokeWidth: number;
  startT: number;
  endT: number;
}

export interface TaperFillDef {
  id: string;
  d: string;
  fill: string;
  transform?: string;
}

export interface WindStreakDef {
  id: string;
  d: string;
  startT: number;
  endT: number;
}

export const STAGE_CENTER = { x: 160, y: 160 };
export const GROUND_Y = 288;

// Exact coordinate mapping from leaves.svg tree base (path43 start) to 320x320 stage
export const REF_TREE_BASE = { x: 146.71137, y: 277.62588 };
export const REF_TREE_SCALE = 2.65;

// Water droplet path normalized around center (0, 0)
export const WATER_DROPLET_PATH =
  'M 0 -13 C 4.5 -5.5, 8 1, 8 5.2 C 8 9.8, 4.4 13, 0 13 C -4.4 13, -8 9.8, -8 5.2 C -8 1, -4.5 -5.5, 0 -13 Z';

// Reference trunk & branches from leaves.svg (path43-46), with path44-46 reversed
// so every branch draws smoothly from the trunk junction outward to its tip.
export const REF_TREE_BRANCHES: GrowthBranchDef[] = [
  {
    id: 'path43-main-trunk',
    d: 'm 146.71137,277.62588 c -0.24678,-1.48069 0.24678,-25.41845 0.24678,-25.41845 -2.5521,-5.11615 -5.9844,-8.25184 -5.92275,-19.24893 -0.17648,-9.48195 -0.91266,-18.5415 -7.15665,-23.4442 -2.1282,-1.18801 -4.00963,-2.95185 -5.64427,-5.29151 0.10957,-0.70397 -0.64133,-1.40795 -2.25272,-2.11192 l -0.962,-0.962 c 0.0632,-4.04512 -0.73735,-7.10311 -2.40163,-9.17398',
    stroke: '#8c5529',
    strokeWidth: 0.962001,
    startT: 0.13,
    endT: 0.40,
  },
  {
    id: 'path46-lower-right',
    d: 'M 146.95815 252.20743 C 147.85075 247.08181, 149.01554 241.87390, 154.81574 235.26458 C 158.90448 233.25878, 163.86997 222.80432, 162.84276 223.12549',
    stroke: '#8c5529',
    strokeWidth: 0.962001,
    startT: 0.20,
    endT: 0.35,
  },
  {
    id: 'path45-upper-right',
    d: 'M 141.05113 234.52473 C 142.76183 229.57017, 147.83153 225.94305, 146.43971 219.80998 C 144.71552 214.57910, 143.81395 208.93692, 143.73495 202.88343',
    stroke: '#8c5529',
    strokeWidth: 0.962001,
    startT: 0.27,
    endT: 0.41,
  },
  {
    id: 'path44-top-fork',
    d: 'M 128.23448 204.22279 C 130.39066 201.24315, 131.10816 197.97561, 130.38566 194.42015',
    stroke: '#8c5529',
    strokeWidth: 0.962001,
    startT: 0.36,
    endT: 0.44,
  },
];

// Tapered thick-bottom-to-thin-top trunk & branch fills directly from leaves.svg (path48, path49, path50)
export const REF_TREE_TAPER_FILLS: TaperFillDef[] = [
  {
    id: 'path48',
    d: 'm 172.6897,272.64954 c -2.14759,4.1014 -15.87294,-15.1451 -23.80923,-7.92887 l 15.28089,-20.517 z',
    fill: '#8c5529',
    transform: 'matrix(-0.08584227,-0.93450281,0.04140431,-0.68921909,150.69226,599.29829)',
  },
  {
    id: 'path49',
    d: 'm 193.45763,235.38939 c 6.71078,-19.12344 -8.1212,-9.38264 -44.57716,29.33128 l 17.32825,-25.84148 c 35.39179,-36.9995 43.10984,-34.6131 27.24891,-3.4898 z',
    fill: '#8c5529',
    transform: 'matrix(-0.20316202,-0.78972714,-0.09900536,-0.61501133,203.89477,531.44575)',
  },
  {
    id: 'path50',
    d: 'm 154.81574,235.26458 c -1.99109,3.82658 -8.02284,8.41631 -8.10438,19.69423 l 1.01151,6.18667 c -0.34495,-2.75119 -0.82085,-14.4014 7.09287,-25.8809 z',
    fill: '#8c5529',
  },
];

// Helper to map a leaves.svg coordinate (x, y) into 320x320 stage coordinates
export function refToStagePoint(x: number, y: number): { x: number; y: number } {
  return {
    x: STAGE_CENTER.x + (x - REF_TREE_BASE.x) * REF_TREE_SCALE,
    y: GROUND_Y + (y - REF_TREE_BASE.y) * REF_TREE_SCALE,
  };
}

export const WIND_STREAK_PATHS: WindStreakDef[] = [
  {
    id: 'wind-1',
    d: 'M 34 140 C 82 112, 130 165, 168 156 C 192 150, 190 128, 166 134 C 148 139, 150 158, 160 160',
    startT: 0.56,
    endT: 0.76,
  },
  {
    id: 'wind-2',
    d: 'M 280 185 C 232 210, 195 162, 155 166 C 136 168, 138 184, 156 176',
    startT: 0.59,
    endT: 0.78,
  },
  {
    id: 'wind-3',
    d: 'M 52 96 C 102 74, 148 118, 164 152',
    startT: 0.58,
    endT: 0.75,
  },
];
