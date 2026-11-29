# Subject 006: Procedural Plant Growth & Leaf Infographic

An interactive, pure-SVG animated React infographic component (`<PlantInfographic />`) that transitions from a water droplet and growing botanical tree into a multi-tiered radial leaf chart (`4` to `15` leaves) with curved pointing arrows and expandable data cards.

---

## How the 4-Phase Animation Works

The `320×320` center SVG stage (`ProceduralGrowthCanvas.tsx`) is driven deterministically by a single `progress` timeline (`0.0 → 1.0`, `7.5s` default in `swirl` mode):

1. **Phase 1 — Water Droplet & Ground (`0% – 14%`)**
   - A black water droplet falls onto the flat brown ground (`#573508`) and creates an impact ripple.
2. **Phase 2 — Smooth Plant Growth (`14% – 50%`)**
   - A thick-bottom-to-thin-top tapered trunk and curved branches grow upward smoothly using SVG `pathLength={100}` + `stroke-dashoffset` and an upward `<clipPath>` reveal, while 21 canopy leaves unfurl along the branches.
3. **Phase 3 — Branch Fade & Wind Vortex (`50% – 78%`)**
   - The trunk, branches, and ground fade out first (`50% – 58%`), leaving the canopy leaves briefly suspended.
   - Wind streaks sweep across as all 21 leaves detach, spiral inward to the exact center `(160, 160)`, and vanish (`58% – 78%`).
4. **Phase 4 — Radial Leaf Bloom & Data Cards (`78% – 100%`)**
   - The data leaves bloom outward from `(160, 160)` with elastic overshoot and layered drop-shadows on the 4 front leaves.
   - Smooth cubic Bezier pointing arrows (`ChartLeaderLines.tsx`) with directional arrowheads and side-by-side drawer cards fade in and link each leaf to its card.

---

## Component Usage

Import `<PlantInfographic />` and pass your JSON dataset, title, and optional callbacks:

```tsx
import { PlantInfographic } from './components/PlantInfographic/PlantInfographic';
import myData from './data/infographic.json';

export function MyReport() {
  return (
    <PlantInfographic
      title="Whole Self-Care"
      subtitle="Key wellness pillars ranked by impact score."
      data={myData}
      autoPlay={true}
      loop={false}
      playbackSpeed={1}
      showControls={true}
      sortByValue={true}
      onLeafSelect={(leaf) => console.log('Selected:', leaf)}
    />
  );
}
```

### Props (`PlantInfographicProps`)

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `data` | `LeafData[]` | `PRESET_4_LEAVES` | Array of `4` to `15` items (capped at `15` max). |
| `title` | `string` | `"Whole Self-Care"` | Main heading above the infographic. |
| `subtitle` | `string` | Default description | Supporting paragraph(s); `\n\n` separates paragraphs. |
| `autoPlay` | `boolean` | `true` | Starts the 4-phase animation automatically on mount. |
| `loop` | `boolean` | `false` | Repeats the animation continuously when `true`. |
| `playbackSpeed` | `number` | `1` | Playback speed multiplier (`0.5`, `1`, `1.5`, `2`). |
| `showControls` | `boolean` | `true` | Shows/hides the playback, scrubber, and sizing bar. |
| `sortByValue` | `boolean` | `true` | Sorts items descending by `value` so larger percentages map to larger leaves. |
| `onLeafSelect` | `(leaf: LeafData \| null) => void` | `undefined` | Fires when a leaf, arrow, or card is hovered or clicked. |
| `className` | `string` | `""` | Extra CSS classes for the outer wrapper. |

---

## JSON Data Format & Percentage-to-Leaf Mapping

### How Percentages Map to Leaf Sizes (`4` to `15` Leaves)

When `sortByValue` is enabled (the default), `<PlantInfographic />` automatically sorts your JSON array by `value` (percentage `0–100`) descending and assigns items to three visual leaf tiers:

| Rank (by `value` %) | Leaf Tier | Count | Visual Behavior |
| :--- | :--- | :--- | :--- |
| **1st – 4th (Largest %)** | **Front Primary Leaves** | 4 | Largest leaf silhouettes, elevated on top with layered drop-shadows. |
| **5th – 8th (Medium %)** | **Cardinal Under-Leaves** | Up to 4 | Medium leaves tucked behind the front 4 leaves (`N`, `E`, `S`, `W`). |
| **9th – 15th (Smallest %)** | **Outer Satellite Leaves** | Up to 7 | Small accent leaves arranged around the perimeter (including the `SW` corner at 15). |

In addition, **Data-Driven Sizing** is enabled by default (`minScale: 0.65` to `maxScale: 1.15`), so even within the same tier, a higher `value` scales the leaf slightly larger than a lower `value`.

### JSON Schema (`LeafData`)

Each object in your JSON array supports the following fields:

```json
[
  {
    "id": "prevention",
    "title": "Prevention",
    "shortLabel": "Prevention",
    "value": 96,
    "metricLabel": "96% Early Detection",
    "color": "#488543",
    "description": "Proactive checkups and early intervention routines."
  },
  {
    "id": "innovation",
    "title": "Innovation",
    "shortLabel": "Innovation",
    "value": 92,
    "metricLabel": "92% Adoption",
    "color": "#89b589",
    "description": "Modern digital tools and evidence-based care."
  },
  {
    "id": "vital-renewal",
    "title": "Vital Renewal",
    "shortLabel": "Renewal",
    "value": 68,
    "metricLabel": "68% Restored",
    "color": "#1e3d29",
    "description": "Cyclical rest and nervous system recovery."
  },
  {
    "id": "environmental-zen",
    "title": "Environmental Zen",
    "shortLabel": "Zen Space",
    "value": 42,
    "metricLabel": "42% Balanced",
    "color": "#a8b5a2",
    "description": "Calming physical spaces that reduce sensory load."
  }
]
```

#### Field Reference

| Field | Required | Type | What It Controls |
| :--- | :--- | :--- | :--- |
| `id` | Yes | `string` | Unique identifier linking the leaf, pointing arrow, and card. |
| `title` | Yes | `string` | Card heading. |
| `description` | Yes | `string` | Expanded drawer body text inside the card. |
| `color` | Yes | `string` | Hex color for the leaf fill, card accent dot, progress bar, and active arrow. |
| `value` | Recommended | `number` (`0–100`) | Percentage shown in the card pill & progress bar; drives leaf tier placement and scale. |
| `shortLabel` | Optional | `string` | Compact subtitle shown next to `• {value}%` in the collapsed card. |
| `metricLabel` | Optional | `string` | Highlight badge shown inside the expanded card drawer. |

> **Note:** Maximum supported leaf count is **15** (`4` front + `4` under + `7` outer). Arrays with more than 15 items are sliced to 15.

---

## Development & Build

```bash
# Install dependencies
npm install

# Start local dev server
npm run dev

# Type-check and build for production
npm run build
```

## Project Structure

```text
src/
├── App.tsx                                   # Preset & custom count wrapper (4–15 leaves)
├── components/PlantInfographic/
│   ├── PlantInfographic.tsx                  # Main component, timeline state & percentage sorting
│   ├── ProceduralGrowthCanvas.tsx            # 4-phase SVG stage (droplet, tree, wind, leaf bloom)
│   ├── ChartLeaderLines.tsx                  # Smooth cubic Bezier arrows with directional arrowheads
│   ├── AnimationControls.tsx                 # Play/pause, scrubber, stage jumps & sizing toggles
│   ├── LeafScaleCalibratorDrawer.tsx         # Optional min/max scale calibration drawer
│   └── types.ts                              # LeafData & PlantInfographicProps types
└── utils/
    ├── plantGrowthVectors.ts                 # Reference tree paths, tapered fills & droplet vectors
    ├── userSvgExtractor.ts                   # Extracted SVG leaf models (5, 8, 15 leaves & 21 tree leaves)
    ├── leafSpatialLayout.ts                  # Left/right card partitioning & zero-crossing arrow anchors
    └── presets.ts                            # Built-in 4L–15L sample datasets
```
