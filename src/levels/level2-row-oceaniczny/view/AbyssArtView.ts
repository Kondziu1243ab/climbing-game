import { BLEND_MODES, Container, Sprite } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import { GIANT_JELLY_TENTACLES } from '../../../game/abyss/GiantJelly';
import { LURE_FISH_R } from '../../../game/abyss/LureShoal';
import { SIPHONOPHORE_WAVE_S } from '../../../game/abyss/Siphonophore';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { abyssTextures, type AbyssTextures } from '../art/abyssTextures';
import { riverTextures, type RiverTextures } from '../art/riverTextures';
import { trenchBackdropTextures } from '../art/backdropTextures';
import { ABYSS_ART, LIGHT_CODE, zoneAt } from '../art/trenchPalette';

const ADD = 'add' as BLEND_MODES;
const STRANDS = 6;
const SLICK_STRANDS = 9;
const SCHOOL_FISH = 14;
const FRAGMENTS = 4;

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

interface JellyItem {
  root: Container;
  bell: Sprite;
  strands: Sprite[];
  glow: Sprite;
  /** The river's slick jellies only: a bright streak that glides over the bell. */
  sheen: Sprite | null;
  slick: boolean;
}
interface CrateItem {
  root: Container;
  /** The container itself, under the darkness; `root` keeps its lamp and bubbles over it. */
  solid: Container;
  body: Sprite;
  lamp: Sprite;
  glow: Sprite;
  bubbles: Sprite[];
}
interface LadderItem {
  rope: Sprite[];
  nodes: { body: Sprite; glow: Sprite; tails: Sprite[] }[];
}
interface FishItem {
  body: Sprite;
  glow: Sprite;
  bulb: Sprite;
}
interface PlankItem {
  /** The boards, under the darkness. */
  root: Container;
  /** The glowing cracks, over it: a warning is never hidden. */
  warn: Container;
  plank: Sprite;
  crack: Sprite;
  glow: Sprite;
  pieces: Sprite[];
  /** A slab of river rock; the wreck's floors are boards. */
  rock: boolean;
}

/**
 * Art look of the Abyss's living platforms (plan 10 §3.2, Etap D): giant jellyfish, containers, the
 * living ladder, lure-fish shoals, shoals of small fish and the cracking shelves. Reads state from
 * the runtime, owns sprites only (no per-frame Graphics). What gives light (jellies, the ladder,
 * fish, lamps, warnings) is in `container`, over the darkness; what does not (containers, boards)
 * is in `body`, under it (plan 12 A). Lights are additive glows in the colour code of `LIGHT_CODE`; every body is drawn without an "up", so the river's
 * quarter turn needs no special case beyond the jelly's own side flag.
 */
export class AbyssArtView {
  public readonly container = new Container({ label: 'abyss-art' });
  public readonly body = new Container({ label: 'abyss-body' });
  private readonly tex: AbyssTextures;
  private readonly river: RiverTextures;
  private readonly soft: import('pixi.js').Texture;
  private readonly jellies: JellyItem[] = [];
  private readonly crates: CrateItem[] = [];
  private readonly ladders: LadderItem[] = [];
  private readonly shoals: FishItem[][] = [];
  private readonly schools: Sprite[][] = [];
  private readonly planks: PlankItem[] = [];
  private elapsed = 0;

  constructor(
    private readonly runtime: GameplayRuntime,
    textures: TextureFactory,
  ) {
    this.tex = abyssTextures(textures);
    this.river = riverTextures(textures);
    this.soft = trenchBackdropTextures(textures).soft;
    const r = runtime;
    for (const j of r.giantJellies) this.jellies.push(this.makeJelly(j.w, !!j.def.side));
    for (const c of r.crates) this.crates.push(this.makeCrate(c.shape.w, c.shape.h));
    for (const s of r.siphonophores) this.ladders.push(this.makeLadder(s.nodes.length));
    for (const shoal of r.shoals) this.shoals.push(shoal.fish.map(() => this.makeFish()));
    for (let i = 0; i < (r.trench?.schools.length ?? 0); i++) this.schools.push(Array.from({ length: SCHOOL_FISH }, () => this.glowDot()));
    for (const f of r.crumbles) this.planks.push(this.makePlank(f));
  }

  private glow(tint: number, size = 1): Sprite {
    const s = new Sprite({ texture: this.soft, anchor: 0.5, blendMode: ADD, tint, visible: false });
    s.scale.set(size);
    return s;
  }

  private glowDot(): Sprite {
    const s = this.glow(ABYSS_ART.school, 0.07);
    this.container.addChild(s);
    return s;
  }

  private makeJelly(w: number, slick: boolean): JellyItem {
    const root = new Container({ visible: false });
    if (slick) {
      // The river's jelly: teal glass, a gliding sheen, barbs and tendrils across the whole underside.
      const bell = new Sprite({ texture: this.tex.slickBell, tint: ABYSS_ART.slickBody });
      bell.scale.set(w / 120, 1);
      const strands = Array.from({ length: SLICK_STRANDS }, () => new Sprite({ texture: this.tex.strand, tint: ABYSS_ART.sting, alpha: 0.9 }));
      const glow = this.glow(ABYSS_ART.slickGlow, (w / 120) * 3);
      glow.alpha = 0.5;
      const sheen = new Sprite({ texture: this.soft, anchor: 0.5, tint: ABYSS_ART.slickSheen, blendMode: ADD, alpha: 0.7 });
      sheen.scale.set(0.12, 0.05);
      root.addChild(glow, ...strands, bell, sheen);
      this.container.addChild(root);
      return { root, bell, strands, glow, sheen, slick };
    }
    const bell = new Sprite({ texture: this.tex.bell, tint: ABYSS_ART.jellyBody });
    bell.scale.set(w / 120, 1);
    const strands = Array.from({ length: STRANDS }, () => new Sprite({ texture: this.tex.strand, tint: ABYSS_ART.sting, alpha: 0.85 }));
    const glow = this.glow(LIGHT_CODE.jelly, (w / 120) * 3.2);
    glow.alpha = 0.55;
    root.addChild(glow, ...strands, bell);
    this.container.addChild(root);
    return { root, bell, strands, glow, sheen: null, slick };
  }

  private makeCrate(w: number, h: number): CrateItem {
    const root = new Container({ visible: false });
    const body = new Sprite({ texture: this.tex.crate });
    body.scale.set(w / 90, h / 46);
    const lamp = new Sprite({ texture: this.tex.lamp, anchor: 0.5, tint: ABYSS_ART.crateLamp, blendMode: ADD });
    lamp.position.set(w - 9, 9);
    const glow = this.glow(ABYSS_ART.crateLamp, 0.9);
    glow.position.copyFrom(lamp.position);
    const bubbles = Array.from({ length: 3 }, () => new Sprite({ texture: this.soft, anchor: 0.5, alpha: 0, tint: LIGHT_CODE.probe }));
    const solid = new Container({ visible: false });
    solid.addChild(body);
    this.body.addChild(solid);
    root.addChild(glow, lamp, ...bubbles);
    this.container.addChild(root);
    return { root, solid, body, lamp, glow, bubbles };
  }

  private makeLadder(n: number): LadderItem {
    const rope: Sprite[] = [];
    const nodes: LadderItem['nodes'] = [];
    for (let i = 0; i < n; i++) {
      const piece = new Sprite({ texture: this.tex.stem, tint: ABYSS_ART.siphonNode, alpha: 0.5, visible: false });
      this.container.addChild(piece);
      rope.push(piece);
    }
    for (let i = 0; i < n; i++) {
      const glow = this.glow(ABYSS_ART.siphonNode, 1.1);
      const body = new Sprite({ texture: this.tex.node, tint: ABYSS_ART.siphonNode, visible: false });
      const tails = [-1, 1].map((side) => new Sprite({ texture: this.tex.strand, x: side * 12, y: 6, tint: ABYSS_ART.siphonNode, alpha: 0.4, scale: { x: side * 0.7, y: 0.55 } }));
      body.addChild(...tails);
      this.container.addChild(glow, body);
      nodes.push({ body, glow, tails });
    }
    return { rope, nodes };
  }

  private makeFish(): FishItem {
    const body = new Sprite({ texture: this.tex.fish, anchor: { x: 0.5, y: 0.5 }, visible: false });
    const glow = this.glow(ABYSS_ART.lure, 0.75);
    const bulb = this.glow(0xffffff, 0.16);
    bulb.tint = ABYSS_ART.lure;
    this.container.addChild(body, glow, bulb);
    return { body, glow, bulb };
  }

  private makePlank(floor: PlankLike): PlankItem {
    const s = floor.collider.shape;
    const stairs = s.kind === 'capsule';
    const rock = s.kind === 'rect' && zoneAt(s.y).id === 'river';
    const root = new Container({ visible: false });
    const texture = s.kind === 'rect' && rock ? this.river.slab(Math.max(s.w, s.h), Math.min(s.w, s.h)) : this.tex.plank;
    const plank = new Sprite({ texture, tint: rock ? ABYSS_ART.slab : 0xffffff });
    const crack = new Sprite({ texture: this.tex.crack, tint: ABYSS_ART.plankCrack, blendMode: ADD, alpha: 0 });
    const glow = this.glow(ABYSS_ART.plankCrack, 1.2);
    glow.alpha = 0;
    const pieces = Array.from({ length: FRAGMENTS }, () => new Sprite({ texture: rock ? this.river.shard : this.tex.plank, tint: rock ? ABYSS_ART.slab : 0xffffff, visible: false }));
    root.addChild(plank, ...pieces);
    root.label = stairs ? 'stairs' : 'plank';
    this.body.addChild(root);
    const warn = new Container({ visible: false });
    warn.addChild(crack, glow);
    this.container.addChild(warn);
    return { root, warn, plank, crack, glow, pieces, rock };
  }

  public reset(): void {
    this.elapsed = 0;
  }

  public update(dt: number, band: WorldBand, reducedMotion: boolean): void {
    this.elapsed += dt;
    const r = this.runtime;
    const anim = reducedMotion ? 0.3 : 1;
    r.giantJellies.forEach((j, i) => this.updateJelly(this.jellies[i], j, band, anim));
    r.crates.forEach((c, i) => this.updateCrate(this.crates[i], c, band));
    r.siphonophores.forEach((s, i) => this.updateLadder(this.ladders[i], s, band, anim));
    r.shoals.forEach((s, i) => this.updateShoal(this.shoals[i], s, band));
    (r.trench?.schools ?? []).forEach((s, i) => this.updateSchool(this.schools[i], s, band));
    r.crumbles.forEach((f, i) => this.updatePlank(this.planks[i], f, band));
  }

  private updateJelly(it: JellyItem, j: GiantJellyLike, band: WorldBand, anim: number): void {
    const { x, y } = j.top;
    const side = !!j.def.side;
    const visible = inBand(band, y - 80, y + GIANT_JELLY_TENTACLES + 80) || (side && inBand(band, y - j.w, y + j.w));
    it.root.visible = visible;
    if (!visible) return;
    it.root.position.set(x, y);
    it.root.rotation = side ? -Math.PI / 2 : 0;
    const pulse = 1 + Math.sin(this.elapsed * 1.6 + j.def.x) * 0.04 * anim;
    it.bell.scale.set((j.w / 120) * (1 + (pulse - 1) * 0.6), pulse);
    it.glow.alpha = 0.45 + 0.15 * Math.sin(this.elapsed * 1.6 + j.def.x);
    if (it.slick) {
      // Tendrils across the whole width (the whole underside stings); the sheen glides over the dome.
      const tw = j.w - 10;
      it.strands.forEach((s, k) => {
        s.position.set(-tw / 2 + (tw * (k + 0.5)) / SLICK_STRANDS, 24);
        s.scale.set(1.3, 0.8);
        s.rotation = Math.sin(this.elapsed * 3 * anim + k * 1.7) * 0.12;
      });
      if (it.sheen) {
        const u = (this.elapsed * 0.45 + j.def.x * 0.013) % 1;
        it.sheen.position.set((u - 0.5) * j.w * 0.8, -14 - 12 * Math.sin(u * Math.PI));
        it.sheen.alpha = 0.25 + 0.6 * Math.sin(u * Math.PI);
      }
      return;
    }
    const tw = j.w * 0.6;
    it.strands.forEach((s, k) => {
      s.position.set(-tw / 2 + (tw * (k + 0.5)) / STRANDS, 16);
      s.rotation = Math.sin(this.elapsed * 2 * anim + k * 1.1) * 0.1;
    });
  }

  private updateCrate(it: CrateItem, c: CrateLike, band: WorldBand): void {
    const s = c.shape;
    const visible = inBand(band, s.y - 60, s.y + s.h + 20);
    it.root.visible = it.solid.visible = visible;
    if (!visible) return;
    it.root.position.set(s.x, s.y);
    it.solid.position.set(s.x, s.y);
    it.glow.alpha = 0.35 + (c.drop > 1 ? 0.25 * Math.sin(this.elapsed * 8) : 0);
    it.bubbles.forEach((b, k) => {
      if (c.drop <= 1) {
        b.alpha = 0;
        return;
      }
      const u = (this.elapsed * 0.8 + k / 3) % 1;
      b.position.set(s.w * (0.3 + 0.2 * k), -u * 40);
      b.scale.set(0.06 + 0.02 * k);
      b.alpha = 0.7 * (1 - u);
    });
  }

  private updateLadder(it: LadderItem, s: SiphonLike, band: WorldBand, anim: number): void {
    const visible = inBand(band, s.def.top - 40, s.def.bottom + 40);
    const pts = s.nodes.map((n) => n.shape as { x: number; y: number });
    const n = pts.length;
    pts.forEach((p, i) => {
      const node = it.nodes[i];
      if (!node) return;
      node.body.visible = visible;
      node.glow.visible = visible;
      const rope = it.rope[i];
      rope.visible = visible && i < n - 1;
      if (!visible) return;
      let glow = 0.35;
      if (s.waveAge >= 0) {
        const front = s.waveFrom + (s.waveAge / SIPHONOPHORE_WAVE_S) * n;
        const d = Math.abs(i - front);
        if (i >= s.waveFrom && d < 1.5) glow = 1 - (d / 1.5) * 0.6;
      }
      node.body.position.set(p.x, p.y);
      node.body.scale.set(0.9 + 0.2 * glow);
      node.body.alpha = 0.55 + 0.45 * glow;
      node.tails.forEach((t, k) => (t.rotation = Math.sin(this.elapsed * 1.7 * anim + i * 1.3 + k * 2) * 0.22));
      node.glow.position.set(p.x, p.y);
      node.glow.alpha = glow * 0.9;
      const next = pts[i + 1];
      if (next) {
        const dx = next.x - p.x;
        const dy = next.y - p.y;
        const len = Math.hypot(dx, dy);
        rope.position.set(p.x, p.y);
        rope.rotation = Math.atan2(dy, dx) - Math.PI / 2;
        rope.scale.set(1, len / 108);
        rope.alpha = 0.45 + 0.4 * glow;
      }
    });
  }

  private updateShoal(items: FishItem[], shoal: ShoalLike, band: WorldBand): void {
    const visible = inBand(band, shoal.def.y - shoal.def.ry - 160, shoal.def.y + shoal.def.ry + 160);
    shoal.fish.forEach((f, i) => {
      const it = items[i];
      const lit = f.darkFor <= 0;
      it.body.visible = visible;
      it.glow.visible = visible && lit;
      it.bulb.visible = visible && lit;
      if (!visible) return;
      const { x, y } = f.shape;
      const { x: hx, y: hy } = f.heading;
      it.body.position.set(x, y);
      it.body.rotation = Math.atan2(hy, hx);
      it.body.alpha = lit ? 1 : 0.35;
      // Lure: ahead of the head, pulsing; positions follow the body's frame (stalk arcs to the left of the heading).
      const lx = x + hx * (LURE_FISH_R + 3) + hy * 6;
      const ly = y + hy * (LURE_FISH_R + 3) - hx * 6;
      const pulse = 0.8 + 0.2 * Math.sin(this.elapsed * 4 + i * 1.7);
      it.glow.position.set(lx, ly);
      it.glow.alpha = 0.8 * pulse;
      it.bulb.position.set(lx, ly);
      it.bulb.alpha = pulse;
    });
  }

  private updateSchool(dots: Sprite[], school: { x: number; y: number; r: number; darkFor: number }, band: WorldBand): void {
    const visible = school.darkFor <= 0 && inBand(band, school.y - school.r, school.y + school.r);
    dots.forEach((d, i) => {
      d.visible = visible;
      if (!visible) return;
      const a = this.elapsed * (0.4 + hash(i) * 0.3) + hash(i + 50) * Math.PI * 2;
      const rr = school.r * (0.3 + 0.6 * hash(i + 9));
      d.position.set(school.x + Math.cos(a) * rr, school.y + Math.sin(a * 1.3) * rr * 0.5);
      d.alpha = 0.7 + 0.3 * Math.sin(this.elapsed * 3 + i);
    });
  }

  private updatePlank(it: PlankItem, floor: PlankLike, band: WorldBand): void {
    const s = floor.collider.shape;
    if (s.kind === 'rect') {
      const visible = inBand(band, s.y - 10, s.y + s.h + 200);
      it.root.visible = it.warn.visible = visible;
      if (!visible) return;
      const gx = this.runtime.sideways;
      it.root.position.set(s.x, s.y);
      it.warn.position.set(s.x, s.y);
      it.root.rotation = it.warn.rotation = 0;
      // Drawn along its length: one standing on end lies level once the world is turned.
      const onEnd = it.rock && s.h > s.w;
      const len = onEnd ? s.h : s.w;
      const thick = onEnd ? s.w : s.h;
      for (const piece of [it.plank, it.crack]) {
        piece.rotation = onEnd ? -Math.PI / 2 : 0;
        piece.y = onEnd ? s.h : 0;
      }
      if (!it.rock) it.plank.scale.set(len / 48, thick / 16);
      it.crack.scale.set(len / 48, thick / 16);
      it.glow.position.set(s.w / 2, s.h / 2);
      it.glow.scale.set(Math.max(s.w, s.h) / 24);
      this.shelfState(it, floor, s.w, s.h, gx);
    } else if (s.kind === 'capsule') {
      const visible = inBand(band, Math.min(s.ay, s.by) - 20, Math.max(s.ay, s.by) + 200) && floor.state !== 'fallen';
      it.root.visible = it.warn.visible = visible;
      if (!visible) return;
      const len = Math.hypot(s.bx - s.ax, s.by - s.ay);
      it.root.position.set(s.ax, s.ay);
      it.warn.position.set(s.ax, s.ay);
      it.root.rotation = it.warn.rotation = Math.atan2(s.by - s.ay, s.bx - s.ax);
      it.plank.position.set(0, -s.r);
      it.plank.scale.set(len / 48, (s.r * 2) / 16);
      it.crack.position.set(0, -s.r);
      it.crack.scale.set(len / 48, (s.r * 2) / 16);
      it.glow.position.set(len / 2, 0);
      it.glow.scale.set(len / 40);
      this.shelfState(it, floor, len, s.r * 2, false);
    }
  }

  /** Cracking: the cracks glow and shake; fallen: pieces tumble along gravity and fade. */
  private shelfState(it: PlankItem, floor: PlankLike, w: number, h: number, sideways: boolean): void {
    const fallen = floor.state === 'fallen';
    // A weak stretch of deck (plan 11 B) is as dim as the deck around it until it cracks.
    const dim = floor.def.behindY !== undefined && floor.state === 'whole' ? ABYSS_ART.weakDeck : it.rock ? ABYSS_ART.slab : 0xffffff;
    it.plank.tint = dim;
    it.plank.visible = !fallen;
    const cracking = floor.state === 'cracking';
    it.crack.alpha = cracking ? 0.4 + 0.6 * floor.progress : 0;
    it.glow.alpha = cracking ? 0.25 + 0.5 * floor.progress : 0;
    it.plank.x = cracking ? Math.sin(this.elapsed * 50) * 1.5 : 0;
    const t = Math.min(1, floor.fallenFor / 0.9);
    it.pieces.forEach((p, k) => {
      p.visible = fallen && t < 1;
      if (!p.visible) return;
      const along = (k + 0.5) / FRAGMENTS;
      const fall = t * t * 180 + k * 4;
      if (!it.rock) p.scale.set((sideways ? h : w / FRAGMENTS) / 48, (sideways ? w : h) / 16);
      p.alpha = 1 - t;
      p.rotation = t * (k % 2 ? 0.6 : -0.5);
      if (it.rock && !sideways) p.position.set(w * along, fall);
      else if (sideways) p.position.set(fall, h * along);
      else p.position.set(w * along - w / FRAGMENTS / 2, fall);
    });
  }

  public destroy(): void {
    this.body.destroy({ children: true });
    this.container.destroy({ children: true });
  }
}

type GiantJellyLike = GameplayRuntime['giantJellies'][number];
type CrateLike = GameplayRuntime['crates'][number];
type SiphonLike = GameplayRuntime['siphonophores'][number];
type ShoalLike = GameplayRuntime['shoals'][number];
type PlankLike = GameplayRuntime['crumbles'][number];
