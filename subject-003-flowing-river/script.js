// --- WebGL Background Setup (Clean Vector Caustics) ---
const canvas = document.getElementById('water-canvas');

// We need the background canvas back for WebGL!
// Let's dynamically create it so we don't have to edit index.html again.
const bgCanvas = document.createElement('canvas');
bgCanvas.style.position = 'absolute';
bgCanvas.style.top = '0';
bgCanvas.style.left = '0';
bgCanvas.style.zIndex = '1';
const riverContainer = document.getElementById('river-container');
riverContainer.insertBefore(bgCanvas, canvas);

// Update water canvas z-index
canvas.style.position = 'absolute';
canvas.style.top = '0';
canvas.style.left = '0';
canvas.style.zIndex = '2';
canvas.style.pointerEvents = 'auto';

const gl = bgCanvas.getContext('webgl');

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

    // Organic Gridless Caustics
    float caustic(vec2 uv) {
        vec2 p = uv;
        // 3 layers of sine wave distortion for perfect smooth curves
        for(int i = 1; i < 4; i++) {
            vec2 newp = p;
            float fi = float(i);
            // Slowed down morphing speed for a calmer effect
            newp.x += (0.8 / fi) * sin(fi * p.y + u_time * 0.15);
            newp.y += (0.8 / fi) * cos(fi * p.x + u_time * 0.15);
            p = newp;
        }
        // Extract the intersecting waves to form a cellular web
        return abs(sin(p.x * 1.5) + sin(p.y * 1.5));
    }

    void main() {
        vec2 uv = gl_FragCoord.xy / u_resolution.xy;
        uv.x *= u_resolution.x / u_resolution.y;
        
        // Scroll the river towards the viewer (down the screen) - slowed down significantly
        uv.y += u_time * 0.08;
        
        // Scale to make the texture cells smaller
        uv *= 18.0; 
        
        // Compute web
        float v = caustic(uv);
        
        // ULTRA CLEAN 3-COLOR PALETTE (Adobe Illustrator Style)
        vec3 midBlue = vec3(0.24, 0.65, 0.85);  // #3da6d9
        vec3 darkBlue = vec3(0.18, 0.56, 0.76); // #2e8fc2
        vec3 white = vec3(0.95, 0.98, 1.0);     // #f2faff
        
        // Start with mid blue
        vec3 color = midBlue;
        
        // Fill the centers with darker blue for depth
        float centerMask = smoothstep(0.4, 0.8, v);
        color = mix(color, darkBlue, centerMask);
        
        // Draw crisp, thick white lines on the ridges
        float lineMask = smoothstep(0.2, 0.05, v);
        color = mix(color, white, lineMask);
        
        gl_FragColor = vec4(color, 1.0);
    }
`;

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

// --- 2D Interaction Canvas Setup (Ripples) ---
const ctx = canvas.getContext('2d');

let width, height;
function resize() {
    // Because the container is scaled 200% to fill the 3D perspective,
    // we set the canvas internal resolution to match the scaled CSS size.
    const containerRect = riverContainer.getBoundingClientRect();
    // For crisp rendering on high-DPI, you might multiply by devicePixelRatio, 
    // but window sizes are fine for this experiment.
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

const colors = {
    outer: 'rgba(255, 255, 255, 0.9)', 
    mid: 'rgba(196, 228, 244, 0.7)',   
    inner: 'rgba(255, 255, 255, 0.5)'  
};

let ripples = [];

class Ripple {
    constructor(x, y, isWake = false) {
        this.x = x;
        this.y = y;
        this.age = 0;
        
        this.maxAge = isWake ? 200 + Math.random() * 80 : 150 + Math.random() * 50;
        this.maxRadius = isWake ? 60 + Math.random() * 30 : 180 + Math.random() * 40;
        this.isWake = isWake;
        
        this.noiseSeed = Math.random() * 1000;
        this.numPoints = 120;
    }

    draw(ctx, time) {
        const progress = this.age / this.maxAge; 
        const scale = 1 - Math.pow(1 - progress, 3);
        const currentRadius = this.maxRadius * scale;
        
        let alpha = 1;
        if (progress > 0.5) {
            alpha = 1 - ((progress - 0.5) / 0.5);
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        
        this.drawWobblyCircle(ctx, currentRadius, colors.outer, time, 0);
        
        if (currentRadius > 15) {
            this.drawWobblyCircle(ctx, currentRadius * 0.7, colors.mid, time, 100);
        }
        
        if (currentRadius > 30) {
            this.drawWobblyCircle(ctx, currentRadius * 0.4, colors.inner, time, 200);
        }
        
        ctx.restore();
    }

    drawWobblyCircle(ctx, radius, color, time, phaseOffset) {
        ctx.beginPath();
        const angleStep = (Math.PI * 2) / this.numPoints;
        
        for (let i = 0; i <= this.numPoints; i++) {
            const angle = i * angleStep;
            
            const wobble1 = Math.sin(angle * 5 + time * 0.002 + this.noiseSeed) * (radius * 0.06);
            const wobble2 = Math.sin(angle * 11 - time * 0.003 + phaseOffset) * (radius * 0.03);
            const wobble3 = Math.sin(angle * 3 + this.noiseSeed * 2) * (radius * 0.1);
            
            const r = radius + wobble1 + wobble2 + wobble3;
            
            const x = this.x + (r * 1.1) * Math.cos(angle); 
            const y = this.y + r * Math.sin(angle);
            
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        
        ctx.closePath();
        
        ctx.lineWidth = radius * 0.03 + 1;
        ctx.strokeStyle = color;
        ctx.stroke();
    }
}

let lastMouseX = -1000;
let lastMouseY = -1000;

window.addEventListener('click', (e) => {
    // Calculate coordinates relative to the transformed 2D plane
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    ripples.push(new Ripple(x, y, false));
});

window.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    
    const dist = Math.hypot(x - lastMouseX, y - lastMouseY);
    
    if (dist > 30) {
        ripples.push(new Ripple(x, y, true));
        lastMouseX = x;
        lastMouseY = y;
    }
});

// --- Master Render Loop ---
function animate(time) {
    // 1. Render Ultra-Clean WebGL Background (Animation ON)
    gl.uniform1f(timeLocation, time * 0.001);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    
    // 2. Clear 2D Canvas 
    ctx.clearRect(0, 0, width, height);
    
    // 3. Render Ripples
    for (let i = 0; i < ripples.length; i++) {
        ripples[i].age += 1;
        ripples[i].draw(ctx, time);
    }
    
    ripples = ripples.filter(r => r.age < r.maxAge);
    
    requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
