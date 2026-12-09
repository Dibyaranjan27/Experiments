import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  DropletState,
  DropletPhysicsConfig,
  DEFAULT_CONFIG,
  createInitialDropletState,
  stepDropletPhysics,
} from './physics/dropletPhysics';
import { DropletCanvas } from './components/WaterDroplet/DropletCanvas';
import { PhysicsTelemetry } from './components/WaterDroplet/PhysicsTelemetry';
import { DropletControls } from './components/WaterDroplet/DropletControls';
import { Droplets, Wind, Info, ExternalLink, Cpu, Layers, Sparkles } from './components/icons';
import { animate } from 'animejs';

export const App: React.FC = () => {
  const [config, setConfig] = useState<DropletPhysicsConfig>(DEFAULT_CONFIG);
  const [dropletState, setDropletState] = useState<DropletState>(() =>
    createInitialDropletState(DEFAULT_CONFIG)
  );

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isContinuous, setIsContinuous] = useState<boolean>(true);
  const [timeScale, setTimeScale] = useState<number>(1.0);
  const [showAirflow, setShowAirflow] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'simulation' | 'theory'>('simulation');

  const stateRef = useRef<DropletState>(dropletState);

  const configRef = useRef<DropletPhysicsConfig>(config);
  configRef.current = config;

  const isPlayingRef = useRef<boolean>(isPlaying);
  isPlayingRef.current = isPlaying;

  const isContinuousRef = useRef<boolean>(isContinuous);
  isContinuousRef.current = isContinuous;

  const timeScaleRef = useRef<number>(timeScale);
  timeScaleRef.current = timeScale;

  const showAirflowRef = useRef<boolean>(showAirflow);
  showAirflowRef.current = showAirflow;

  const lastTimeRef = useRef<number>(performance.now());
  const lastHudUpdateRef = useRef<number>(0);
  const headerRef = useRef<HTMLDivElement>(null);

  // Trigger Anime.js header glow on initial mount
  useEffect(() => {
    if (headerRef.current) {
      animate(headerRef.current, {
        opacity: [0, 1],
        translateY: [-20, 0],
        duration: 800,
        ease: 'outQuart',
      });
    }
  }, []);

  // Main simulation Physics Loop via requestAnimationFrame
  useEffect(() => {
    let animId: number;

    const tick = (now: number) => {
      const rawDt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = now;

      if (isPlayingRef.current) {
        const dt = rawDt * timeScaleRef.current;
        const current = stateRef.current;
        const currentConfig = configRef.current;

        // Step physics at 60fps directly in stateRef
        const nextState = stepDropletPhysics(current, currentConfig, dt, 700);
        stateRef.current = nextState;

        // If continuous is false and it just finished splash, pause it
        if (!isContinuousRef.current && current.lifecycle === 'splashing' && nextState.lifecycle === 'pause') {
          setIsPlaying(false);
        }

        // Throttle React HUD telemetry updates to ~20fps or on lifecycle transition
        if (nextState.lifecycle !== current.lifecycle || now - lastHudUpdateRef.current >= 50) {
          lastHudUpdateRef.current = now;
          setDropletState(nextState);
        }
      }

      animId = requestAnimationFrame(tick);
    };

    lastTimeRef.current = performance.now();
    animId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(animId);
  }, []);

  // Actions
  const handleTogglePlay = () => setIsPlaying(prev => !prev);

  const handleReset = useCallback(() => {
    const initial = createInitialDropletState(configRef.current);
    stateRef.current = initial;
    setDropletState(initial);
  }, []);

  const handleTriggerDrop = useCallback(() => {
    const newState = createInitialDropletState(configRef.current);
    // Begin immediately with stretching to provide instant drip satisfaction
    const stretchingState: DropletState = {
      ...newState,
      lifecycle: 'stretching',
      phaseProgress: 0,
    };
    stateRef.current = stretchingState;
    setDropletState(stretchingState);
    setIsPlaying(true);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-white">
      {/* Top Navigation Bar */}
      <header
        ref={headerRef}
        className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-600 to-sky-400 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Droplets className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white">
                Aerodynamic Water Droplet Simulator
              </h1>
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800">
                Anime.js + Soft-Body
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Freefall Acceleration &bull; Quadratic Air Drag &bull; Argonaut Shoelace Soft-Body Area Preservation
            </p>
          </div>
        </div>

        {/* Tab selection */}
        <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800 text-xs font-medium">
          <button
            onClick={() => setActiveTab('simulation')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
              activeTab === 'simulation'
                ? 'bg-cyan-600 text-white shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            Live Lab
          </button>
          <button
            onClick={() => setActiveTab('theory')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
              activeTab === 'theory'
                ? 'bg-cyan-600 text-white shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            Science & Argonaut Math
          </button>
        </div>
      </header>

      {/* Main Body Content */}
      <main className="flex-1 p-6 max-w-7xl mx-auto w-full flex flex-col gap-6">
        {activeTab === 'simulation' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Interactive SVG Droplet Simulation Canvas */}
            <div className="lg:col-span-6 flex flex-col items-center justify-center">
              <DropletCanvas
                stateRef={stateRef}
                configRef={configRef}
                showAirflowRef={showAirflowRef}
                width={500}
                height={700}
              />
              <div className="mt-3 flex items-center justify-between w-full max-w-[500px] text-[11px] text-slate-500 font-mono px-2">
                <span>Height: 2.0 m</span>
                <span>Soft-Body: {config.vertexCount} Nodes</span>
                <span>Area Formula: Shoelace</span>
              </div>
            </div>

            {/* Right Column: Telemetry HUD & Controls */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              {/* Telemetry HUD */}
              <PhysicsTelemetry state={dropletState} config={config} />

              {/* Interactive Controls */}
              <DropletControls
                config={config}
                onChangeConfig={setConfig}
                isPlaying={isPlaying}
                onTogglePlay={handleTogglePlay}
                onReset={handleReset}
                onTriggerDrop={handleTriggerDrop}
                isContinuous={isContinuous}
                onToggleContinuous={() => setIsContinuous(prev => !prev)}
                timeScale={timeScale}
                onChangeTimeScale={setTimeScale}
                showAirflow={showAirflow}
                onToggleAirflow={() => setShowAirflow(prev => !prev)}
              />
            </div>
          </div>
        ) : (
          /* Theory & Mathematics Documentation Panel */
          <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-8 flex flex-col gap-8 shadow-xl max-w-4xl mx-auto">
            <div>
              <div className="flex items-center gap-2 text-cyan-400 text-sm font-mono uppercase tracking-wider mb-2">
                <Sparkles className="w-4 h-4" />
                Physical Mechanics & Algorithmic Foundation
              </div>
              <h2 className="text-2xl font-bold text-white">
                How Air Resistance Shapes a Falling Droplet
              </h2>
              <p className="text-slate-300 text-sm mt-2 leading-relaxed">
                Popular culture depicts raindrops as sleek teardrops with pointy tails. In real physics, 
                aerodynamic drag and surface tension force falling drops into flat-bottomed oblate spheroids 
                (similar to hamburger buns). Here is the exact physics and procedural math simulated in this application.
              </p>
            </div>

            {/* 1. Translational Kinematics & Drag */}
            <div className="bg-slate-950/60 p-6 rounded-2xl border border-slate-800/80 flex flex-col gap-3">
              <h3 className="text-lg font-semibold text-cyan-300 flex items-center gap-2">
                <Wind className="w-5 h-5 text-cyan-400" />
                1. Gravitational Acceleration & Quadratic Aerodynamic Drag
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                As the droplet falls from rest, gravitational force accelerates it downward. As velocity increases, 
                opposing aerodynamic drag force grows quadratically with speed ($v^2$):
              </p>
              <div className="bg-slate-900 p-4 rounded-xl font-mono text-xs text-sky-300 border border-slate-800 overflow-x-auto">
                <div>F_net = F_gravity - F_drag</div>
                <div>m · a = m · g - (1/2) · ρ_air · C_d · A_cross · v²</div>
                <div>a(t) = g - [ (ρ_air · C_d · A_cross) / (2 · m) ] · v²</div>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                When F_drag = F_gravity, net acceleration drops to zero (a → 0) and the droplet 
                reaches its asymptotic <strong>terminal velocity</strong>:
              </p>
              <div className="bg-slate-900 p-3 rounded-xl font-mono text-xs text-amber-300 border border-slate-800">
                v_terminal = √( (2 · m · g) / (ρ_air · C_d · A_cross) )
              </div>
            </div>

            {/* 2. Argonaut Soft-Body Techniques */}
            <div className="bg-slate-950/60 p-6 rounded-2xl border border-slate-800/80 flex flex-col gap-4">
              <h3 className="text-lg font-semibold text-emerald-300 flex items-center gap-2">
                <Layers className="w-5 h-5 text-emerald-400" />
                2. Argonaut's Procedural Techniques (Videos 1 & 2)
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                This simulation combines two core techniques demonstrated in Argonaut's procedural animation series:
              </p>

              {/* Video 1 Card */}
              <div className="border border-slate-800 bg-slate-900/60 p-4 rounded-xl flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-sm text-white">Video 1: Distance Constraints & Chain Physics</div>
                  <a
                    href="https://youtu.be/qlfh_rv6khY"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                  >
                    <span>Watch Tutorial</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  The droplet boundary is discretized into 24 perimeter vertices forming an iconic teardrop connected by resting distance constraints. 
                  When external forces act on individual nodes, an iterative projection satisfies distance constraints between neighbors, 
                  ensuring smooth organic fluid tension without polygon collapse.
                </p>
              </div>

              {/* Video 2 Card */}
              <div className="border border-slate-800 bg-slate-900/60 p-4 rounded-xl flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-sm text-white">Video 2: Soft-Body Area Preservation via Shoelace Formula</div>
                  <a
                    href="https://youtu.be/GXh0Vxg7AnQ"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                  >
                    <span>Watch Tutorial</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  To simulate incompressible liquid, the 2D Shoelace formula calculates polygon area at every frame:
                </p>
                <div className="bg-slate-950 p-3 rounded-lg font-mono text-[11px] text-teal-300 border border-slate-800">
                  {'Area = (1/2) · | ∑ (x_i · y_{i+1} - x_{i+1} · y_i) |'}
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  When upward aerodynamic stagnation pressure pushes up on the bottom face, reducing the area, 
                  the solver applies outward dilation pressure along each vertex surface normal vector n̂. 
                  This naturally pushes the lateral sides outward into an oblate hamburger-bun shape—preserving total volume!
                </p>
              </div>
            </div>

            {/* 3. Anime.js Role */}
            <div className="bg-slate-950/60 p-6 rounded-2xl border border-slate-800/80 flex flex-col gap-3">
              <h3 className="text-lg font-semibold text-indigo-300 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                3. Role of Anime.js v4
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Anime.js v4 drives the visual presentation and transitions:
              </p>
              <ul className="text-xs text-slate-300 space-y-2 list-disc list-inside">
                <li>
                  <strong>Nozzle Meniscus Elongation:</strong> Spring physics animating the release neck pinch-off before freefall.
                </li>
                <li>
                  <strong>Ground Impact Splash Dynamics:</strong> Radial shockwave ring expansion and opacity fade on pool impact.
                </li>
                <li>
                  <strong>Smooth UI & Telemetry Gauges:</strong> Responsive animated transitions for force meters and aspect ratio gauges.
                </li>
              </ul>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
