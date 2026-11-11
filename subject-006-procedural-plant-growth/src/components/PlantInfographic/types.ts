export interface LeafData {
  id: string;
  title: string;
  description: string;
  color: string;
  accentColor?: string;
  value?: number | string;
  icon?: string;
  category?: string;
}

export type GrowthPhase = 'seed' | 'sprout' | 'branch' | 'release' | 'infographic';

export interface BranchNode {
  x: number;
  y: number;
  angle: number;
  length: number;
  thickness: number;
  depth: number;
  leafIndex?: number;
}

export interface LeafParticle {
  id: string;
  currentX: number;
  currentY: number;
  currentAngle: number;
  currentScale: number;
  currentOpacity: number;
  targetX: number;
  targetY: number;
  targetAngle: number;
  targetScale: number;
  color: string;
}

export interface PlantInfographicProps {
  data?: LeafData[];
  title?: string;
  subtitle?: string;
  autoPlay?: boolean;
  loop?: boolean;
  playbackSpeed?: number;
  showControls?: boolean;
  className?: string;
  onLeafSelect?: (leaf: LeafData | null) => void;
  activeLeafId?: string | null;
}
