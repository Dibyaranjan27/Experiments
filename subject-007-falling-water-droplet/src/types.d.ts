declare module 'lucide-react' {
  import * as React from 'react';
  export interface LucideProps extends React.SVGProps<SVGSVGElement> {
    size?: string | number;
    color?: string;
    strokeWidth?: string | number;
  }
  export type LucideIcon = React.FC<LucideProps>;
  export const Activity: LucideIcon;
  export const Wind: LucideIcon;
  export const ArrowDown: LucideIcon;
  export const Gauge: LucideIcon;
  export const Disc: LucideIcon;
  export const ShieldAlert: LucideIcon;
  export const Play: LucideIcon;
  export const Pause: LucideIcon;
  export const RotateCcw: LucideIcon;
  export const Droplets: LucideIcon;
  export const Sliders: LucideIcon;
  export const Eye: LucideIcon;
  export const Sparkles: LucideIcon;
  export const Info: LucideIcon;
  export const ExternalLink: LucideIcon;
  export const Cpu: LucideIcon;
  export const Layers: LucideIcon;
  export const Compass: LucideIcon;
  const icons: { [key: string]: LucideIcon };
  export default icons;
}
