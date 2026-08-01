// ============================================================================
// SUBJECT-003: FLOWING RIVER (VECTOR STYLE CAUSTICS)
// ============================================================================
// This script generates a highly stylized, gridless water caustic effect 
// that mimics the look of a flat Adobe Illustrator vector illustration.
// It relies on Fractional Brownian Motion (FBM) with overlapping sine waves
// calculated on the GPU, avoiding the rigid appearance of standard Voronoi.
// ============================================================================

const canvas = document.getElementById('water-canvas');

// 1. Create a dedicated WebGL canvas for the background
// We inject it into the river container so it inherits the CSS 3D perspective.
const bgCanvas = document.createElement('canvas');
bgCanvas.style.position = 'absolute';
bgCanvas.style.top = '0';
bgCanvas.style.left = '0';
bgCanvas.style.zIndex = '1';
const riverContainer = document.getElementById('river-container');
riverContainer.insertBefore(bgCanvas, canvas);

// Configure the overlay canvas (which can be used for future 2D interactions)
canvas.style.position = 'absolute';
canvas.style.top = '0';
canvas.style.left = '0';
canvas.style.zIndex = '2';
canvas.style.pointerEvents = 'auto';

const gl = bgCanvas.getContext('webgl');

// --- WebGL Shader Definitions ---

const vertexShaderSource = `
    attribute vec2 a_position;
    void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
    }
`;

const fragmentShaderSource = `
    precision mediump float;
    uniform vec2 u_resolution;
    uniform float u_time;

    // Organic Gridless Caustics Function
    // Uses intersecting sine waves to find areas where the waves cancel out,
    // producing a fluid, web-like pattern without any polygonal grid alignment.
    float caustic(vec2 uv) {
        vec2 p = uv;
        // Apply 3 layers of sine wave distortion (similar to FBM) for perfectly smooth curves
        for(int i = 1; i < 4; i++) {
            vec2 newp = p;
            float fi = float(i);
            // Slow morphing speed (u_time * 0.15) for a calm, gentle water effect
            newp.x += (0.8 / fi) * sin(fi * p.y + u_time * 0.15);
            newp.y += (0.8 / fi) * cos(fi * p.x + u_time * 0.15);
            p = newp;
        }
        // Extract the intersecting waves to form the cellular web lines
        return abs(sin(p.x * 1.5) + sin(p.y * 1.5));
    }

    void main() {
        // Normalize screen coordinates
        vec2 uv = gl_FragCoord.xy / u_resolution.xy;
        uv.x *= u_resolution.x / u_resolution.y;
        
        // Scroll the river down the screen along the Y-axis. 
        // When combined with CSS rotateX, this simulates flowing towards the viewer.
        uv.y += u_time * 0.08;
        
        // Scale to make the texture cells smaller and denser
        uv *= 18.0; 
        
        // Compute the main caustic web pattern
        float v = caustic(uv);
        
        // ULTRA CLEAN 3-COLOR PALETTE (Adobe Illustrator Style)
        // We use exact flat colors to mimic a vector illustration
        vec3 midBlue = vec3(0.24, 0.65, 0.85);  // #3da6d9
        vec3 darkBlue = vec3(0.18, 0.56, 0.76); // #2e8fc2
        vec3 white = vec3(0.95, 0.98, 1.0);     // #f2faff
        
        // Start with the mid blue as the primary background
        vec3 color = midBlue;
        
        // Fill the deep centers of the cells with darker blue for depth
        float centerMask = smoothstep(0.4, 0.8, v);
        color = mix(color, darkBlue, centerMask);
        
        // Draw crisp, thick white lines on the ridges (the actual caustics)
        float lineMask = smoothstep(0.2, 0.05, v);
        color = mix(color, white, lineMask);
        
        gl_FragColor = vec4(color, 1.0);
    }
`;

// --- WebGL Compilation and Setup ---

function compileShader(gl, source, type) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('Shader compile error:', gl.getShaderInfoLog(shader));
    }
    return shader;
}

const program = gl.createProgram();
gl.attachShader(program, compileShader(gl, vertexShaderSource, gl.VERTEX_SHADER));
gl.attachShader(program, compileShader(gl, fragmentShaderSource, gl.FRAGMENT_SHADER));
gl.linkProgram(program);
gl.useProgram(program);

// Define a full-screen quad for the shader to draw onto
const positionBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1.0, -1.0,   1.0, -1.0,  -1.0,  1.0,
    -1.0,  1.0,   1.0, -1.0,   1.0,  1.0
]), gl.STATIC_DRAW);

const positionLocation = gl.getAttribLocation(program, "a_position");
gl.enableVertexAttribArray(positionLocation);
gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

const resolutionLocation = gl.getUniformLocation(program, "u_resolution");
const timeLocation = gl.getUniformLocation(program, "u_time");

// --- Screen Sizing & Rendering Logic ---

const ctx = canvas.getContext('2d');
let width, height;

function resize() {
    // The #river-container is scaled to 200% via CSS to fill the 3D perspective projection.
    // We double the internal canvas resolution to ensure it renders crisply at that scale.
    width = window.innerWidth * 2;
    height = window.innerHeight * 2;
    
    canvas.width = width;
    canvas.height = height;
    
    bgCanvas.width = width;
    bgCanvas.height = height;
    
    gl.viewport(0, 0, width, height);
    gl.uniform2f(resolutionLocation, width, height);
}
window.addEventListener('resize', resize);
resize();

// --- Master Render Loop ---

function animate(time) {
    // Render the procedural WebGL shader
    gl.uniform1f(timeLocation, time * 0.001);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    
    // Clear the 2D canvas (left intact for potential future 2D interactions)
    ctx.clearRect(0, 0, width, height);
    
    requestAnimationFrame(animate);
}

// Start the animation
requestAnimationFrame(animate);
