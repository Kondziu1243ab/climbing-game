import type { SectionId } from '../art/labPalette';
import { seeded } from './atmosphereLooks';

/**
 * Layout of the lab's interiors (plan 12, G), as pure functions: every section is a back wall with
 * large openings onto the water and the deeper station, and dimmed equipment standing against the
 * wall. The scientists' windows, panels, tanks and signs always get a piece of solid wall.
 */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Bay {
  section: SectionId;
  kind: 'wall' | 'opening';
  top: number;
  bottom: number;
}

export interface RoomProp extends Box {
  section: SectionId;
  /** Index into `ROOM_PROPS[section]`. */
  piece: number;
  flip: boolean;
}

/** Sizes of the equipment textures (world px), the drawings are in `art/roomTextures.ts`. */
export const ROOM_PROPS: Record<SectionId, readonly { name: string; w: number; h: number }[]> = {
  quarantine: [
    { name: 'bench', w: 150, h: 110 },
    { name: 'jars', w: 96, h: 130 },
    { name: 'scanner', w: 120, h: 130 },
  ],
  aquariums: [
    { name: 'pump', w: 130, h: 120 },
    { name: 'manifold', w: 170, h: 110 },
    { name: 'tank', w: 170, h: 200 },
    { name: 'nets', w: 100, h: 130 },
    { name: 'brokenTank', w: 150, h: 180 },
  ],
  filtration: [
    { name: 'drum', w: 130, h: 200 },
    { name: 'valves', w: 170, h: 120 },
    { name: 'dials', w: 110, h: 100 },
  ],
  'machine-hall': [
    { name: 'gears', w: 170, h: 160 },
    { name: 'press', w: 140, h: 190 },
    { name: 'motor', w: 170, h: 110 },
  ],
  lockdown: [
    { name: 'racks', w: 130, h: 160 },
    { name: 'lock', w: 150, h: 150 },
    { name: 'barrier', w: 180, h: 90 },
  ],
  shaft: [
    { name: 'fan', w: 170, h: 170 },
    { name: 'cables', w: 90, h: 200 },
    { name: 'duct', w: 150, h: 110 },
  ],
};

interface Plan {
  /** Heights of a stretch of wall and of an opening. */
  wall: number;
  open: number;
  /** World Y between two pieces of equipment. */
  every: number;
  /** The channel between the side walls. */
  left: number;
  right: number;
}

const PLANS: Record<SectionId, Plan> = {
  quarantine: { wall: 560, open: 260, every: 210, left: 46, right: 404 },
  aquariums: { wall: 520, open: 380, every: 230, left: 6, right: 444 },
  filtration: { wall: 760, open: 240, every: 230, left: 6, right: 444 },
  'machine-hall': { wall: 560, open: 420, every: 240, left: 6, right: 444 },
  lockdown: { wall: 760, open: 220, every: 230, left: 52, right: 398 },
  shaft: { wall: 1300, open: 180, every: 280, left: 94, right: 356 },
};

/** Clear space kept around anything the wall carries. */
const CLEAR = 14;
const MIN_WALL = 120;

export const overlaps = (a: Box, b: Box, pad = 0): boolean =>
  a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;

const planOf = (id: string): SectionId => (id in PLANS ? (id as SectionId) : 'quarantine');

/** Walls and openings of every section, bottom-up, covering it without gaps. */
export function roomBays(sections: readonly { id: string; bottom: number; top: number }[], solidBehind: readonly Box[]): Bay[] {
  const out: Bay[] = [];
  for (const s of sections) {
    const section = planOf(s.id);
    const plan = PLANS[section];
    let from = s.bottom;
    let y = s.bottom - plan.wall;
    while (y - plan.open > s.top + MIN_WALL) {
      const hole: Box = { x: 0, y: y - plan.open, w: 1, h: plan.open };
      const hit = solidBehind.find((b) => overlaps(hole, { ...b, x: 0, w: 1 }, CLEAR * 2));
      if (hit) {
        // Slide the opening above whatever needs the wall.
        y = Math.min(y - 1, hit.y - CLEAR * 2 - 1);
        continue;
      }
      out.push({ section, kind: 'wall', top: y, bottom: from }, { section, kind: 'opening', top: y - plan.open, bottom: y });
      from = y - plan.open;
      y = from - plan.wall;
    }
    out.push({ section, kind: 'wall', top: s.top, bottom: from });
  }
  return out;
}

/** Equipment against the walls, never behind (or touching) anything in `taken`. */
export function roomProps(bays: readonly Bay[], taken: readonly Box[]): RoomProp[] {
  const out: RoomProp[] = [];
  bays.forEach((bay, b) => {
    if (bay.kind !== 'wall') return;
    const plan = PLANS[bay.section];
    const kinds = ROOM_PROPS[bay.section];
    let index = 0;
    for (let y = bay.bottom - CLEAR * 2; y > bay.top; y -= plan.every, index++) {
      // Neighbours always differ, and the same run comes out every time.
      const piece = (index + b) % kinds.length;
      const { w, h } = kinds[piece];
      const room = plan.right - plan.left - w;
      const side = (index + b) % 2;
      for (let attempt = 0; attempt < 4; attempt++) {
        const u = (side + attempt) % 2 === 0 ? 0.16 * seeded(index, b + attempt) : 1 - 0.16 * seeded(index, b + attempt);
        const box = { x: plan.left + room * u, y: y - h - (attempt >> 1) * 60, w, h };
        const fits = box.y > bay.top + CLEAR * 2 && !taken.some((t) => overlaps(box, t, CLEAR)) && !out.some((p) => overlaps(box, p, CLEAR));
        if (!fits) continue;
        out.push({ ...box, section: bay.section, piece, flip: seeded(index, b + 9) > 0.5 });
        break;
      }
    }
  });
  return out;
}
