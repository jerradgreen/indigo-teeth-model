/**
 * DentalCanvas — loads the real Meshy GLB dental model with Three.js
 *
 * Design: Indigo Institute brand — deep navy bg, PBR lighting
 * Interaction:
 *   - Hover over any tooth → tooltip shows UNS number + name near cursor
 *   - Click tooth (explore/quiz mode) → identifies tooth
 *   - Quiz mode: highlighted tooth glows orange
 *   - Reset View button snaps camera back to default
 *   - Calibration Mode (Shift+C): click to place anchors for each tooth 1→32
 *     then export JSON to get exact world positions
 */

import { useEffect, useRef, useState, useCallback, forwardRef, useImperativeHandle } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TOOTH_DATA } from "@/lib/toothData";

const GLB_URL = "/manus-storage/dental-model_34653bd4.glb";

// ─── CALIBRATED TOOTH ANCHOR POSITIONS ────────────────────────────────────────
// These are the exact 3D world positions of each tooth crown, placed via
// Calibration Mode (Shift+C). Update by running calibration and pasting the
// exported JSON here.
// Format: toothNumber → [x, y, z] in world space (after model transform)
const CALIBRATED_ANCHORS: Record<number, [number, number, number]> = {
  1: [0.1577, 0.1242, -0.0263],
  2: [0.1546, 0.1198, 0.0061],
  3: [0.1515, 0.1154, 0.0385],
  4: [0.139, 0.1117, 0.0882],
  5: [0.1238, 0.1022, 0.127],
  6: [0.104, 0.0934, 0.1702],
  7: [0.0685, 0.0921, 0.2028],
  8: [0.0254, 0.0872, 0.218],
  9: [-0.0278, 0.091, 0.2179],
  10: [-0.0744, 0.0965, 0.199],
  11: [-0.1035, 0.0933, 0.1709],
  12: [-0.1203, 0.1025, 0.1328],
  13: [-0.1413, 0.1142, 0.0819],
  14: [-0.1513, 0.1199, 0.0401],
  15: [-0.1561, 0.1277, -0.0028],
  16: [-0.1609, 0.1355, -0.0457],
  17: [-0.137, 0.1164, -0.084],
  18: [-0.1342, 0.072, -0.0284],
  19: [-0.1314, 0.0276, 0.0272],
  20: [-0.1175, 0.0044, 0.0655],
  21: [-0.1034, -0.0205, 0.1014],
  22: [-0.0885, -0.0407, 0.133],
  23: [-0.0499, -0.0549, 0.1555],
  24: [-0.0164, -0.0563, 0.1642],
  25: [0.0187, -0.058, 0.1627],
  26: [0.0552, -0.0518, 0.1549],
  27: [0.0837, -0.0434, 0.1379],
  28: [0.1044, -0.0196, 0.0995],
  29: [0.1163, 0.004, 0.0689],
  30: [0.1318, 0.0269, 0.0298],
  31: [0.137, 0.0618, -0.026],
  32: [0.1422, 0.0967, -0.0818],
};

// Radius threshold: how close the raycast hit must be to an anchor to count
const ANCHOR_MATCH_RADIUS = 0.07;

export type InteractionMode = "explore" | "quiz";

export interface DentalCanvasRef {
  highlightToothForQuiz: (toothNumber: number) => void;
  resetHighlights: () => void;
  showCorrect: (toothNumber: number) => void;
  showIncorrect: (toothNumber: number) => void;
  toggleJaw: () => void;
  toggleLabels: (visible: boolean) => void;
  isJawOpen: () => boolean;
  resetView: () => void;
}

interface DentalCanvasProps {
  mode: InteractionMode;
  onToothClick?: (toothNumber: number, toothName: string) => void;
  showLabels?: boolean;
  canvasHeight?: number; // explicit pixel height from parent — used to scale badges
}

interface HoverTooltip {
  toothNum: number;
  toothName: string;
  x: number;
  y: number;
}

interface CalibAnchor {
  toothNum: number;
  pos: THREE.Vector3;
}

const DentalCanvas = forwardRef<DentalCanvasRef, DentalCanvasProps>(
  ({ mode, onToothClick, showLabels = true, canvasHeight }, ref) => {
    const mountRef = useRef<HTMLDivElement>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const modelRef = useRef<THREE.Object3D | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const animFrameRef = useRef<number>(0);
    const meshesRef = useRef<THREE.Mesh[]>([]);

    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    // Onboarding hint: show once on first visit, dismiss on first drag/touch
    const [showHint, setShowHint] = useState(() => {
      try { return !localStorage.getItem("dental_hint_seen"); } catch { return true; }
    });
    const [hintFading, setHintFading] = useState(false);
    const dismissHint = useCallback(() => {
      setHintFading(true);
      setTimeout(() => {
        setShowHint(false);
        try { localStorage.setItem("dental_hint_seen", "1"); } catch { /* noop */ }
      }, 600);
    }, []);
    const [highlightedTooth, setHighlightedTooth] = useState<number | null>(null);
    const [quizTooth, setQuizTooth] = useState<number | null>(null);
    const [labelsVisible, setLabelsVisible] = useState(showLabels);
    const [hoverTooltip, setHoverTooltip] = useState<HoverTooltip | null>(null);

    // Calibration state
    const [calibMode, setCalibMode] = useState(false);
    const [calibAnchors, setCalibAnchors] = useState<CalibAnchor[]>([]);
    const [calibNextTooth, setCalibNextTooth] = useState(1);
    const calibModeRef = useRef(false);
    const calibAnchorsRef = useRef<CalibAnchor[]>([]);
    const calibNextToothRef = useRef(1);
    const calibSpheresRef = useRef<THREE.Mesh[]>([]);

    const modeRef = useRef<InteractionMode>(mode);
    const isDraggingRef = useRef(false);
    const mouseDownPosRef = useRef({ x: 0, y: 0 });
    const jawOpenRef = useRef(true);
    const defaultCameraRef = useRef<{ position: THREE.Vector3; target: THREE.Vector3 } | null>(null);
    const originalMaterialsRef = useRef<Map<THREE.Mesh, THREE.Material>>(new Map());
    const highlightMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null);
    const quizMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null);
    const labelsVisibleRef = useRef(showLabels);
    const hoverThrottleRef = useRef<number>(0);

    // Build anchor map from CALIBRATED_ANCHORS
    const anchorMap = useRef<Map<number, THREE.Vector3>>(new Map());

    useEffect(() => {
      anchorMap.current = new Map(
        Object.entries(CALIBRATED_ANCHORS).map(([k, [x, y, z]]) => [
          parseInt(k),
          new THREE.Vector3(x, y, z),
        ])
      );
    }, []);

    useEffect(() => { modeRef.current = mode; }, [mode]);
    useEffect(() => {
      setLabelsVisible(showLabels);
      labelsVisibleRef.current = showLabels;
    }, [showLabels]);

    // Keep calib refs in sync
    useEffect(() => { calibModeRef.current = calibMode; }, [calibMode]);
    useEffect(() => { calibAnchorsRef.current = calibAnchors; }, [calibAnchors]);
    useEffect(() => { calibNextToothRef.current = calibNextTooth; }, [calibNextTooth]);

    useImperativeHandle(ref, () => ({
      highlightToothForQuiz: (n) => {
        setQuizTooth(n);
        setHighlightedTooth(null);
      },
      resetHighlights: () => {
        setHighlightedTooth(null);
        setQuizTooth(null);
        restoreAllMaterials();
      },
      showCorrect: (_n) => {},
      showIncorrect: (_n) => {},
      toggleJaw: () => { jawOpenRef.current = !jawOpenRef.current; },
      toggleLabels: (v) => {
        setLabelsVisible(v);
        labelsVisibleRef.current = v;
        if (!v) setHoverTooltip(null);
      },
      isJawOpen: () => jawOpenRef.current,
      resetView: () => {
        if (!cameraRef.current || !controlsRef.current || !defaultCameraRef.current) return;
        cameraRef.current.position.copy(defaultCameraRef.current.position);
        cameraRef.current.lookAt(defaultCameraRef.current.target);
        controlsRef.current.target.copy(defaultCameraRef.current.target);
        controlsRef.current.update();
      },
    }));

    const restoreAllMaterials = useCallback(() => {
      originalMaterialsRef.current.forEach((mat, mesh) => {
        mesh.material = mat;
      });
    }, []);

    // Find closest anchor to a 3D hit point (within threshold)
    const findToothAtPoint = useCallback((hitPoint: THREE.Vector3): { num: number; name: string } | null => {
      let closestTooth = -1;
      let closestDist = ANCHOR_MATCH_RADIUS; // only match within threshold
      anchorMap.current.forEach((pos, toothNum) => {
        const dist = hitPoint.distanceTo(pos);
        if (dist < closestDist) {
          closestDist = dist;
          closestTooth = toothNum;
        }
      });
      if (closestTooth === -1) return null;
      const info = TOOTH_DATA.find((t) => t.number === closestTooth);
      return info ? { num: closestTooth, name: info.name } : null;
    }, []);

    // Export calibration data as JSON download
    const exportCalibration = useCallback(() => {
      const data: Record<number, [number, number, number]> = {};
      calibAnchorsRef.current.forEach(({ toothNum, pos }) => {
        data[toothNum] = [
          parseFloat(pos.x.toFixed(4)),
          parseFloat(pos.y.toFixed(4)),
          parseFloat(pos.z.toFixed(4)),
        ];
      });
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "tooth_anchors.json";
      a.click();
      URL.revokeObjectURL(url);
    }, []);

    // Clear all calibration spheres from scene
    const clearCalibSpheres = useCallback(() => {
      if (!sceneRef.current) return;
      calibSpheresRef.current.forEach((s) => sceneRef.current!.remove(s));
      calibSpheresRef.current = [];
    }, []);

    useEffect(() => {
      if (!mountRef.current) return;
      const container = mountRef.current;
      const w = container.clientWidth;
      const h = container.clientHeight;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0d1128);
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(60, w / h, 0.01, 100);
      camera.position.set(0, 0.1, 1.0);
      camera.lookAt(0, 0.06, 0);
      cameraRef.current = camera;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.9;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 0.3;
      controls.maxDistance = 5.0;
      controls.target.set(0, 0.06, 0);
      controls.update();
      controlsRef.current = controls;
      // Dismiss onboarding hint on first drag
      controls.addEventListener("start", () => dismissHint());

      // ── Lighting — soft diffuse setup to minimize scan texture artifacts ──────
      // Hemisphere light: sky (warm white) + ground (cool blue) for natural fill
      const hemiLight = new THREE.HemisphereLight(0xfff8f0, 0xc0d8f0, 0.6);
      scene.add(hemiLight);
      // Soft ambient
      scene.add(new THREE.AmbientLight(0xffffff, 0.4));

      // Key light — front-top, softened
      const keyLight = new THREE.DirectionalLight(0xfff8f0, 1.0);
      keyLight.position.set(0.3, 0.8, 1.0);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.radius = 4;
      scene.add(keyLight);

      // Fill light — left side, softer
      const fillLight = new THREE.DirectionalLight(0xe8f4ff, 0.5);
      fillLight.position.set(-0.8, 0.3, 0.5);
      scene.add(fillLight);

      // Rim light — behind/below, soft
      const rimLight = new THREE.DirectionalLight(0xffffff, 0.4);
      rimLight.position.set(0, -0.5, -0.8);
      scene.add(rimLight);
      
      // Subtle front fill
      const frontFill = new THREE.DirectionalLight(0xffffff, 0.2);
      frontFill.position.set(0, 0, 1.5);
      scene.add(frontFill);

      // Subtle top fill
      const topLight = new THREE.DirectionalLight(0xffffff, 0.3);
      topLight.position.set(0, 1.0, 0.2);
      scene.add(topLight);

      // Highlight materials
      highlightMaterialRef.current = new THREE.MeshStandardMaterial({
        color: 0x47b5a8, emissive: 0x1a5550, emissiveIntensity: 0.4,
        roughness: 0.3, metalness: 0.0,
      });
      quizMaterialRef.current = new THREE.MeshStandardMaterial({
        color: 0xff9500, emissive: 0x663300, emissiveIntensity: 0.5,
        roughness: 0.2, metalness: 0.0,
      });

      const loader = new GLTFLoader();
      loader.load(
        GLB_URL,
        (gltf) => {
          const model = gltf.scene;

          // Scale to TARGET_SIZE
          const TARGET_SIZE = 0.5;
          const box0 = new THREE.Box3().setFromObject(model);
          const size0 = box0.getSize(new THREE.Vector3());
          const maxDim = Math.max(size0.x, size0.y, size0.z);
          const scale = TARGET_SIZE / maxDim;
          model.scale.setScalar(scale);

          // Rotate then center
          const X_ROTATION = Math.PI / 6;
          const TEETH_GAP_OFFSET = 0.121;
          model.rotation.set(X_ROTATION, 0, 0);
          const box1 = new THREE.Box3().setFromObject(model);
          const center1 = box1.getCenter(new THREE.Vector3());
          model.position.set(-center1.x, -center1.y + TEETH_GAP_OFFSET, -center1.z);

          // Collect meshes
          const meshList: THREE.Mesh[] = [];
          model.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              originalMaterialsRef.current.set(mesh, mesh.material as THREE.Material);
              meshList.push(mesh);
            }
          });
          // ── Material smoothing applied below ──────────────────────────────────
          // ── Material smoothing: reduce roughness + weaken normal map ──────────
          // The model is a single mesh with baked color texture + normal map.
          // Lowering roughness makes it look polished; reducing normalScale
          // flattens the scan grooves without losing the color texture.
          meshList.forEach((mesh) => {
            const mat = mesh.material as THREE.MeshStandardMaterial;
            if (!mat) return;
            mat.roughness = 0.55; // more matte — reduces gum glossiness
            mat.metalness = 0.0;
            if (mat.normalMap) {
              mat.normalScale.set(0.12, 0.12); // subtle — keeps tooth shape, reduces jaw grooves
            }
            mat.needsUpdate = true;
            // Store updated material as original for reset
            originalMaterialsRef.current.set(mesh, mat);
          });
          meshesRef.current = meshList;

          scene.add(model);
          modelRef.current = model;

          // Camera: zoomed in, slight 3/4 angle, both arches visible
          const TARGET_Y = 0.06;
          const target = new THREE.Vector3(0, TARGET_Y, 0);
          camera.position.set(0.06, TARGET_Y + 0.08, 0.85);
          camera.lookAt(target);
          controls.target.copy(target);
          controls.update();
          defaultCameraRef.current = {
            position: camera.position.clone(),
            target: target.clone(),
          };

          setIsLoading(false);
        // Auto-dismiss hint after 4 seconds
        setTimeout(() => {
          try {
            if (!localStorage.getItem("dental_hint_seen")) dismissHint();
          } catch { /* noop */ }
        }, 4000);
        },
        undefined,
        (error) => {
          console.error("GLB load error:", error);
          setLoadError("Failed to load 3D model. Please refresh the page.");
          setIsLoading(false);
        }
      );

      // Animation loop
      const animate = () => {
        animFrameRef.current = requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      // Resize handler
      const handleResize = () => {
        if (!container) return;
        const nw = container.clientWidth;
        const nh = container.clientHeight;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      };
      window.addEventListener("resize", handleResize);
      // ResizeObserver watches the container directly — fires when drawer expands/collapses on mobile
      const resizeObserver = new ResizeObserver(() => { handleResize(); });
      resizeObserver.observe(container);

      // ── Keyboard: Shift+C toggles calibration mode ───────────────────────────
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.shiftKey && e.key === "C") {
          setCalibMode((prev) => {
            const next = !prev;
            calibModeRef.current = next;
            if (!next) {
              // Exiting calib mode — always clear spheres
              clearCalibSpheres();
            } else {
              // Entering calib mode — reset
              setCalibAnchors([]);
              calibAnchorsRef.current = [];
              setCalibNextTooth(1);
              calibNextToothRef.current = 1;
              clearCalibSpheres();
            }
            return next;
          });
        }
        // Backspace in calib mode: undo last anchor
        if (e.key === "Backspace" && calibModeRef.current) {
          setCalibAnchors((prev) => {
            if (prev.length === 0) return prev;
            const next = prev.slice(0, -1);
            calibAnchorsRef.current = next;
            // Remove last sphere
            if (sceneRef.current && calibSpheresRef.current.length > 0) {
              const last = calibSpheresRef.current.pop()!;
              sceneRef.current.remove(last);
            }
            const nextTooth = prev[prev.length - 1].toothNum;
            setCalibNextTooth(nextTooth);
            calibNextToothRef.current = nextTooth;
            return next;
          });
        }
      };
      window.addEventListener("keydown", onKeyDown);

      // ── Mouse handlers ────────────────────────────────────────────────────────
      const onMouseDown = (e: MouseEvent) => {
        mouseDownPosRef.current = { x: e.clientX, y: e.clientY };
        isDraggingRef.current = false;
      };

      const onMouseMove = (e: MouseEvent) => {
        const ddx = e.clientX - mouseDownPosRef.current.x;
        const ddy = e.clientY - mouseDownPosRef.current.y;
        if (Math.sqrt(ddx * ddx + ddy * ddy) > 4) isDraggingRef.current = true;

        if (calibModeRef.current) return; // no hover tooltip in calib mode

        // Throttle hover raycasting to ~30fps
        const now = performance.now();
        if (now - hoverThrottleRef.current < 33) return;
        hoverThrottleRef.current = now;

        if (!labelsVisibleRef.current || !modelRef.current || !cameraRef.current || meshesRef.current.length === 0) {
          setHoverTooltip(null);
          return;
        }

        const rect = container.getBoundingClientRect();
        const mouse = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, cameraRef.current);
        const intersects = raycaster.intersectObjects(meshesRef.current, false);

        if (intersects.length > 0) {
          const hit = findToothAtPoint(intersects[0].point);
          if (hit) {
            setHoverTooltip({
              toothNum: hit.num,
              toothName: hit.name,
              x: e.clientX - rect.left,
              y: e.clientY - rect.top,
            });
          } else {
            setHoverTooltip(null);
          }
        } else {
          setHoverTooltip(null);
        }
      };

      const onMouseLeave = () => {
        setHoverTooltip(null);
      };

      const onMouseClick = (e: MouseEvent) => {
        if (isDraggingRef.current) return;
        if (!modelRef.current || !cameraRef.current || meshesRef.current.length === 0) return;

        const rect = container.getBoundingClientRect();
        const mouse = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, cameraRef.current);
        const intersects = raycaster.intersectObjects(meshesRef.current, false);

        if (intersects.length === 0) return;
        const hitPoint = intersects[0].point.clone();

        // ── Calibration mode: place anchor ────────────────────────────────────
        if (calibModeRef.current) {
          const toothNum = calibNextToothRef.current;
          if (toothNum > 32) return;

          // Add sphere marker
          const sphereGeo = new THREE.SphereGeometry(0.006, 8, 8);
          const sphereMat = new THREE.MeshBasicMaterial({
            color: toothNum <= 16 ? 0x47b5a8 : 0xea5e86,
          });
          const sphere = new THREE.Mesh(sphereGeo, sphereMat);
          sphere.position.copy(hitPoint);
          sceneRef.current?.add(sphere);
          calibSpheresRef.current.push(sphere);

          const newAnchor: CalibAnchor = { toothNum, pos: hitPoint };
          setCalibAnchors((prev) => {
            const next = [...prev, newAnchor];
            calibAnchorsRef.current = next;
            return next;
          });
          const nextNum = toothNum + 1;
          setCalibNextTooth(nextNum);
          calibNextToothRef.current = nextNum;
          return;
        }

        // ── Normal mode: identify tooth ───────────────────────────────────────
        const hit = findToothAtPoint(hitPoint);
        if (hit) {
          setHighlightedTooth(hit.num);
          onToothClick?.(hit.num, hit.name);
        }
      };

      // ── Touch: tap-to-identify (OrbitControls handles drag/pinch natively) ──
      let tapStartX = 0, tapStartY = 0, tapStartTime = 0;
      const onTouchStart = (e: TouchEvent) => {
        if (e.touches.length === 1) {
          tapStartX = e.touches[0].clientX;
          tapStartY = e.touches[0].clientY;
          tapStartTime = performance.now();
        }
      };
      const onTouchEnd = (e: TouchEvent) => {
        const elapsed = performance.now() - tapStartTime;
        const cx = e.changedTouches[0]?.clientX ?? tapStartX;
        const cy = e.changedTouches[0]?.clientY ?? tapStartY;
        const moved = Math.sqrt((cx - tapStartX) ** 2 + (cy - tapStartY) ** 2);
        if (elapsed < 300 && moved < 10) {
          if (!modelRef.current || !cameraRef.current || meshesRef.current.length === 0) return;
          const rect = container.getBoundingClientRect();
          const mouse = new THREE.Vector2(
            ((cx - rect.left) / rect.width) * 2 - 1,
            -((cy - rect.top) / rect.height) * 2 + 1
          );
          const raycaster = new THREE.Raycaster();
          raycaster.setFromCamera(mouse, cameraRef.current);
          const intersects = raycaster.intersectObjects(meshesRef.current, false);
          if (intersects.length === 0) return;
          const hit = findToothAtPoint(intersects[0].point.clone());
          if (hit) {
            setHighlightedTooth(hit.num);
            onToothClick?.(hit.num, hit.name);
          }
        }
      };
      renderer.domElement.addEventListener("touchstart", onTouchStart, { passive: true });
      renderer.domElement.addEventListener("touchend", onTouchEnd, { passive: true });
      renderer.domElement.addEventListener("mousedown", onMouseDown);
      renderer.domElement.addEventListener("mousemove", onMouseMove);
      renderer.domElement.addEventListener("mouseleave", onMouseLeave);
      renderer.domElement.addEventListener("click", onMouseClick);

      return () => {
        cancelAnimationFrame(animFrameRef.current);
        window.removeEventListener("resize", handleResize);
        resizeObserver.disconnect();
        window.removeEventListener("keydown", onKeyDown);
        renderer.domElement.removeEventListener("touchstart", onTouchStart);
        renderer.domElement.removeEventListener("touchend", onTouchEnd);
        renderer.domElement.removeEventListener("mousedown", onMouseDown);
        renderer.domElement.removeEventListener("mousemove", onMouseMove);
        renderer.domElement.removeEventListener("mouseleave", onMouseLeave);
        renderer.domElement.removeEventListener("click", onMouseClick);
        controls.dispose();
        renderer.dispose();
        if (container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      };
    }, [findToothAtPoint, onToothClick, clearCalibSpheres]);

    // Quiz tooth glow badge
    const [quizBadgePos, setQuizBadgePos] = useState<{ x: number; y: number } | null>(null);
    useEffect(() => {
      if (!quizTooth || !cameraRef.current || !mountRef.current) {
        setQuizBadgePos(null);
        return;
      }
      const updateQuizPos = () => {
        if (!quizTooth || !cameraRef.current || !mountRef.current) return;
        const pos = anchorMap.current.get(quizTooth);
        if (!pos) return;
        const projected = pos.clone().project(cameraRef.current);
        const w = mountRef.current.clientWidth;
        const h = mountRef.current.clientHeight;
        setQuizBadgePos({
          x: (projected.x * 0.5 + 0.5) * w,
          y: (-projected.y * 0.5 + 0.5) * h,
        });
      };
      let raf: number;
      const loop = () => { updateQuizPos(); raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(raf);
    }, [quizTooth]);

    // Explore selected tooth badge position
    const [exploreBadgePos, setExploreBadgePos] = useState<{ x: number; y: number } | null>(null);
    useEffect(() => {
      if (!highlightedTooth || !cameraRef.current || !mountRef.current) {
        setExploreBadgePos(null);
        return;
      }
      const updateExplorePos = () => {
        if (!highlightedTooth || !cameraRef.current || !mountRef.current) return;
        const pos = anchorMap.current.get(highlightedTooth);
        if (!pos) return;
        const projected = pos.clone().project(cameraRef.current);
        const w = mountRef.current.clientWidth;
        const h = mountRef.current.clientHeight;
        setExploreBadgePos({
          x: (projected.x * 0.5 + 0.5) * w,
          y: (-projected.y * 0.5 + 0.5) * h,
        });
      };
      let raf: number;
      const loop = () => { updateExplorePos(); raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(raf);
    }, [highlightedTooth]);
    // Canvas scale factor: derived from canvasHeight prop (mobile) or mount clientHeight (desktop)
    // Baseline 600px = scale 1.0; shrinks to 0.5 minimum
    const canvasScale = canvasHeight
      ? Math.max(0.5, Math.min(1, canvasHeight / 600))
      : 1;
    // Calibration: current tooth info
    const calibToothInfo = TOOTH_DATA.find((t) => t.number === calibNextTooth);

    return (
      <div
        className="relative w-full h-full"
        style={{ cursor: calibMode ? "crosshair" : (hoverTooltip ? "crosshair" : "grab") }}
      >
        {/* Three.js canvas */}
        <div ref={mountRef} className="w-full h-full" />

        {/* Loading overlay */}
        {isLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0d1128]">
            <div className="w-12 h-12 border-4 border-[#EA5E86] border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-white/70 font-bold tracking-widest uppercase"
              style={{ fontFamily: "'Unbounded', sans-serif", fontSize: "11px" }}>
              Loading 3D Model...
            </p>
            <p className="text-white/40 text-xs mt-2">This may take a moment</p>
          </div>
        )}

        {/* Error overlay */}
        {loadError && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0d1128]">
            <p className="text-red-400 text-sm text-center px-4">{loadError}</p>
          </div>
        )}

        {/* ── CALIBRATION MODE OVERLAY ─────────────────────────────────────── */}
        {!isLoading && calibMode && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ zIndex: 40 }}
          >
            {/* Top banner */}
            <div
              className="absolute top-0 left-0 right-0 flex items-center justify-between px-4 py-2"
              style={{
                background: "rgba(234,94,134,0.95)",
                backdropFilter: "blur(8px)",
                pointerEvents: "auto",
              }}
            >
              <div style={{ fontFamily: "'Unbounded', sans-serif", fontSize: "9px", fontWeight: 900, color: "#fff", letterSpacing: "0.12em" }}>
                CALIBRATION MODE
              </div>
              <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "11px", color: "rgba(255,255,255,0.9)" }}>
                {calibNextTooth <= 32
                  ? <>Click tooth <strong>#{calibNextTooth}</strong> — {calibToothInfo?.name ?? ""}</>
                  : <span style={{ color: "#FFD747", fontWeight: 700 }}>All 32 anchors placed! Export below.</span>
                }
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={exportCalibration}
                  disabled={calibAnchors.length === 0}
                  style={{
                    pointerEvents: "auto",
                    fontFamily: "'Unbounded', sans-serif",
                    fontSize: "8px",
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    padding: "4px 10px",
                    borderRadius: 4,
                    background: calibAnchors.length === 0 ? "rgba(255,255,255,0.2)" : "#FFD747",
                    color: calibAnchors.length === 0 ? "rgba(255,255,255,0.4)" : "#000",
                    border: "none",
                    cursor: calibAnchors.length === 0 ? "not-allowed" : "pointer",
                  }}
                >
                  EXPORT ({calibAnchors.length}/32)
                </button>
                <button
                  onClick={() => {
                    setCalibMode(false);
                    calibModeRef.current = false;
                    clearCalibSpheres();
                    setCalibAnchors([]);
                    calibAnchorsRef.current = [];
                    setCalibNextTooth(1);
                    calibNextToothRef.current = 1;
                  }}
                  style={{
                    pointerEvents: "auto",
                    fontFamily: "'Unbounded', sans-serif",
                    fontSize: "8px",
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    padding: "4px 10px",
                    borderRadius: 4,
                    background: "rgba(0,0,0,0.3)",
                    color: "#fff",
                    border: "1px solid rgba(255,255,255,0.3)",
                    cursor: "pointer",
                  }}
                >
                  EXIT
                </button>
              </div>
            </div>

            {/* Progress bar */}
            <div
              className="absolute left-0 right-0"
              style={{ top: 36, height: 3, background: "rgba(255,255,255,0.1)" }}
            >
              <div
                style={{
                  width: `${(calibAnchors.length / 32) * 100}%`,
                  height: "100%",
                  background: "#FFD747",
                  transition: "width 0.2s ease",
                }}
              />
            </div>

            {/* Side panel: placed anchors */}
            <div
              className="absolute right-3 flex flex-col gap-1 overflow-y-auto"
              style={{
                top: 52,
                bottom: 48,
                width: 180,
                pointerEvents: "auto",
              }}
            >
              {Array.from({ length: 32 }, (_, i) => i + 1).map((n) => {
                const placed = calibAnchors.find((a) => a.toothNum === n);
                const isCurrent = n === calibNextTooth;
                const info = TOOTH_DATA.find((t) => t.number === n);
                return (
                  <div
                    key={n}
                    onClick={() => {
                      if (!placed) {
                        setCalibNextTooth(n);
                        calibNextToothRef.current = n;
                      }
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "3px 6px",
                      borderRadius: 4,
                      background: isCurrent
                        ? "rgba(234,94,134,0.3)"
                        : placed
                        ? "rgba(71,181,168,0.15)"
                        : "rgba(255,255,255,0.04)",
                      border: isCurrent ? "1px solid rgba(234,94,134,0.6)" : "1px solid transparent",
                      cursor: placed ? "default" : "pointer",
                    }}
                  >
                    <div
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: "50%",
                        background: placed
                          ? (n <= 16 ? "#47b5a8" : "#ea5e86")
                          : isCurrent
                          ? "rgba(234,94,134,0.5)"
                          : "rgba(255,255,255,0.1)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: "'Unbounded', sans-serif",
                        fontSize: "7px",
                        fontWeight: 900,
                        color: placed || isCurrent ? "#fff" : "rgba(255,255,255,0.3)",
                        flexShrink: 0,
                      }}
                    >
                      {placed ? "✓" : n}
                    </div>
                    <span
                      style={{
                        fontFamily: "'DM Sans', sans-serif",
                        fontSize: "9px",
                        color: placed ? "rgba(255,255,255,0.8)" : isCurrent ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.3)",
                        fontWeight: isCurrent ? 700 : 400,
                        lineHeight: 1.2,
                      }}
                    >
                      {info?.name ?? `Tooth ${n}`}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Bottom hint */}
            <div
              className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full pointer-events-none"
              style={{
                background: "rgba(0,0,0,0.7)",
                fontFamily: "'Unbounded', sans-serif",
                fontSize: "7px",
                color: "rgba(255,255,255,0.6)",
                letterSpacing: "0.08em",
                whiteSpace: "nowrap",
              }}
            >
              CLICK TOOTH CROWN TO PLACE · CLICK LIST TO JUMP · BACKSPACE TO UNDO
            </div>
          </div>
        )}

        {/* Quiz tooth indicator */}
        {!isLoading && !calibMode && quizTooth && quizBadgePos && (
          <div
            className="absolute pointer-events-none select-none flex items-center justify-center rounded-full animate-pulse"
            style={{
              left: quizBadgePos.x,
              top: quizBadgePos.y,
              width: 32 * canvasScale,
              height: 32 * canvasScale,
              transform: "translate(-50%, -50%)",
              background: "rgba(255, 149, 0, 0.9)",
              border: "2.5px solid #FFD700",
              boxShadow: "0 0 18px rgba(255,149,0,0.9), 0 0 36px rgba(255,149,0,0.4)",
              fontFamily: "'Unbounded', sans-serif",
              fontSize: `${9 * canvasScale}px`,
              fontWeight: 900,
              color: "#000",
              zIndex: 20,
            }}
          >
            ?
          </div>
        )}
        {/* Explore mode: selected tooth glow ring */}
        {!isLoading && !calibMode && !quizTooth && highlightedTooth && exploreBadgePos && (
          <>
            {/* Outer pulsing ring */}
            <div
              className="absolute pointer-events-none select-none rounded-full animate-ping"
              style={{
                left: exploreBadgePos.x,
                top: exploreBadgePos.y,
                width: 44 * canvasScale,
                height: 44 * canvasScale,
                transform: "translate(-50%, -50%)",
                background: "transparent",
                border: "2px solid rgba(94,105,255,0.7)",
                boxShadow: "0 0 12px rgba(94,105,255,0.5)",
                zIndex: 19,
                animationDuration: "1.2s",
              }}
            />
            {/* Inner badge with tooth number */}
            <div
              className="absolute pointer-events-none select-none flex items-center justify-center rounded-full"
              style={{
                left: exploreBadgePos.x,
                top: exploreBadgePos.y,
                width: 30 * canvasScale,
                height: 30 * canvasScale,
                transform: "translate(-50%, -50%)",
                background: "linear-gradient(135deg, rgba(94,105,255,0.95), rgba(71,181,168,0.9))",
                border: "2px solid rgba(255,255,255,0.8)",
                boxShadow: "0 0 20px rgba(94,105,255,0.8), 0 0 40px rgba(94,105,255,0.3), 0 2px 8px rgba(0,0,0,0.5)",
                fontFamily: "'Unbounded', sans-serif",
                fontSize: `${9 * canvasScale}px`,
                fontWeight: 900,
                color: "#fff",
                zIndex: 20,
                textShadow: "0 1px 2px rgba(0,0,0,0.5)",
              }}
            >
              {highlightedTooth}
            </div>
          </>
        )}

        {/* Hover tooltip */}
        {!isLoading && !calibMode && labelsVisible && hoverTooltip && (
          <div
            className="absolute pointer-events-none select-none"
            style={{
              left: hoverTooltip.x + 14,
              top: hoverTooltip.y - 36,
              zIndex: 30,
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "rgba(13, 17, 40, 0.95)",
              border: "1.5px solid rgba(234, 94, 134, 0.7)",
              borderRadius: 8,
              padding: "5px 10px",
              backdropFilter: "blur(8px)",
              boxShadow: "0 4px 20px rgba(0,0,0,0.5)",
              whiteSpace: "nowrap",
            }}
          >
            <div
              style={{
                width: 24 * canvasScale,
                height: 24 * canvasScale,
                borderRadius: "50%",
                background: highlightedTooth === hoverTooltip.toothNum
                  ? "rgba(71,181,168,0.95)"
                  : "rgba(234,94,134,0.9)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "'Unbounded', sans-serif",
                fontSize: `${8 * canvasScale}px`,
                fontWeight: 900,
                color: "#fff",
                flexShrink: 0,
              }}
            >
              {hoverTooltip.toothNum}
            </div>
            <span style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: "11px",
              fontWeight: 600,
              color: "rgba(255,255,255,0.9)",
              letterSpacing: "0.01em",
            }}>
              {hoverTooltip.toothName}
            </span>
          </div>
        )}

        {/* Reset View button */}
        {!isLoading && !calibMode && (
          <button
            className="absolute top-3 right-3 px-2.5 py-1.5 rounded text-white/60 bg-black/40 backdrop-blur-sm hover:bg-black/60 hover:text-white/90 transition-all"
            style={{ fontFamily: "'Unbounded', sans-serif", fontSize: "7px", letterSpacing: "0.08em", cursor: "pointer" }}
            onClick={() => {
              if (!cameraRef.current || !controlsRef.current || !defaultCameraRef.current) return;
              cameraRef.current.position.copy(defaultCameraRef.current.position);
              cameraRef.current.lookAt(defaultCameraRef.current.target);
              controlsRef.current.target.copy(defaultCameraRef.current.target);
              controlsRef.current.update();
            }}
          >
            RESET VIEW
          </button>
        )}

        {/* ── Onboarding hint overlay — shown once, fades on first drag ── */}
        {!isLoading && !calibMode && showHint && (
          <div
            className="absolute inset-0 flex flex-col items-end justify-end pointer-events-none"
            style={{
              opacity: hintFading ? 0 : 1,
              transition: "opacity 0.6s ease",
              paddingBottom: "4rem",
              paddingRight: "1.5rem",
            }}
          >
            <div
              className="flex flex-col gap-2 items-end"
              style={{
                background: "rgba(16,20,42,0.82)",
                border: "1px solid rgba(94,105,255,0.35)",
                borderRadius: "14px",
                padding: "12px 16px",
                backdropFilter: "blur(10px)",
                boxShadow: "0 4px 24px rgba(0,0,0,0.4)",
                maxWidth: 200,
                pointerEvents: "auto",
                cursor: "pointer",
              }}
              onClick={dismissHint}
            >
              {/* Rotate hint */}
              <div className="flex items-center gap-2">
                <span style={{ fontSize: "1.3rem", animation: "hint-spin 2s ease-in-out infinite" }}>🔄</span>
                <span style={{ fontFamily: "'Unbounded', sans-serif", fontSize: "0.58rem", fontWeight: 700, color: "rgba(255,255,255,0.85)", letterSpacing: "0.04em" }}>
                  DRAG TO ROTATE
                </span>
              </div>
              {/* Zoom hint */}
              <div className="flex items-center gap-2">
                <span style={{ fontSize: "1.3rem" }}>🤏</span>
                <span style={{ fontFamily: "'Unbounded', sans-serif", fontSize: "0.58rem", fontWeight: 700, color: "rgba(255,255,255,0.85)", letterSpacing: "0.04em" }}>
                  PINCH / SCROLL TO ZOOM
                </span>
              </div>
              {/* Tap hint */}
              <div className="flex items-center gap-2">
                <span style={{ fontSize: "1.3rem", animation: "hint-tap 1.4s ease-in-out infinite" }}>👆</span>
                <span style={{ fontFamily: "'Unbounded', sans-serif", fontSize: "0.58rem", fontWeight: 700, color: "#EA5E86", letterSpacing: "0.04em" }}>
                  TAP A TOOTH TO IDENTIFY
                </span>
              </div>
              <p style={{ fontSize: "0.45rem", color: "rgba(255,255,255,0.3)", fontFamily: "'DM Sans', sans-serif", marginTop: 2 }}>
                Tap anywhere to dismiss
              </p>
            </div>
          </div>
        )}
        {/* Mode hint bar — always visible at bottom */}
        {!isLoading && !calibMode && (
          <div
            className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full text-white/50 bg-black/40 backdrop-blur-sm pointer-events-none"
            style={{ fontFamily: "'Unbounded', sans-serif", fontSize: "8px", letterSpacing: "0.08em", whiteSpace: "nowrap" }}
          >
            {mode === "explore"
              ? "DRAG TO ROTATE · SCROLL TO ZOOM · CLICK TO IDENTIFY"
              : "CLICK THE HIGHLIGHTED TOOTH"}
          </div>
        )}
      </div>
    );
  }
);

DentalCanvas.displayName = "DentalCanvas";
export default DentalCanvas;
