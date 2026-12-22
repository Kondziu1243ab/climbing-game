import { Container, Sprite, TilingSprite } from 'pixi.js';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import type { FallingRock } from '../../../game/hazards/FallingRock';
import { blinkLevel } from '../../../game/light/LightField';
import type { CrumbleFloor } from '../../../game/wreck/CrumbleFloor';
import type { RectShape } from '../../../physics/types';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import type { CreatureTextures } from '../art/creatureTextures';
import type { LifeTextures } from '../art/lifeTextures';
import { REEF_ART as C, reefLookAt } from '../art/reefPalette';
import { CAP, type ReefSurfaceTextures } from '../art/surfaceTextures';

const PIECES = 4;
const GRAINS = 14;
const LANE_DASHES = 14;

interface Ledge {
  floor: CrumbleFloor;
  shape: RectShape;
  whole: Container;
  cracks: Sprite[];
  pieces: Sprite[];
  ghost: Sprite | null;
}

interface Crab {
  root: Container;
  lane: Sprite[];
  mouth: Sprite;
  sand: Sprite[];
  body: Container;
  claws: Sprite[];
}

/**
 * What breaks and falls in the reef (plan 14 §3.2): coral ledges that crack before they drop and grow
 * back, the crabs of the chimney (sand trickles first), and the small glowing things on the walls.
 */
export class ReefDebrisView {
  public readonly container = new Container({ label: 'reef-debris' });
  private readonly ledges: Ledge[] = [];
  private readonly crabs = new Map<FallingRock, Crab>();
  private readonly lamps: { root: Container; y: number }[] = [];
  private time = 0;

  constructor(
    private readonly runtime: GameplayRuntime,
    private readonly tex: CreatureTextures,
    private readonly life: LifeTextures,
    private readonly surfaces: ReefSurfaceTextures,
  ) {
    for (const floor of runtime.crumbles) {
      const shape = floor.collider.shape;
      if (shape.kind === 'rect') this.ledges.push(this.buildLedge(floor, shape));
    }
    for (const l of runtime.level.lights ?? []) {
      const root = new Container({ x: l.x, y: l.y });
      const halo = new Sprite({ texture: tex.puff, anchor: 0.5, tint: C.lamp, alpha: 0.45, blendMode: 'add' });
      halo.scale.set(0.6);
      const core = new Sprite({ texture: tex.puff, anchor: 0.5, tint: C.lamp });
      core.scale.set(0.22);
      root.addChild(halo, core);
      this.container.addChild(root);
      this.lamps.push({ root, y: l.y });
    }
  }

  public update(dt: number, band: WorldBand): void {
    this.time += dt;
    for (const l of this.ledges) this.showLedge(l, band);
    for (const r of this.runtime.trench?.rocks ?? []) this.showCrab(r, this.crabs.get(r) ?? this.buildCrab(r), band);
    this.lamps.forEach((lamp, i) => {
      lamp.root.visible = inBand(band, lamp.y - 20, lamp.y + 20);
      if (lamp.root.visible) lamp.root.alpha = this.runtime.level.lights?.[i].blink ? blinkLevel(this.runtime.trench?.time ?? 0, i) : 1;
    });
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }

  /** A brittle coral ledge: pale cracked rock under the mark of a hold. */
  private buildLedge(floor: CrumbleFloor, s: RectShape): Ledge {
    const look = reefLookAt(s.y);
    const whole = new Container();
    const rock = this.surfaces.boulder(s.w, s.h, 2);
    const cap = new TilingSprite({ texture: this.surfaces.cap, width: s.w, height: CAP.h });
    cap.position.set(0, -CAP.above);
    cap.tint = look.crust;
    whole.addChild(new Sprite({ texture: rock, tint: look.slick }), cap);
    const crack = (x: number, turn: number): Sprite => {
      const c = new Sprite({ texture: this.tex.dash, anchor: 0.5, x, y: s.h / 2, rotation: turn, tint: C.crack });
      c.scale.set((s.h * 0.9) / 16, 0.5);
      return c;
    };
    // Always a little cracked, so it reads as brittle; more as it goes.
    const cracks = [0.3, 0.72, 0.5, 0.16, 0.86].map((at, i) => crack(s.w * at, i % 2 ? 1.15 : 1.95));
    whole.addChild(...cracks);
    const pieces = Array.from({ length: PIECES }, () => {
      const p = new Sprite({ texture: rock, anchor: 0.5, tint: look.slick });
      p.scale.set(1 / PIECES, 0.8);
      return p;
    });
    const ghost = floor.def.bite && floor.def.backS !== undefined ? new Sprite({ texture: rock, x: s.x, y: s.y, alpha: 0.2 }) : null;
    whole.position.set(s.x, s.y);
    this.container.addChild(...(ghost ? [ghost] : []), whole, ...pieces);
    return { floor, shape: s, whole, cracks, pieces, ghost };
  }

  private showLedge(l: Ledge, band: WorldBand): void {
    const s = l.shape;
    const near = inBand(band, s.y - 16, s.y + s.h + 200);
    const fallen = l.floor.state === 'fallen';
    l.whole.visible = near && !fallen;
    if (l.ghost) l.ghost.visible = near && fallen;
    const t = fallen ? Math.min(1, l.floor.fallenFor / 0.9) : 1;
    l.pieces.forEach((p, i) => {
      p.visible = near && fallen && t < 1;
      p.position.set(s.x + (s.w * (i + 0.5)) / PIECES, s.y + s.h / 2 + t * t * (150 + i * 14));
      p.rotation = t * (i % 2 ? 1.4 : -1.4);
      p.alpha = 1 - t;
    });
    if (!l.whole.visible) return;
    const cracking = l.floor.state === 'cracking';
    l.whole.x = s.x + (cracking ? Math.sin(this.time * 50) * 1.5 : 0);
    const count = cracking ? 2 + Math.floor(l.floor.progress * 3) : 2;
    l.cracks.forEach((c, i) => {
      c.visible = i < count;
      c.alpha = cracking ? 1 : 0.5;
    });
  }

  private buildCrab(r: FallingRock): Crab {
    const root = new Container();
    const { from, to } = r.lane;
    const lane = Array.from({ length: LANE_DASHES }, (_, i) => {
      const t = (i + 0.7) / LANE_DASHES;
      return new Sprite({ texture: this.tex.dash, anchor: 0.5, x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, rotation: Math.PI / 2, tint: C.warning });
    });
    const mouth = new Sprite({ texture: this.life.arrow, anchor: 0.5, x: from.x, y: from.y + 4, rotation: Math.PI / 2, tint: C.warning });
    const sand = Array.from({ length: GRAINS }, () => {
      const g = new Sprite({ texture: this.tex.puff, anchor: 0.5, tint: C.sand });
      g.scale.set(0.09);
      return g;
    });
    const body = new Container();
    const claws = [-1, 1].map((side) => {
      const c = new Sprite({ texture: this.life.crabClaw, x: side * 9 });
      c.scale.x = side;
      return c;
    });
    body.addChild(...claws, new Sprite({ texture: this.life.crabBody }));
    root.addChild(...lane, mouth, ...sand, body);
    this.container.addChild(root);
    const view = { root, lane, mouth, sand, body, claws };
    this.crabs.set(r, view);
    return view;
  }

  private showCrab(r: FallingRock, v: Crab, band: WorldBand): void {
    const { top, bottom, from } = r.lane;
    v.root.visible = inBand(band, top - 30, bottom + 30);
    if (!v.root.visible) return;
    const warning = r.warning;
    const progress = r.timeline.progress;
    for (const dash of v.lane) {
      dash.visible = warning;
      dash.alpha = 0.35 + 0.45 * progress;
    }
    v.mouth.visible = warning;
    v.mouth.alpha = 0.55 + 0.45 * Math.sin(this.time * 22);
    v.sand.forEach((g, i) => {
      g.visible = warning;
      g.position.set(from.x + Math.sin(i * 7.3 + this.time * 4) * 13, from.y + 12 + ((this.time * 70 + i * 23) % 80));
    });
    v.body.visible = r.falling;
    if (!r.falling) return;
    const c = r.position;
    v.body.position.set(c.x, c.y);
    v.claws.forEach((claw, i) => (claw.rotation = Math.sin(this.time * 26 + i * Math.PI) * 0.45));
  }
}
