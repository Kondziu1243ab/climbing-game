import { Container, Sprite, Texture, TilingSprite } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { CapsuleShape } from '../../../physics/types';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { deckTextures } from '../art/deckTextures';
import { lyingTextures, type LyingTextures } from '../art/lyingTextures';
import { roomTextures, type RoomTextures } from '../art/roomTextures';
import { ROOM_ART, WRECK_SURF } from '../art/trenchPalette';
import { PLATING_TILE, wreckSurfaceTextures } from '../art/wreckSurfaceTextures';
import {
  AQUARIUM, BAY, BRIDGE_FLOOR, CABIN, CABINS_FLOOR, CREW_FLOOR, DECK_A, DECK_BILGE, DECK_ENGINE, DECK_JUNCTION,
  HULL_L, HULL_R, JUNCTION_FLOOR, KEEL_Y, MAIN_DECK, MESS_FLOOR, STAIRS, STAIRS_FLOOR, TILTED,
} from '../data/level2Map';
import { rand } from './backdropLooks';

/** Deck thickness: a room's floor is the top face of the deck below it. */
const DECK = 24;
type Mood = 'bilge' | 'engine' | 'hold' | 'junction' | 'crew' | 'mess' | 'stairs' | 'corridor' | 'cabins' | 'bridge';

export interface Room {
  mood: Mood;
  /** World Y of the floor (below) and the ceiling (above): floor > ceiling. */
  floor: number;
  ceiling: number;
}

const CHAMBER_FLOOR = MAIN_DECK + 350;

/** The rooms of the upright wreck, bottom to top. */
export const ROOMS: readonly Room[] = [
  { mood: 'bilge', floor: KEEL_Y - 40, ceiling: DECK_BILGE },
  { mood: 'engine', floor: DECK_BILGE - DECK, ceiling: DECK_ENGINE },
  { mood: 'hold', floor: DECK_ENGINE - DECK, ceiling: DECK_JUNCTION },
  { mood: 'junction', floor: JUNCTION_FLOOR, ceiling: DECK_A },
  { mood: 'crew', floor: CREW_FLOOR, ceiling: MESS_FLOOR + DECK },
  { mood: 'mess', floor: MESS_FLOOR, ceiling: STAIRS_FLOOR + DECK },
  { mood: 'stairs', floor: STAIRS_FLOOR, ceiling: -8700 },
  { mood: 'corridor', floor: -8724, ceiling: CABINS_FLOOR + DECK },
  { mood: 'cabins', floor: CABINS_FLOOR, ceiling: BRIDGE_FLOOR + DECK },
  { mood: 'bridge', floor: BRIDGE_FLOOR, ceiling: -12060 },
  { mood: 'crew', floor: CHAMBER_FLOOR, ceiling: MAIN_DECK + DECK },
];

/**
 * The inside of the upright wreck (plan 12 B), after the lying stretch's `LyingWreckView`:
 * - `back` (under the surfaces): a back wall per room, shadowed along floor and ceiling, with what
 *   the crew left standing against it, upright and dimmed;
 * - `shell` (over the surfaces, under the darkness): frames, patches, streaks, vents, cables and
 *   gashes on the two hull walls, so they are never one tile over and over.
 * Placed by hand or by a fixed pattern (the same on every run); rooms out of view are hidden.
 */
export class UprightWreckView {
  public readonly back = new Container({ label: 'upright-back' });
  public readonly shell = new Container({ label: 'upright-shell' });
  private readonly tex: RoomTextures;
  private readonly lying: LyingTextures;
  private readonly chunks: { view: Container; top: number; bottom: number }[] = [];

  constructor(textures: TextureFactory) {
    this.tex = roomTextures(textures);
    this.lying = lyingTextures(textures);
    const plating = wreckSurfaceTextures(textures).plating;
    for (const room of ROOMS) {
      const view = this.chunk(this.back, room.ceiling, room.floor);
      const height = room.floor - room.ceiling;
      // The shell goes on past the decks (the walls of the map stop at each one).
      for (const x of [HULL_L - 80, HULL_R]) {
        const side = new TilingSprite({ texture: plating, width: 80, height: height + DECK * 2 });
        side.position.set(x, room.ceiling - DECK);
        side.tilePosition.set(-(((x % PLATING_TILE) + PLATING_TILE) % PLATING_TILE), -((((room.ceiling - DECK) % PLATING_TILE) + PLATING_TILE) % PLATING_TILE));
        view.addChild(side);
      }
      const wall = new TilingSprite({ texture: plating, width: HULL_R - HULL_L, height });
      wall.position.set(HULL_L, room.ceiling);
      wall.tileScale.set(1.6);
      wall.tilePosition.set(0, -((room.ceiling / PLATING_TILE) % 1) * PLATING_TILE);
      wall.tint = ROOM_ART[room.mood];
      wall.alpha = ROOM_ART.wallAlpha;
      view.addChild(wall);
      // Contact shadows: under the ceiling and along the floor the wall falls into shade.
      for (const [y, h, a] of [[room.ceiling, 16, 0.5], [room.ceiling + 16, 18, 0.25], [room.floor - 12, 12, 0.3]] as const) {
        view.addChild(new Sprite({ texture: Texture.WHITE, tint: WRECK_SURF.seam, alpha: a, x: HULL_L, y, width: HULL_R - HULL_L, height: h }));
      }
      this.furnish(view, room);
    }
    this.dressShell();
    this.dressMainDeck(deckTextures(textures));
  }

  private chunk(parent: Container, top: number, bottom: number): Container {
    const view = new Container();
    parent.addChild(view);
    this.chunks.push({ view, top, bottom });
    return view;
  }

  private furnish(into: Container, room: Room): void {
    const t = this.tex;
    const l = this.lying;
    const { floor, ceiling } = room;
    const dim = ROOM_ART.furniture;
    const add = (texture: Texture, x: number, y: number, rotation = 0, scaleX = 1, scaleY = Math.abs(scaleX), alpha: number = dim.alpha): void => {
      const s = new Sprite({ texture, x, y, rotation, tint: dim.tint, alpha });
      s.scale.set(scaleX, scaleY);
      // The lying stretch's pieces carry their anchor in their frame too.
      into.addChild(s);
    };
    /** Stands on the floor of this room. */
    const stand = (texture: Texture, x: number, scale = 1): void => add(texture, x, floor, 0, scale);
    /** A run of old pipe across the wall, or down it. */
    const pipe = (x: number, y: number, length: number, down = false): void => {
      for (let d = 0; d < length; d += 128) add(l.pipe, down ? x : x + d, down ? y + d : y, down ? Math.PI / 2 : 0, Math.min(1, (length - d) / 128), 1, 0.4);
    };
    /** Stands on a slanted deck, leaning with it. */
    const onSlope = (texture: Texture, c: CapsuleShape, x: number): void => {
      const u = (x - c.ax) / (c.bx - c.ax);
      add(texture, x, c.ay + (c.by - c.ay) * u - c.r, Math.atan((c.by - c.ay) / (c.bx - c.ax)));
    };

    switch (room.mood) {
      case 'bilge':
        pipe(HULL_L, floor - 130, 370);
        pipe(HULL_L + 30, floor - 420, 300);
        pipe(HULL_R - 34, ceiling + 30, 300, true);
        stand(t.barrels, 110);
        stand(t.barrels, 330, 0.85);
        add(t.gauges, 300, floor - 300);
        add(l.cable, 130, ceiling + 2);
        add(l.cable, 340, ceiling + 2, 0, 1, 1.4);
        break;
      case 'engine':
        stand(t.boiler, 95);
        stand(t.piston, 195);
        add(t.boiler, 355, floor - 640, 0, 0.9);
        add(t.piston, 70, floor - 760, 0, 0.9);
        pipe(HULL_L, floor - 200, 370);
        pipe(HULL_L, floor - 620, 370);
        pipe(HULL_L, floor - 1010, 260);
        pipe(HULL_R - 24, floor - 1010, 400, true);
        pipe(HULL_L + 20, ceiling + 40, 330, true);
        add(t.gauges, 340, floor - 800);
        add(t.gauges, 90, floor - 470);
        add(t.gauges, 260, floor - 1180);
        add(t.boiler, 250, ceiling + 190, 0, 0.8);
        break;
      case 'hold':
        // The shaft on the left: pipes and dials; the hold itself: cargo and nets.
        pipe(HULL_L + 16, ceiling + 20, floor - ceiling - 60, true);
        add(t.gauges, 100, floor - 320);
        add(t.gauges, 110, floor - 760);
        for (const [x, y, s] of [[235, 0, 1], [372, 0, 0.9]] as const) add(t.net, x, ceiling + y, 0, s);
        add(l.crate, 215, floor - 690, 0, 1.3);
        add(l.crate, 370, floor - 520, 0.1, 1.1);
        add(l.crate, 300, floor - 880, -0.08, 1.2);
        add(t.net, 360, floor - 700, 0, 0.8);
        stand(t.crates, BAY.x0 + 46);
        stand(t.crates, 362, 0.85);
        break;
      case 'junction':
        stand(t.door, 188);
        add(t.gauges, 370, floor - 180);
        add(t.picture, 100, floor - 230, -0.12);
        // The captain's cabin.
        add(t.desk, 258, CABIN.floor);
        add(t.tank, AQUARIUM.x, AQUARIUM.y, 0, 1, 1, 0.9);
        add(t.chart, 262, CABIN.top + 34);
        break;
      case 'crew':
        stand(t.door, 190);
        stand(t.door, 258);
        stand(t.lockers, 362);
        pipe(HULL_L, ceiling + 70, 370);
        for (let y = floor - 190, i = 0; y > ceiling + 120; y -= 170, i++) {
          add(t.picture, i % 2 ? 330 : 120, y, (rand(i, 71) - 0.5) * 0.4);
          add(i % 2 ? l.sign : t.gauges, i % 2 ? 90 : 355, y - 70, i % 2 ? (rand(i, 72) - 0.5) * 0.3 : 0);
        }
        break;
      case 'mess':
        stand(t.counter, 92);
        stand(t.counter, 168, 0.8);
        add(t.shelf, 105, floor - 110);
        add(t.shelf, 330, floor - 190, 0.05);
        add(t.shelf, 140, floor - 330, -0.06);
        add(t.pans, 230, ceiling + 14);
        add(t.pans, 90, ceiling + 14, 0, 0.8);
        add(t.picture, 260, floor - 300, 0.16);
        add(t.picture, 360, floor - 420, -0.1);
        pipe(HULL_L, ceiling + 50, 370);
        break;
      case 'stairs': {
        const slope = Math.atan((STAIRS.by - STAIRS.ay) / (STAIRS.bx - STAIRS.ax));
        for (const u of [0.22, 0.62]) add(t.rail, STAIRS.ax + (STAIRS.bx - STAIRS.ax) * u, STAIRS.ay + (STAIRS.by - STAIRS.ay) * u - 18, slope);
        stand(t.rail, 196, 0.9);
        add(t.rail, 160, floor - 640, 0);
        add(t.picture, 110, floor - 420, -0.14);
        add(t.door, 200, floor - 564);
        pipe(HULL_L + 14, ceiling + 30, 420, true);
        // Cabin 7, behind the partition.
        add(t.lockers, 372, floor);
        add(t.basin, 366, floor - 160);
        add(t.picture, 372, floor - 400, 0.12);
        break;
      }
      case 'corridor': {
        // A row of doors above each of the bulkheads that close in rhythm, and on the floor.
        for (const [x, y] of [[82, -9000], [202, -9250], [258, -9250], [72, -9500], [132, -9500], [72, floor]] as const) add(t.door, x, y);
        for (const y of [floor - 140, floor - 390, floor - 640, floor - 880]) {
          add(l.sign, 350, y, -0.08);
          pipe(HULL_L, y - 60, 240);
        }
        break;
      }
      case 'cabins':
        onSlope(t.bunk, TILTED[0], 105);
        onSlope(t.lockers, TILTED[1], 362);
        onSlope(t.bunk, TILTED[2], 92);
        onSlope(t.bunk, TILTED[3], 352);
        onSlope(t.desk, TILTED[4], 120);
        add(t.basin, 350, floor - 120);
        add(t.picture, 220, floor - 180, 0.3);
        add(t.picture, 300, floor - 620, -0.34);
        add(t.basin, 75, floor - 560, -0.12);
        add(t.picture, 110, floor - 1010, 0.26);
        add(t.door, 250, floor - 1090, -0.1);
        add(t.basin, 370, floor - 1290, 0.1);
        add(t.picture, 210, floor - 1450, -0.22);
        break;
      case 'bridge':
        stand(t.helm, 318);
        add(t.console, 90, floor - 250, 0, 0.9);
        for (const x of [95, 225, 355]) add(t.window, x, floor - 420, 0, 1.1);
        add(t.chart, 345, floor - 200);
        add(t.gauges, 110, floor - 160);
        add(t.gauges, 300, floor - 590);
        pipe(HULL_L, ceiling + 56, 370);
        break;
    }
  }

  /** Frames every so often and something between them, down both hull walls. */
  /** The open deck (plan 12 E): a torn deckhouse behind, railings, and the gear the crew worked with. */
  private dressMainDeck(t: ReturnType<typeof deckTextures>): void {
    const view = this.chunk(this.back, MAIN_DECK - 220, MAIN_DECK + 10);
    const add = (texture: Texture, x: number, up = 0, scale = 1, rotation = 0, far = false): void => {
      const dim = far ? ROOM_ART.farDeck : ROOM_ART.furniture;
      const s = new Sprite({ texture, x, y: MAIN_DECK - up, rotation, tint: dim.tint, alpha: dim.alpha });
      s.scale.set(scale, Math.abs(scale));
      view.addChild(s);
    };
    add(t.funnel, 262, 0, 1.15, 0.16, true);
    add(t.house, 150, 0, 1, 0, true);
    add(t.line, 206, 150, 0.9, 0, true);
    add(t.line, 92, 176, -0.7, 0, true);
    for (const x of [-6, 54, 114, 294, 414]) add(t.rail, x);
    add(t.railTorn, 354);
    add(t.railTorn, 234, 0, -1);
    add(t.davit, 20);
    add(t.capstan, 308);
    add(t.coil, 346, 0, 0.9);
  }

  private dressShell(): void {
    const t = this.tex;
    const stretches = [
      { top: -12060, bottom: KEEL_Y - 120 },
      { top: MAIN_DECK + DECK, bottom: CHAMBER_FLOOR },
    ];
    const STEP = 220;
    const PIECE = 660;
    for (const { top, bottom } of stretches) {
      for (let from = bottom; from > top; from -= PIECE) {
        const view = this.chunk(this.shell, Math.max(top, from - PIECE) - 70, from + 70);
        for (let y = from - 40, i = 0; y > Math.max(top, from - PIECE) + 20; y -= STEP, i++) {
          for (const side of [0, 1] as const) {
            // The lower hold's hull side is slick slime: nothing on it may look like a hold.
            if (side === 1 && y > DECK_JUNCTION - 40 && y < DECK_ENGINE + 40) continue;
            const x = side ? HULL_R : 0;
            const frameY = y - side * 60;
            view.addChild(new Sprite({ texture: t.shellFrame, x, y: frameY, alpha: 0.95 }));
            const seed = Math.round(y) + side * 17;
            const pick = rand(i, seed);
            const at = { x: x + 20 + (rand(i, seed + 1) - 0.5) * 6, y: frameY - STEP / 2 };
            // A big gash now and then; the rest of the slots hold the small wear, or nothing.
            const gash = (i + side * 2) % 5 === 2;
            if (!gash && pick < 0.2) continue;
            const texture = gash ? t.shellGash : pick < 0.45 ? t.shellPatch : pick < 0.65 ? t.shellStreak : pick < 0.82 ? t.shellVent : t.shellCables;
            const hanging = texture === t.shellStreak || texture === t.shellCables;
            const s = new Sprite({ texture, x: at.x, y: hanging ? at.y - 50 : at.y, alpha: 0.95 });
            if (!hanging) s.rotation = (rand(i, seed + 2) - 0.5) * 0.24;
            s.scale.x = rand(i, seed + 3) > 0.5 ? -1 : 1;
            view.addChild(s);
          }
        }
      }
    }
  }

  public update(band: WorldBand): void {
    for (const c of this.chunks) c.view.visible = inBand(band, c.top, c.bottom);
  }

  public destroy(): void {
    // Textures belong to the factory: destroy only the display objects.
    this.back.destroy({ children: true });
    this.shell.destroy({ children: true });
  }
}
