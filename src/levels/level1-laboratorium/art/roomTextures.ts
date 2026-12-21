import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { seeded } from '../view/atmosphereLooks';
import { ROOM_PROPS } from '../view/roomLayout';
import { ROOM_PALETTES, SECTION_IDS, type RoomPalette, type SectionId } from './labPalette';

/**
 * Interiors of the lab (plan 12, G): the back wall of every section and the equipment against it.
 * Everything is dim and low in contrast on purpose, so nothing here looks like a hold. Keys:
 * - `backdrop/room-<id>-wall`: a tile of the wall, `ROOM_TILE`, its own texture (tiled);
 * - `backdrop/room-<id>-<name>`: equipment (`ROOM_PROPS`), origin in the middle;
 * - `backdrop/room-<id>-sill` (450 wide beam, lit from above) and `-post` (stretched in height):
 *   the frame of an opening.
 */
export const ROOM_TILE = { w: 225, h: 300 } as const;
export const SILL_H = 26;
export const POST_W = 20;

export interface RoomTextures {
  wall: Texture;
  sill: Texture;
  post: Texture;
  props: Texture[];
}

type Draw = (p: RoomPalette) => Graphics;

/** A solid part lit from the upper left. */
function part(g: Graphics, p: RoomPalette, x: number, y: number, w: number, h: number, r = 3): Graphics {
  return g
    .roundRect(x, y, w, h, r)
    .fill({ color: p.propDark })
    .roundRect(x, y, w - 2, h - 2.5, r)
    .fill({ color: p.propLight })
    .roundRect(x + 1.5, y + 1.5, w - 4, h - 4.5, Math.max(0, r - 1))
    .fill({ color: p.prop });
}

const bolts = (g: Graphics, p: RoomPalette, points: readonly (readonly [number, number])[], r = 2): Graphics => {
  for (const [x, y] of points) g.circle(x, y, r).fill({ color: p.propDark }).circle(x - 0.4, y - 0.5, r * 0.6).fill({ color: p.propLight });
  return g;
};

function dial(g: Graphics, p: RoomPalette, x: number, y: number, r: number, turn: number): Graphics {
  g.circle(x + 0.6, y + 1, r + 2).fill({ color: p.propDark }).circle(x, y, r + 1).fill({ color: p.propLight }).circle(x, y, r - 1).fill({ color: p.wallDark });
  return g.moveTo(x, y).lineTo(x + Math.sin(turn) * r * 0.7, y - Math.cos(turn) * r * 0.7).stroke({ width: 1.6, color: p.accent, cap: 'round' });
}

function wheel(g: Graphics, p: RoomPalette, x: number, y: number, r: number, spokes = 5): Graphics {
  g.circle(x + 1, y + 1.5, r).stroke({ width: 5, color: p.propDark });
  for (let i = 0; i < spokes; i++) g.moveTo(x, y).lineTo(x + Math.cos((i * Math.PI * 2) / spokes) * r, y + Math.sin((i * Math.PI * 2) / spokes) * r);
  g.stroke({ width: 3, color: p.propLight });
  return g.circle(x, y, r).stroke({ width: 3.5, color: p.accent }).circle(x, y, r * 0.22).fill({ color: p.propLight });
}

/** A pipe with flanges between two points on one axis. */
function pipe(g: Graphics, p: RoomPalette, x: number, y: number, length: number, r: number, vertical = false): Graphics {
  const box = (a: number, b: number, l: number, t: number) => (vertical ? g.rect(x + b, y + a, t, l) : g.rect(x + a, y + b, l, t));
  box(0, -r, length, r * 2).fill({ color: p.propDark });
  box(0, -r, length, r * 1.6).fill({ color: p.prop });
  box(0, -r * 0.7, length, r * 0.45).fill({ color: p.propLight });
  for (const a of [0, length - 7]) box(a, -r - 3, 7, r * 2 + 6).fill({ color: p.propLight });
  for (const a of [5, length - 2]) box(a, -r - 3, 2, r * 2 + 6).fill({ color: p.propDark });
  return g;
}

function gear(g: Graphics, p: RoomPalette, x: number, y: number, r: number, teeth: number): Graphics {
  const outline = (rad: number, dx: number, dy: number) => {
    const pts: number[] = [];
    for (let i = 0; i < teeth * 4; i++) {
      const a = (i / (teeth * 4)) * Math.PI * 2;
      const q = i % 4 < 2 ? rad : rad * 0.86;
      pts.push(x + dx + Math.cos(a) * q, y + dy + Math.sin(a) * q);
    }
    return pts;
  };
  g.poly(outline(r, 1.5, 2.5)).fill({ color: p.propDark }).poly(outline(r, 0, 0)).fill({ color: p.propLight }).poly(outline(r - 2, 0.6, 0.8)).fill({ color: p.prop });
  for (let i = 0; i < 5; i++) g.circle(x + Math.cos(i * 1.2566) * r * 0.5, y + Math.sin(i * 1.2566) * r * 0.5, r * 0.16).fill({ color: p.wallDark });
  return g.circle(x, y, r * 0.2).fill({ color: p.propLight }).circle(x, y, r * 0.1).fill({ color: p.propDark });
}

/** A display tank set into the wall: water, bottom, weed and somebody's shadow; or cracked and drained. */
function displayTank(p: RoomPalette, w: number, h: number, broken: boolean): Graphics {
  const g = part(new Graphics(), p, -w / 2, -h / 2, w, h, 8);
  const x = -w / 2 + 11;
  const y = -h / 2 + 14;
  const iw = w - 24;
  const ih = h - 34;
  const bottom = y + ih;
  const level = broken ? bottom - ih * 0.3 : y + 8;
  g.rect(x, y, iw, ih).fill({ color: p.wallDark }).rect(x, level, iw, bottom - level).fill({ color: p.accent, alpha: 0.6 }).rect(x, level, iw, 2).fill({ color: p.propLight });
  g.poly([x, bottom, x, bottom - 12, x + iw * 0.3, bottom - 20, x + iw * 0.65, bottom - 10, x + iw, bottom - 18, x + iw, bottom]).fill({ color: p.propLight, alpha: 0.7 });
  if (broken) {
    const cx = x + iw * 0.6;
    const cy = y + ih * 0.4;
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + seeded(i, 81) * 0.4;
      const l = 24 + seeded(i, 82) * 34;
      g.moveTo(cx, cy).lineTo(cx + Math.cos(a) * l * 0.5 + 3, cy + Math.sin(a) * l * 0.5).lineTo(cx + Math.cos(a + 0.15) * l * 0.86, cy + Math.sin(a + 0.15) * l * 0.86);
    }
    g.stroke({ width: 1.6, color: p.propLight });
    return g.poly([cx - 13, cy - 6, cx - 2, cy - 16, cx + 12, cy - 5, cx + 8, cy + 11, cx - 6, cy + 13]).fill({ color: p.propDark });
  }
  for (const [u, l] of [[0.14, 74], [0.24, 48], [0.82, 88], [0.92, 40]]) {
    const wx = x + iw * u;
    g.moveTo(wx, bottom - 12).bezierCurveTo(wx + 12, bottom - l * 0.4, wx - 12, bottom - l * 0.7, wx + 5, bottom - l).stroke({ width: 4, color: p.prop, cap: 'round' });
  }
  // A long fish with a tail.
  g.ellipse(x + iw * 0.5, y + ih * 0.42, 30, 11).poly([x + iw * 0.5 - 24, y + ih * 0.42, x + iw * 0.5 - 46, y + ih * 0.42 - 13, x + iw * 0.5 - 40, y + ih * 0.42 + 12]).fill({ color: p.propDark });
  g.poly([x + 10, y, x + 34, y, x, y + 70, x, y + 26]).fill({ color: p.propLight, alpha: 0.3 });
  return bolts(g, p, [[-w / 2 + 20, h / 2 - 9], [w / 2 - 20, h / 2 - 9]]);
}

const PROPS: Record<string, Draw> = {
  tank: (p) => displayTank(p, 168, 198, false),
  brokenTank: (p) => displayTank(p, 148, 178, true),
  bench: (p) => {
    const g = part(new Graphics(), p, -72, 8, 144, 10, 2);
    part(g, p, -66, 18, 40, 36);
    part(g, p, 28, 18, 38, 36);
    g.rect(-54, 34, 16, 2).rect(40, 34, 14, 2).fill({ color: p.propDark });
    // Microscope, flasks, a rack of tubes.
    g.poly([-56, 8, -30, 8, -34, 2, -44, 2, -40, -26, -46, -28, -52, 0, -56, 2]).fill({ color: p.propLight }).roundRect(-52, -42, 9, 24, 3).fill({ color: p.propLight });
    for (const [x, s] of [[-6, 1], [14, 0.75]]) {
      g.poly([x - 4 * s, -24 * s + 8, x + 4 * s, -24 * s + 8, x + 13 * s, 8, x - 13 * s, 8]).fill({ color: p.propLight, alpha: 0.7 });
      g.poly([x - 9 * s, 8 - 8 * s, x + 9 * s, 8 - 8 * s, x + 12 * s, 7, x - 12 * s, 7]).fill({ color: p.accent });
    }
    for (let i = 0; i < 5; i++) g.roundRect(34 + i * 7, -14 - (i % 2) * 4, 4, 22 + (i % 2) * 4, 2).fill({ color: i % 2 ? p.accent : p.propLight, alpha: 0.8 });
    return g;
  },
  jars: (p) => {
    const g = part(new Graphics(), p, -46, -63, 92, 126, 4).rect(-40, -57, 78, 112).fill({ color: p.wallDark });
    for (let row = 0; row < 3; row++) {
      const y = -24 + row * 38;
      g.rect(-40, y, 78, 4).fill({ color: p.propLight });
      for (let i = 0; i < 4; i++) {
        const x = -36 + i * 19;
        const h = 18 + Math.floor(seeded(row * 4 + i, 5) * 10);
        g.roundRect(x, y - h, 14, h, 3).fill({ color: p.prop }).roundRect(x + 1.5, y - h + 6, 11, h - 7, 2).fill({ color: p.accent, alpha: 0.55 }).rect(x + 1, y - h - 2, 12, 4).fill({ color: p.propLight });
        g.ellipse(x + 7, y - h * 0.4, 3.4, 4.5).fill({ color: p.propDark, alpha: 0.8 });
      }
    }
    return g;
  },
  scanner: (p) => {
    const g = new Graphics().circle(2, -5, 56).fill({ color: p.propDark }).circle(0, -8, 55).fill({ color: p.propLight }).circle(1, -7, 53).fill({ color: p.prop });
    g.circle(0, -8, 34).fill({ color: p.propDark }).circle(0, -8, 31).fill({ color: p.wallDark }).circle(0, -8, 38).stroke({ width: 2, color: p.accent });
    part(g, p, -58, 14, 116, 9, 3);
    part(g, p, -20, 23, 40, 40);
    for (let i = 0; i < 8; i++) g.circle(Math.cos(i * 0.785 + 0.4) * 46, -8 + Math.sin(i * 0.785 + 0.4) * 46, 2.2).fill({ color: p.propDark });
    return g;
  },
  pump: (p) => {
    const g = pipe(new Graphics(), p, -30, -58, 60, 9, true);
    pipe(g, p, 8, 18, 56, 10);
    g.circle(-28, 20, 38).fill({ color: p.propDark }).circle(-30, 17, 37).fill({ color: p.propLight }).circle(-29, 18, 35).fill({ color: p.prop }).circle(-30, 18, 20).fill({ color: p.propDark });
    for (let i = 0; i < 6; i++) g.moveTo(-30, 18).lineTo(-30 + Math.cos(i * 1.047) * 18, 18 + Math.sin(i * 1.047) * 18);
    g.stroke({ width: 4, color: p.propLight });
    return part(g, p, -64, 50, 110, 9, 1);
  },
  manifold: (p) => {
    const g = new Graphics();
    for (const x of [-60, -20, 20, 60]) pipe(g, p, x, -54, 108, 8, true);
    pipe(g, p, -84, 6, 168, 14);
    for (const x of [-60, 20]) wheel(g, p, x, -28, 13);
    return dial(g, p, 60, -24, 11, 0.7);
  },
  nets: (p) => {
    const g = part(new Graphics(), p, -48, -62, 96, 8, 2);
    for (const [x, l] of [[-28, 92], [6, 74], [32, 100]]) {
      g.moveTo(x, -54).lineTo(x, -54 + l * 0.5).stroke({ width: 4, color: p.propLight });
      g.ellipse(x, -54 + l * 0.5, 13, 4).stroke({ width: 3, color: p.propLight });
      g.poly([x - 13, -54 + l * 0.5, x + 13, -54 + l * 0.5, x + 5, -54 + l, x - 6, -56 + l]).fill({ color: p.prop, alpha: 0.7 });
      for (let i = 1; i < 5; i++) g.moveTo(x - 13 + i * 5, -54 + l * 0.5).lineTo(x - 5 + i * 2, -55 + l);
      g.stroke({ width: 0.9, color: p.propLight, alpha: 0.7 });
    }
    return g;
  },
  drum: (p) => {
    const g = pipe(new Graphics(), p, -34, -98, 36, 10, true);
    pipe(g, p, 30, -98, 36, 10, true);
    g.roundRect(-58, -68, 118, 150, 26).fill({ color: p.propDark }).roundRect(-60, -70, 117, 148, 26).fill({ color: p.propLight }).roundRect(-58, -68, 113, 144, 24).fill({ color: p.prop });
    g.roundRect(-48, -50, 12, 108, 6).fill({ color: p.propLight, alpha: 0.6 }).roundRect(32, -56, 20, 122, 10).fill({ color: p.propDark, alpha: 0.6 });
    for (const y of [-38, 48]) g.rect(-62, y, 121, 9).fill({ color: p.accent }).rect(-62, y + 7, 121, 3).fill({ color: p.propDark });
    dial(g, p, -2, -10, 15, -0.6);
    g.roundRect(-14, 16, 26, 22, 3).fill({ color: p.propDark });
    for (const x of [-46, 34]) g.rect(x, 76, 12, 22).fill({ color: p.propDark });
    return g;
  },
  valves: (p) => {
    const g = pipe(new Graphics(), p, -84, -28, 168, 11);
    pipe(g, p, -84, 28, 168, 11);
    pipe(g, p, -8, -24, 48, 8, true);
    for (const [x, y, r] of [[-46, -28, 20], [44, 28, 20], [52, -28, 14]]) wheel(g, p, x, y, r);
    return g;
  },
  dials: (p) => {
    const g = part(new Graphics(), p, -53, -48, 106, 96, 4);
    for (const [x, y, r, a] of [[-26, -20, 17, 0.5], [20, -22, 13, -0.9], [-28, 24, 12, 1.4], [18, 20, 19, 0.1]]) dial(g, p, x, y, r, a);
    return bolts(g, p, [[-47, -42], [46, -42], [-47, 41], [46, 41]]);
  },
  gears: (p) => {
    const g = new Graphics();
    gear(g, p, 34, -34, 42, 14);
    gear(g, p, -26, 18, 54, 18);
    return gear(g, p, 48, 44, 28, 10);
  },
  press: (p) => {
    const g = part(new Graphics(), p, -66, -92, 132, 34, 3);
    for (const x of [-60, 42]) part(g, p, x, -58, 18, 120, 1);
    part(g, p, -13, -58, 26, 46, 1);
    part(g, p, -36, -16, 72, 22, 2);
    part(g, p, -68, 62, 136, 30, 3);
    part(g, p, -40, 50, 80, 12, 1);
    for (let x = -34; x < 34; x += 14) g.poly([x, 2, x + 7, 2, x + 12, 6, x + 5, 6]).fill({ color: p.accent });
    return bolts(g, p, [[-56, -75], [-20, -75], [20, -75], [56, -75], [-56, 78], [56, 78]], 3);
  },
  motor: (p) => {
    const g = part(new Graphics(), p, -58, -34, 96, 66, 8);
    for (let x = -48; x < 32; x += 9) g.rect(x, -30, 4, 56).fill({ color: p.propDark });
    part(g, p, -78, -22, 20, 42, 3);
    pipe(g, p, 38, -2, 44, 8);
    part(g, p, -26, -50, 34, 17, 2);
    part(g, p, -72, 32, 128, 12, 1);
    return g.rect(-20, -44, 20, 3).fill({ color: p.accent });
  },
  racks: (p) => {
    const g = new Graphics();
    for (const x of [-62, 2]) {
      part(g, p, x, -78, 60, 156, 2).rect(x + 6, -70, 46, 138).fill({ color: p.wallDark });
      for (let y = -66; y < 60; y += 16) {
        g.rect(x + 8, y, 42, 12).fill({ color: p.prop }).rect(x + 8, y, 42, 1.4).fill({ color: p.propLight });
        g.rect(x + 12, y + 5, 14, 2).fill({ color: p.propDark });
        if (seeded(Math.round(y), x + 80) > 0.5) g.circle(x + 44, y + 6, 1.6).fill({ color: p.accent });
      }
    }
    return g;
  },
  lock: (p) => {
    const g = gear(new Graphics(), p, 0, 0, 72, 12);
    g.circle(0, 0, 46).fill({ color: p.propDark }).circle(-1, -1.5, 44).fill({ color: p.prop });
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 - 1.57;
      g.moveTo(Math.cos(a) * 12, Math.sin(a) * 12).lineTo(Math.cos(a) * 44, Math.sin(a) * 44);
    }
    g.stroke({ width: 13, color: p.propLight });
    return g.circle(0, 0, 15).fill({ color: p.accent }).circle(0, 0, 8).fill({ color: p.propDark });
  },
  barrier: (p) => {
    const g = part(new Graphics(), p, -88, -40, 26, 82, 2);
    part(g, p, 62, -40, 26, 82, 2);
    for (const y of [-26, 6]) {
      part(g, p, -62, y, 124, 18, 1);
      for (let x = -56; x < 50; x += 22) g.poly([x, y + 15, x + 8, y + 2, x + 17, y + 2, x + 9, y + 15]).fill({ color: p.accent, alpha: 0.7 });
    }
    return bolts(g, p, [[-75, -30], [-75, 30], [75, -30], [75, 30]], 3);
  },
  fan: (p) => {
    const g = part(new Graphics(), p, -84, -84, 168, 168, 8).circle(0, 0, 74).fill({ color: p.propDark }).circle(1, 2, 70).fill({ color: p.wallDark });
    for (let i = 0; i < 6; i++) {
      const a = i * 1.0472;
      const at = (r: number, d: number): [number, number] => [Math.cos(a + d) * r, Math.sin(a + d) * r];
      g.poly([...at(12, 0), ...at(66, -0.08), ...at(67, 0.34), ...at(40, 0.42), ...at(14, 0.8)]).fill({ color: p.prop });
      g.moveTo(...at(12, 0)).lineTo(...at(66, -0.08)).stroke({ width: 1.6, color: p.propLight });
    }
    g.circle(0, 0, 17).fill({ color: p.propLight }).circle(1, 1, 14).fill({ color: p.prop });
    for (const r of [32, 52]) g.circle(0, 0, r).stroke({ width: 2, color: p.propLight, alpha: 0.7 });
    return bolts(g, p, [[-75, -75], [75, -75], [-75, 75], [75, 75]], 3.5);
  },
  cables: (p) => {
    const g = new Graphics();
    for (let i = 0; i < 6; i++) {
      const x = -34 + i * 13;
      g.moveTo(x, -98).bezierCurveTo(x + 10, -40, x - 14, 30, x + 4, 98).stroke({ width: 7, color: p.propDark });
      g.moveTo(x - 1, -98).bezierCurveTo(x + 9, -40, x - 15, 30, x + 3, 98).stroke({ width: 3, color: i === 2 ? p.accent : p.propLight, alpha: 0.8 });
    }
    for (const y of [-64, 40]) part(g, p, -44, y, 88, 14, 2);
    return g;
  },
  duct: (p) => {
    const g = part(new Graphics(), p, -74, -54, 148, 108, 5).rect(-64, -44, 126, 86).fill({ color: p.wallDark });
    for (let y = -40; y < 38; y += 13) g.poly([-64, y + 9, 62, y + 9, 62, y + 2, -64, y]).fill({ color: p.prop }).rect(-64, y, 126, 1.5).fill({ color: p.propLight });
    return bolts(g, p, [[-69, -49], [67, -49], [-69, 48], [67, 48]]);
  },
};

const { w: TW, h: TH } = ROOM_TILE;

/** A plate of the wall: dark joint, lit upper edge. */
const plate = (g: Graphics, p: RoomPalette, x: number, y: number, w: number, h: number, r = 2): Graphics =>
  g.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, r).fill({ color: p.wallLight }).roundRect(x + 1.5, y + 3, w - 3, h - 4.5, r).fill({ color: p.wall });

const WALLS: Record<SectionId, Draw> = {
  // Large clean panels with a coloured guide line.
  quarantine: (p) => {
    const g = new Graphics();
    for (const x of [0, TW / 2]) for (const y of [0, 110, 200]) plate(g, p, x, y, TW / 2, y === 110 ? 90 : y === 0 ? 110 : 100, 5);
    return g.rect(0, 152, TW, 5).fill({ color: p.accent, alpha: 0.45 }).rect(0, 160, TW, 2).fill({ color: p.accent, alpha: 0.25 });
  },
  // Riveted tank plates, tide marks and streaks.
  aquariums: (p) => {
    const g = plate(plate(new Graphics(), p, 0, 0, TW, 150), p, 0, 150, TW, 150);
    for (let x = 14; x < TW; x += 28) for (const y of [9, 141, 159, 291]) g.circle(x, y, 1.8).fill({ color: p.wallLight });
    for (let i = 0; i < 9; i++) g.rect(seeded(i, 41) * TW, 6 + seeded(i, 42) * 150, 3 + seeded(i, 43) * 5, 40 + seeded(i, 44) * 80).fill({ color: p.wallDark, alpha: 0.35 });
    for (const y of [104, 236]) {
      g.moveTo(0, y);
      for (let x = 0; x <= TW; x += TW / 8) g.lineTo(x, y + Math.sin((x / TW) * Math.PI * 4) * 4);
      g.stroke({ width: 3, color: p.accent, alpha: 0.35 });
    }
    return g;
  },
  // Corrugated sheet, copper lines across.
  filtration: (p) => {
    const g = new Graphics().rect(0, 0, TW, TH).fill({ color: p.wall });
    for (let x = 0; x < TW - 1; x += 22.5) g.rect(x, 0, 5, TH).fill({ color: p.wallLight, alpha: 0.6 }).rect(x + 14, 0, 7, TH).fill({ color: p.wallDark, alpha: 0.7 });
    for (const y of [60, 74, 210]) g.rect(0, y, TW, 9).fill({ color: p.wallDark }).rect(0, y, TW, 6.5).fill({ color: p.accent }).rect(0, y + 1, TW, 1.4).fill({ color: p.propLight });
    for (const x of [40, 152]) g.rect(x, 56, 8, 32).rect(x, 206, 8, 17).fill({ color: p.propLight });
    return g;
  },
  // Offset sheets, a girder with cross-bracing.
  'machine-hall': (p) => {
    const g = new Graphics();
    for (let row = 0; row < 3; row++) for (let i = -1; i < 3; i++) plate(g, p, i * 75 + (row % 2) * 37.5 + 37.5, row * 100, 75, 100, 1);
    for (let i = 0; i < 12; i++) g.ellipse(40 + seeded(i, 51) * 180, seeded(i, 52) * 280 + 10, 5 + seeded(i, 53) * 14, 3 + seeded(i, 54) * 8).fill({ color: p.accent, alpha: 0.14 });
    g.rect(0, 0, 38, TH).fill({ color: p.wallDark });
    for (let y = 0; y < TH; y += 50) g.moveTo(5, y).lineTo(33, y + 50).moveTo(33, y).lineTo(5, y + 50);
    g.stroke({ width: 4, color: p.wallLight });
    return g.rect(0, 0, 6, TH).rect(32, 0, 6, TH).fill({ color: p.prop });
  },
  // Chamfered armour with heavy bolts.
  lockdown: (p) => {
    const g = new Graphics();
    for (const [x, y] of [[0, 0], [TW / 2, 0], [0, 150], [TW / 2, 150]]) {
      g.chamferRect(x + 2, y + 2, TW / 2 - 4, 146, 18).fill({ color: p.wallLight }).chamferRect(x + 3, y + 4, TW / 2 - 6, 143, 18).fill({ color: p.wall });
      g.chamferRect(x + 26, y + 34, TW / 2 - 52, 82, 12).fill({ color: p.wallDark, alpha: 0.6 });
      for (const [dx, dy] of [[24, 14], [TW / 2 - 24, 14], [24, 136], [TW / 2 - 24, 136]]) g.circle(x + dx, y + dy, 3).fill({ color: p.wallDark }).circle(x + dx - 0.5, y + dy - 0.7, 1.8).fill({ color: p.propLight });
    }
    return g;
  },
  // Ring ribs around the shaft.
  shaft: (p) => {
    const g = new Graphics();
    for (let y = 0; y < TH; y += 100) {
      g.rect(0, y + 22, TW, 76).fill({ color: p.wall }).rect(0, y + 22, TW, 16).fill({ color: p.wallDark, alpha: 0.7 });
      g.rect(0, y, TW, 20).fill({ color: p.prop }).rect(0, y, TW, 2.5).fill({ color: p.propLight }).rect(0, y + 16, TW, 4).fill({ color: p.wallDark });
      for (let x = 18; x < TW; x += 37.5) g.circle(x, y + 9, 2.2).fill({ color: p.wallDark });
    }
    return g;
  },
};

function sill(p: RoomPalette): Graphics {
  const g = new Graphics().rect(0, 0, 450, SILL_H).fill({ color: p.propDark }).rect(0, 0, 450, SILL_H - 5).fill({ color: p.prop }).rect(0, 0, 450, 2.5).fill({ color: p.propLight });
  for (let x = 15; x < 450; x += 30) g.circle(x, 11, 2.4).fill({ color: p.propDark });
  return g;
}

const post = (p: RoomPalette): Graphics =>
  new Graphics().rect(0, 0, POST_W, 16).fill({ color: p.propDark }).rect(0, 0, POST_W - 5, 16).fill({ color: p.prop }).rect(0, 0, 2.5, 16).fill({ color: p.propLight });

export function roomTextures(factory: TextureFactory): Record<SectionId, RoomTextures> {
  const t = factory.atlas(
    'rooms',
    SECTION_IDS.flatMap((id) => {
      const p = ROOM_PALETTES[id];
      return [
        ...ROOM_PROPS[id].map(({ name, w, h }) => ({ key: `backdrop/room-${id}-${name}`, build: () => PROPS[name](p), frame: new Rectangle(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2) })),
        { key: `backdrop/room-${id}-sill`, build: () => sill(p), frame: new Rectangle(0, 0, 450, SILL_H) },
        { key: `backdrop/room-${id}-post`, build: () => post(p), frame: new Rectangle(0, 0, POST_W, 16) },
      ];
    }),
  );
  const out = {} as Record<SectionId, RoomTextures>;
  for (const id of SECTION_IDS) {
    const p = ROOM_PALETTES[id];
    out[id] = {
      wall: factory.bake(`backdrop/room-${id}-wall`, () => new Graphics().rect(0, 0, TW, TH).fill({ color: p.wallDark }).addChild(WALLS[id](p)).parent as Graphics, new Rectangle(0, 0, TW, TH)),
      sill: t.get(`backdrop/room-${id}-sill`)!,
      post: t.get(`backdrop/room-${id}-post`)!,
      props: ROOM_PROPS[id].map(({ name }) => t.get(`backdrop/room-${id}-${name}`)!),
    };
  }
  return out;
}
