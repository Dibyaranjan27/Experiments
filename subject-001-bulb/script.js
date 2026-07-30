/**
 * Subject-001 Interaction Script
 * This handles the physics of pulling the cord and toggling the light state.
 */

document.addEventListener('DOMContentLoaded', () => {
    const cordHitArea = document.getElementById('cord-hit-area');
    const cordLine = document.getElementById('cord-line');
    const cordKnob = document.getElementById('cord-knob');
    const body = document.body;

    // Base Y coordinate of the knob when at rest
    const baseKnobY = 80;
    // Maximum pixels the cord can be pulled down
    const maxPull = 40; 
    
    let isDragging = false;
    let startY = 0;
    let currentY = baseKnobY;

    /**
     * Updates the SVG coordinates for the cord line and knob
     * @param {number} y - The new Y coordinate for the bottom of the cord
     */
    function updateCordSVG(y) {
        cordLine.setAttribute('y2', y);
        cordKnob.setAttribute('cy', y);
        cordHitArea.setAttribute('y2', y + 20); // Keep hit area covering the knob
    }

    /**
     * Handles the start of a drag event (mouse or touch)
     */
    function startDrag(e) {
        isDragging = true;
        // Normalize event for touch vs mouse
        startY = e.touches ? e.touches[0].clientY : e.clientY;
        
        // Prevent default behavior like scrolling on touch devices
        if(e.type === 'touchstart') e.preventDefault();
    }

    /**
     * Handles the dragging motion
     */
    function drag(e) {
        if (!isDragging) return;

        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const deltaY = clientY - startY;

        // Calculate the new Y, constrained between the base and base + maxPull
        let newY = baseKnobY + deltaY;
        if (newY < baseKnobY) newY = baseKnobY;
        if (newY > baseKnobY + maxPull) newY = baseKnobY + maxPull;

        currentY = newY;
        updateCordSVG(currentY);
    }

    /**
     * Handles the release of the drag
     */
    function endDrag() {
        if (!isDragging) return;
        isDragging = false;

        // If pulled down far enough, toggle the light state
        if (currentY > baseKnobY + (maxPull * 0.5)) {
            // Toggle the 'is-on' class on the body. 
            // The CSS handles all the visual transitions!
            body.classList.toggle('is-on');
        }

        // Animate the cord snapping back to its original position
        snapBack();
    }

    /**
     * Animates the cord returning to the base position using a simple requestAnimationFrame loop
     */
    function snapBack() {
        // A simple easing formula to make it snap back smoothly
        currentY -= (currentY - baseKnobY) * 0.3;
        
        updateCordSVG(currentY);

        // Continue animating until it's very close to the base
        if (currentY > baseKnobY + 0.5) {
            requestAnimationFrame(snapBack);
        } else {
            // Ensure it rests exactly at the base
            currentY = baseKnobY;
            updateCordSVG(currentY);
        }
    }

    // Attach Event Listeners for both Mouse and Touch
    cordHitArea.addEventListener('mousedown', startDrag);
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', endDrag);

    cordHitArea.addEventListener('touchstart', startDrag, { passive: false });
    document.addEventListener('touchmove', drag, { passive: false });
    document.addEventListener('touchend', endDrag);
});
