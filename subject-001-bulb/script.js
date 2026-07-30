/**
 * Subject-001 Interactive Physics
 */
document.addEventListener('DOMContentLoaded', () => {
    const cordHitArea = document.getElementById('cord-hit-area');
    const cordPath = document.getElementById('cord-path');
    const cordKnob = document.getElementById('cord-knob');
    const body = document.body;
    const magicWord = document.getElementById('magic-word');

    // Words to cycle through
    const words = ['imagine', 'create', 'innovation', 'inspire', 'enjoy'];
    let currentWordIndex = 0;
    
    // Physics & Coordinate variables
    // SVG coordinate space is 0 to 100 wide
    const startX = 50; 
    const startY = 0;  // Top of the cord (attached to bulb)
    
    const restKnobX = 50;
    const restKnobY = 80;
    
    let knobX = restKnobX;
    let knobY = restKnobY;
    
    // Physics velocity and tracking
    let vx = 0;
    let vy = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let initialKnobX = 0;
    let initialKnobY = 0;

    // Toggle threshold
    const pullThreshold = restKnobY + 25; 
    let hasToggledThisPull = false;

    /**
     * Updates the SVG path and knob position.
     * Uses a Quadratic Bezier Curve (Q) to simulate bending.
     * The control point is dynamically calculated based on the knob's position.
     */
    function renderCord() {
        // Control point calculation: 
        // We pull the control point slightly in the direction of the drag to create a curve
        const controlX = startX + (knobX - startX) * 0.8;
        const controlY = startY + (knobY - startY) * 0.5;

        // Path: Move to start -> Curve to knob via control point
        const pathData = `M${startX},${startY} Q${controlX},${controlY} ${knobX},${knobY}`;
        cordPath.setAttribute('d', pathData);

        // Update knob circle and hit area
        cordKnob.setAttribute('cx', knobX);
        cordKnob.setAttribute('cy', knobY);
        cordHitArea.setAttribute('cx', knobX);
        cordHitArea.setAttribute('cy', knobY);
    }

    // --- Input Handling ---

    function startDrag(e) {
        isDragging = true;
        hasToggledThisPull = false;
        
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        
        dragStartX = clientX;
        dragStartY = clientY;
        initialKnobX = knobX;
        initialKnobY = knobY;
        
        // Stop any current physics momentum
        vx = 0;
        vy = 0;
        
        if (e.type === 'touchstart') e.preventDefault();
    }

    function drag(e) {
        if (!isDragging) return;

        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        
        // Calculate drag delta
        // We divide by a factor to convert screen pixels to SVG coordinate scale roughly
        const deltaX = (clientX - dragStartX) * 0.3;
        const deltaY = (clientY - dragStartY) * 0.3;

        // Add resistance/tension so it gets harder to pull the further you go
        knobX = initialKnobX + deltaX;
        
        // Constrain Y to not go above the bulb base, and apply tension moving downwards
        let calculatedY = initialKnobY + deltaY;
        if (calculatedY < startY + 20) calculatedY = startY + 20; 
        
        // As you pull down, it stretches less and less (elastic tension)
        if (calculatedY > restKnobY) {
           const stretch = calculatedY - restKnobY;
           knobY = restKnobY + (stretch * 0.6); // Dampen the pull
        } else {
           knobY = calculatedY;
        }

        // Check for toggle
        if (knobY > pullThreshold && !hasToggledThisPull) {
            toggleLight();
            hasToggledThisPull = true;
        }

        renderCord();
    }

    function endDrag() {
        if (!isDragging) return;
        isDragging = false;
        
        // Start the physics animation loop
        requestAnimationFrame(springPhysics);
    }

    function toggleLight() {
        const isCurrentlyOn = body.classList.contains('is-on');
        
        if (!isCurrentlyOn) {
            // Turning ON: Cycle to the next word
            currentWordIndex = (currentWordIndex + 1) % words.length;
            magicWord.textContent = words[currentWordIndex];
        }
        
        body.classList.toggle('is-on');
    }

    // --- Physics Engine ---

    /**
     * Simulates elastic spring physics to bounce the cord back to its rest position.
     */
    function springPhysics() {
        if (isDragging) return; // Stop if user grabbed it again

        const stiffness = 0.15;  // How hard the spring pulls back
        const damping = 0.82;    // How fast it loses energy (friction)

        // Calculate force (distance from rest * stiffness)
        const forceX = (restKnobX - knobX) * stiffness;
        const forceY = (restKnobY - knobY) * stiffness;

        // Apply force to velocity
        vx += forceX;
        vy += forceY;

        // Apply damping
        vx *= damping;
        vy *= damping;

        // Apply velocity to position
        knobX += vx;
        knobY += vy;

        renderCord();

        // Continue loop if it's still moving significantly
        if (Math.abs(vx) > 0.01 || Math.abs(vy) > 0.01 || Math.abs(knobX - restKnobX) > 0.01 || Math.abs(knobY - restKnobY) > 0.01) {
            requestAnimationFrame(springPhysics);
        } else {
            // Settle exactly at rest
            knobX = restKnobX;
            knobY = restKnobY;
            renderCord();
        }
    }

    // Event Listeners
    cordHitArea.addEventListener('mousedown', startDrag);
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', endDrag);

    cordHitArea.addEventListener('touchstart', startDrag, { passive: false });
    document.addEventListener('touchmove', drag, { passive: false });
    document.addEventListener('touchend', endDrag);

    // Initial render
    renderCord();
});
