import { BLEND_MODES, Container, Sprite, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { trenchBackdropTextures } from '../art/backdropTextures';
import { ZONE_LOOKS, LIGHT_CODE } from '../art/trenchPalette';
import { LEVEL2_ZONES } from '../data/level2Look';
import { CHIMNEY, RIVER } from '../data/level2Map';

const ADD = 'add' as BLEND_MODES;
const VEIN_STEP = 120;
const DUST_N = 18;
const BRINE_STEP = 64;
const CURRENT_N = 26;
/** The current pulls harder for a moment after the world turns (the river's entry scene). */
const BOOST_S = 3;
const MORAY_PASS_S = 34;

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const zone = (id: string) => LEVEL2_ZONES.find((z) => z.id === id)!;

/**
 * Zone effects of Level 2 (plan 10, Etap E): glowing mineral veins and falling dust in the chimney,
 * the brine surface and the streaming current in the river (replaces the greybox streaks), and the
 * far moray in the silence of the ladder — two green eyes, nothing else. Everything is a sprite
 * over the darkness at low brightness (§3.11: lonely and gloomy). The current speeds up for a
 * moment after the world turns, which is the river's entry beat.
 */
export class ZoneFxView {
  public readonly container = new Container({ label: 'zone-fx' });
  private readonly veins: Sprite[] = [];
  private readonly dust: Sprite[] = [];
  private readonly brine: Sprite[] = [];
  private readonly streaks: Sprite[] = [];
  private readonly eyes: [Sprite, Sprite];
  private readonly trail: Sprite;
  private elapsed = 0;
  private boost = 0;
  private turnedBefore = false;

  constructor(
    private readonly runtime: GameplayRuntime,
    textures: TextureFactory,
  ) {
    const tex = trenchBackdropTextures(textures);
    const mk = (t: Texture, tint: number): Sprite => {
      const s = new Sprite({ texture: t, anchor: 0.5, tint, blendMode: ADD, visible: false });
      this.container.addChild(s);
      return s;
    };
    const chim = zone('chimney');
    for (let y = chim.top; y < chim.bottom; y += VEIN_STEP) {
      for (const side of [0, 1]) {
        const v = mk(tex.soft, ZONE_LOOKS.chimney.accent);
        const k = y / VEIN_STEP + side * 7;
        v.position.set(side ? CHIMNEY.x1 - 6 : CHIMNEY.x0 + 6, y + hash(k) * 40);
        v.scale.set(0.9 + hash(k + 3) * 0.7, 0.07);
        v.rotation = (hash(k + 5) - 0.5) * 0.2;
        v.alpha = 0.3;
        this.veins.push(v);
      }
    }
    for (let i = 0; i < DUST_N; i++) this.dust.push(mk(tex.soft, 0xb8a58c));
    const rv = zone('river');
    for (let y = rv.top; y < rv.bottom; y += BRINE_STEP) {
      const b = mk(tex.soft, ZONE_LOOKS.river.accent);
      b.position.set(RIVER.floorX - 10, y + BRINE_STEP / 2);
      b.scale.set(0.45, 1.1);
      this.brine.push(b);
    }
    for (let i = 0; i < CURRENT_N; i++) this.streaks.push(mk(tex.soft, LIGHT_CODE.safe));
    this.trail = mk(tex.soft, LIGHT_CODE.moray);
    this.eyes = [mk(tex.soft, LIGHT_CODE.moray), mk(tex.soft, LIGHT_CODE.moray)];
  }

  public reset(): void {
    this.elapsed = 0;
    this.boost = 0;
    this.turnedBefore = false;
  }

  public update(dt: number, band: WorldBand, reduced: boolean): void {
    this.elapsed += dt;
    const r = this.runtime;
    const py = r.player.body.position.y;
    const anim = reduced ? 0.3 : 1;
    if (r.viewTurned && !this.turnedBefore) this.boost = BOOST_S;
    this.turnedBefore = r.viewTurned;
    this.boost = Math.max(0, this.boost - dt);

    this.updateChimney(band, anim);
    this.updateRiver(band, anim);
    this.updateMoray(py, band);
  }

  private updateChimney(band: WorldBand, anim: number): void {
    for (const v of this.veins) {
      v.visible = inBand(band, v.y - 20, v.y + 20);
      if (v.visible) v.alpha = 0.22 + 0.1 * Math.sin(this.elapsed * 0.8 * anim + v.x);
    }
    const chim = zone('chimney');
    const lo = Math.max(chim.top, band.top);
    const hi = Math.min(chim.bottom, band.bottom);
    const on = hi > lo && Number.isFinite(lo + hi);
    this.dust.forEach((d, i) => {
      d.visible = on;
      if (!on) return;
      const t = (this.elapsed * (0.05 + hash(i) * 0.04) * anim + hash(i + 11)) % 1;
      d.position.set(CHIMNEY.x0 + 10 + hash(i + 2) * (CHIMNEY.x1 - CHIMNEY.x0 - 20), lo + t * (hi - lo));
      d.scale.set(0.05);
      d.alpha = 0.5 * Math.sin(t * Math.PI);
    });
  }

  private updateRiver(band: WorldBand, anim: number): void {
    const rv = zone('river');
    this.brine.forEach((b, i) => {
      b.visible = inBand(band, b.y - 40, b.y + 40);
      if (b.visible) b.alpha = 0.18 + 0.1 * Math.sin(this.elapsed * 1.2 * anim + i * 0.9);
    });
    const on = this.runtime.sideways && band.bottom > rv.top && band.top < rv.bottom && Number.isFinite(band.top + band.bottom);
    const speed = 1 + (this.boost > 0 ? 1.6 * (this.boost / BOOST_S) : 0);
    this.streaks.forEach((s, i) => {
      s.visible = on;
      if (!on) return;
      const t = (this.elapsed * (0.5 + hash(i) * 0.4) * speed * anim + hash(i + 13)) % 1;
      s.position.set(-20 + t * 490, band.top + hash(i + 29) * (band.bottom - band.top));
      s.scale.set((0.5 + hash(i + 3) * 0.4) * speed, 0.03);
      s.alpha = 0.3 * Math.sin(t * Math.PI);
    });
  }

  /** The silence of the ladder: far, slow, two green eyes. Gone when the ladder is behind. */
  private updateMoray(py: number, band: WorldBand): void {
    const lad = zone('ladder');
    const inside = py < lad.bottom + 100 && py > lad.top - 100 && Number.isFinite(band.top + band.bottom);
    const [a, b] = this.eyes;
    a.visible = b.visible = this.trail.visible = inside;
    if (!inside) return;
    const phase = (this.elapsed / MORAY_PASS_S) % 1;
    const dir = Math.floor(this.elapsed / MORAY_PASS_S) % 2 ? -1 : 1;
    const x = dir > 0 ? -60 + phase * 570 : 510 - phase * 570;
    const y = (band.top + band.bottom) / 2 - 140 + Math.sin(this.elapsed * 0.3) * 40;
    const fade = Math.min(1, Math.sin(phase * Math.PI) * 2.5);
    const blink = this.elapsed % 9 > 8.6 ? 0.1 : 1;
    a.position.set(x, y - 5);
    b.position.set(x, y + 5);
    a.scale.set(0.12);
    b.scale.set(0.12);
    a.alpha = b.alpha = 0.75 * fade * blink;
    this.trail.position.set(x - dir * 90, y);
    this.trail.scale.set(3.2, 0.5);
    this.trail.alpha = 0.04 * fade;
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }
}
