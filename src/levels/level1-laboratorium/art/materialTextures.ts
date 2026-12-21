import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { GRIP_MAT, SECTION_IDS, WALL_MATERIALS, type SectionId, type WallMaterial } from './labPalette';

/**
 * Wall and shelf materials of the lab (plan 12, F), one atlas `surface-materials`: every section is
 * built of something else (clean panels, wet steel, copper-banded steel, rusty plate, armour, black
 * ribs), and one sign says "you can stick here" everywhere: the turquoise rubber mat on the edge.
 * Keys, for each section `<id>`:
 * - `surface/<id>/wall`: 9-slice body (`MATERIAL_SLICE` borders, uniform middle);
 * - `surface/<id>/shelf`: 9-slice body of thin solids (`SHELF_SLICE_X`, `SHELF_SLICE_Y`);
 * - `surface/<id>/module-0..2`: big fittings set into the panels, at most `MODULE_W` px wide;
 * - `surface/<id>/stain`: wear hanging from a seam (origin: middle of its top edge);
 * - `surface/<id>/mark`: ornament on the front of a shelf;
 * and `surface/mat`: one piece of the mat, `MAT_LENGTH` along x, the grip edge at y = 0.
 */
export const MATERIAL_SLICE = 12;
export const SHELF_SLICE_X = 14;
export const SHELF_SLICE_Y = 7;
export const MODULE_W = 30;
export const MAT_LENGTH = 64;
export const MAT_DEPTH = 6;

export interface MaterialTextures {
  wall: Texture;
  shelf: Texture;
  modules: Texture[];
  stain: Texture;
  mark: Texture;
}

export interface MaterialSet {
  sections: Record<SectionId, MaterialTextures>;
  mat: Texture;
}

const T = 40;
type Draw = (m: WallMaterial) => Graphics;

/** Corner cut of the body: soft for clean panels, straight for plate, chamfered for armour. */
const CORNER: Record<SectionId, number> = { quarantine: 5, aquariums: 4, filtration: 2, 'machine-hall': 1, lockdown: 7, shaft: 6 };

function body(id: SectionId, w: number, h: number): Draw {
  const c = CORNER[id];
  const cut = id === 'lockdown' || id === 'shaft';
  const shape = (g: Graphics, x: number, y: number, bw: number, bh: number, r: number) => (cut ? g.chamferRect(x, y, bw, bh, r) : g.roundRect(x, y, bw, bh, r));
  return (m) => {
    const r = Math.min(c, h / 3);
    const g = shape(new Graphics(), 0, 0, w, h, r).fill({ color: m.dark });
    // Lit from the upper left: a light lip above and on the left, the dark one below and on the right.
    shape(g, 0, 0, w - 1.5, h - 2, r).fill({ color: m.light });
    shape(g, 1.5, 1.5, w - 3.5, h - 4, Math.max(0, r - 1)).fill({ color: m.base });
    return g;
  };
}

const bolt = (g: Graphics, m: WallMaterial, x: number, y: number, r = 1.8) =>
  g.circle(x + 0.4, y + 0.6, r).fill({ color: m.dark }).circle(x, y, r * 0.8).fill({ color: m.light });

/** A recessed plate: dark groove, body, light lower lip. */
function recess(g: Graphics, m: WallMaterial, x: number, y: number, w: number, h: number, r = 2): Graphics {
  return g
    .roundRect(x, y, w, h, r)
    .fill({ color: m.dark })
    .roundRect(x + 1.2, y + 1.6, w - 1.8, h - 2, r)
    .fill({ color: m.light, alpha: 0.8 })
    .roundRect(x + 1.4, y + 1.6, w - 2.8, h - 3.2, r)
    .fill({ color: m.inset });
}

function hatch(m: WallMaterial): Graphics {
  const g = recess(new Graphics(), m, -14, -26, 28, 52, 5);
  g.roundRect(-9, -20, 18, 26, 3).stroke({ width: 1.2, color: m.dark, alpha: 0.8 });
  g.roundRect(-6, 12, 12, 4, 2).fill({ color: m.dark }).roundRect(-6, 11.2, 12, 3, 1.5).fill({ color: m.light });
  for (const [x, y] of [[-11, -23], [11, -23], [-11, 23], [11, 23]]) bolt(g, m, x, y, 1.4);
  return g;
}

function grille(m: WallMaterial): Graphics {
  const g = recess(new Graphics(), m, -13, -22, 26, 44, 2);
  for (let y = -17; y <= 16; y += 5.5) g.roundRect(-10, y, 20, 3, 1.2).fill({ color: m.dark }).rect(-10, y + 3, 20, 0.8).fill({ color: m.light, alpha: 0.7 });
  return g;
}

function switchboard(m: WallMaterial): Graphics {
  const g = recess(new Graphics(), m, -13, -24, 26, 48, 2);
  g.rect(-9, -19, 18, 9).fill({ color: m.dark });
  g.moveTo(-7, -13).lineTo(-3, -16).lineTo(1, -14).lineTo(7, -17).stroke({ width: 1, color: m.trim });
  for (let i = 0; i < 6; i++) {
    const x = -8 + (i % 3) * 6.2;
    const y = -5 + Math.floor(i / 3) * 11;
    g.roundRect(x, y, 4, 7, 1).fill({ color: m.dark }).rect(x + 0.8, y + (i % 2 ? 1 : 3.6), 2.4, 2.4).fill({ color: m.light });
  }
  return g.rect(-8, 18, 16, 1.6).fill({ color: m.trim, alpha: 0.7 });
}

function patch(m: WallMaterial): Graphics {
  const g = new Graphics().poly([-13, -20, 12, -23, 14, 19, -11, 22]).fill({ color: m.dark });
  g.poly([-13, -21, 11, -24, 13, 18, -12, 20]).fill({ color: m.light });
  g.poly([-12, -19.6, 11, -22.6, 12.4, 17.6, -11.2, 19.4]).fill({ color: m.inset });
  for (const [x, y] of [[-9, -16], [8, -18.5], [9.5, 14], [-8, 15.6], [-10, 0], [9, -2]]) bolt(g, m, x, y, 1.5);
  return g;
}

/** Two pipes coming out of the wall and going back in. */
function pipes(m: WallMaterial): Graphics {
  const g = new Graphics();
  for (const x of [-7, 6]) {
    g.rect(x - 4, -40, 8, 80).fill({ color: m.dark }).rect(x - 3.4, -40, 5.8, 80).fill({ color: m.trim }).rect(x - 2.2, -40, 1.6, 80).fill({ color: m.trimLight });
    for (const y of [-40, 34]) g.roundRect(x - 6, y, 12, 6, 1).fill({ color: m.dark }).roundRect(x - 5.4, y, 10.4, 4.6, 1).fill({ color: m.light });
  }
  return g.roundRect(-13, -4, 26, 8, 1.5).fill({ color: m.dark }).roundRect(-13, -4.6, 25, 7, 1.5).fill({ color: m.light });
}

function gauge(m: WallMaterial): Graphics {
  const g = pipes(m);
  g.circle(0.6, 1, 12).fill({ color: m.dark }).circle(0, 0, 11).fill({ color: m.light }).circle(0, 0, 8.6).fill({ color: m.gauge });
  for (let a = -2.4; a <= 2.41; a += 0.8) g.moveTo(Math.sin(a) * 6, -Math.cos(a) * 6).lineTo(Math.sin(a) * 8, -Math.cos(a) * 8);
  return g.stroke({ width: 0.9, color: m.dark }).moveTo(0, 0).lineTo(4, -5).stroke({ width: 1.4, color: m.dark, cap: 'round' });
}

/** Clean cabinet door with a small window: the lab's wall storage. */
function cabinet(m: WallMaterial): Graphics {
  const g = recess(new Graphics(), m, -13, -32, 26, 64, 4);
  g.roundRect(-8, -26, 16, 22, 3).fill({ color: m.dark }).poly([-6, -24, -1, -24, -6, -14]).fill({ color: m.light, alpha: 0.5 });
  return g.roundRect(6, 4, 2.6, 14, 1.3).fill({ color: m.light }).rect(-8, 24, 10, 2).fill({ color: m.trim });
}

/** Round inspection port, sealed. */
function port(m: WallMaterial): Graphics {
  const g = new Graphics().circle(0.6, 1, 14.5).fill({ color: m.dark }).circle(0, 0, 13.6).fill({ color: m.light }).circle(0.3, 0.5, 12.2).fill({ color: m.inset });
  g.circle(0, 0, 8).fill({ color: m.dark }).ellipse(-2.5, -3, 3, 1.8).fill({ color: m.light, alpha: 0.35 });
  for (let i = 0; i < 6; i++) bolt(g, m, Math.cos((i * Math.PI) / 3) * 10.6, Math.sin((i * Math.PI) / 3) * 10.6, 1.2);
  return g;
}

/** Layered armour plate with a ram groove. */
function armour(m: WallMaterial): Graphics {
  const g = new Graphics().chamferRect(-14, -34, 28, 68, 7).fill({ color: m.dark }).chamferRect(-14, -35, 27, 67, 7).fill({ color: m.light });
  g.chamferRect(-12.6, -33.4, 24.6, 64, 6).fill({ color: m.inset }).chamferRect(-4, -22, 8, 42, 3).fill({ color: m.dark });
  for (const y of [-26, 23]) for (const x of [-8, 7]) bolt(g, m, x, y, 2);
  return g;
}

/** Warning chevrons, worn. */
function chevrons(m: WallMaterial): Graphics {
  const g = recess(new Graphics(), m, -13, -26, 26, 52, 1);
  for (let y = -20; y <= 12; y += 11) g.poly([-10, y + 7, 0, y, 10, y + 7, 10, y + 12, 0, y + 5, -10, y + 12]).fill({ color: m.trim, alpha: 0.75 });
  return g.poly([4, -22, 12, -18, 3, -9]).fill({ color: m.inset });
}

/** A horizontal rib standing out of the wall. */
function rib(m: WallMaterial): Graphics {
  const g = new Graphics();
  for (const y of [-30, 0, 30]) {
    g.poly([-15, y - 7, 15, y - 5, 15, y + 7, -15, y + 9]).fill({ color: m.dark });
    g.poly([-15, y - 7, 15, y - 5, 15, y + 1, -15, y + 1]).fill({ color: m.inset }).poly([-15, y - 7, 15, y - 5, 15, y - 3.6, -15, y - 5.4]).fill({ color: m.light });
  }
  return g;
}

const MODULES: Record<SectionId, readonly Draw[]> = {
  quarantine: [cabinet, grille, switchboard],
  aquariums: [port, hatch, grille],
  filtration: [pipes, gauge, grille],
  'machine-hall': [patch, switchboard, hatch],
  lockdown: [armour, chevrons, switchboard],
  shaft: [rib, grille, rib],
};

/** Wear hanging from a seam: streaks of unequal length, widest at the top. */
function stain(id: SectionId): Draw {
  const lengths: Record<SectionId, readonly number[]> = {
    quarantine: [14, 0, 8, 0, 0],
    aquariums: [34, 52, 20, 44, 26],
    filtration: [40, 18, 56, 0, 30],
    'machine-hall': [30, 58, 40, 50, 22],
    lockdown: [0, 22, 0, 34, 12],
    shaft: [48, 0, 60, 24, 0],
  };
  return (m) => {
    const g = new Graphics();
    lengths[id].forEach((l, i) => {
      if (!l) return;
      const x = -11 + i * 5.5;
      g.poly([x - 2.6, 0, x + 2.6, 0, x + 1.2, l * 0.55, x + 0.5, l, x - 0.5, l, x - 1.4, l * 0.5]).fill({ color: m.stain, alpha: 0.5 });
      g.poly([x - 1.3, 0, x + 1.5, 0, x + 0.2, l * 0.7]).fill({ color: m.stain, alpha: 0.5 });
    });
    return g;
  };
}

const MARKS: Record<SectionId, Draw> = {
  quarantine: (m) => new Graphics().roundRect(-11, -2.5, 22, 5, 1.5).fill({ color: m.dark, alpha: 0.6 }).roundRect(-9, -1, 9, 2, 1).fill({ color: m.trim }),
  aquariums: (m) => {
    const g = new Graphics();
    for (const [x, y, r] of [[-14, 1, 2.6], [-9, 2, 1.8], [-4, 0.6, 3], [2, 2, 2], [9, 1, 2.6], [13, 2, 1.6]]) g.circle(x, y, r).fill({ color: m.stain }).circle(x - 0.5, y - 0.6, r * 0.45).fill({ color: m.dark });
    return g;
  },
  filtration: (m) => new Graphics().rect(-18, -2.4, 36, 5).fill({ color: m.dark }).rect(-18, -2.4, 36, 3.6).fill({ color: m.trim }).rect(-18, -2, 36, 1).fill({ color: m.trimLight }),
  'machine-hall': (m) => new Graphics().poly([-17, -2, -6, -3.5, 5, -2.5, 16, -3, 13, 2, 3, 3.5, -8, 2.5]).fill({ color: m.stain, alpha: 0.75 }).poly([-9, -1, 3, -2, 8, 0.5, -3, 2]).fill({ color: m.trimLight, alpha: 0.5 }),
  lockdown: (m) => {
    const g = new Graphics();
    for (let x = -16; x <= 10; x += 8) g.poly([x, 3, x + 4, -3, x + 8, -3, x + 4, 3]).fill({ color: m.trim, alpha: 0.75 });
    return g;
  },
  shaft: (m) => {
    const g = new Graphics();
    for (let x = -16; x <= 13; x += 6) g.roundRect(x, -3, 3, 6, 1).fill({ color: m.dark });
    return g;
  },
};

function mat(): Graphics {
  const g = new Graphics().rect(0, 0, MAT_LENGTH, MAT_DEPTH).fill({ color: GRIP_MAT.dark }).rect(0, 0, MAT_LENGTH, MAT_DEPTH - 1.4).fill({ color: GRIP_MAT.base });
  // Ridges across the mat: it reads as rubber, not as a light.
  for (let x = 2; x < MAT_LENGTH; x += 8) g.rect(x, 1.8, 4, MAT_DEPTH - 3.4).fill({ color: GRIP_MAT.dark, alpha: 0.55 });
  return g.rect(0, 0, MAT_LENGTH, 1.5).fill({ color: GRIP_MAT.edge });
}

export function materialTextures(factory: TextureFactory): MaterialSet {
  const entries = SECTION_IDS.flatMap((id) => {
    const m = WALL_MATERIALS[id];
    return [
      { key: `surface/${id}/wall`, build: () => body(id, T, T)(m), frame: new Rectangle(0, 0, T, T) },
      { key: `surface/${id}/shelf`, build: () => body(id, 48, 18)(m), frame: new Rectangle(0, 0, 48, 18) },
      ...MODULES[id].map((draw, i) => ({ key: `surface/${id}/module-${i}`, build: () => draw(m), frame: new Rectangle(-16, -42, 32, 84) })),
      { key: `surface/${id}/stain`, build: () => stain(id)(m), frame: new Rectangle(-16, 0, 32, 62) },
      { key: `surface/${id}/mark`, build: () => MARKS[id](m), frame: new Rectangle(-19, -5, 38, 10) },
    ];
  });
  const t = factory.atlas('surface-materials', [...entries, { key: 'surface/mat', build: mat, frame: new Rectangle(0, 0, MAT_LENGTH, MAT_DEPTH) }]);
  const get = (k: string) => t.get(k)!;
  const sections = {} as Record<SectionId, MaterialTextures>;
  for (const id of SECTION_IDS) {
    sections[id] = {
      wall: get(`surface/${id}/wall`),
      shelf: get(`surface/${id}/shelf`),
      modules: MODULES[id].map((_, i) => get(`surface/${id}/module-${i}`)),
      stain: get(`surface/${id}/stain`),
      mark: get(`surface/${id}/mark`),
    };
  }
  return { sections, mat: get('surface/mat') };
}
