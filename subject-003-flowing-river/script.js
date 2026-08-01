// --- WebGL Background Setup (Caustics) ---
const bgCanvas = document.getElementById('bg-canvas');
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

    // Hash function for random noise
    vec2 hash2(vec2 p) {
        return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);
    }

    // Voronoi distance function (returns distance to cell border)
    float voronoi(vec2 x, float time_offset) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        
        float m_dist1 = 8.0;
        float m_dist2 = 8.0;
        
        for (int j = -1; j <= 1; j++) {
            for (int i = -1; i <= 1; i++) {
                vec2 g = vec2(float(i), float(j));
                vec2 o = hash2(n + g);
                // Animate point
                o = 0.5 + 0.5 * sin(u_time * 0.5 + time_offset + 6.2831 * o);
                vec2 r = g + o - f;
                float d = length(r); // Use true length for uniform line thickness
                
                if (d < m_dist1) {
                    m_dist2 = m_dist1;
                    m_dist1 = d;
                } else if (d < m_dist2) {
                    m_dist2 = d;
                }
            }
        }
        // Return distance difference between 1st and 2nd closest points (forms borders)
        return m_dist2 - m_dist1; 
    }

    void main() {
        vec2 uv = gl_FragCoord.xy / u_resolution.xy;
        uv.x *= u_resolution.x / u_resolution.y;
        
        // Scale of the cells
        uv *= 5.0; 
        
        // Domain Warping: distort the UV space with sine waves to make lines curvy and organic
        vec2 warp = vec2(
            sin(uv.y * 3.0 + u_time * 0.4) * 0.2 + sin(uv.x * 5.0 - u_time * 0.2) * 0.1,
            cos(uv.x * 3.0 + u_time * 0.4) * 0.2 + cos(uv.y * 5.0 - u_time * 0.2) * 0.1
        );
        uv += warp;
        
        // Compute caustics
        float v = voronoi(uv, 0.0);
        // Compute a shadow layer slightly offset in time and space
        float v_shadow = voronoi(uv + vec2(0.3, 0.3), 2.0);
        
        // Palette matching the reference image
        vec3 baseColor = vec3(0.3, 0.63, 0.84);     // #4ca1d5 (Medium Blue)
        vec3 shadowColor = vec3(0.15, 0.45, 0.65);  // Darker Blue
        vec3 lineColor = vec3(0.85, 0.95, 1.0);     // Light Cyan/White
        
        // Mix shadow
        float shadowMask = smoothstep(0.07, 0.0, v_shadow);
        vec3 color = mix(baseColor, shadowColor, shadowMask * 0.4);
        
        // Mix main lines
        float lineMask = smoothstep(0.04, 0.0, v);
        color = mix(color, lineColor, lineMask);
        
        // Soft centers
        float centerMask = smoothstep(0.1, 0.6, v);
        color = mix(color, baseColor * 1.2, centerMask * 0.3);
        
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

// --- 2D Interaction Canvas Setup (Ripples & Wakes) ---
const canvas = document.getElementById('water-canvas');
const ctx = canvas.getContext('2d');

let width, height;
function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    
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
    outer: 'rgba(255, 255, 255, 0.8)', // bright caustic line
    mid: 'rgba(196, 228, 244, 0.7)',   // light cyan
    inner: 'rgba(255, 255, 255, 0.5)'  // fainter white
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
        
        // Draw caustic rings (strokes only, no fill, to overlay on the WebGL background)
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
        
        // Draw the ring as a thick caustic line
        ctx.lineWidth = radius * 0.03 + 1;
        ctx.strokeStyle = color;
        ctx.stroke();
    }
}

let lastMouseX = -1000;
let lastMouseY = -1000;

window.addEventListener('click', (e) => {
    ripples.push(new Ripple(e.clientX, e.clientY, false));
});

window.addEventListener('mousemove', (e) => {
    const dist = Math.hypot(e.clientX - lastMouseX, e.clientY - lastMouseY);
    
    if (dist > 30) {
        ripples.push(new Ripple(e.clientX, e.clientY, true));
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
    }
});

// --- Master Render Loop ---
function animate(time) {
    // 1. Render WebGL Background
    gl.uniform1f(timeLocation, time * 0.001);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    
    // 2. Clear 2D Canvas (Transparent so WebGL shows through)
    ctx.clearRect(0, 0, width, height);
    
    // 3. Render Interactive Caustic Ripples
    for (let i = 0; i < ripples.length; i++) {
        ripples[i].age += 1;
        ripples[i].draw(ctx, time);
    }
    
    ripples = ripples.filter(r => r.age < r.maxAge);
    
    requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
