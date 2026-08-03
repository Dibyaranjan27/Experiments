/**
 * Subject 004 — Box of Light
 *
 * A Three.js WebGPU experiment featuring a floating, self-illuminating
 * glass cube hovering above a metallic ring surface. Uses TSL (Three
 * Shading Language) for node-based materials and bloom post-processing
 * via MRT (Multiple Render Targets).
 */

import * as THREE from "three";
import * as tsl from "three/tsl";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

import { pass, mrt, output, emissive } from "three/tsl";
import { bloom } from 'three/addons/tsl/display/BloomNode.js';

console.clear();

// ─────────────────────────────────────────────
// Postprocessing — Bloom via MRT emissive pass
// ─────────────────────────────────────────────

/**
 * Custom post-processing pipeline that isolates the emissive channel
 * using MRT and applies a bloom effect on top of the base output.
 */
class Postprocessing extends THREE.PostProcessing {
    constructor(renderer) {
        // Create a scene pass and configure MRT with output + emissive targets
        const scenePass = pass(scene, camera);
        scenePass.setMRT(
            mrt({
                output,
                emissive
            })
        );

        // Extract individual texture nodes from the MRT pass
        const outputPass = scenePass.getTextureNode();
        const emissivePass = scenePass.getTextureNode("emissive");

        // Apply bloom to the emissive channel (strength: 0.2, radius: 0)
        const bloomPass = bloom(emissivePass, 0.2, 0);

        super(renderer);

        // Composite: add bloomed emissive on top of the base render output
        this.outputNode = outputPass.add( bloomPass );
    }
}

// ─────────────────────────────────────────────
// BoxOfLight — Glowing transmissive cube
// ─────────────────────────────────────────────

/**
 * A unit cube made of a transmissive glass-like material with glowing
 * edges. Six SpotLights are mounted on each face to cast light outward.
 * The cube rotates and bobs vertically over time.
 */
class BoxOfLight extends THREE.Mesh{
    constructor(){
        let g = new THREE.BoxGeometry();

        // Node-based physical material: transmissive glass with edge emission
        let m = new THREE.MeshPhysicalNodeMaterial({
            side: THREE.DoubleSide,
            metalness: 0,

            // Fresnel-based roughness: smoother at glancing angles
            roughnessNode: tsl.smoothstep(
                tsl.abs(
                    tsl.dot(
                        tsl.normalView,
                        tsl.positionView.normalize().negate()
                    )
                ),
                0.1,
                0.25
            ).oneMinus(),

            // Glass-like transmission properties
            transmission: 1,
            ior: 1.345,
            thickness: 1,

            // Edge-glow emission: bright lines along UV edges of each face
            emissiveNode: tsl.Fn(() => {
                let uv = tsl.uv().toVar();
                // Distance from center (0.5, 0.5) on each axis
                let absUV = uv.sub(0.5).abs().toVar();
                // Take the max axis distance — forms a square frame pattern
                let maxUV = tsl.max(absUV.x, absUV.y);

                // Sharp edge band between 0.48–0.49 UV distance
                let fn = tsl.smoothstep(0.48, 0.49, maxUV);

                // Blue-white glow, doubled for intensity
                let col = tsl.color(0xaaccff).mul(2);

                return col.mul(fn);
            })()
        });

        super(g, m);

        // Mount a SpotLight on each of the 6 cube faces, pointing outward
        [
            [ 1, 0, 0],
            [-1, 0, 0],
            [ 0, 1, 0],
            [ 0,-1, 0],
            [ 0, 0, 1],
            [ 0, 0,-1]
        ].forEach(l => {
            let v = new THREE.Vector3(...l);
            let light = new THREE.SpotLight(0xaaccff, Math.PI * 10, 10, Math.PI * 0.75, 1, 2);
            light.position.copy(v);
            // Target is 2x the face direction for a wide spread
            light.target.position.copy(v.multiplyScalar(2));
            this.add(light);
            this.add(light.target);
        });

        // Store random initial rotation offsets for organic motion
        this.inits = {
            rot: {
                x: Math.PI * 2 * Math.random(),
                y: Math.PI * 2 * Math.random(),
                z: Math.PI * 2 * Math.random()
            }
        }
    }

    /**
     * Animate the cube: continuous rotation + sinusoidal vertical bob.
     * @param {number} t — elapsed time in seconds
     */
    update(t){
        this.rotation.set(
            this.inits.rot.x + t * 0.4 * Math.PI * 2,
            this.inits.rot.y + t * 0.2 * Math.PI * 2,
            this.inits.rot.z
        )

        // Gentle vertical bobbing: oscillates between ~-0.5 and ~1.0
        this.position.y = 0.25 + Math.sin(t * Math.PI * 2 * 0.125) * 0.75;
    }
}

// ─────────────────────────────────────────────
// HollySurface — Circular metallic ring platform
// ─────────────────────────────────────────────

/**
 * A circular ring (washer/donut) created by extruding a shape with a
 * concentric hole. The surface has a metallic material with a pulsing
 * fresnel edge-glow emission to complement the floating cube.
 */
class HollySurface extends THREE.Mesh{
    constructor(){
        // Ring dimensions
        let innerR = 1.8;
        let outerR = 2;
        let depth = 0.25;
        let bevel = 0.1;   // Bevel/chamfer size on corners

        // Cross-section profile with beveled corners (revolved around Y-axis)
        // Using LatheGeometry instead of ExtrudeGeometry to avoid circular seam
        let profile = [
            new THREE.Vector2(innerR + bevel, 0),        // Bottom-inner (chamfer start)
            new THREE.Vector2(innerR, bevel),             // Inner wall bottom
            new THREE.Vector2(innerR, depth - bevel),     // Inner wall top
            new THREE.Vector2(innerR + bevel, depth),     // Top-inner (chamfer end)
            new THREE.Vector2(outerR - bevel, depth),     // Top-outer (chamfer start)
            new THREE.Vector2(outerR, depth - bevel),     // Outer wall top
            new THREE.Vector2(outerR, bevel),             // Outer wall bottom
            new THREE.Vector2(outerR - bevel, 0),         // Bottom-outer (chamfer end)
        ];

        let g = new THREE.LatheGeometry(profile, 128);

        // Dark metallic material with pulsing fresnel edge glow
        let m = new THREE.MeshPhysicalNodeMaterial({
            color: 0x444444,
            metalness: 0.8,
            roughness: 0.3,
            side: THREE.DoubleSide,

            // Fresnel-based edge emission with time-driven pulse
            emissiveNode: tsl.Fn(() => {
                // Fresnel term: how much the surface faces the camera
                let fresnel = tsl.abs(
                    tsl.dot(
                        tsl.normalView,
                        tsl.positionView.normalize().negate()
                    )
                );
                // Invert: edges glow, flat surfaces stay dark
                let edge = tsl.smoothstep(0.0, 0.4, fresnel).oneMinus();
                // Pulsing intensity: oscillates between 0.4–1.0
                let pulse = tsl.sin(tsl.time.mul(2.0)).mul(0.3).add(0.7);
                // Final blue-tinted edge glow
                let col = tsl.color(0xaaccff).mul(edge).mul(pulse).mul(0.5);
                return col;
            })()
        });

        super(g, m);

        // Tilt the ring slightly toward the camera (not fully flat)
        this.rotation.x = -Math.PI * 0.16;
    }
}

// ─────────────────────────────────────────────
// Scene Setup
// ─────────────────────────────────────────────

let scene = new THREE.Scene();
scene.backgroundNode = tsl.color(0x000000);   // Pure black background

// Camera: 45° FOV, positioned at an elevated angle
let camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100);
camera.position.set(-0.1, 0.25, 1).setLength(5);

// WebGPU renderer with antialiasing and cinematic tone mapping
let renderer = new THREE.WebGPURenderer({ antialias: true });
renderer.setPixelRatio(devicePixelRatio);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

// Initialize bloom post-processing pipeline
let postprocessing = new Postprocessing(renderer);

// Handle window resize
window.addEventListener("resize", (event) => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
});

// ─────────────────────────────────────────────
// Controls
// ─────────────────────────────────────────────

let controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;     // Smooth camera inertia
controls.enablePan = false;        // Disable panning
controls.minDistance = 5;          // Zoom limits
controls.maxDistance = 10;
controls.maxPolarAngle = Math.PI * 0.45;  // Prevent looking below the surface
controls.autoRotate = true;        // Slowly orbit around the scene

// ─────────────────────────────────────────────
// Scene Objects
// ─────────────────────────────────────────────

// Metallic ring platform
let hollySurface = new HollySurface();
scene.add(hollySurface);

// Floating glowing cube, positioned above the ring
let boxOfLight = new BoxOfLight();
boxOfLight.position.set(0, 1, 0);
scene.add(boxOfLight);

// ─────────────────────────────────────────────
// Animation Loop
// ─────────────────────────────────────────────

let clock = new THREE.Clock();

renderer.setAnimationLoop(() => {
    let t = clock.getElapsedTime();
    boxOfLight.update(t);        // Animate cube rotation + bobbing
    controls.update();           // Update orbit controls damping
    postprocessing.render();     // Render scene with bloom
});
