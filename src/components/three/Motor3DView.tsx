/**
 * Motor3DView.tsx
 *
 * React 18 component that renders a BLDC motor 3D scene using plain three.js
 * (no react-three-fiber). Manages renderer, scene, camera, OrbitControls,
 * CSS2DRenderer for labels, and ResizeObserver for container resizing.
 */

import { useRef, useEffect } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import {
  buildMotorScene,
  applyExplode,
  applyCutaway,
  disposeGroup,
  CUTAWAY_PLANES,
  type MotorBuildResult,
} from "./motor-3d-builder";

// ---------------------------------------------------------------------------
// Public interface
// ---------------------------------------------------------------------------

export interface Motor3DViewProps {
  inputs: MotorInputs;
  derived: MotorDerived;
  /** Mechanical rotor angle in degrees — rotates rotor group about Z */
  rotorAngleDeg?: number;
  /** When true, rotor spins continuously (~40 deg/s visual) */
  spinning?: boolean;
  /** Exploded-assembly factor 0..1 */
  explode?: number;
  /** Quarter cutaway to expose internals */
  cutaway?: boolean;
  /** Show part name labels */
  showLabels?: boolean;
  className?: string;
}

// ---------------------------------------------------------------------------
// Label styles (injected once)
// ---------------------------------------------------------------------------

const LABEL_STYLE = `
.motor3d-label {
  background: rgba(15,23,42,0.88);
  border: 1px solid #475569;
  border-left: 3px solid #64748b;
  color: #e2e8f0;
  font: 11px/1.4 system-ui, sans-serif;
  border-radius: 3px;
  padding: 2px 7px;
  white-space: nowrap;
  pointer-events: none;
  user-select: none;
  box-shadow: 0 1px 4px rgba(0,0,0,0.5);
}
`;

let labelStyleInjected = false;
function injectLabelStyle() {
  if (labelStyleInjected) return;
  labelStyleInjected = true;
  const el = document.createElement("style");
  el.textContent = LABEL_STYLE;
  document.head.appendChild(el);
}

// ---------------------------------------------------------------------------
// Per-instance mutable state (held in a ref, not React state)
// ---------------------------------------------------------------------------

interface ThreeState {
  renderer: THREE.WebGLRenderer;
  labelRenderer: CSS2DRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  rafId: number;
  spinAngle: number;
  motorBuild: MotorBuildResult | null;
  rotorGroup: THREE.Group | null;
  labelObjects: CSS2DObject[];
  resizeObserver: ResizeObserver;
  /** Camera has been framed once; later rebuilds must not stomp user orbit. */
  framedOnce: boolean;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function Motor3DView({
  inputs,
  derived,
  rotorAngleDeg = 0,
  spinning = false,
  explode = 0,
  cutaway = false,
  showLabels = false,
  className,
}: Motor3DViewProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<ThreeState | null>(null);

  // Prop refs so the RAF loop always reads the latest values without re-creating
  const spinningRef = useRef(spinning);
  const rotorAngleRef = useRef(rotorAngleDeg);
  const explodeRef = useRef(explode);
  const cutawayRef = useRef(cutaway);
  const showLabelsRef = useRef(showLabels);

  spinningRef.current = spinning;
  rotorAngleRef.current = rotorAngleDeg;
  explodeRef.current = explode;
  cutawayRef.current = cutaway;
  showLabelsRef.current = showLabels;

  // --------------------------------------------------------------------------
  // Initialize THREE once when the container mounts
  // --------------------------------------------------------------------------
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    injectLabelStyle();

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 600;

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      logarithmicDepthBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.setClearColor(0x0b1220, 1);
    renderer.shadowMap.enabled = false;
    renderer.localClippingEnabled = true;
    // ACES filmic tone mapping for studio product-shot look
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // CSS2D label renderer
    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(w, h);
    labelRenderer.domElement.style.position = "absolute";
    labelRenderer.domElement.style.top = "0";
    labelRenderer.domElement.style.left = "0";
    labelRenderer.domElement.style.pointerEvents = "none";
    container.appendChild(labelRenderer.domElement);

    // Scene
    const scene = new THREE.Scene();
    scene.background = null; // transparent — renderer.setClearColor handles it

    // Lighting — brightened studio rig
    // Hemisphere: sky blue / dark ground
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.9);
    scene.add(hemi);

    // Key light: warm white, upper-front-left
    const keyLight = new THREE.DirectionalLight(0xfff8f0, 1.6);
    keyLight.position.set(-1.2, 1.5, 1.8).normalize().multiplyScalar(80);
    scene.add(keyLight);

    // Fill light: cooler, from the right
    const fillLight = new THREE.DirectionalLight(0xf3e8dd, 1.05);
    fillLight.position.set(1.5, 0.6, 0.9).normalize().multiplyScalar(80);
    scene.add(fillLight);

    // Rim light: blue-white, from behind/above
    const rimLight = new THREE.DirectionalLight(0x9ec8ff, 0.8);
    rimLight.position.set(0.2, 1.2, -2.0).normalize().multiplyScalar(80);

    // Interior fill: lifts bores, slot cavities and the inside of the bell
    const innerLight = new THREE.PointLight(0xbfd7ff, 0.6, 0, 0);
    innerLight.position.set(0, 0, 0);
    scene.add(innerLight);
    scene.add(rimLight);

    // Camera — 3/4 hero view: azimuth ~35°, elevation ~22°
    // Z is stack axis; X/Y are radial.
    // azimuth=35° from +Z axis in XZ-plane, elevation=22° above XY-plane.
    const aspect = w / h;
    const camera = new THREE.PerspectiveCamera(38, aspect, 0.5, 2000);
    const motorR = inputs.motorOD / 2;
    const stackLen = inputs.stackLength;
    // Frame the full motor (both radial and axial extent) with 15% margin
    const motorExtent = Math.max(motorR * 2, stackLen);
    const fovRad = (38 * Math.PI) / 180;
    const camDist = (motorExtent / 2 / Math.tan(fovRad / 2)) * 1.15 * 2;
    // Spherical → Cartesian: azimuth 35° (in XZ plane from +Z), elevation 22°
    const azRad = (62 * Math.PI) / 180;
    const elRad = (22 * Math.PI) / 180;
    camera.position.set(
      camDist * Math.sin(azRad) * Math.cos(elRad),
      camDist * Math.sin(elRad),
      camDist * Math.cos(azRad) * Math.cos(elRad),
    );
    camera.lookAt(0, 0, 0);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = motorR * 1.2;
    controls.maxDistance = camDist * 3;
    controls.target.set(0, 0, 0);

    // Faint ground shadow plane
    const groundGeo = new THREE.PlaneGeometry(motorR * 6, motorR * 6);
    const groundMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -stackLen * 0.8;
    scene.add(ground);

    const state: ThreeState = {
      renderer,
      labelRenderer,
      scene,
      camera,
      controls,
      rafId: 0,
      spinAngle: 0,
      motorBuild: null,
      rotorGroup: null,
      labelObjects: [],
      framedOnce: false,
      resizeObserver: new ResizeObserver(() => {
        const nw = container.clientWidth;
        const nh = container.clientHeight;
        if (nw === 0 || nh === 0) return;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
        labelRenderer.setSize(nw, nh);
      }),
    };

    state.resizeObserver.observe(container);
    stateRef.current = state;

    return () => {
      cancelAnimationFrame(state.rafId);
      state.resizeObserver.disconnect();
      if (state.motorBuild) {
        disposeGroup(state.motorBuild.group);
      }
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      labelRenderer.domElement.remove();
      stateRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run once on mount

  // --------------------------------------------------------------------------
  // Rebuild motor geometry when inputs/derived change
  // --------------------------------------------------------------------------
  useEffect(() => {
    const state = stateRef.current;
    if (!state) return;

    // Dispose old build
    if (state.motorBuild) {
      state.scene.remove(state.motorBuild.group);
      disposeGroup(state.motorBuild.group);
    }
    // Remove old labels
    for (const lo of state.labelObjects) {
      lo.parent?.remove(lo);
      lo.element.remove();
    }
    state.labelObjects = [];

    // Build new scene
    const build = buildMotorScene(inputs, derived);
    state.motorBuild = build;
    state.scene.add(build.group);
    state.rotorGroup = build.parts["rotor"] ?? null;

    // Apply initial explode/cutaway
    applyExplode(build, explodeRef.current ?? 0);
    applyCutaway(build.group, cutawayRef.current ?? false, CUTAWAY_PLANES);

    // Create CSS2D label objects
    for (const anchor of build.labelAnchors) {
      const div = document.createElement("div");
      div.className = "motor3d-label";
      div.textContent = anchor.name;
      const labelObj = new CSS2DObject(div);
      anchor.object.add(labelObj);
      labelObj.visible = showLabelsRef.current ?? false;
      state.labelObjects.push(labelObj);
    }

    // Fit camera to motor size — 3/4 hero view matching mount-time rig
    const motorR = inputs.motorOD / 2;
    const stackLen = inputs.stackLength;
    const motorExtent = Math.max(motorR * 2, stackLen);
    const fovRad2 = (38 * Math.PI) / 180;
    const camDist = (motorExtent / 2 / Math.tan(fovRad2 / 2)) * 1.15 * 2;
    const azRad2 = (62 * Math.PI) / 180;
    const elRad2 = (22 * Math.PI) / 180;
    const cam = state.camera;
    if (!state.framedOnce) {
      cam.position.set(
        camDist * Math.sin(azRad2) * Math.cos(elRad2),
        camDist * Math.sin(elRad2),
        camDist * Math.cos(azRad2) * Math.cos(elRad2),
      );
      state.framedOnce = true;
    }
    cam.near = Math.max(0.5, camDist * 0.01);
    cam.far = camDist * 10;
    cam.updateProjectionMatrix();
    state.controls.minDistance = motorR * 1.2;
    state.controls.maxDistance = camDist * 3;
    state.controls.target.set(0, 0, 0);
    state.controls.update();

    // Start / restart RAF loop
    cancelAnimationFrame(state.rafId);
    let lastTime = performance.now();

    // Capture non-null reference for the closure
    const s = state;

    function loop(now: number) {
      s.rafId = requestAnimationFrame(loop);
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      // Spinning
      const rg = s.rotorGroup;
      if (rg) {
        if (spinningRef.current) {
          s.spinAngle += (40 * Math.PI) / 180 * dt;
          rg.rotation.z = s.spinAngle;
        } else {
          rg.rotation.z = (rotorAngleRef.current * Math.PI) / 180;
        }
      }

      // Explode
      if (s.motorBuild) {
        applyExplode(s.motorBuild, explodeRef.current ?? 0);
      }

      // Cutaway
      if (s.motorBuild) {
        applyCutaway(s.motorBuild.group, cutawayRef.current ?? false, CUTAWAY_PLANES);
      }

      // Label visibility
      for (const lo of s.labelObjects) {
        lo.visible = showLabelsRef.current ?? false;
      }

      s.controls.update();
      s.renderer.render(s.scene, s.camera);
      s.labelRenderer.render(s.scene, s.camera);
    }

    s.rafId = requestAnimationFrame(loop);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputs, derived]);

  // --------------------------------------------------------------------------
  // Render
  // --------------------------------------------------------------------------
  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        background: "#0b1220",
        overflow: "hidden",
      }}
    />
  );
}
