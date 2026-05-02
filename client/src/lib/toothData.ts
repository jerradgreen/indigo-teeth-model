/**
 * Universal Numbering System (UNS) - American Dental Association standard
 * Teeth 1-16: Upper jaw (maxillary), right to left
 * Teeth 17-32: Lower jaw (mandibular), left to right
 */

export type ToothType = "molar" | "premolar" | "canine" | "incisor";
export type ToothArch = "upper" | "lower";

export interface ToothInfo {
  number: number;
  name: string;
  type: ToothType;
  arch: ToothArch;
  side: "right" | "left";
  archIndex: number; // 0–15 position along the arch
  roots: number;
  quadrant: string;
  clinicalNote: string;
  notInModel?: boolean;  // true if this tooth is absent from the 3D model
}

export const TOOTH_DATA: ToothInfo[] = [
  // ── Upper Jaw (1–16), right to left ──
  { number: 1,  name: "Upper Right Third Molar", notInModel: true,     type: "molar",    arch: "upper", side: "right", archIndex: 0,  roots: 3, quadrant: "Q1", clinicalNote: "Wisdom tooth; often impacted or extracted." },
  { number: 2,  name: "Upper Right Second Molar",    type: "molar",    arch: "upper", side: "right", archIndex: 1,  roots: 3, quadrant: "Q1", clinicalNote: "Large occlusal surface; common site for decay." },
  { number: 3,  name: "Upper Right First Molar",     type: "molar",    arch: "upper", side: "right", archIndex: 2,  roots: 3, quadrant: "Q1", clinicalNote: "First permanent molar to erupt; key occlusal landmark." },
  { number: 4,  name: "Upper Right Second Premolar", type: "premolar", arch: "upper", side: "right", archIndex: 3,  roots: 1, quadrant: "Q1", clinicalNote: "Bicuspid; assists in chewing and maintains arch width." },
  { number: 5,  name: "Upper Right First Premolar",  type: "premolar", arch: "upper", side: "right", archIndex: 4,  roots: 2, quadrant: "Q1", clinicalNote: "Two-rooted; often extracted for orthodontic space." },
  { number: 6,  name: "Upper Right Canine",          type: "canine",   arch: "upper", side: "right", archIndex: 5,  roots: 1, quadrant: "Q1", clinicalNote: "Longest root in the mouth; cornerstone of the arch." },
  { number: 7,  name: "Upper Right Lateral Incisor", type: "incisor",  arch: "upper", side: "right", archIndex: 6,  roots: 1, quadrant: "Q1", clinicalNote: "Smaller than central; prone to peg-shaped anomaly." },
  { number: 8,  name: "Upper Right Central Incisor", type: "incisor",  arch: "upper", side: "right", archIndex: 7,  roots: 1, quadrant: "Q1", clinicalNote: "Largest anterior tooth; key esthetic landmark." },
  { number: 9,  name: "Upper Left Central Incisor",  type: "incisor",  arch: "upper", side: "left",  archIndex: 8,  roots: 1, quadrant: "Q2", clinicalNote: "Mirror of #8; esthetic zone centerpiece." },
  { number: 10, name: "Upper Left Lateral Incisor",  type: "incisor",  arch: "upper", side: "left",  archIndex: 9,  roots: 1, quadrant: "Q2", clinicalNote: "Assists #9 in cutting food; smaller crown." },
  { number: 11, name: "Upper Left Canine",           type: "canine",   arch: "upper", side: "left",  archIndex: 10, roots: 1, quadrant: "Q2", clinicalNote: "Longest root; guides lateral excursion." },
  { number: 12, name: "Upper Left First Premolar",   type: "premolar", arch: "upper", side: "left",  archIndex: 11, roots: 2, quadrant: "Q2", clinicalNote: "Two-rooted; transition between anterior and posterior." },
  { number: 13, name: "Upper Left Second Premolar",  type: "premolar", arch: "upper", side: "left",  archIndex: 12, roots: 1, quadrant: "Q2", clinicalNote: "Single root; supports posterior arch stability." },
  { number: 14, name: "Upper Left First Molar",      type: "molar",    arch: "upper", side: "left",  archIndex: 13, roots: 3, quadrant: "Q2", clinicalNote: "First permanent molar; primary chewing tooth." },
  { number: 15, name: "Upper Left Second Molar",     type: "molar",    arch: "upper", side: "left",  archIndex: 14, roots: 3, quadrant: "Q2", clinicalNote: "Broad occlusal table; high decay risk." },
  { number: 16, name: "Upper Left Third Molar",  notInModel: true,      type: "molar",    arch: "upper", side: "left",  archIndex: 15, roots: 3, quadrant: "Q2", clinicalNote: "Wisdom tooth; frequently impacted." },
  // ── Lower Jaw (17–32), left to right ──
  { number: 17, name: "Lower Left Third Molar",  notInModel: true,      type: "molar",    arch: "lower", side: "left",  archIndex: 0,  roots: 2, quadrant: "Q3", clinicalNote: "Wisdom tooth; most commonly impacted tooth." },
  { number: 18, name: "Lower Left Second Molar",     type: "molar",    arch: "lower", side: "left",  archIndex: 1,  roots: 2, quadrant: "Q3", clinicalNote: "Two roots; occludes with upper first and second molars." },
  { number: 19, name: "Lower Left First Molar",      type: "molar",    arch: "lower", side: "left",  archIndex: 2,  roots: 2, quadrant: "Q3", clinicalNote: "First permanent tooth to erupt; primary chewing tooth." },
  { number: 20, name: "Lower Left Second Premolar",  type: "premolar", arch: "lower", side: "left",  archIndex: 3,  roots: 1, quadrant: "Q3", clinicalNote: "Three cusps; important for posterior occlusion." },
  { number: 21, name: "Lower Left First Premolar",   type: "premolar", arch: "lower", side: "left",  archIndex: 4,  roots: 1, quadrant: "Q3", clinicalNote: "Transitional tooth between canine and molar function." },
  { number: 22, name: "Lower Left Canine",           type: "canine",   arch: "lower", side: "left",  archIndex: 5,  roots: 1, quadrant: "Q3", clinicalNote: "Shorter root than upper canine; guides lateral movement." },
  { number: 23, name: "Lower Left Lateral Incisor",  type: "incisor",  arch: "lower", side: "left",  archIndex: 6,  roots: 1, quadrant: "Q3", clinicalNote: "Narrow crown; assists in cutting and speech." },
  { number: 24, name: "Lower Left Central Incisor",  type: "incisor",  arch: "lower", side: "left",  archIndex: 7,  roots: 1, quadrant: "Q3", clinicalNote: "Smallest tooth in the mouth; symmetric with #25." },
  { number: 25, name: "Lower Right Central Incisor", type: "incisor",  arch: "lower", side: "right", archIndex: 8,  roots: 1, quadrant: "Q4", clinicalNote: "Smallest permanent tooth; key esthetic landmark." },
  { number: 26, name: "Lower Right Lateral Incisor", type: "incisor",  arch: "lower", side: "right", archIndex: 9,  roots: 1, quadrant: "Q4", clinicalNote: "Slightly larger than central; assists in cutting." },
  { number: 27, name: "Lower Right Canine",          type: "canine",   arch: "lower", side: "right", archIndex: 10, roots: 1, quadrant: "Q4", clinicalNote: "Pointed cusp; guides jaw in lateral excursion." },
  { number: 28, name: "Lower Right First Premolar",  type: "premolar", arch: "lower", side: "right", archIndex: 11, roots: 1, quadrant: "Q4", clinicalNote: "Transitional posterior tooth; assists in chewing." },
  { number: 29, name: "Lower Right Second Premolar", type: "premolar", arch: "lower", side: "right", archIndex: 12, roots: 1, quadrant: "Q4", clinicalNote: "Supports posterior arch; three-cusp variant common." },
  { number: 30, name: "Lower Right First Molar",     type: "molar",    arch: "lower", side: "right", archIndex: 13, roots: 2, quadrant: "Q4", clinicalNote: "Primary chewing tooth; first permanent molar to erupt." },
  { number: 31, name: "Lower Right Second Molar",    type: "molar",    arch: "lower", side: "right", archIndex: 14, roots: 2, quadrant: "Q4", clinicalNote: "Broad occlusal surface; high decay risk in grooves." },
  { number: 32, name: "Lower Right Third Molar", notInModel: true,     type: "molar",    arch: "lower", side: "right", archIndex: 15, roots: 2, quadrant: "Q4", clinicalNote: "Wisdom tooth; often extracted due to impaction." },
];

// Tooth shape dimensions [width, height, depth] in 3D units
export const TOOTH_DIMENSIONS: Record<ToothType, [number, number, number]> = {
  molar:    [0.55, 0.65, 0.50],
  premolar: [0.42, 0.62, 0.40],
  canine:   [0.35, 0.75, 0.35],
  incisor:  [0.38, 0.68, 0.28],
};

/** Indigo Institute brand-aligned tooth state colors */
export const TOOTH_COLORS = {
  normal:    0xf5f0e8, // warm ivory enamel
  hover:     0xffd747, // Indigo daffodil yellow
  selected:  0x5e69ff, // Indigo cobalt blue
  quiz:      0xea5e86, // Indigo fuchsia
  correct:   0x47b5a8, // Indigo teal
  incorrect: 0xff4444, // red
  gum:       0xd4806e, // realistic gum pink
  gumLower:  0xc87060, // slightly darker lower gum
};

/** Type display labels */
export const TYPE_LABELS: Record<ToothType, string> = {
  incisor:  "Incisor",
  canine:   "Canine",
  premolar: "Premolar",
  molar:    "Molar",
};

/** Type accent colors (Indigo brand palette) */
export const TYPE_COLORS: Record<ToothType, string> = {
  incisor:  "#47B5A8",
  canine:   "#FFD747",
  premolar: "#C9B3E8",
  molar:    "#5E69FF",
};

export function getToothByNumber(number: number): ToothInfo | undefined {
  return TOOTH_DATA.find((t) => t.number === number);
}
