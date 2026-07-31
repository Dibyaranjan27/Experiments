const container = document.getElementById('bowl-container');
const bowl = document.getElementById('bowl');
const liquid = document.getElementById('liquid');
const scene = document.getElementById('scene');

// Physics state
let isDragging = false;
let startX = 0, startY = 0;
let currentX = 0, currentY = 0;
let velocityX = 0, velocityY = 0;

// Liquid simulation state
let liquidAngle = 0;
let liquidAngularVelocity = 0;
const SPRING_CONSTANT = 0.05; // Pull back to 0
const DAMPING = 0.92; // Settle speed

// Bowl tilt state
let bowlAngle = 0;
let targetTilt = 0;
let currentTilt = 0;

// Liquid volume state
let liquidVolume = 50; // starts at 50% (from top)
const MAX_VOLUME = 90; // practically empty

// Visual state
let hue = 0;
let lastTime = performance.now();

// Drag Event Listeners
container.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.clientX - currentX;
    startY = e.clientY - currentY;
    container.style.transition = 'none';
});

window.addEventListener('mousemove', (e) => {
    if (!isDragging) {
        // Map mouseX to tilt (-90 to 90 degrees) to allow pouring
        const normalizedX = (e.clientX / window.innerWidth) * 2 - 1;
        targetTilt = normalizedX * 90;
        return;
    }
    
    const prevX = currentX;
    const prevY = currentY;
    
    currentX = e.clientX - startX;
    currentY = e.clientY - startY;
    
    velocityX = currentX - prevX;
    velocityY = currentY - prevY;
});

window.addEventListener('mouseup', () => {
    isDragging = false;
});

// Particle Spawning (Spilling)
function spawnParticle(x, y, vX, vY) {
    const el = document.createElement('div');
    el.classList.add('particle');
    
    const size = 10 + Math.random() * 15;
    el.style.width = `${size}px`;
    el.style.height = `${size}px`;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.setProperty('--hue', `${hue}deg`);
    
    scene.appendChild(el);
    
    let px = x;
    let py = y;
    let pvx = vX + (Math.random() - 0.5) * 10;
    let pvy = vY - Math.random() * 15 - 5;
    
    function animateParticle() {
        pvy += 0.5; // Gravity
        px += pvx;
        py += pvy;
        
        el.style.left = `${px}px`;
        el.style.top = `${py}px`;
        
        if (py > window.innerHeight + 100) {
            el.remove();
        } else {
            requestAnimationFrame(animateParticle);
        }
    }
    requestAnimationFrame(animateParticle);
}

// Main Physics Loop
function physicsLoop(time) {
    const dt = time - lastTime;
    lastTime = time;
    
    // 1. Color shifting over time
    hue = (hue + dt * 0.05) % 360;
    liquid.style.setProperty('--hue', `${hue}deg`);
    
    // 2. Drag physics
    if (!isDragging) {
        velocityX *= 0.9;
        velocityY *= 0.9;
        currentX += velocityX;
        currentY += velocityY;
        
        // Bounce off walls
        const boundX = window.innerWidth / 2 - 150;
        const boundY = window.innerHeight / 2 - 150;
        if (currentX < -boundX) { currentX = -boundX; velocityX *= -0.5; }
        if (currentX > boundX) { currentX = boundX; velocityX *= -0.5; }
        if (currentY < -boundY) { currentY = -boundY; velocityY *= -0.5; }
        if (currentY > boundY) { currentY = boundY; velocityY *= -0.5; }
    }
    
    container.style.transform = `translate(calc(-50% + ${currentX}px), calc(-50% + ${currentY}px))`;
    
    // 3. Slosh Physics
    const targetAngle = -velocityX * 0.8; 
    const force = (targetAngle - liquidAngle) * SPRING_CONSTANT;
    liquidAngularVelocity += force;
    liquidAngularVelocity *= DAMPING;
    liquidAngle += liquidAngularVelocity;
    
    // 4. Spilling Mechanic
    // Liquid surface angle relative to the glass bowl
    const relativeLiquidAngle = -bowlAngle + liquidAngle;
    
    // Threshold depends on volume. If 50% full, it needs a sharp tilt (~60-70deg) to reach the rim.
    // If it's nearly empty (liquidVolume = 90%), it needs almost 90deg tilt.
    const spillThreshold = 60 + (liquidVolume - 50); 
    
    if (Math.abs(relativeLiquidAngle) > spillThreshold && liquidVolume < MAX_VOLUME) {
        const sign = Math.sign(relativeLiquidAngle);
        
        // Decrease volume
        liquidVolume += 0.2;
        liquid.style.setProperty('--liquid-top', `${liquidVolume}%`);
        
        // Calculate the exact world position of the rim
        const bowlRad = bowlAngle * Math.PI / 180;
        // The rim is at (0, -140) relative to bowl center
        const rimOffsetX = 140 * Math.sin(bowlRad);
        const rimOffsetY = -140 * Math.cos(bowlRad);
        
        // Offset to the left or right edge of the rim based on spill direction
        const spillEdgeX = rimOffsetX + (sign * 30 * Math.cos(bowlRad));
        const spillEdgeY = rimOffsetY + (sign * 30 * Math.sin(bowlRad));
        
        const spawnX = currentX + window.innerWidth/2 + spillEdgeX;
        const spawnY = currentY + window.innerHeight/2 + spillEdgeY;
        
        // Particles shoot outwards from the tilted rim
        const pVx = Math.sin(bowlRad) * 10 + (Math.random() - 0.5) * 5;
        const pVy = -Math.cos(bowlRad) * 10 + (Math.random() - 0.5) * 5;
        
        spawnParticle(spawnX, spawnY, velocityX * 0.2 + pVx, velocityY * 0.2 + pVy);
    }
    
    // 5. Visual Rotation
    // Idle animation (5s period)
    const idleTime = time * 0.001;
    let idleBowlAngle = Math.sin(idleTime * Math.PI * 2 / 5) * 15;
    let idleLiquidAngle = Math.sin(idleTime * Math.PI * 2 / 5) * -20;
    
    // Smoothly approach target tilt
    currentTilt += (targetTilt - currentTilt) * 0.05;
    
    // Reduce idle animation if user is dragging or tilting heavily
    if (isDragging) {
        idleBowlAngle = 0;
        idleLiquidAngle = 0;
    }

    bowlAngle = (velocityX * 0.2) + currentTilt + idleBowlAngle;
    bowl.style.transform = `rotate(${bowlAngle}deg)`;
    
    const totalLiquidAngle = liquidAngle + idleLiquidAngle;
    liquid.style.transform = `rotate(${totalLiquidAngle - bowlAngle}deg)`;
    
    requestAnimationFrame(physicsLoop);
}

requestAnimationFrame(physicsLoop);
