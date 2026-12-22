import { BLEND_MODES, Container, Sprite, Texture, TilingSprite } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { trenchBackdropTextures } from '../art/backdropTextures';
import { lyingTextures, type LyingTextures } from '../art/lyingTextures';
import { LIGHT_CODE, WRECK_ART } from '../art/trenchPalette';
import { PLATING_TILE, wreckSurfaceTextures } from '../art/wreckSurfaceTextures';
import { HULL_L, HULL_R, MAIN_DECK, SIDE_BREACHES, SIDE_START } from '../data/level2Map';
import { rand } from './backdropLooks';

/** The lying stretch in the world: from the roll-over up to the chamber at its far end. */
export const LYING_TOP = MAIN_DECK + 350;
const LENGTH = SIDE_START - LYING_TOP;
const HEIGHT = HULL_R - HULL_L;
/** Progress per visibility chunk (px). */
const CHUNK = 420;
const DUST_N = 28;
const BUBBLES_PER_BREACH = 7;
const ADD = 'add' as BLEND_MODES;
/** Everything on the back wall is dimmed and cooled: only the bright planking is a foothold. */
const BACKGROUND = { tint: 0x74858f, alpha: 0.55, pipes: 0.3, big: 0.45 } as const;

/** The big pieces of the ship lying about in the background: what, progress, height, scale. */
const BIG: readonly (readonly ['lifeboat' | 'funnel' | 'anchor', number, number, number])[] = [
  ['lifeboat', 420, 130, 1.1],
  ['funnel', 1130, 300, 1.25],
  ['anchor', 1640, 40, 1.5],
  ['lifeboat', 1960, 300, 0.9],
];

/**
 * The inside of the lying wreck (plan 11 D). The pieces are laid out in "lying" coordinates — u =
 * progress (right on screen), y = from the old left wall (top) to the old right wall (bottom) — in
 * containers turned −90°, so they stand right once the world is turned:
 * - `back` (under the surfaces): the old cabins seen from the side — doors and bunks on their ends,
 *   tables still bolted to what is now a wall, pipes, hanging cables, and the ship's big pieces;
 * - `front` (over the surfaces, under the darkness): portholes in floor and ceiling and torn plates
 *   at the breaches;
 * - `air` (over the darkness): silt drifting down and bubbles rising out of the breaches, which also
 *   tells where the pits are.
 */
export class LyingWreckView {
  public readonly back = new Container({ label: 'lying-back' });
  public readonly front = new Container({ label: 'lying-front' });
  public readonly air = new Container({ label: 'lying-air' });
  private readonly tex: LyingTextures;
  private readonly chunks: { view: Container; from: number; to: number }[] = [];
  private readonly cables: { s: Sprite; phase: number }[] = [];
  private readonly dust: Sprite[] = [];
  private readonly bubbles: { s: Sprite; a: number; b: number; i: number }[] = [];
  private readonly airRoot = new Container();
  private time = 0;

  constructor(textures: TextureFactory) {
    this.tex = lyingTextures(textures);
    const soft = trenchBackdropTextures(textures).soft;

    // The old cabin walls behind everything: their plating runs upright on the turned screen.
    const wall = new TilingSprite({ texture: wreckSurfaceTextures(textures).plating, width: HEIGHT, height: LENGTH });
    wall.position.set(HULL_L, LYING_TOP);
    wall.tileScale.set(1.6);
    wall.tilePosition.set(0, -((LYING_TOP / PLATING_TILE) % 1) * PLATING_TILE);
    wall.tint = 0x6f807c;
    wall.alpha = 0.4;
    this.back.addChild(wall);

    const backRoot = this.lying(this.back);
    const frontRoot = this.lying(this.front);
    for (let from = 0; from < LENGTH; from += CHUNK) {
      const back = new Container();
      const front = new Container();
      backRoot.addChild(back);
      frontRoot.addChild(front);
      this.furnish(back, from, Math.min(LENGTH, from + CHUNK));
      this.fit(front, from, Math.min(LENGTH, from + CHUNK));
      this.chunks.push({ view: back, from, to: from + CHUNK }, { view: front, from, to: from + CHUNK });
    }
    for (const [kind, u, y, scale] of BIG) {
      const s = new Sprite({ texture: this.tex[kind], x: u, y: HULL_L + y, alpha: BACKGROUND.big, tint: BACKGROUND.tint });
      if (kind !== 'anchor') s.anchor.set(0.5);
      else s.anchor.set(0.5, 0);
      s.scale.set(scale);
      s.rotation = kind === 'funnel' ? 0.14 : kind === 'lifeboat' ? -0.18 : 0;
      this.chunks.find((c) => u >= c.from && u < c.to && c.view.parent === backRoot)?.view.addChild(s);
    }

    const air = this.lying(this.air);
    air.addChild(this.airRoot);
    for (let i = 0; i < DUST_N; i++) {
      const s = new Sprite({ texture: soft, anchor: 0.5, tint: WRECK_ART.rustDust, alpha: 0 });
      s.scale.set(0.025 + rand(i, 301) * 0.035);
      this.dust.push(s);
      this.airRoot.addChild(s);
    }
    SIDE_BREACHES.forEach(([a, b], n) => {
      for (let i = 0; i < BUBBLES_PER_BREACH; i++) {
        const s = new Sprite({ texture: soft, anchor: 0.5, tint: LIGHT_CODE.safe, blendMode: ADD });
        s.scale.set(0.07 + rand(i + n * 20, 302) * 0.08);
        this.bubbles.push({ s, a, b, i: i + n * 20 });
        this.airRoot.addChild(s);
      }
    });
  }

  /** A child of `parent` laid out in lying coordinates (u, y). */
  private lying(parent: Container): Container {
    const root = new Container();
    root.position.set(0, SIDE_START);
    root.rotation = -Math.PI / 2;
    parent.addChild(root);
    return root;
  }

  /** The cabins of one stretch of the back wall. Fixed pattern: the same on every run. */
  private furnish(into: Container, from: number, to: number): void {
    const t = this.tex;
    const add = (texture: Texture, x: number, y: number, alpha: number = BACKGROUND.alpha, rotation = 0, anchorX = 0.5, anchorY = 0.5): Sprite => {
      const s = new Sprite({ texture, x, y, alpha, rotation, tint: BACKGROUND.tint, anchor: { x: anchorX, y: anchorY } });
      into.addChild(s);
      return s;
    };
    const seed = Math.round(from);
    for (let u = from + 40, i = 0; u < to - 30; u += 105 + rand(i, seed + 1) * 60, i++) {
      const pick = rand(i, seed + 2);
      const y = HULL_L + 80 + rand(i, seed + 3) * (HEIGHT - 160);
      // Doors and furniture stand well askew, so they never pass for a level ledge.
      const askew = (salt: number, by: number): number => (rand(i, seed + salt) - 0.5) * by;
      if (pick < 0.35) add(t.door, u, y, BACKGROUND.alpha, askew(4, 0.9));
      else if (pick < 0.6) add(t.bunk, u, y, BACKGROUND.alpha, askew(5, 0.3));
      else if (pick < 0.8) add(t.table, u, y, BACKGROUND.alpha, askew(7, 0.3));
      else add(t.sign, u, y, BACKGROUND.alpha, Math.PI / 2 + askew(6, 0.5));
    }
    // The old upright pipes now run along the stretch, broken here and there.
    for (const [row, y] of [[0, HULL_L + 46], [1, HULL_R - 70]] as const) {
      for (let u = from, i = 0; u < to - 10; u += 128, i++) {
        if (rand(i, seed + 10 + row) < 0.3) continue;
        add(t.pipe, u, y + rand(i, seed + 12 + row) * 6, BACKGROUND.pipes, 0, 0, 0.5).width = Math.min(128, to - u);
      }
    }
    // Cables torn loose hang down — the plainest sign which way is down now.
    for (let u = from + 70, i = 0; u < to - 20; u += 130 + rand(i, seed + 20) * 90, i++) {
      const s = add(t.cable, u, HULL_L + 2 + rand(i, seed + 21) * 40, 0.75, 0, 0.5, 0);
      s.scale.set(1, 0.7 + rand(i, seed + 22) * 0.9);
      this.cables.push({ s, phase: rand(i, seed + 23) * 6 });
    }
  }

  /** Portholes of the shell (now floor and ceiling) and the torn lips of the breaches. */
  private fit(into: Container, from: number, to: number): void {
    const t = this.tex;
    for (let u = from + 90, i = 0; u < to; u += 190, i++) {
      for (const y of [HULL_L - 19, HULL_R + 19]) {
        if (y > HULL_R && SIDE_BREACHES.some(([a, b]) => u > a - 30 && u < b + 30)) continue;
        if (rand(i, from + y) < 0.35) continue;
        into.addChild(new Sprite({ texture: t.porthole, anchor: 0.5, x: u + rand(i, from + 7) * 40, y }));
      }
    }
    for (const [a, b] of SIDE_BREACHES) {
      for (const [u, side] of [[a, 1], [b, -1]] as const) {
        if (u < from || u >= to) continue;
        const s = new Sprite({ texture: t.tongue, x: u, y: HULL_R });
        s.scale.set(side, 1);
        const lower = new Sprite({ texture: t.tongue, x: u, y: HULL_R + 22 });
        lower.scale.set(side * 0.7, 0.8);
        into.addChild(s, lower);
      }
    }
  }

  public update(dt: number, band: WorldBand, reduced: boolean): void {
    // The stretch in view, in progress coordinates.
    const lo = SIDE_START - band.bottom;
    const hi = SIDE_START - band.top;
    const near = inBand(band, LYING_TOP - 200, SIDE_START + 200);
    this.back.visible = this.front.visible = this.air.visible = near;
    if (!near) return;
    for (const c of this.chunks) c.view.visible = c.to >= lo - 130 && c.from <= hi + 130;
    if (!reduced) this.time += dt;
    for (const c of this.cables) c.s.rotation = reduced ? 0 : Math.sin(this.time * 0.9 + c.phase) * 0.12;

    const from = Math.max(0, lo);
    const span = Math.max(1, Math.min(LENGTH, hi) - from);
    this.dust.forEach((d, i) => {
      const fall = (rand(i, 311) + this.time * (0.05 + 0.05 * rand(i, 312))) % 1;
      d.position.set(from + rand(i, 313) * span + Math.sin(this.time + i) * 4, HULL_L + fall * HEIGHT);
      d.alpha = 0.45 * Math.sin(fall * Math.PI);
    });
    for (const b of this.bubbles) {
      const rise = (rand(b.i, 321) + this.time * (0.22 + 0.2 * rand(b.i, 322))) % 1;
      b.s.position.set(b.a + 20 + rand(b.i, 323) * (b.b - b.a - 40) + Math.sin(this.time * 2 + b.i) * 5, HULL_R + 20 - rise * 130);
      b.s.alpha = 0.5 * (1 - rise);
    }
  }

  public destroy(): void {
    // Textures belong to the factory: destroy only the display objects.
    this.back.destroy({ children: true });
    this.front.destroy({ children: true });
    this.air.destroy({ children: true });
  }
}
