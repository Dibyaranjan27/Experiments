# 🔬 Subject Code: 004
**Subject:** Box of Light
**Status:** ✅ 100% Success
**Key Anomalies:** Luminous, Mesmerizing

## 📝 Objective
To construct a floating, self-illuminating glass cube hovering above a metallic surface with rounded cutouts — featuring real-time bloom post-processing and dynamic edge-glow emission using Three.js WebGPU and TSL (Three Shading Language).

## 🧪 Experiment Log
- **Methodology:**
  - Built with Three.js v0.171.0 WebGPU renderer and TSL node-based materials.
  - A `BoxOfLight` class creates a transmissive glass cube with edge-emissive glow, driven by UV-based smoothstep thresholds.
  - Six `SpotLight` sources are mounted on each face of the cube, casting light outward in all directions.
  - A `HollySurface` class extrudes a square shape with rounded-corner holes using `absarc` paths.
  - Bloom post-processing is applied via MRT (Multiple Render Targets) to isolate and amplify the emissive channel.
- **Observations:**
  - The cube floats and rotates with sinusoidal vertical bobbing.
  - The edge glow on the cube creates a convincing wireframe-on-glass aesthetic.
  - The metallic surface catches and reflects the cube's spotlight projections.

## 📊 Outcomes & Analysis
- **Result:** Perfect Success
- **Points Awarded:** ★★★★★

## ⚠️ Researcher Notes
- Requires a WebGPU-capable browser (Chrome 113+ with flags, or recent Chrome Canary).
- The bloom intensity can be tweaked via the `bloom(emissivePass, 0.2, 0)` parameters in the `Postprocessing` class.
