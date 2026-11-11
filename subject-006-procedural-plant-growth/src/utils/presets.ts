import { LeafData } from '../components/PlantInfographic/types';
import { REFERENCE_QUADRANT_PALETTE, generateBotanicalPalette } from './colorPalettes';

// Exact match for the user's reference image
export const PRESET_4_LEAVES: LeafData[] = [
  {
    id: 'innovation',
    title: 'Innovation',
    description: 'We possess a deep knowledge of traditional psychiatric care while also pursuing new and emerging methods of treatment.',
    color: REFERENCE_QUADRANT_PALETTE[0].color, // #4e8656
    accentColor: REFERENCE_QUADRANT_PALETTE[0].accentColor,
    value: '25%',
    icon: 'Lightbulb'
  },
  {
    id: 'personalization',
    title: 'Personalization',
    description: 'Every person is unique, something we never lose sight of. We develop personalized care plans aimed at treating the individual.',
    color: REFERENCE_QUADRANT_PALETTE[1].color, // #82c982
    accentColor: REFERENCE_QUADRANT_PALETTE[1].accentColor,
    value: '25%',
    icon: 'UserCheck'
  },
  {
    id: 'prevention',
    title: 'Prevention',
    description: "Sometimes the best treatments occur before there's even a problem. We practice preventative rather than reactionary care whenever possible.",
    color: REFERENCE_QUADRANT_PALETTE[2].color, // #214732
    accentColor: REFERENCE_QUADRANT_PALETTE[2].accentColor,
    value: '25%',
    icon: 'ShieldCheck'
  },
  {
    id: 'empathy',
    title: 'Empathy',
    description: 'At the core of everything we do is an authentic yearning to understand—and consider—your unique needs in developing a care plan.',
    color: REFERENCE_QUADRANT_PALETTE[3].color, // #3d7c43
    accentColor: REFERENCE_QUADRANT_PALETTE[3].accentColor,
    value: '25%',
    icon: 'HeartHandshake'
  }
];

export const PRESET_5_LEAVES: LeafData[] = [
  ...PRESET_4_LEAVES,
  {
    id: 'vital-renewal',
    title: 'Vital Renewal',
    description: 'Cyclical rest, deep nervous system recovery, and restorative wellness routines.',
    color: '#2d5a3d',
    accentColor: '#43835a',
    value: '20%'
  }
];

export const PRESET_6_LEAVES: LeafData[] = [
  ...PRESET_4_LEAVES,
  {
    id: 'nurture',
    title: 'Continuous Nurture',
    description: 'Ongoing community support, preventative checkups, and sustained mental wellness.',
    color: '#2a5a3c',
    accentColor: '#3d7a54',
    value: '16.6%'
  },
  {
    id: 'elevation',
    title: 'Autonomous Elevation',
    description: 'Empowering individuals with long-term resilience, self-efficacy, and purposeful living.',
    color: '#5b9967',
    accentColor: '#79b785',
    value: '16.6%'
  }
];

export const PRESET_8_LEAVES: LeafData[] = [
  ...PRESET_4_LEAVES,
  {
    id: 'emotional-resonance',
    title: 'Emotional Resilience',
    description: 'Mastering affective shifts and cultivating emotional balance during adversity.',
    color: '#1b3d29',
    accentColor: '#2b5a3e',
    value: '12.5%'
  },
  {
    id: 'intellectual-spark',
    title: 'Intellectual Growth',
    description: 'Stimulating neuroplasticity through lifelong curiosity, critical thinking, and reflection.',
    color: '#254e35',
    accentColor: '#3a724f',
    value: '12.5%'
  },
  {
    id: 'environmental-zen',
    title: 'Environmental Zen',
    description: 'Creating biophilic, calming spaces that naturally mitigate sensory overload.',
    color: '#66af7a',
    accentColor: '#88cb9a',
    value: '12.5%'
  },
  {
    id: 'existential-purpose',
    title: 'Meaning & Purpose',
    description: 'Aligning intentional choices with deep values and enduring human connection.',
    color: '#7ec691',
    accentColor: '#a1dfb2',
    value: '12.5%'
  }
];

export function getPresetByCount(count: number): LeafData[] {
  switch (count) {
    case 4:
      return PRESET_4_LEAVES;
    case 5:
      return PRESET_5_LEAVES;
    case 6:
      return PRESET_6_LEAVES;
    case 8:
      return PRESET_8_LEAVES;
    default: {
      const palette = generateBotanicalPalette(count);
      return Array.from({ length: count }, (_, i) => ({
        id: `leaf-${i + 1}`,
        title: `Dimension ${i + 1}`,
        description: `Dynamic botanical insight segment ${i + 1} detailing continuous systemic harmony and care.`,
        color: palette[i].color,
        accentColor: palette[i].accentColor,
        value: `${Math.round(100 / count)}%`
      }));
    }
  }
}
