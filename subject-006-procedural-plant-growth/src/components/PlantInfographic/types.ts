export type AnimationMode = 'swirl' | 'bloom';

export interface ScaleCalibration {
  minScale: number; // e.g. 0.65
  maxScale: number; // e.g. 1.15
}

export interface LeafData {
  id: string;
  title: string;
  description: string;
  color: string;
  accentColor?: string;
  value?: number; // 0 - 100 percentage
  shortLabel?: string; // Compact drawer title
  metricLabel?: string; // e.g. "88% Impact"
  icon?: string;
  category?: string;
}

export interface PlantInfographicProps {
  data?: LeafData[];
  title?: string;
  subtitle?: string;
  autoPlay?: boolean;
  loop?: boolean;
  playbackSpeed?: number;
  showControls?: boolean;
  sortByValue?: boolean; // Sort descending by percentage so biggest % -> big front leaves
  className?: string;
  onLeafSelect?: (leaf: LeafData | null) => void;
}
