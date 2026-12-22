import { Container, Sprite } from 'pixi.js';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import type { MorayBurrows } from '../../../game/moray/MorayBurrows';
import type { MorayChase } from '../../../game/moray/MorayChase';
import type { MorayHunter } from '../../../game/moray/MorayHunter';
import { MORAY as M } from '../../../game/moray/morayConstants';
import type { Vec2 } from '../../../physics/types';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import type { CreatureTextures } from '../art/creatureTextures';
import { REEF_ART } from '../art/reefPalette';
import { MorayRig, SPINE_POINTS } from './MorayRig';

const DASHES = 26;
/** Links of a free moray's body follow the head this far apart (px). */
const LINK_GAP = 15;
/** The sharpest bend between two links of the body (rad). */
const BEND = 0.34;
/** Pieces of the ring of a roar. */
const ROAR_PIECES = 56;

interface Free {
  rig: MorayRig;
  trail: Vec2[];
  dashes: Sprite[];
  ring: Sprite;
  wave: Sprite[];
  quiver: Sprite[];
  stars: Sprite[];
}

interface Wall {
  holes: Sprite[];
  /** The hole that shows up where the rock is about to burst. */
  breakout: Sprite;
  rig: MorayRig;
  eyes: [Sprite, Sprite];
  dashes: Sprite[];
  ring: Sprite;
}

/**
 * Art look of the moray everywhere (plan 14 §3.1). In its burrows: eyes open in the dark, the warning
 * line runs to the light it saw, the head shoots out jaws wide and slides back. In the chase a shadow
 * with a red lamp climbs behind the rock. In the arena the whole animal swims, coils before it
 * lunges, roars, sees stars and leaves. Above the darkness: all of it is warning.
 */
export class MorayArtView {
  public readonly container = new Container({ label: 'moray-art' });
  private readonly static = new Container();
  private readonly walls = new Map<MorayBurrows, Wall>();
  private readonly shadows = new Map<MorayChase, MorayRig>();
  private readonly free = new Map<MorayHunter, Free>();
  private readonly spine: Vec2[] = Array.from({ length: SPINE_POINTS }, () => ({ x: 0, y: 0 }));
  private time = 0;

  constructor(
    private readonly runtime: GameplayRuntime,
    private readonly tex: CreatureTextures,
  ) {
    this.container.addChild(this.static);
  }

  public update(dt: number, band: WorldBand): void {
    this.time += dt;
    const reef = this.runtime.reef;
    if (!reef) return;
    for (const b of reef.burrows) this.show(b, this.walls.get(b) ?? this.build(b), band);
    for (const c of reef.chases) this.chase(c, band);
    for (const h of reef.hunters) this.hunter(h, this.free.get(h) ?? this.buildFree(h));
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }

  private build(b: MorayBurrows): Wall {
    const hole = (x: number, y: number): Sprite => new Sprite({ texture: this.tex.burrow, x, y });
    const holes = b.def.burrows.map((h) => hole(h.x, h.y));
    const breakout = hole(0, 0);
    const rig = new MorayRig(this.tex);
    const eye = (): Sprite => new Sprite({ texture: this.tex.morayEye });
    const eyes: [Sprite, Sprite] = [eye(), eye()];
    const dashes = this.dashSprites();
    const ring = new Sprite({ texture: this.tex.ring, anchor: 0.5, tint: REEF_ART.warning });
    this.static.addChild(...holes, breakout);
    this.container.addChild(...dashes, ring, rig.body, rig.glow, ...eyes);
    const wall = { holes, breakout, rig, eyes, dashes, ring };
    this.walls.set(b, wall);
    return wall;
  }

  private show(b: MorayBurrows, wall: Wall, band: WorldBand): void {
    b.def.burrows.forEach((h, i) => (wall.holes[i].visible = inBand(band, h.y - 40, h.y + 40)));
    const { from, target, head } = b;
    wall.breakout.visible = b.active < 0 && b.phase !== 'prowl' && inBand(band, from.y - 40, from.y + 40);
    wall.breakout.position.set(from.x, from.y);

    const near = inBand(band, Math.min(from.y, target.y) - 60, Math.max(from.y, target.y) + 60);
    const aiming = near && b.phase === 'telegraph';
    const out = near && (b.phase === 'strike' || b.phase === 'hold' || b.phase === 'retreat');
    const side = from.x < (b.def.left + b.def.right) / 2 ? 1 : -1;

    const open = Math.min(1, b.progress * 3);
    wall.eyes.forEach((eye, i) => {
      eye.visible = aiming;
      eye.position.set(from.x + side * 7, from.y + (i ? 8 : -8));
      eye.scale.set(1.25, 1.25 * open);
      eye.alpha = 0.75 + 0.25 * Math.sin(this.time * 22);
    });
    this.warn(wall.dashes, wall.ring, from, target, b.progress, aiming);

    wall.rig.visible = out;
    if (!out) return;
    const angle = Math.atan2(target.y - from.y, target.x - from.x);
    const dx = from.x - head.x;
    const dy = from.y - head.y;
    const d = Math.hypot(dx, dy) || 1;
    this.spine.forEach((p, i) => {
      const t = i / (SPINE_POINTS - 1);
      // A wave that dies at both ends: the head leads and the tail stays in the rock.
      const wave = Math.sin(t * 9 - this.time * 14) * 7 * Math.sin(t * Math.PI) * Math.min(1, d / 160);
      p.x = head.x + dx * t - (dy / d) * wave;
      p.y = head.y + dy * t + (dx / d) * wave;
    });
    wall.rig.pose(this.spine, angle, b.phase === 'strike' ? 1 : b.phase === 'hold' ? 0.25 : 0.1, b.phase === 'retreat');
  }

  /** The line of an attack and the spot it ends in: both close in as the moment comes. */
  private warn(dashes: Sprite[], ring: Sprite, from: Vec2, to: Vec2, progress: number, on: boolean): void {
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const count = Math.min(dashes.length, Math.round(length / 22));
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    dashes.forEach((dash, i) => {
      const t = (i + ((this.time * 2) % 1)) / count;
      dash.visible = on && i < count && t * length > 14;
      dash.position.set(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
      dash.rotation = angle;
      dash.alpha = 0.3 + 0.7 * progress;
    });
    ring.visible = on;
    ring.position.set(to.x, to.y);
    ring.scale.set((M.HEAD_R / 50) * (1.7 - 0.7 * progress));
    ring.alpha = 0.3 + 0.7 * progress;
  }

  private dashSprites(): Sprite[] {
    return Array.from({ length: DASHES }, () => new Sprite({ texture: this.tex.dash, anchor: 0.5, tint: REEF_ART.warning }));
  }

  /** The chase: its holes like any wall, and between strikes a shadow climbing beside the canyon. */
  private chase(c: MorayChase, band: WorldBand): void {
    const wall = this.walls.get(c.brain) ?? this.build(c.brain);
    this.show(c.brain, wall, band);
    let rig = this.shadows.get(c);
    if (!rig) {
      rig = new MorayRig(this.tex);
      rig.shadow(true);
      this.static.addChild(rig.body, rig.glow);
      this.shadows.set(c, rig);
    }
    const { phase, from } = c.brain;
    const on = c.running && phase !== 'strike' && phase !== 'hold' && inBand(band, c.trail - 40, c.trail + 260);
    rig.visible = on;
    if (!on) return;
    const x = from.x < (c.def.left + c.def.right) / 2 ? c.def.left - 12 : c.def.right + 12;
    this.spine.forEach((p, i) => {
      p.x = x + Math.sin(this.time * 6 - i * 0.6) * 9;
      p.y = c.trail + i * LINK_GAP;
    });
    rig.pose(this.spine, -Math.PI / 2, 0, true, 0.6 + 0.4 * Math.sin(this.time * 9));
  }

  private buildFree(h: MorayHunter): Free {
    const rig = new MorayRig(this.tex);
    const dashes = this.dashSprites();
    const ring = new Sprite({ texture: this.tex.ring, anchor: 0.5, tint: REEF_ART.warning });
    const bar = (): Sprite => new Sprite({ texture: this.tex.dash, anchor: 0.5, tint: REEF_ART.roar });
    const wave = Array.from({ length: ROAR_PIECES }, bar);
    const quiver = Array.from({ length: 3 }, () => new Sprite({ texture: this.tex.ring, anchor: 0.5, tint: REEF_ART.roar }));
    const stars = Array.from({ length: 4 }, () => new Sprite({ texture: this.tex.star, anchor: 0.5 }));
    this.container.addChild(...wave, ...dashes, ring, ...quiver, rig.body, rig.glow, ...stars);
    const free = { rig, trail: [], dashes, ring, wave, quiver, stars };
    this.free.set(h, free);
    return free;
  }

  private hunter(h: MorayHunter, f: Free): void {
    this.roarWave(h, f);
    const present = h.present;
    f.rig.visible = present;
    this.warn(f.dashes, f.ring, h.head, h.strikeAt, h.progress, h.state === 'aim');
    f.quiver.forEach((q, i) => {
      q.visible = h.state === 'roar';
      q.position.set(h.head.x, h.head.y);
      q.scale.set((34 + i * 14 + Math.sin(this.time * 40 + i * 2) * 5) / 50);
      q.alpha = 0.25 + 0.6 * h.progress;
    });
    f.stars.forEach((star, i) => {
      const a = this.time * 5 + (i * Math.PI) / 2;
      star.visible = h.state === 'stunned';
      star.position.set(h.head.x + Math.cos(a) * 30, h.head.y - 28 + Math.sin(a) * 9);
    });
    if (!present) {
      f.trail.length = 0;
      return;
    }
    this.follow(h, f.trail);
    const angry = h.state === 'aim' || h.state === 'lunge' || h.state === 'roar';
    const stunned = h.state === 'stunned';
    // It coils like a spring while it takes aim, hangs limp when stunned.
    const amp = h.state === 'aim' ? 4 + 13 * h.progress : h.state === 'lunge' || stunned ? 1.5 : 6;
    const speed = h.state === 'aim' ? 5 : stunned ? 1.5 : 9;
    const waves = h.state === 'aim' ? 15 : 9;
    let ax = h.head.x;
    let ay = h.head.y;
    this.spine.forEach((p, i) => {
      const at = f.trail[i];
      const t = i / (SPINE_POINTS - 1);
      const dx = at.x - ax;
      const dy = at.y - ay;
      const d = Math.hypot(dx, dy) || 1;
      const off = Math.sin(t * waves - this.time * speed) * amp * Math.sin(t * Math.PI);
      p.x = at.x - (dy / d) * off;
      p.y = at.y + (dx / d) * off + (stunned ? Math.sin(t * Math.PI) * 14 : 0);
      ax = at.x;
      ay = at.y;
    });
    const heading = Math.atan2(h.facing.y, h.facing.x);
    const droop = stunned ? (Math.cos(heading) < 0 ? -0.45 : 0.45) : 0;
    const gape = angry ? (h.state === 'aim' ? 0.4 + 0.6 * h.progress : 1) : stunned ? 0.45 : 0.1;
    // The collar dies as it leaves.
    const lamp = h.state === 'leaving' ? Math.max(0, Math.sin(this.time * 30)) * 0.4 : angry ? 1 : 0.5 + 0.3 * Math.sin(this.time * 4);
    f.rig.pose(this.spine, heading + droop, gape, !angry, lamp);
  }

  /** The ring of a roar: short bars round a circle, so it stays as thick as it hurts. */
  private roarWave(h: MorayHunter, f: Free): void {
    const ring = h.ring;
    const fade = ring ? 1 - ring.radius / M.ROAR_REACH : 0;
    f.wave.forEach((piece, i) => {
      piece.visible = !!ring;
      if (!ring) return;
      const a = (i / f.wave.length) * Math.PI * 2;
      const r = ring.radius + Math.sin(i * 2.7 + this.time * 20) * 4;
      piece.position.set(ring.at.x + Math.cos(a) * r, ring.at.y + Math.sin(a) * r);
      piece.rotation = a + Math.PI / 2;
      piece.scale.set(((Math.PI * 2 * r) / f.wave.length / 16) * 1.15, M.ROAR_WIDTH / 6);
      piece.alpha = 0.12 + 0.45 * fade;
    });
  }

  /**
   * The body follows the head, one link every `LINK_GAP` px. It never shrinks and never bends harder
   * than a fish can, however the head turns.
   */
  private follow(h: MorayHunter, trail: Vec2[]): void {
    const back = Math.atan2(-h.facing.y, -h.facing.x);
    if (trail.length === 0 || Math.hypot(trail[0].x - h.head.x, trail[0].y - h.head.y) > 200) {
      trail.length = 0;
      for (let i = 0; i < SPINE_POINTS; i++) trail.push({ x: h.head.x + Math.cos(back) * i * LINK_GAP, y: h.head.y + Math.sin(back) * i * LINK_GAP });
    }
    trail[0].x = h.head.x;
    trail[0].y = h.head.y;
    let dir = back;
    for (let i = 1; i < trail.length; i++) {
      const lead = trail[i - 1];
      const link = trail[i];
      const turn = Math.atan2(link.y - lead.y, link.x - lead.x) - dir;
      const bend = Math.max(-BEND, Math.min(BEND, Math.atan2(Math.sin(turn), Math.cos(turn))));
      // The neck may swing further: the head turns on the spot.
      dir += i === 1 ? bend * 3 : bend;
      link.x = lead.x + Math.cos(dir) * LINK_GAP;
      link.y = lead.y + Math.sin(dir) * LINK_GAP;
    }
  }
}
