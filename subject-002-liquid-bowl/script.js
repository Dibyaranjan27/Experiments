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
        // Map mouseX to tilt (-15 to 15 degrees)
        const normalizedX = (e.clientX / window.innerWidth) * 2 - 1;
        targetTilt = normalizedX * 15;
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
    if (Math.abs(liquidAngle) > 40 && liquidVolume < MAX_VOLUME) {
        const sign = Math.sign(liquidAngle);
        liquidAngle = sign * 40; // Cap visual angle
        
        // Decrease volume
        liquidVolume += 0.2;
        liquid.style.setProperty('--liquid-top', `${liquidVolume}%`);
        
        // Spill particles from the lower rim
        // When angle is positive, left side of liquid is UP, so it spills from the left (dir = -1)
        const dir = sign * -1; 
        const spawnX = currentX + window.innerWidth/2 + (dir * 100); 
        const spawnY = currentY + window.innerHeight/2 - 150; // top rim
        spawnParticle(spawnX, spawnY, velocityX * 0.5 + dir * 10, velocityY * 0.5 - 10);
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
