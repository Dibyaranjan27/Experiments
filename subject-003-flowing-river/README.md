# Subject-003: Flowing River (WebGL Caustics & 3D Projection)

## Status: 50% Success (Not Bad, Not Success)
*   **Visuals:** We achieved a beautiful, smooth, gridless "Adobe Illustrator" vector aesthetic using a custom sinusoidal FBM WebGL shader with exactly 3 colors and no dark patches. 
*   **Perspective:** Applied CSS 3D perspective to make the water map onto a horizontal plane extending to the horizon, with the shader animated to flow downwards towards the user.
*   **Interaction:** Originally had interactive wakes and ripples on a secondary 2D canvas, but these were ultimately removed as they didn't perfectly gel with the final visual direction the experiment took.

## Experiment Notes
*   **Mathematical Voronoi vs FBM:** Classic Euclidean Voronoi creates rigid, straight-edged grids. Smooth Voronoi (smin) helps, but Fractional Brownian Motion using intersecting sine waves proved to be the most robust way to generate perfectly organic, rounded, gridless cells that look like stylized vector art.
*   **AI Textures:** We attempted to use a generated image texture to save on shader math, but AI generation introduced unwanted dark patches and tiling seams. Pure GLSL remains superior for clean, seamless vector aesthetics.
*   **CSS 3D Projection:** Utilizing `perspective` and `rotateX` on a parent container is a brilliant, lightweight way to project 2D canvases (both WebGL and CanvasRenderingContext2D) into 3D space without needing a heavy engine like Three.js.
