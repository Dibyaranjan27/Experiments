const canvas = document.getElementById('water-canvas');
const ctx = canvas.getContext('2d');

let width, height;
function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const colors = {
    bg: '#E8E2D6',     // Light cream
    flow: '#DFD8CB',   // Slightly darker cream for background flow lines
    outer: '#A6C1CB',  // Light blue
    mid: '#587E98',    // Medium blue
    inner: '#273C5A'   // Deep navy
};

// Array to track all active ripples/wakes
let ripples = [];

class Ripple {
    constructor(x, y, isWake = false) {
        this.x = x;
        this.y = y;
        this.age = 0;
        
        // Wakes last a bit longer and are smaller. Clicks are large.
        // User requested "a little long lasting" for wakes (200-300 frames is ~3-5 seconds)
        this.maxAge = isWake ? 250 + Math.random() * 100 : 150 + Math.random() * 50;
        this.maxRadius = isWake ? 60 + Math.random() * 30 : 180 + Math.random() * 40;
        this.isWake = isWake;
        
        // Random seeds to ensure each ripple wobbles uniquely
        this.noiseSeed = Math.random() * 1000;
        this.numPoints = 120; // Resolution of the circle
    }

    draw(ctx, time) {
        const progress = this.age / this.maxAge; // 0 to 1
        
        // Easing function for expansion: fast at start, slowing down
        const scale = 1 - Math.pow(1 - progress, 3);
        const currentRadius = this.maxRadius * scale;
        
        // Fade out smoothly at the end of life
        let alpha = 1;
        if (progress > 0.6) {
            alpha = 1 - ((progress - 0.6) / 0.4);
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        
        // Draw the 3 distinct color bands found in the reference image
        
        // Outer layer (Light Blue)
        this.drawWobblyCircle(ctx, currentRadius, colors.outer, time, 0);
        
        // Mid layer (Medium Blue)
        if (currentRadius > 15) {
            this.drawWobblyCircle(ctx, currentRadius * 0.7, colors.mid, time, 100);
        }
        
        // Inner layer (Navy)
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
            
            // Generate organic, wobbly edges using multiple overlaid sine waves
            // time makes it undulate, noiseSeed makes each ripple unique
            const wobble1 = Math.sin(angle * 5 + time * 0.002 + this.noiseSeed) * (radius * 0.06);
            const wobble2 = Math.sin(angle * 11 - time * 0.003 + phaseOffset) * (radius * 0.03);
            const wobble3 = Math.sin(angle * 3 + this.noiseSeed * 2) * (radius * 0.1);
            
            const r = radius + wobble1 + wobble2 + wobble3;
            
            // Slightly stretch horizontally to mimic the flow of a river
            const x = this.x + (r * 1.3) * Math.cos(angle); 
            const y = this.y + r * Math.sin(angle);
            
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        
        ctx.closePath();
        
        // Fill the solid color
        ctx.fillStyle = color;
        ctx.fill();
        
        // Draw a thick background-colored stroke to create gaps between layers 
        // mimicking the woven/painted look of the reference
        ctx.lineWidth = radius * 0.04 + 1;
        ctx.strokeStyle = colors.bg;
        ctx.stroke();
    }
}

// Interactivity
let lastMouseX = -1000;
let lastMouseY = -1000;

window.addEventListener('click', (e) => {
    ripples.push(new Ripple(e.clientX, e.clientY, false));
});

window.addEventListener('mousemove', (e) => {
    const dist = Math.hypot(e.clientX - lastMouseX, e.clientY - lastMouseY);
    
    // Spawn a wake ripple every time the mouse moves 30 pixels
    if (dist > 30) {
        ripples.push(new Ripple(e.clientX, e.clientY, true));
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
    }
});

// Background River Flow
function drawBackgroundFlow(time) {
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, width, height);
    
    // Draw gentle horizontal flowing lines
    ctx.strokeStyle = colors.flow;
    ctx.lineWidth = 1.5;
    
    // Draw a wavy line every 40 pixels down the screen
    for (let i = 0; i < height + 50; i += 40) {
        ctx.beginPath();
        for (let x = 0; x < width + 50; x += 50) {
            // Lines wave over time and space
            const yOffset = Math.sin(x * 0.005 + time * 0.001 + i) * 15;
            if (x === 0) ctx.moveTo(x, i + yOffset);
            else ctx.lineTo(x, i + yOffset);
        }
        ctx.stroke();
    }
}

// Render Loop
function animate(time) {
    // 1. Draw river base
    drawBackgroundFlow(time);
    
    // 2. Sort ripples so older ones are drawn first (newer wakes overlap them)
    // Actually, preserving array order is fine since we push newer ones to the end
    
    // 3. Update and draw all active ripples
    for (let i = 0; i < ripples.length; i++) {
        ripples[i].age += 1;
        ripples[i].draw(ctx, time);
    }
    
    // 4. Garbage collect dead ripples
    ripples = ripples.filter(r => r.age < r.maxAge);
    
    requestAnimationFrame(animate);
}

// Start simulation
requestAnimationFrame(animate);
