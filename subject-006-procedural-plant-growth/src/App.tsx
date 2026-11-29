import { useState } from 'react';
import { PlantInfographic } from './components/PlantInfographic/PlantInfographic';
import { LeafData } from './components/PlantInfographic/types';
import { PRESET_4_LEAVES, PRESET_5_LEAVES, PRESET_6_LEAVES, PRESET_8_LEAVES, getPresetByCount } from './utils/presets';
import { Sparkles, Code2, FlaskConical, Layers, Info } from 'lucide-react';

export function App() {
  const [selectedLeaf, setSelectedLeaf] = useState<LeafData | null>(null);
  const [currentPresetName, setCurrentPresetName] = useState<string>('reference');
  const [activeData, setActiveData] = useState<LeafData[]>(PRESET_4_LEAVES);

  const presets = [
    { id: 'reference', name: 'Reference (4 Leaves)', data: PRESET_4_LEAVES, count: 4 },
    { id: 'elements', name: '5 Leaves (Layered Under-Leaf)', data: PRESET_5_LEAVES, count: 5 },
    { id: 'pillars', name: '6 Leaves (Layered Under-Leaves)', data: PRESET_6_LEAVES, count: 6 },
    { id: 'wellness', name: '8 Leaves (Layered Rosette)', data: PRESET_8_LEAVES, count: 8 },
    { id: 'ten', name: '10 Leaves (Expanded Rosette)', data: getPresetByCount(10), count: 10 },
  ];

  const handleSelectPreset = (preset: typeof presets[0]) => {
    setCurrentPresetName(preset.id);
    setActiveData(preset.data);
    setSelectedLeaf(null);
  };

  const handleCustomCountChange = (count: number) => {
    const safe = Math.max(4, Math.min(15, count));
    setCurrentPresetName(`custom-${safe}`);
    setActiveData(getPresetByCount(safe));
    setSelectedLeaf(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 via-emerald-50/20 to-neutral-100 text-neutral-800">
      {/* Facility Header Banner */}
      <header className="border-b border-emerald-900/10 bg-white/70 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-800 text-white flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
              <FlaskConical className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold text-sm tracking-wider uppercase text-emerald-900">
                  Subject 1006
                </span>
                <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Active Experiment
                </span>
              </div>
              <p className="text-xs text-neutral-500 truncate sm:whitespace-normal">
                Procedural Botanical Growth, Clockwise Swirling Vortex & Whole Self-Care Infographic
              </p>
            </div>
          </div>

          {/* Quick Preset Selector & Custom Input */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="hidden sm:inline text-xs font-semibold text-neutral-500">Leaves:</span>
            <div className="flex items-center gap-1 bg-neutral-100/80 p-1 rounded-xl">
              {presets.map(p => (
                <button
                  key={p.id}
                  onClick={() => handleSelectPreset(p)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    currentPresetName === p.id
                      ? 'bg-white text-emerald-900 shadow-xs font-bold'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {p.count}L
                </button>
              ))}
            </div>

            {/* Direct Custom Leaf Count Input */}
            <div className="flex items-center gap-1 bg-emerald-50 px-2 py-1 rounded-xl border border-emerald-200 text-xs">
              <span className="font-bold text-emerald-900 text-[11px] hidden md:inline">Custom:</span>
              <input
                type="number"
                min={4}
                max={15}
                value={activeData.length}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!isNaN(val)) {
                    handleCustomCountChange(val);
                  }
                }}
                className="w-12 px-1 py-0.5 rounded bg-white border border-emerald-300 font-mono text-center font-bold text-xs text-emerald-950 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                placeholder="10"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 py-6 md:py-10">
        {/* The Star Component: Procedural Plant Infographic */}
        <div className="bg-white/90 rounded-3xl p-4 md:p-8 shadow-xl shadow-emerald-950/5 border border-emerald-100/60 mb-12">
          <PlantInfographic
            key={currentPresetName}
            data={activeData}
            onLeafSelect={setSelectedLeaf}
            showControls={true}
          />
        </div>

        {/* Selected Leaf Inspector Card */}
        {selectedLeaf && (
          <div className="max-w-2xl mx-auto mb-12 p-6 rounded-3xl bg-white border border-emerald-200 shadow-lg shadow-emerald-900/5 animate-fade-in">
            <div className="flex items-center gap-3 mb-2">
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: selectedLeaf.color }}
              />
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Active Selection
              </span>
            </div>
            <h4 className="text-2xl font-bold text-neutral-900 mb-2">
              {selectedLeaf.title}
            </h4>
            <p className="text-neutral-600 text-sm leading-relaxed mb-4">
              {selectedLeaf.description}
            </p>
            <div className="flex items-center gap-4 text-xs font-mono text-neutral-500 bg-neutral-50 p-3 rounded-xl border border-neutral-100">
              <div><strong className="text-neutral-700">Hex:</strong> {selectedLeaf.color}</div>
              {selectedLeaf.value && <div><strong className="text-neutral-700">Weight:</strong> {selectedLeaf.value}</div>}
              <div><strong className="text-neutral-700">ID:</strong> {selectedLeaf.id}</div>
            </div>
          </div>
        )}

        {/* Technical Documentation & Integration Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Integration Guide */}
          <div className="bg-white rounded-3xl p-6 md:p-8 border border-neutral-200/80 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-800">
                <Code2 className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-neutral-900">
                How to Integrate in React
              </h3>
            </div>
            <p className="text-sm text-neutral-600 mb-4">
              Drop the <code className="text-xs bg-neutral-100 px-1.5 py-0.5 rounded text-emerald-800 font-semibold font-mono">&lt;PlantInfographic /&gt;</code> into any React project. Pass arbitrary leaf objects with custom colors, titles, and descriptions.
            </p>
            <pre className="p-4 rounded-2xl bg-neutral-900 text-neutral-100 text-xs font-mono overflow-x-auto leading-relaxed">
{`import { PlantInfographic } from './components/PlantInfographic';

const customData = [
  { id: '1', title: 'Empathy', description: '...', color: '#3d7c43' },
  { id: '2', title: 'Innovation', description: '...', color: '#4e8656' },
  { id: '3', title: 'Personalization', description: '...', color: '#82c982' },
  { id: '4', title: 'Prevention', description: '...', color: '#214732' }
];

export default function MyPage() {
  return (
    <PlantInfographic
      data={customData}
      title="Whole Self-Care"
      autoPlay={true}
      loop={false}
      onLeafSelect={(leaf) => console.log(leaf)}
    />
  );
}`}
            </pre>
          </div>

          {/* Dual Animation Engines & Features */}
          <div className="bg-white rounded-3xl p-6 md:p-8 border border-neutral-200/80 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-800">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-neutral-900">
                Dual Animation Modes & Dynamic Features
              </h3>
            </div>
            <ul className="space-y-3 text-sm text-neutral-600">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">A</span>
                <div>
                  <strong className="text-neutral-900">Center Bloom Growth (Pure SVG):</strong> Central botanical bud emerges and pulses → 4 primary leaves unfurl smoothly outward from center → interstitial under-leaves slide out in clockwise sequence into the 4 gaps.
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">B</span>
                <div>
                  <strong className="text-neutral-900">Tree Lifecycle & Clockwise Swirl:</strong> Water Droplet → Smooth Plant Growth → Branch Fade & Wind Vortex Swirl → Infographic Bloom.
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">C</span>
                <div>
                  <strong className="text-neutral-900">Data-Driven Proportional Sizing:</strong> Rose / Pie-chart sizing where each leaf's radius scales proportionally with its metric percentage (0% – 100%) while remaining anchored to the central origin (0, 0).
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">D</span>
                <div>
                  <strong className="text-neutral-900">Interactive Drawers & Focus Mode:</strong> Toggle between smooth accordion drawer cards and a distraction-free Focus Mode with floating inspector.
                </div>
              </li>
            </ul>

            <div className="mt-5 p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200/70 flex items-center gap-3 text-xs text-amber-900">
              <Sparkles className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                Click the <strong>Calibrator Tool</strong> in the control bar to test scaling the single SVG leaf and tune your custom min/max bounds in real time!
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* Facility Footer */}
      <footer className="mt-16 border-t border-neutral-200/80 py-8 px-4 text-center text-xs text-neutral-500">
        <p className="inline-flex flex-wrap items-center justify-center gap-1.5 max-w-full">
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span>The Anomaly Research Facility • Classification: Restricted • Experiment Subject 1006</span>
        </p>
      </footer>
    </div>
  );
}
export default App;
