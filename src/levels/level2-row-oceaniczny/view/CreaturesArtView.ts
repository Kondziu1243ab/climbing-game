import { BLEND_MODES, Container, Sprite, Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import { TRENCH_CONSTANTS as T } from '../../../game/hazards/trenchConstants';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { abyssTextures, type AbyssTextures } from '../art/abyssTextures';
import { trenchBackdropTextures } from '../art/backdropTextures';
import { ABYSS_ART, LIGHT_CODE } from '../art/trenchPalette';
import { PLATE_W, wreckSurfaceTextures } from '../art/wreckSurfaceTextures';

const ADD = 'add' as BLEND_MODES;
const STRANDS = 5;
const DASHES = 12;

interface JellyItem {
  root: Container;
  bell: Sprite;
  strands: Sprite[];
  glow: Sprite;
}
interface AnglerItem {
  root: Container;
  body: Sprite;
  jaw: Sprite;
  lure: Sprite;
  lureGlow: Sprite;
  dashes: Sprite[];
  mark: Sprite;
}
interface RockItem {
  rock: Sprite;
  /** Plates only: the crack opening along the ceiling while it warns. */
  crack: Sprite | null;
  dashes: Sprite[];
  tri: Sprite;
  dust: Sprite[];
}

/**
 * Art look of the trench's small creatures and warnings (plan 10 §3.2, §3.7): small jellyfish,
 * anglerfish with their dash lane, falling rocks and scrap with the dashed lane and warning
 * triangle. Sprites only, over the darkness (a warning must never hide in the dark, plan 07 §3.1).
 * Warnings use the alarm colour of `LIGHT_CODE`; stings and teeth keep the creature code.
 */
export class CreaturesArtView {
  public readonly container = new Container({ label: 'creatures-art' });
  private readonly tex: AbyssTextures;
  private readonly soft: Texture;
  private readonly jellies: JellyItem[] = [];
  private readonly anglers: AnglerItem[] = [];
  private readonly rocks: RockItem[] = [];
  private elapsed = 0;

  constructor(
    private readonly runtime: GameplayRuntime,
    textures: TextureFactory,
  ) {
    this.tex = abyssTextures(textures);
    this.soft = trenchBackdropTextures(textures).soft;
    const trench = runtime.trench;
    for (const _ of trench?.jellyfish ?? []) this.jellies.push(this.makeJelly());
    for (const _ of trench?.anglers ?? []) this.anglers.push(this.makeAngler());
    const wreck = wreckSurfaceTextures(textures);
    (trench?.rocks ?? []).forEach((r, i) => {
      if (r.width) this.rocks.push(this.makeRock(wreck.plate, { texture: wreck.ceilingCrack, width: r.width }));
      else this.rocks.push(this.makeRock(r.kind === 'scrap' ? wreck.debris[i % wreck.debris.length] : null));
    });
  }

  private tinted(texture: Texture, tint: number, blend = false): Sprite {
    const s = new Sprite({ texture, anchor: 0.5, tint, visible: false });
    if (blend) s.blendMode = ADD;
    return s;
  }

  private makeJelly(): JellyItem {
    const root = new Container({ visible: false });
    const bell = new Sprite({ texture: this.tex.bell, tint: ABYSS_ART.jellyBody });
    bell.scale.set(0.44);
    const strands = Array.from({ length: STRANDS }, () => new Sprite({ texture: this.tex.strand, tint: ABYSS_ART.sting, alpha: 0.9 }));
    strands.forEach((s) => s.scale.set(0.5));
    const glow = this.tinted(this.soft, LIGHT_CODE.jelly, true);
    glow.scale.set(1.6);
    glow.visible = true;
    root.addChild(glow, ...strands, bell);
    this.container.addChild(root);
    return { root, bell, strands, glow };
  }

  private makeAngler(): AnglerItem {
    const root = new Container({ visible: false });
    const body = new Sprite({ texture: this.tex.angler });
    const jaw = new Sprite({ texture: this.tex.jaw });
    jaw.position.set(12, 0);
    const lure = this.tinted(this.soft, ABYSS_ART.lure, true);
    lure.scale.set(0.16);
    lure.visible = true;
    const lureGlow = this.tinted(this.soft, ABYSS_ART.lure, true);
    lureGlow.scale.set(0.7);
    lureGlow.visible = true;
    root.addChild(body, jaw, lureGlow, lure);
    // Dash lane and its mark live in world space, outside the rotated root.
    const dashes = Array.from({ length: DASHES }, () => this.tinted(Texture.WHITE, LIGHT_CODE.alarm));
    dashes.forEach((d) => d.setSize(8, 2.5));
    const mark = this.tinted(this.soft, LIGHT_CODE.alarm, true);
    mark.scale.set(0.3);
    this.container.addChild(root, ...dashes, mark);
    return { root, body, jaw, lure, lureGlow, dashes, mark };
  }

  /** `debris`: a piece of the ship (wreck scrap), else a rock of the Abyss. */
  private makeRock(debris: Texture | null, plate?: { texture: Texture; width: number }): RockItem {
    const rock = this.tinted(debris ?? this.tex.rock, 0xffffff);
    if (plate) rock.scale.set(plate.width / PLATE_W, 1);
    else if (debris) rock.scale.set(1.15);
    const crack = plate ? this.tinted(plate.texture, LIGHT_CODE.alarm) : null;
    const dashes = Array.from({ length: DASHES * 3 }, () => this.tinted(Texture.WHITE, LIGHT_CODE.alarm));
    dashes.forEach((d) => d.setSize(2.5, 7));
    const tri = this.tinted(this.soft, LIGHT_CODE.alarm, true);
    tri.scale.set(0.5);
    const dust = Array.from({ length: plate ? 10 : 5 }, () => this.tinted(this.soft, ABYSS_ART.plank, true));
    dust.forEach((d) => d.scale.set(0.06));
    this.container.addChild(rock, ...dashes, tri, ...dust);
    if (crack) this.container.addChild(crack);
    return { rock, crack, dashes, tri, dust };
  }

  public reset(): void {
    this.elapsed = 0;
  }

  public update(dt: number, band: WorldBand): void {
    this.elapsed += dt;
    const trench = this.runtime.trench;
    if (!trench) return;
    const player = this.runtime.player.body.position;
    trench.jellyfish.forEach((j, i) => this.updateJelly(this.jellies[i], j, band));
    trench.anglers.forEach((a, i) => this.updateAngler(this.anglers[i], a, player, band));
    trench.rocks.forEach((r, i) => this.updateRock(this.rocks[i], r, band));
  }

  private updateJelly(it: JellyItem, j: NonNullable<GameplayRuntime['trench']>['jellyfish'][number], band: WorldBand): void {
    const { x, y } = j.shape;
    const visible = inBand(band, y - 90, y + 90);
    it.root.visible = visible;
    if (!visible) return;
    const calm = j.stunned > 0;
    const pulse = Math.sin(this.elapsed * (calm ? 2.6 : 5.2) + x);
    it.root.position.set(x, y - 2);
    it.bell.scale.set(0.44 + pulse * 0.02, 0.44 - pulse * 0.025);
    it.glow.alpha = calm ? 0.2 : 0.4;
    it.bell.tint = calm ? ABYSS_ART.jellyRim : ABYSS_ART.jellyBody;
    it.strands.forEach((s, k) => {
      s.position.set(-18 + k * 9, 8);
      s.rotation = Math.sin(this.elapsed * 3 + k * 1.1) * 0.14;
      s.alpha = calm ? 0.4 : 0.9;
    });
    void T;
  }

  private updateAngler(it: AnglerItem, a: NonNullable<GameplayRuntime['trench']>['anglers'][number], player: { x: number; y: number }, band: WorldBand): void {
    const { x, y } = a.shape;
    const visible = inBand(band, y - 200, y + 200);
    it.root.visible = visible;
    it.dashes.forEach((d) => (d.visible = false));
    it.mark.visible = false;
    if (!visible) return;
    const f = a.facing;
    const alert = a.state === 'telegraph' || a.state === 'dash';
    const open = a.state === 'telegraph' ? 0.4 + 0.6 * a.progress : a.state === 'dash' ? 1 : 0;
    it.root.position.set(x, y);
    it.root.scale.set(f * (a.state === 'dash' ? 1.15 : 1), 1);
    it.body.tint = a.state === 'stunned' ? 0x667788 : 0xffffff;
    it.jaw.rotation = open * 0.55;
    it.lure.visible = it.lureGlow.visible = a.lureOn;
    const sway = Math.sin(this.elapsed * 2 + x) * 3;
    it.lure.position.set(28 + sway, -30);
    it.lureGlow.position.copyFrom(it.lure.position);
    it.lureGlow.alpha = 0.5 * (0.7 + 0.3 * Math.sin(this.elapsed * 4));
    it.body.alpha = alert ? 1 : 0.95;
    if (a.state === 'telegraph') {
      const dx = player.x - x;
      const dy = player.y - y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const rot = Math.atan2(uy, ux);
      it.dashes.forEach((d, k) => {
        const at = ((k + 0.5) / DASHES) * T.ANGLER_DASH_LEN;
        d.visible = k % 2 === 0;
        d.position.set(x + ux * at, y + uy * at);
        d.rotation = rot;
        d.alpha = 0.5 + 0.5 * a.progress;
      });
      it.mark.visible = true;
      it.mark.position.set(x + ux * T.ANGLER_DASH_LEN, y + uy * T.ANGLER_DASH_LEN);
      it.mark.alpha = 0.8;
    }
  }

  private updateRock(it: RockItem, r: NonNullable<GameplayRuntime['trench']>['rocks'][number], band: WorldBand): void {
    const lane = r.lane;
    const visible = inBand(band, lane.top - 30, lane.bottom + 30);
    it.rock.visible = false;
    it.tri.visible = false;
    if (it.crack) it.crack.visible = false;
    it.dashes.forEach((d) => (d.visible = false));
    it.dust.forEach((d) => (d.visible = false));
    if (!visible) return;
    const { from, to } = lane;
    const len = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    // Down the lane (d) and across it (p): a lying wreck drops its pieces toward +X.
    const d = { x: (to.x - from.x) / len, y: (to.y - from.y) / len };
    const p = { x: Math.abs(d.y), y: Math.abs(d.x) };
    const put = (s: Sprite, origin: { x: number; y: number }, along: number, across: number): void => {
      s.position.set(origin.x + d.x * along + p.x * across, origin.y + d.y * along + p.y * across);
    };
    /** Sprites drawn for a downward fall turn a quarter for a sideways one. */
    const turn = r.def.side ? -Math.PI / 2 : 0;
    const half = r.width / 2;
    if (r.warning) {
      const progress = r.timeline.progress;
      const span = len - 14;
      if (it.crack) {
        it.crack.visible = true;
        put(it.crack, from, 0, 0);
        it.crack.rotation = -turn;
        it.crack.scale.set((r.width / 128) * (0.25 + 0.75 * progress), 1);
        it.crack.alpha = 0.6 + 0.4 * Math.sin(this.elapsed * 22);
      }
      it.dashes.forEach((dash, k) => {
        dash.visible = k % 2 === 0;
        // A plate's lanes run along its two edges (the visible dashes alternate sides).
        const across = r.width ? (k % 4 === 0 ? -half : half) : 0;
        const along = r.width ? (Math.floor(k / 4) + 0.5) / (it.dashes.length / 4) : (k + 0.5) / it.dashes.length;
        put(dash, from, 14 + along * span, across);
        dash.rotation = turn;
        dash.alpha = 0.35 + 0.4 * progress;
      });
      it.tri.visible = true;
      put(it.tri, from, 0, 0);
      it.tri.alpha = 0.55 + 0.45 * Math.sin(this.elapsed * 22);
      it.dust.forEach((dot, k) => {
        dot.visible = true;
        put(dot, from, 14 + ((this.elapsed * 60 + k * 23) % 70), Math.sin(k * 7.3 + this.elapsed * 4) * (half || 12));
        dot.alpha = 0.7;
      });
    } else if (r.falling) {
      it.rock.visible = true;
      const at = r.position;
      it.rock.position.set(at.x, at.y);
      // A plate only rocks on its way down; small pieces tumble.
      it.rock.rotation = r.width ? -turn + Math.sin(this.elapsed * 3 + from.x + from.y) * 0.06 : this.elapsed * 1.4;
      // A trail of rust flakes and silt shaken loose behind it.
      it.dust.forEach((dot, k) => {
        dot.visible = true;
        put(dot, at, -14 - k * 9, Math.sin(k * 5.1 + this.elapsed * 6) * (half || 6));
        dot.alpha = 0.6 * (1 - k / it.dust.length);
      });
    }
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }
}
