# 🔬 Subject Code: 007
**Subject Name:** Aerodynamic Water Droplet & Fluid Impact Simulator
**Containment Status:** Active

## 📝 Objective
Simulate the complete physical lifecycle of a falling water droplet—from sessile meniscus formation and Rayleigh-Plateau capillary pinch-off at a nozzle, to damped Rayleigh fluid oscillations and aerodynamic oblate flattening in free fall, culminating in a squash entry, crown splash, Worthington rebound jet, and 1D shallow-water pool waves.

## 🧪 Experiment Log
- **Methodology:**
  - **Framework:** React 18 + TypeScript + Vite + Tailwind CSS + Anime.js.
  - **Unified Pendant & Pinch-Off Geometry (`dropletPhysics.ts`):** Replaced disconnected neck/bulb paths with a single continuous 32-node closed Catmull-Rom contour that swells at the nozzle (`forming`) and thins through a Rayleigh-Plateau capillary waist (`stretching`), snapping cleanly with elastic nozzle meniscus recoil and a trailing satellite micro-droplet.
  - **Aerodynamics & Soft-Body Dynamics:** Models gravitational acceleration opposed by quadratic air drag ($F_{\text{drag}} = \frac{1}{2} \rho_{\text{air}} C_d A v^2$), damped Rayleigh quadrupole ($l=2$) and octupole ($l=3$) surface-tension modes, and dynamic-pressure oblate flattening ("hamburger bun" profile) with Shoelace area preservation.
  - **Fluid Impact & Pool Simulation:** 64-node coupled 1D spring-chain pool surface (`PoolWaveState`), velocity-scaled squash entry, expanding crown splash collar, central Worthington rebound jet, and 20 gravity-driven parabolic splash micro-droplets.
  - **High-DPI Canvas Renderer (`DropletCanvas.tsx`):** `devicePixelRatio`-scaled HTML5 Canvas 2D rendering optical lens refraction, volumetric water gradients, internal caustics, Fresnel rim lighting, and multi-layered specular highlights at 60 FPS, while throttling React telemetry HUD updates to ~20 FPS.
  - **Interactive Lab & Diagnostics:** Live telemetry HUD (`PhysicsTelemetry.tsx`) with velocity, acceleration, terminal velocity proximity, Weber/Reynolds numbers, and area preservation; interactive presets (`Earth Atmosphere`, `Apollo 15 Vacuum`, `Dense Atmosphere`, `Argonaut Soft-Body`) and toggles for airflow streamlines, 32-node soft-body mesh, and force vectors (`Fg`, `Fdrag`, `a`, `V`).
- **Observations:**
  - Moving from per-frame SVG React state updates to a `ref`-driven High-DPI Canvas 2D loop eliminated React reconciliation overhead and enabled smooth internal lens refraction and 1D wave rendering at 60 FPS.
  - Sampling the pendant drop and capillary neck as one continuous perimeter eliminated visual seams and knotting during pinch-off.

## 🚀 Quick Start
```bash
cd subject-007-falling-water-droplet
npm install
npm run dev
```

Build for production:
```bash
npm run build
```

## 📊 Outcomes & Analysis
- **Result:** Success
- **Points Awarded:** 95/100

## ⚠️ Researcher Notes
- Real falling raindrops are oblate spheroids rather than pointy teardrops; combining Rayleigh $l=2,3$ snap oscillations with Weber-scaled bottom flattening captures both the initial recoil and terminal-velocity profile.
- Keeping the 1D pool wave simulation stepping continuously across `splashing`, `pause`, and `forming` phases lets surface ripples settle naturally between drips.
