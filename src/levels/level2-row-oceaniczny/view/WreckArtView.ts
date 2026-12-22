import { BLEND_MODES, Container, Sprite, Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import { blinkLevel } from '../../../game/light/LightField';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { trenchBackdropTextures } from '../art/backdropTextures';
import { LEVEL2_ZONES } from '../data/level2Look';
import { WRECK_ART } from '../art/trenchPalette';
import { wreckTextures, type WreckTextures } from '../art/wreckTextures';

const ADD = 'add' as BLEND_MODES;
const LINK_STEP = 11;
const DUST_N = 40;
const PIPE_STEP = 14;
const ROPE_SEGMENTS = 7;
/** Where weed hangs off the mast (fraction of the pole) and on which side. */
const KELP_AT = [0.18, 0.43, 0.66, 0.88] as const;
/** The light runs from the wheel to the door in this many seconds after the wheel opens. */
const PIPE_WAVE_S = 2.2;
/** Wreck lamps only: lights below the wreck's keel belong to the Abyss and have no fixture. */
const WRECK_BOTTOM = LEVEL2_ZONES.find((z) => z.id === 'wreck')!.bottom;

interface HookItem {
  links: Sprite[];
  ring: Sprite;
  glow: Sprite;
}

/**
 * Art look of the wreck's moving parts (plan 10 §3.7, Etap F): emergency lamps (they blink, and all
 * of them flicker while the moray rumbles), crane hooks on chains, valve wheels with a work lamp,
 * isopods, the mast and the captain's log. Sprites only. What gives light or must warn is in
 * `container`, over the darkness; steel, wood and rope are in `body`, under it (plan 12 A).
 */
const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const anim = (reduced: boolean): number => (reduced ? 0.3 : 1);

export class WreckArtView {
  public readonly container = new Container({ label: 'wreck-art' });
  public readonly body = new Container({ label: 'wreck-body' });
  private readonly tex: WreckTextures;
  private readonly soft: Texture;
  private readonly lamps: { shade: Sprite; glow: Sprite }[] = [];
  private readonly hooks: HookItem[] = [];
  private readonly valves: { wheel: Sprite; glow: Sprite }[] = [];
  private readonly isopods: { body: Sprite; ball: Sprite; ring: Sprite }[] = [];
  private readonly books: { book: Sprite; glow: Sprite }[] = [];
  private readonly dust: Sprite[] = [];
  private readonly mastParts: { pole: Sprite; yards: Sprite[]; rig: Sprite[][]; sails: Sprite[]; kelp: Sprite[] } | null;
  private readonly pipes: { pts: { x: number; y: number }[]; dots: Sprite[]; valve: number }[] = [];
  private elapsed = 0;

  constructor(
    private readonly runtime: GameplayRuntime,
    textures: TextureFactory,
  ) {
    this.tex = wreckTextures(textures);
    this.soft = trenchBackdropTextures(textures).soft;
    const r = runtime;
    for (const l of r.level.lights ?? []) {
      // Only wreck lamps get a fixture (the lights of the Abyss, crystals and embers have their own look).
      const glow = this.glow(WRECK_ART.lamp, l.r / 60);
      const shade = new Sprite({ texture: this.tex.lamp, tint: 0xffffff, visible: false });
      shade.anchor.set(0.5, 0.5);
      this.container.addChild(glow, shade);
      this.lamps.push({ shade, glow });
    }
    for (const h of r.hooks) {
      const n = Math.ceil(h.def.length / LINK_STEP) + 2;
      const links = Array.from({ length: n }, () => this.sprite(this.tex.link, this.body));
      const glow = this.glow(WRECK_ART.hookGrip, 0.6);
      const ring = this.sprite(this.tex.hook, this.body);
      this.hooks.push({ links, ring, glow });
    }
    for (const _ of r.valves) this.valves.push({ wheel: this.sprite(this.tex.wheel, this.body), glow: this.glow(WRECK_ART.bookGlow, 0.9) });
    for (const _ of r.trench?.isopods ?? []) {
      const ring = this.glow(WRECK_ART.isoLegs, 0.8);
      this.isopods.push({ body: this.sprite(this.tex.isopod), ball: this.sprite(this.tex.ball), ring });
    }
    this.mastParts = r.mast
      ? {
          pole: this.sprite(this.tex.mast, this.body),
          yards: r.mast.def.yards.map(() => this.sprite(this.tex.mast, this.body)),
          rig: r.mast.def.yards.flatMap(() => [this.rope(), this.rope()]),
          sails: r.mast.def.yards.map(() => this.sprite(this.tex.sail, this.body)),
          kelp: KELP_AT.map(() => this.sprite(this.tex.kelp, this.body)),
        }
      : null;
    this.buildPipes();
    for (let i = 0; i < DUST_N; i++) this.dust.push(this.glow(WRECK_ART.rustDust, 0.05));
    for (const _ of r.level.secrets ?? []) {
      const glow = this.glow(WRECK_ART.bookGlow, 0.8);
      this.books.push({ glow, book: this.sprite(this.tex.book) });
    }
  }

  /** A slack rope: segments laid along a sagging curve. */
  private rope(): Sprite[] {
    return Array.from({ length: ROPE_SEGMENTS }, () => {
      const s = new Sprite({ texture: Texture.WHITE, tint: WRECK_ART.rigging, alpha: 0.6, visible: false });
      this.body.addChild(s);
      return s;
    });
  }

  /** The control pipe from a door to its valve wheel: glows along itself once the wheel is turned. */
  private buildPipes(): void {
    const r = this.runtime;
    for (const d of r.level.decals ?? []) {
      if (d.kind !== 'pipe' || d.points.length < 4) continue;
      const end = { x: d.points[d.points.length - 2], y: d.points[d.points.length - 1] };
      let valve = -1;
      r.valves.forEach((v, i) => {
        if (Math.hypot(v.shape.x - end.x, v.shape.y - end.y) < 60) valve = i;
      });
      if (valve < 0) continue;
      // Sample from the wheel back to the door.
      const poly: { x: number; y: number }[] = [];
      for (let i = d.points.length - 2; i >= 0; i -= 2) poly.push({ x: d.points[i], y: d.points[i + 1] });
      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i + 1 < poly.length; i++) {
        const a = poly[i];
        const b = poly[i + 1];
        const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / PIPE_STEP));
        for (let k = 0; k < n; k++) pts.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
      }
      const dots = pts.map(() => this.glow(WRECK_ART.pipeGlow, 0.1));
      this.pipes.push({ pts, dots, valve });
    }
  }

  private sprite(t: Texture, into: Container = this.container): Sprite {
    const s = new Sprite({ texture: t, visible: false });
    into.addChild(s);
    return s;
  }

  private glow(tint: number, size: number): Sprite {
    const s = new Sprite({ texture: this.soft, anchor: 0.5, tint, blendMode: ADD, visible: false });
    s.scale.set(size);
    this.container.addChild(s);
    return s;
  }

  public reset(): void {
    this.elapsed = 0;
    this.openedFor.clear();
  }

  public update(dt: number, band: WorldBand, reduced: boolean): void {
    this.elapsed += dt;
    const r = this.runtime;
    const time = r.trench?.time ?? this.elapsed;
    // The hidden collapse clock (plan 11) is felt: dust never quite settles and the lamps stutter
    // more as it runs; when the decks cave in the lamps die.
    const collapse = r.collapse?.progress ?? 0;
    const caving = r.collapse?.caving ?? false;
    const rumble = Math.max(r.quakes?.rumble ?? 0, collapse * 0.45, caving ? 1 : 0);
    (r.level.lights ?? []).forEach((l, i) => {
      const it = this.lamps[i];
      const visible = l.y <= WRECK_BOTTOM && inBand(band, l.y - l.r, l.y + l.r) && (l.strength ?? 1) >= 0.5 && l.r <= 220;
      it.shade.visible = visible;
      it.glow.visible = visible;
      if (!visible) return;
      let level = l.blink && !reduced ? blinkLevel(time, i) : 1;
      if (rumble > 0.05 && !reduced) level *= 0.55 + 0.45 * Math.abs(Math.sin(this.elapsed * 23 + i * 2.1));
      if (collapse > 0.6 && !reduced && Math.sin(this.elapsed * (3 + i) + i * 5) > 1.6 - collapse) level *= 0.2;
      if (caving) level *= Math.max(0, (r.collapse?.caveLeft ?? 0) / 1.8);
      it.shade.position.set(l.x, l.y);
      it.shade.tint = level > 0.6 ? WRECK_ART.lamp : WRECK_ART.lampShade;
      it.glow.position.set(l.x, l.y + 6);
      it.glow.alpha = 0.35 * level;
    });
    this.updateDust(band, rumble, anim(reduced));
    this.updateMast(band, reduced);
    this.updatePipes(band, dt);
    r.hooks.forEach((h, i) => this.updateHook(this.hooks[i], h, band));
    r.valves.forEach((v, i) => this.updateValve(this.valves[i], v, band));
    (r.trench?.isopods ?? []).forEach((iso, i) => this.updateIsopod(this.isopods[i], iso, band));
    (r.level.secrets ?? []).forEach((s, i) => {
      const it = this.books[i];
      const show = !r.secretsFound.has(s.id) && inBand(band, s.y - 20, s.y + 20);
      it.book.visible = it.glow.visible = show;
      if (!show) return;
      it.book.position.set(s.x, s.y);
      it.glow.position.set(s.x, s.y);
      it.glow.alpha = 0.3 + 0.2 * Math.sin(this.elapsed * 3);
    });
  }

  /** While the moray gathers for a strike, dust and rust flakes trickle from the ceilings in view. */
  private updateDust(band: WorldBand, rumble: number, speed: number): void {
    const on = rumble > 0.01 && Number.isFinite(band.top + band.bottom);
    const n = on ? Math.round(DUST_N * Math.min(1, rumble)) : 0;
    this.dust.forEach((d, i) => {
      d.visible = i < n;
      if (i >= n) return;
      const fall = (this.elapsed * (0.6 + hash(i) * 0.5) * speed + hash(i + 7)) % 1;
      // With the ship on its side the flakes fall across it, toward what is now the floor.
      if (this.runtime.sideways) d.position.set(40 + fall * 370, band.top + hash(i + 3) * (band.bottom - band.top));
      else d.position.set(40 + hash(i + 3) * 370, band.top + fall * (band.bottom - band.top));
      d.alpha = 0.7 * rumble * (1 - fall);
    });
  }

  private openedFor = new Map<number, number>();

  /** Pipe hint: lit up to the wheel's progress while it turns, then a wave to the door once it opens. */
  private updatePipes(band: WorldBand, dt: number): void {
    this.pipes.forEach((p, pi) => {
      const v = this.runtime.valves[p.valve];
      let lit = v.progress * 0.15;
      if (v.opened) {
        const age = (this.openedFor.get(pi) ?? 0) + dt;
        this.openedFor.set(pi, age);
        lit = Math.min(1, 0.15 + (age / PIPE_WAVE_S) * 0.85);
      } else this.openedFor.delete(pi);
      p.dots.forEach((d, i) => {
        const on = lit > 0 && i / p.dots.length <= lit && inBand(band, p.pts[i].y - 20, p.pts[i].y + 20);
        d.visible = on;
        if (on) {
          d.position.set(p.pts[i].x, p.pts[i].y);
          d.alpha = 0.35 + 0.15 * Math.sin(this.elapsed * 4 - i * 0.3);
        }
      });
    });
  }

  private updateMast(band: WorldBand, reduced: boolean): void {
    const m = this.runtime.mast;
    const parts = this.mastParts;
    if (!m || !parts) return;
    const base = m.point(0);
    const tip = m.tip;
    const visible = inBand(band, Math.min(base.y, tip.y) - 60, Math.max(base.y, tip.y) + 60);
    parts.pole.visible = visible;
    parts.yards.forEach((y) => (y.visible = visible));
    parts.rig.forEach((rope) => rope.forEach((r) => (r.visible = visible)));
    parts.sails.forEach((sl) => (sl.visible = visible));
    parts.kelp.forEach((k) => (k.visible = visible));
    if (!visible) return;
    const lay = (sprite: Sprite, a: { x: number; y: number }, b: { x: number; y: number }, width: number) => {
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      sprite.position.set(a.x, a.y);
      sprite.rotation = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
      sprite.scale.set(width / 18, len / 64);
    };
    lay(parts.pole, base, tip, 18);
    // "Down along the pole" in the current pose: sails and weed hang that way.
    const hang = Math.atan2(tip.y - base.y, tip.x - base.x) + Math.PI / 2;
    const sway = reduced ? 0 : Math.sin(this.elapsed * 0.8);
    m.def.yards.forEach((yard, i) => {
      const a = m.point(yard.at, -yard.half);
      const b = m.point(yard.at, yard.half);
      lay(parts.yards[i], a, b, 16);
      // A torn sail under the yard, short enough to leave the climb readable.
      const below = i === 0 ? yard.at : yard.at - m.def.yards[i - 1].at;
      const sail = parts.sails[i];
      const top = m.point(yard.at - 6, 0);
      sail.position.set(top.x, top.y);
      sail.rotation = hang;
      sail.scale.set((yard.half * 1.7) / 80, (below * 0.42) / 72);
      sail.skew.x = sway * 0.06;
      sail.alpha = 0.5;
      // Slack rigging from the yard ends to the deck by the foot.
      const l = parts.rig[i * 2];
      const r = parts.rig[i * 2 + 1];
      for (const [rope, from, side] of [[l, a, -1], [r, b, 1]] as const) {
        const to = { x: m.point(0, side * yard.half * 0.6).x, y: base.y };
        const len = Math.hypot(to.x - from.x, to.y - from.y) || 1;
        const sag = len * 0.06;
        const at = (t: number) => ({ x: from.x + (to.x - from.x) * t + sag * 4 * t * (1 - t) * -side * 0.3, y: from.y + (to.y - from.y) * t + sag * 4 * t * (1 - t) });
        for (let k = 0; k < rope.length; k++) {
          const p = at(k / rope.length);
          const q = at((k + 1) / rope.length);
          const seg = rope[k];
          seg.position.set(p.x, p.y);
          seg.rotation = Math.atan2(q.y - p.y, q.x - p.x);
          seg.setSize(Math.hypot(q.x - p.x, q.y - p.y) + 0.5, 1);
        }
      }
    });
    KELP_AT.forEach((f, i) => {
      const k = parts.kelp[i];
      const p = m.point(m.def.length * f, i % 2 ? 7 : -7);
      k.position.set(p.x, p.y);
      k.rotation = hang + (reduced ? 0 : Math.sin(this.elapsed * 1.1 + i) * 0.12);
      k.scale.set(1, 0.9 + (i % 3) * 0.25);
      k.alpha = 0.85;
    });
  }

  private updateHook(it: HookItem, hook: GameplayRuntime['hooks'][number], band: WorldBand): void {
    const { x: px, y: py } = hook.def.pivot;
    const { x, y } = hook.shape;
    const visible = inBand(band, py - 20, y + 40);
    it.ring.visible = visible;
    it.links.forEach((l) => (l.visible = false));
    it.glow.visible = false;
    if (!visible) return;
    const len = Math.hypot(x - px, y - py) || 1;
    const ux = (x - px) / len;
    const uy = (y - py) / len;
    const rot = Math.atan2(uy, ux) - Math.PI / 2;
    for (let k = 0, d = 6; d < len - 10 && k < it.links.length; d += LINK_STEP, k++) {
      const l = it.links[k];
      l.visible = true;
      l.position.set(px + ux * d, py + uy * d);
      l.rotation = rot + (k % 2 ? Math.PI / 2 : 0);
    }
    it.ring.position.set(x, y);
    it.ring.rotation = rot;
    const held = this.runtime.attachedTo === hook.collider;
    it.ring.tint = held ? WRECK_ART.hookGrip : WRECK_ART.hook;
    it.glow.visible = held;
    it.glow.position.set(x, y);
    it.glow.alpha = 0.7;
  }

  private updateValve(it: { wheel: Sprite; glow: Sprite }, v: GameplayRuntime['valves'][number], band: WorldBand): void {
    const visible = inBand(band, v.shape.y - 30, v.shape.y + 30);
    it.wheel.visible = visible;
    it.glow.visible = visible && !v.opened;
    if (!visible) return;
    it.wheel.position.set(v.shape.x, v.shape.y);
    it.wheel.rotation = v.progress * Math.PI * 2.5;
    it.wheel.tint = v.opened ? WRECK_ART.valveDone : WRECK_ART.valve;
    it.glow.position.set(v.shape.x, v.shape.y);
    it.glow.alpha = 0.4 + 0.2 * Math.sin(this.elapsed * 3);
  }

  private updateIsopod(it: { body: Sprite; ball: Sprite; ring: Sprite }, iso: NonNullable<GameplayRuntime['trench']>['isopods'][number], band: WorldBand): void {
    const visible = iso.state !== 'dead' && inBand(band, iso.shape.y - 30, iso.shape.y + 30);
    const crawl = iso.state === 'crawl';
    it.body.visible = visible && crawl;
    it.ball.visible = visible && !crawl;
    it.ring.visible = visible && iso.state === 'waking';
    if (!visible) return;
    const { x, y } = iso.shape;
    if (crawl) {
      it.body.position.set(x, y);
      it.body.rotation = Math.atan2(iso.up.x, -iso.up.y);
      it.body.scale.set(iso.heading, 1 + Math.sin(this.elapsed * 14) * 0.03);
    } else {
      const twitch = iso.state === 'waking' ? Math.sin(this.elapsed * 40) * 2 * iso.wakeProgress : 0;
      it.ball.position.set(x + twitch, y);
      it.ring.position.set(x, y);
      it.ring.alpha = 0.3 + 0.5 * iso.wakeProgress;
    }
  }

  public destroy(): void {
    this.body.destroy({ children: true });
    this.container.destroy({ children: true });
  }
}
