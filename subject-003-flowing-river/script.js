// --- 2D Interaction Canvas Setup ---
const canvas = document.getElementById('water-canvas');
const ctx = canvas.getContext('2d');

let width, height;
function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
}
window.addEventListener('resize', resize);
resize();

// --- Background Texture Loading ---
const waterTexture = new Image();
waterTexture.src = 'texture.jpg';

// --- Ripple Settings ---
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
        
        // Draw caustic rings (strokes only, no fill)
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
    ctx.clearRect(0, 0, width, height);

    // 1. Draw flowing background using dual panning textures
    if (waterTexture.complete && waterTexture.naturalWidth > 0) {
        const imgW = waterTexture.naturalWidth * 0.7; // Scale image
        const imgH = waterTexture.naturalHeight * 0.7;
        
        // Calculate panning offsets
        const offset1X = (time * 0.02) % imgW;
        const offset1Y = (time * 0.01) % imgH;
        
        const offset2X = (-time * 0.01) % imgW;
        const offset2Y = (-time * 0.015) % imgH;

        // Draw Layer 1
        ctx.globalAlpha = 1.0;
        ctx.globalCompositeOperation = 'source-over';
        for (let x = -imgW + offset1X; x < width + imgW; x += imgW) {
            for (let y = -imgH + offset1Y; y < height + imgH; y += imgH) {
                ctx.drawImage(waterTexture, x, y, imgW, imgH);
            }
        }

        // Draw Layer 2 with 'overlay' blend mode to create beautiful morphing caustics
        ctx.globalAlpha = 0.5;
        ctx.globalCompositeOperation = 'overlay'; // Blend mode!
        for (let x = -imgW + offset2X; x < width + imgW; x += imgW) {
            for (let y = -imgH + offset2Y; y < height + imgH; y += imgH) {
                ctx.drawImage(waterTexture, x, y, imgW, imgH);
            }
        }
        
        // Reset composite operation for ripples
        ctx.globalCompositeOperation = 'source-over';
    } else {
        // Fallback color while loading
        ctx.fillStyle = '#4ca1d5';
        ctx.fillRect(0, 0, width, height);
    }
    
    // 2. Render Interactive Caustic Ripples
    for (let i = 0; i < ripples.length; i++) {
        ripples[i].age += 1;
        ripples[i].draw(ctx, time);
    }
    
    ripples = ripples.filter(r => r.age < r.maxAge);
    
    requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
