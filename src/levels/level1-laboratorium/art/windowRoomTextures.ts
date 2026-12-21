import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { ObservationWindow } from '../data/level1Backdrop';
import { WINDOW_PALETTE as P } from './labPalette';

/**
 * Furnished back walls of the observation rooms (plan 12), keys `window/room-<first
 * scientist>`: a lit wall with panels, ceiling lamps, a floor and what belongs to that
 * room. Origin at the window's top left corner. The machinery and the people come on top.
 */
const FLOOR = 7;

/** Octopus sketch on the researchers' board: what they are studying. */
function octopusSketch(g: Graphics, x: number, y: number, s: number): void {
  g.ellipse(x, y - 4 * s, 5 * s, 6 * s);
  for (let i = -2; i <= 2; i++) g.moveTo(x + i * 1.8 * s, y + 1 * s).quadraticCurveTo(x + i * 4 * s, y + 5 * s, x + i * 2.6 * s, y + 10 * s);
  g.stroke({ width: 0.9, color: P.ink }).circle(x - 2 * s, y - 3 * s, 0.9).circle(x + 2 * s, y - 3 * s, 0.9).fill({ color: P.ink });
}

function board(g: Graphics, x: number, y: number, w: number, h: number): void {
  g.rect(x - 1.5, y - 1.5, w + 3, h + 3).fill({ color: P.seam }).rect(x, y, w, h).fill({ color: P.paper });
  octopusSketch(g, x + w * 0.3, y + h * 0.42, h / 30);
  for (let i = 0; i < 4; i++) g.rect(x + w * 0.58, y + 5 + i * 5, w * (i % 2 ? 0.24 : 0.34), 1).fill({ color: P.ink });
  g.moveTo(x + w * 0.5, y + h * 0.3).lineTo(x + w * 0.4, y + h * 0.36).stroke({ width: 1, color: P.marker });
  g.circle(x + w * 0.3, y + h * 0.4, h * 0.42).stroke({ width: 1, color: P.marker });
}

function gauge(g: Graphics, x: number, y: number, r: number, a: number): void {
  g.circle(x, y, r + 1.5).fill({ color: P.seam }).circle(x, y, r).fill({ color: P.paper }).moveTo(x, y).lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8).stroke({ width: 1, color: P.marker });
}

function pipes(g: Graphics, w: number, y: number): void {
  for (const [dy, t] of [[0, 5], [9, 3]]) {
    g.rect(0, y + dy, w, t).fill({ color: P.furniture }).rect(0, y + dy, w, 1.2).fill({ color: P.furnitureLight });
    for (let x = 24 + dy * 3; x < w; x += 58) g.rect(x, y + dy - 1.2, 5, t + 2.4).fill({ color: P.furnitureLight }).rect(x + 3.4, y + dy - 1.2, 1.6, t + 2.4).fill({ color: P.seam });
  }
}

function rack(g: Graphics, x: number, floor: number, h: number): void {
  g.rect(x, floor - h, 22, h).fill({ color: P.seam }).rect(x + 1, floor - h + 1, 19, h - 1).fill({ color: P.furniture });
  for (let y = floor - h + 4; y < floor - 6; y += 6) {
    g.rect(x + 3, y, 15, 4).fill({ color: P.seam }).circle(x + 5, y + 2, 0.8).fill({ color: P.monitor }).circle(x + 7.6, y + 2, 0.8).fill({ color: P.panelIdle });
  }
}

function chair(g: Graphics, x: number, floor: number): void {
  g.roundRect(x - 7, floor - 34, 12, 17, 3).fill({ color: P.furnitureLight }).roundRect(x - 5.4, floor - 32.6, 10, 14.4, 2.4).fill({ color: P.furniture });
  g.roundRect(x - 8, floor - 16, 16, 4, 2).fill({ color: P.furnitureLight }).rect(x - 1, floor - 12, 2, 9).fill({ color: P.seam }).poly([x - 7, floor, x, floor - 4, x + 7, floor, x + 5, floor, x, floor - 2, x - 5, floor]).fill({ color: P.furnitureLight });
}

function room(def: ObservationWindow): Graphics {
  const { w, h } = def;
  const floor = h - FLOOR;
  const px = def.propX ?? w - 20;
  const g = new Graphics();
  // The wall gets darker toward the floor.
  g.rect(0, 0, w, h).fill({ color: P.wall }).rect(0, 0, w, floor).fill({ color: P.wallMid });
  for (let i = 0; i < 8; i++) g.rect(0, 0, w, (floor * (8 - i)) / 9).fill({ color: P.wallTop, alpha: 0.13 });
  for (let x = 37; x < w; x += 44) g.rect(x, 0, 1.2, floor).fill({ color: P.seam }).rect(x + 1.2, 0, 0.7, floor).fill({ color: P.trim, alpha: 0.7 });
  g.rect(0, floor - 24, w, 1.6).fill({ color: P.trim, alpha: 0.8 });

  switch (def.prop) {
    case 'console':
      if (w > 130) board(g, 47, 16, 38, 27);
      else gauge(g, 14, 24, 6, -0.8);
      chair(g, px - 34, floor + 1);
      break;
    case 'panel':
      board(g, 78, 14, 62, 36);
      // A bench with samples behind the people.
      g.rect(44, floor - 20, 104, 3).fill({ color: P.furnitureLight }).rect(48, floor - 17, 96, 17).fill({ color: P.furniture }).rect(80, floor - 17, 1.2, 17).rect(112, floor - 17, 1.2, 17).fill({ color: P.seam });
      for (const [x, s] of [[56, 9], [64, 6], [132, 8]]) g.roundRect(x, floor - 20 - s, 5, s, 1.4).fill({ color: P.glass, alpha: 0.4 });
      break;
    case 'levers':
      pipes(g, w, 9);
      gauge(g, 80, 32, 6, -2.2);
      gauge(g, 98, 32, 6, -0.6);
      gauge(g, w - 80, 32, 6, -1.4);
      rack(g, 140, floor, 40);
      rack(g, 164, floor, 40);
      // Catwalk railing at the back.
      g.rect(0, floor - 17, w, 1.8).fill({ color: P.furnitureLight });
      for (let x = 10; x < w; x += 40) g.rect(x, floor - 17, 1.8, 17).fill({ color: P.furnitureLight });
      break;
    case 'lever':
      rack(g, 6, floor, h * 0.6);
      pipes(g, w, 10);
      break;
    case 'button':
      // The big screen the chief watches: a target ring on the runaway.
      g.roundRect(8, 9, 42, 28, 2).fill({ color: P.seam }).rect(10, 11, 38, 24).fill({ color: P.furniture });
      g.circle(29, 23, 9).stroke({ width: 0.9, color: P.monitor }).moveTo(16, 23).lineTo(42, 23).moveTo(29, 12.5).lineTo(29, 33.5).stroke({ width: 0.6, color: P.monitor, alpha: 0.6 });
      g.ellipse(29, 21, 3, 3.6).fill({ color: P.marker }).rect(26.6, 23, 1.2, 4).rect(28.5, 23.4, 1.2, 4.4).rect(30.4, 23, 1.2, 4).fill({ color: P.marker });
      break;
    default:
      break;
  }

  // Ceiling lamps and the light they throw down the wall.
  for (let x = Math.min(38, w / 2); x < w - 10; x += 84) {
    for (let i = 0; i < 6; i++) g.poly([x - 9, 3, x + 9, 3, x + 13 + i * 4, floor, x - 13 - i * 4, floor]).fill({ color: P.lamp, alpha: 0.018 });
    g.roundRect(x - 12, 0, 24, 3.4, 1).fill({ color: P.trim }).roundRect(x - 10, 2.2, 20, 2, 1).fill({ color: P.lamp });
  }
  g.rect(0, floor, w, h - floor).fill({ color: P.floor }).rect(0, floor, w, 1.4).fill({ color: P.trim });
  for (let x = 12; x < w; x += 30) g.poly([x, floor + 1.4, x + 1, floor + 1.4, x - 3, h, x - 5, h]).fill({ color: P.seam });
  return g;
}

export function windowRoomTextures(factory: TextureFactory, windows: readonly ObservationWindow[]): Texture[] {
  // Keyed by who works there: the Studio shows single rooms out of the level's list.
  return windows.map((def) => factory.bake(`window/room-${def.scientists[0].id}`, () => room(def), new Rectangle(0, 0, def.w, def.h)));
}
