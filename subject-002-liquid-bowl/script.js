/**
 * Subject-002: Advanced Fluid Dynamics Engine
 * 
 * This script handles the interactive physics for the glowing liquid bowl.
 * It uses a spring-based physics model for both the dragging of the container
 * and the sloshing of the fluid surface (modeled via SVG Bezier curves).
 * Spilling is calculated mathematically by finding intersections between the 
 * tilted rim and the fluid surface curve.
 */

const container = document.getElementById('bowl-container');
const bowl = document.getElementById('bowl');
const liquidSvg = document.getElementById('liquid-svg');
const liquidPath = document.getElementById('liquid-path');

// State
let isDragging = false;
let startX = 0, startY = 0;
let currentX = 0, currentY = 0;
let targetX = 0, targetY = 0;
let velocityX = 0, velocityY = 0;
let prevX = 0, prevY = 0;
let prevVelocityX = 0, prevVelocityY = 0;

// Bowl tilt state
let bowlAngle = 0;
let targetTilt = 0;
let currentTilt = 0;

// Liquid volume and wave state
let liquidVolume = 50; // starts at 50% (from top)
const MAX_VOLUME = 95;
let slosh = 0;
let sloshVelocity = 0;
let centerBounce = 0;
let centerBounceVelocity = 0;

// 1. Drag & Drop interactions
container.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.clientX - currentX;
    startY = e.clientY - currentY;
    container.style.cursor = 'grabbing';
});

window.addEventListener('mouseup', () => {
    isDragging = false;
    container.style.cursor = 'grab';
});

window.addEventListener('mousemove', (e) => {
    if (!isDragging) {
        // Map mouseX to tilt (-90 to 90 degrees) to allow pouring
        const normalizedX = (e.clientX / window.innerWidth) * 2 - 1;
        targetTilt = normalizedX * 90;
        return;
    }
    
    targetX = e.clientX - startX;
    targetY = e.clientY - startY;
});

// 2. Particle Spilling System
/**
 * Spawns a glowing liquid particle at the specified world coordinates.
 * @param {number} x - World X coordinate to spawn at.
 * @param {number} y - World Y coordinate to spawn at.
 * @param {number} vx - Initial horizontal velocity.
 * @param {number} vy - Initial vertical velocity.
 */
function spawnParticle(x, y, vx, vy) {
    const particle = document.createElement('div');
    particle.className = 'particle';
    
    const size = Math.random() * 10 + 5;
    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    
    // Get current hue from CSS variable
    const hue = getComputedStyle(document.body).getPropertyValue('--hue') || '0deg';
    particle.style.setProperty('--hue', hue);
    
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    
    document.body.appendChild(particle);
    
    let px = x;
    let py = y;
    let pvx = vx;
    let pvy = vy;
    
    function animateParticle() {
        pvy += 0.5; // Gravity
        px += pvx;
        py += pvy;
        
        particle.style.left = `${px}px`;
        particle.style.top = `${py}px`;
        
        if (py < window.innerHeight + 50) {
            requestAnimationFrame(animateParticle);
        } else {
            particle.remove();
        }
    }
    
    requestAnimationFrame(animateParticle);
}

// 3. Physics Loop
/**
 * Core physics loop executing at 60fps.
 * Handles drag velocity, spring-based fluid sloshing, SVG path updates,
 * visual rotation, and mathematically accurate rim-collision spilling.
 * @param {number} time - Current timestamp from requestAnimationFrame.
 */
function physicsLoop(time) {
    // 1. Position update
    if (isDragging) {
        currentX = targetX;
        currentY = targetY;
    } else {
        velocityX *= 0.9;
        velocityY *= 0.9;
        currentX += velocityX;
        currentY += velocityY;
    }
    
    // True velocity based on actual position change
    velocityX = currentX - prevX;
    velocityY = currentY - prevY;
    prevX = currentX;
    prevY = currentY;
    
    container.style.left = `calc(50% + ${currentX}px)`;
    container.style.top = `calc(50% + ${currentY}px)`;

    // 4. Fluid Dynamics (Wave math)
    const accelerationX = velocityX - prevVelocityX;
    const accelerationY = velocityY - prevVelocityY;
    prevVelocityX = velocityX;
    prevVelocityY = velocityY;

    // The water wants to slosh opposite to acceleration
    sloshVelocity += accelerationX * 1.5;
    sloshVelocity -= slosh * 0.1; // Spring stiffness
    sloshVelocity *= 0.85; // Dampening
    slosh += sloshVelocity;

    // The center bounces dynamically based on violent shaking
    const splashForce = Math.abs(accelerationX) * 0.8 + accelerationY * 0.5;
    centerBounceVelocity += splashForce;
    centerBounceVelocity -= centerBounce * 0.15; // Spring
    centerBounceVelocity *= 0.85; // Dampening
    centerBounce += centerBounceVelocity;

    if (slosh > 150) slosh = 150;
    if (slosh < -150) slosh = -150;
    if (centerBounce > 150) centerBounce = 150;
    
    const baseWaterY = 150 + (liquidVolume * 3);
    const leftY = baseWaterY - slosh;
    const rightY = baseWaterY + slosh;
    
    // Random idle ripples added using time
    const idleRipple = Math.sin(time * 0.003) * 5;
    const centerY = baseWaterY - centerBounce + idleRipple;

    // Draw the SVG wave
    liquidPath.setAttribute('d', `M 0,${leftY} Q 300,${centerY} 600,${rightY} L 600,600 L 0,600 Z`);

    // 5. Visual Rotation & Idle Animation
    const idleTime = time * 0.001;
    let idleBowlAngle = Math.sin(idleTime * Math.PI * 2 / 5) * 10;
    
    currentTilt += (targetTilt - currentTilt) * 0.05;
    
    if (isDragging) {
        idleBowlAngle = 0;
    }

    bowlAngle = (velocityX * 0.2) + currentTilt + idleBowlAngle;
    bowl.style.transform = `rotate(${bowlAngle}deg)`;
    
    // Keep the SVG liquid level with gravity by counter-rotating it
    liquidSvg.style.transform = `translate(-50%, -50%) rotate(${-bowlAngle}deg)`;

    // 6. Spilling Mechanic
    // Evaluate if the rim dips below the fluid surface inside the SVG coordinate space.
    const bowlRad = bowlAngle * Math.PI / 180;
    
    // The rim is at distance 150 straight up in bowl coordinates
    // When the SVG is rotated by -bowlAngle, the rim is effectively rotated by +bowlAngle in SVG space
    const rimX = 300 + 150 * Math.sin(bowlRad);
    const rimY = 300 - 150 * Math.cos(bowlRad);
    
    // Calculate the lowest edge of the rim based on tilt direction
    const sign = Math.sign(bowlAngle) || 1;
    // Rim width is approx 140 (radius 70)
    const spillPointX = rimX + 70 * Math.cos(bowlRad) * sign;
    const spillPointY = rimY + 70 * Math.sin(bowlRad) * sign;

    // Evaluate the Bezier curve Y at spillPointX
    // X(t) = 600 * t => t = X / 600
    // Clamp t between 0 and 1
    const t = Math.max(0, Math.min(1, spillPointX / 600));
    // Y(t) = (1-t)^2 * leftY + 2*(1-t)*t * centerY + t^2 * rightY
    const surfaceY = Math.pow(1 - t, 2) * leftY + 2 * (1 - t) * t * centerY + Math.pow(t, 2) * rightY;

    // If the rim's lowest point is BELOW the fluid surface (i.e. Y is greater), water pours out!
    if (spillPointY > surfaceY && liquidVolume < MAX_VOLUME) {
        liquidVolume += 0.3; // Deplete water
        
        // Find exact world coordinates for particle spawning
        const rimWorldX = 150 * Math.sin(bowlRad);
        const rimWorldY = -150 * Math.cos(bowlRad);
        const spillEdgeWorldX = rimWorldX + sign * 70 * Math.cos(bowlRad);
        const spillEdgeWorldY = rimWorldY + sign * 70 * Math.sin(bowlRad);

        const spawnX = currentX + window.innerWidth/2 + spillEdgeWorldX;
        const spawnY = currentY + window.innerHeight/2 + spillEdgeWorldY;

        // Particles shoot outwards based on tilt
        const pVx = Math.sin(bowlRad) * 10 + (Math.random() - 0.5) * 5;
        const pVy = -Math.cos(bowlRad) * 10 + (Math.random() - 0.5) * 5;
        
        spawnParticle(spawnX, spawnY, velocityX * 0.2 + pVx, velocityY * 0.2 + pVy);
    }
    
    requestAnimationFrame(physicsLoop);
}

// Global Hue shifting
setInterval(() => {
    const currentHue = parseInt(getComputedStyle(document.body).getPropertyValue('--hue') || '0');
    document.body.style.setProperty('--hue', `${(currentHue + 1) % 360}deg`);
}, 100);

requestAnimationFrame(physicsLoop);
