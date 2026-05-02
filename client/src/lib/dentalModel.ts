/**
 * Dental Model Builder — Realistic v6
 *
 * Coordinate system (matches the physical model photo):
 * - Camera looks from +Z toward origin
 * - Upper jaw: arch curves in XY plane, teeth hang DOWN (-Y), gum above
 * - Lower jaw: arch curves in XY plane, teeth point UP (+Y), gum below
 * - Arch spans left-right along X axis, curves back along -Z
 *
 * Jaw open/close: upper jaw rotates around X axis (tilts back/up)
 *                 lower jaw rotates around X axis (tilts down)
 */

import * as THREE from "three";
import { TOOTH_DATA, TOOTH_COLORS, type ToothInfo, type ToothType } from "./toothData";

export interface ToothMesh {
  mesh: THREE.Mesh;
  toothInfo: ToothInfo;
  labelSprite: THREE.Sprite;
}

export interface DentalModelObjects {
  upperJaw: THREE.Group;
  lowerJaw: THREE.Group;
  toothMeshes: Map<number, ToothMesh>;
  scene: THREE.Scene;
}

// Tooth crown dimensions [width, height, depth]
const TH: Record<ToothType, number> = { incisor: 0.78, canine: 0.88, premolar: 0.72, molar: 0.68 };
const TW: Record<ToothType, number> = { incisor: 0.40, canine: 0.36, premolar: 0.44, molar: 0.58 };
const TD: Record<ToothType, number> = { incisor: 0.24, canine: 0.30, premolar: 0.38, molar: 0.50 };

// Material cache
let _toothMat: THREE.MeshStandardMaterial | null = null;
let _gumMat: THREE.MeshStandardMaterial | null = null;

function loadTexture(url: string): THREE.Texture {
  const loader = new THREE.TextureLoader();
  const tex = loader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function getToothMaterial(enamelUrl: string): THREE.MeshStandardMaterial {
  if (_toothMat) return _toothMat;
  const tex = loadTexture(enamelUrl);
  _toothMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.15,
    metalness: 0.0,
    color: 0xf8f3ea,
    envMapIntensity: 1.0,
  });
  return _toothMat;
}

function getGumMaterial(gumUrl: string): THREE.MeshStandardMaterial {
  if (_gumMat) return _gumMat;
  _gumMat = new THREE.MeshStandardMaterial({
    roughness: 0.85,
    metalness: 0.0,
    color: 0xd47870,
  });
  if (gumUrl) {
    const tex = loadTexture(gumUrl);
    _gumMat.map = tex;
  }
  return _gumMat;
}

/**
 * Anatomically shaped tooth geometry
 * Crown at +Y (top), root tapers at -Y (bottom)
 * This is the LOCAL orientation — we rotate the mesh to place it correctly
 */
function createToothGeometry(type: ToothType): THREE.BufferGeometry {
  const h = TH[type];
  const w = TW[type];
  const d = TD[type];

  const geo = new THREE.BoxGeometry(w, h, d, 3, 8, 3);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = y / h; // -0.5 to +0.5

    // Root taper (bottom narrows)
    const taper = ny < 0 ? 1 + ny * 0.5 : 1.0;
    // Crown bulge
    const bulge = ny > 0 ? 1 + (0.5 - ny) * ny * 0.2 : 1.0;
    const s = taper * bulge;

    pos.setX(i, x * s);
    pos.setZ(i, z * s);

    // Cusp bumps
    if (ny > 0.25) {
      const nx = x / (w / 2);
      const nz = z / (d / 2);
      const t = Math.min((ny - 0.25) / 0.25, 1.0);
      let bump = 0;

      if (type === "molar") {
        bump = (
          Math.exp(-(((nx - 0.4) / 0.28) ** 2 + ((nz - 0.4) / 0.28) ** 2)) * 0.08 +
          Math.exp(-(((nx + 0.4) / 0.28) ** 2 + ((nz - 0.4) / 0.28) ** 2)) * 0.08 +
          Math.exp(-(((nx - 0.4) / 0.28) ** 2 + ((nz + 0.4) / 0.28) ** 2)) * 0.07 +
          Math.exp(-(((nx + 0.4) / 0.28) ** 2 + ((nz + 0.4) / 0.28) ** 2)) * 0.07
        ) * t;
      } else if (type === "premolar") {
        bump = (
          Math.exp(-(((nx - 0.3) / 0.3) ** 2 + (nz / 0.5) ** 2)) * 0.07 +
          Math.exp(-(((nx + 0.3) / 0.3) ** 2 + (nz / 0.5) ** 2)) * 0.07
        ) * t;
      } else if (type === "canine") {
        bump = Math.exp(-((nx / 0.45) ** 2 + (nz / 0.45) ** 2)) * 0.10 * t;
      } else {
        bump = Math.exp(-((nx / 0.75) ** 2 + (nz / 0.75) ** 2)) * 0.03 * t;
      }
      pos.setY(i, y + bump);
    }
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a number label sprite with Indigo brand styling
 */
function createLabelSprite(text: string): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  ctx.shadowColor = "rgba(234,94,134,0.8)";
  ctx.shadowBlur = 18;

  ctx.beginPath();
  ctx.arc(64, 64, 50, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(16,20,42,0.96)";
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.beginPath();
  ctx.arc(64, 64, 50, 0, Math.PI * 2);
  ctx.strokeStyle = "#EA5E86";
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 46px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 64, 66);

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.7, 0.7, 1);
  return sprite;
}

/**
 * Creates a horseshoe gum arch as a flat extruded shape
 * The arch lies in the XZ plane (horizontal), extruded along Y
 * Front of arch faces +Z (toward camera)
 */
function createGumArch(arch: "upper" | "lower", gumUrl: string): THREE.Mesh {
  const seg = 48;
  // Outer arch radii
  const rxO = arch === "upper" ? 4.2 : 3.9;
  const rzO = arch === "upper" ? 2.6 : 2.4;
  // Inner arch radii (gum thickness)
  const rxI = rxO * 0.52;
  const rzI = rzO * 0.52;

  // Build horseshoe shape in XZ plane
  // Arch goes from left (+X) around front (+Z) to right (-X)
  // angle 0 = right side, PI = left side, sweeping through +Z (front)
  const shape = new THREE.Shape();

  // Outer arc (right to left, front-facing)
  for (let i = 0; i <= seg; i++) {
    const angle = (i / seg) * Math.PI; // 0 to PI
    const x = rxO * Math.cos(angle);   // right to left
    const z = rzO * Math.sin(angle);   // 0 → peak → 0 (front = +Z)
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  // Inner arc (left to right)
  for (let i = seg; i >= 0; i--) {
    const angle = (i / seg) * Math.PI;
    shape.lineTo(rxI * Math.cos(angle), rzI * Math.sin(angle));
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.0,
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.12,
    bevelSegments: 4,
  });

  const mat = getGumMaterial(gumUrl).clone();
  mat.color.setHex(arch === "upper" ? 0xd47870 : 0xc86860);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  // Rotate so the flat shape (XZ) becomes horizontal (lying flat)
  // Then the extrusion goes along Y
  // Shape is in XY plane by default in Three.js ExtrudeGeometry
  // We need it in XZ plane → rotate -90° around X
  mesh.rotation.x = -Math.PI / 2;

  return mesh;
}

/**
 * Returns the XZ position and Y-rotation for a tooth along the dental arch
 * archIndex 0 = right side (patient right = viewer left), 15 = left side
 */
function getToothTransform(archIndex: number, arch: "upper" | "lower") {
  const t = archIndex / 15; // 0 to 1
  const angle = t * Math.PI; // 0 (right) to PI (left)
  const rx = arch === "upper" ? 3.75 : 3.48;
  const rz = arch === "upper" ? 2.18 : 2.02;

  // Position along arch
  const x = rx * Math.cos(angle);  // right (+X) to left (-X)
  const z = rz * Math.sin(angle);  // 0 → peak (+Z) → 0

  // Tangent direction for tooth rotation (tooth faces inward/outward along arch)
  const tx = -rx * Math.sin(angle);
  const tz = rz * Math.cos(angle);
  const rotY = Math.atan2(tx, tz);

  return { x, z, rotY };
}

/**
 * Builds the complete dental model
 */
export function buildDentalModel(
  scene: THREE.Scene,
  enamelUrl: string,
  gumUrl: string
): DentalModelObjects {
  _toothMat = null;
  _gumMat = null;

  // Pre-load textures
  if (enamelUrl) {
    const loader = new THREE.TextureLoader();
    loader.load(enamelUrl, (tex) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(4, 4);
      if (_toothMat) _toothMat.map = tex;
    });
  }
  if (gumUrl) {
    const loader = new THREE.TextureLoader();
    loader.load(gumUrl, (tex) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(4, 4);
      if (_gumMat) _gumMat.map = tex;
    });
  }

  const upperJaw = new THREE.Group();
  const lowerJaw = new THREE.Group();
  const toothMeshes = new Map<number, ToothMesh>();

  // ── Gum arches ──
  const upperGum = createGumArch("upper", gumUrl);
  // Upper gum: arch flat, extrusion goes UP (+Y)
  // After rotation.x = -PI/2, the shape is in XZ plane, extruded along +Y
  upperJaw.add(upperGum);

  const lowerGum = createGumArch("lower", gumUrl);
  // Lower gum: flip so extrusion goes DOWN (-Y)
  lowerGum.rotation.x = Math.PI / 2;
  lowerJaw.add(lowerGum);

  // ── Teeth ──
  for (const tooth of TOOTH_DATA) {
    const geo = createToothGeometry(tooth.type);
    const h = TH[tooth.type];
    const mat = new THREE.MeshStandardMaterial({
      roughness: 0.15,
      metalness: 0.0,
      color: 0xf8f3ea,
      envMapIntensity: 1.0,
    });

    // Load enamel texture async
    if (enamelUrl) {
      const loader = new THREE.TextureLoader();
      loader.load(enamelUrl, (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3, 3);
        mat.map = tex;
        mat.needsUpdate = true;
      });
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { toothNumber: tooth.number, toothInfo: tooth };

    const { x, z, rotY } = getToothTransform(tooth.archIndex, tooth.arch);

    if (tooth.arch === "upper") {
      // Upper teeth: crown at bottom (-Y), root at top (+Y)
      // Flip 180° around Z so crown faces DOWN
      mesh.rotation.set(0, rotY, Math.PI);
      // Position: slightly below gum surface
      mesh.position.set(x, -h * 0.3, z);
      upperJaw.add(mesh);

      // Label above the tooth (in upper jaw local space, above gum)
      const label = createLabelSprite(String(tooth.number));
      label.position.set(x, h * 0.6 + 0.3, z);
      label.userData = { toothNumber: tooth.number };
      upperJaw.add(label);
      toothMeshes.set(tooth.number, { mesh, toothInfo: tooth, labelSprite: label });
    } else {
      // Lower teeth: crown at top (+Y), root at bottom (-Y) — natural orientation
      mesh.rotation.set(0, rotY, 0);
      mesh.position.set(x, h * 0.3, z);
      lowerJaw.add(mesh);

      // Label below the tooth
      const label = createLabelSprite(String(tooth.number));
      label.position.set(x, -(h * 0.6 + 0.3), z);
      label.userData = { toothNumber: tooth.number };
      lowerJaw.add(label);
      toothMeshes.set(tooth.number, { mesh, toothInfo: tooth, labelSprite: label });
    }
  }

  // Position jaws: upper above center, lower below center
  upperJaw.position.set(0, 1.4, 0);
  lowerJaw.position.set(0, -1.4, 0);

  scene.add(upperJaw);
  scene.add(lowerJaw);

  return { upperJaw, lowerJaw, toothMeshes, scene };
}

export function highlightTooth(
  toothMeshes: Map<number, ToothMesh>,
  toothNumber: number,
  color: number
): void {
  const tm = toothMeshes.get(toothNumber);
  if (!tm) return;
  const mat = tm.mesh.material as THREE.MeshStandardMaterial;
  mat.color.setHex(color);
  if (color === TOOTH_COLORS.normal) {
    mat.emissive.setHex(0x000000);
    mat.emissiveIntensity = 0;
  } else {
    mat.emissive.setHex(color);
    mat.emissiveIntensity = 0.22;
  }
}

export function resetAllTeeth(toothMeshes: Map<number, ToothMesh>): void {
  toothMeshes.forEach((tm) => {
    const mat = tm.mesh.material as THREE.MeshStandardMaterial;
    mat.color.setHex(TOOTH_COLORS.normal);
    mat.emissive.setHex(0x000000);
    mat.emissiveIntensity = 0;
  });
}

export function setLabelsVisible(toothMeshes: Map<number, ToothMesh>, visible: boolean): void {
  toothMeshes.forEach((tm) => { tm.labelSprite.visible = visible; });
}
