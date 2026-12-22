import { Container, Sprite, Texture } from 'pixi.js';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import type { Crack } from '../../../game/moray/CrackedRoof';
import { MORAY as M } from '../../../game/moray/morayConstants';
import { inHide, type HideZone } from '../../../game/reef/HideZone';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import type { ReefBackdropTextures } from '../art/backdropTextures';
import type { CreatureTextures } from '../art/creatureTextures';
import { REEF_ART } from '../art/reefPalette';

/** Dashes of the circle that shows how near a shot must land. */
const RANGE = 36;
/** Puffs of one cloud of smoke. */
const PUFFS = 22;

interface CrackLook {
  root: Container;
  web: Sprite;
  eye: Sprite;
  range: Sprite[];
  sun: Container;
  flash: Sprite;
}

interface HideLook {
  hide: HideZone;
  root: Container;
  puffs: Sprite[];
  top: number;
  bottom: number;
}

const rand = (i: number, s: number): number => {
  const v = Math.sin(i * 12.9 + s * 78.2) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Places that matter in the fight with the moray (plan 14 §3.1): the niches and clouds of smoke to
 * hide in, the cracks of the arena's roof and the sunlight that falls through the broken ones. Above
 * the darkness: the edges of safe places are part of the mechanics.
 */
export class ReefPlacesView {
  public readonly container = new Container({ label: 'reef-places' });
  private readonly hides: HideLook[] = [];
  private readonly cracks = new Map<Crack, CrackLook>();
  private time = 0;

  constructor(
    private readonly runtime: GameplayRuntime,
    private readonly tex: CreatureTextures,
    private readonly water: ReefBackdropTextures,
  ) {
    for (const hide of runtime.level.hides ?? []) this.hides.push(this.buildHide(hide));
  }

  public update(dt: number, band: WorldBand, reducedMotion: boolean): void {
    if (!reducedMotion) this.time += dt;
    for (const h of this.hides) this.showHide(h, band);
    for (const crack of this.runtime.reef?.roof?.cracks ?? []) this.showCrack(crack, this.cracks.get(crack) ?? this.buildCrack(crack), band);
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }

  private buildHide(hide: HideZone): HideLook {
    const s = hide.shape;
    const root = new Container();
    const puffs: Sprite[] = [];
    if (s.kind === 'rect') {
      root.addChild(new Sprite({ texture: this.tex.niche(s.w, s.h), x: s.x, y: s.y }));
    } else {
      for (let i = 0; i < PUFFS; i++) {
        const puff = new Sprite({ texture: this.tex.puff, anchor: 0.5, tint: REEF_ART.smoke, alpha: 0.34 });
        puffs.push(puff);
        root.addChild(puff);
      }
      const rim = new Sprite({ texture: this.tex.ring, anchor: 0.5, x: s.x, y: s.y, tint: REEF_ART.smoke, alpha: 0.55 });
      rim.scale.set(s.r / 50);
      root.addChild(rim);
    }
    this.container.addChild(root);
    const top = s.kind === 'rect' ? s.y : s.y - s.r;
    const bottom = s.kind === 'rect' ? s.y + s.h : s.y + s.r;
    return { hide, root, puffs, top, bottom };
  }

  private showHide(h: HideLook, band: WorldBand): void {
    h.root.visible = inBand(band, h.top - 30, h.bottom + 30);
    if (!h.root.visible) return;
    const used = inHide(h.hide, this.runtime.player.body.position);
    // It lights up around the hero when it works.
    h.root.alpha = used ? 1 : 0.75;
    const s = h.hide.shape;
    if (s.kind !== 'circle') return;
    h.puffs.forEach((puff, i) => {
      const a = rand(i, 1) * Math.PI * 2 + this.time * (0.2 + 0.3 * rand(i, 2)) * (i % 2 ? 1 : -1);
      const d = Math.sqrt(rand(i, 3)) * s.r * 0.72;
      puff.position.set(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d);
      puff.scale.set((s.r * (0.22 + 0.14 * rand(i, 4))) / 32);
    });
  }

  private buildCrack(crack: Crack): CrackLook {
    const { x, y, sun: s } = crack.def;
    const root = new Container();
    const web = new Sprite({ texture: this.tex.web, anchor: 0.5, x, y, tint: REEF_ART.crack });
    const eye = new Sprite({ texture: this.tex.ring, anchor: 0.5, x, y, tint: REEF_ART.crack });
    const range = Array.from({ length: RANGE }, (_, i) => {
      const a = (i / RANGE) * Math.PI * 2;
      const dash = new Sprite({ texture: this.tex.dash, anchor: 0.5, x: x + Math.cos(a) * M.CRACK_R, y: y + Math.sin(a) * M.CRACK_R, tint: REEF_ART.crack });
      dash.rotation = a + Math.PI / 2;
      dash.scale.set(0.6);
      return dash;
    });
    const sun = new Container({ visible: false });
    const fill = new Sprite({ texture: Texture.WHITE, x: s.x, y: s.y, tint: REEF_ART.sun, alpha: 0.16 });
    fill.setSize(s.w, s.h);
    const fall = new Sprite({ texture: this.water.gradient, x: s.x, y: s.y, tint: REEF_ART.sun, alpha: 0.35, blendMode: 'add' });
    fall.setSize(s.w, s.h);
    const flash = new Sprite({ texture: Texture.WHITE, x: s.x, y: s.y, tint: REEF_ART.sun, blendMode: 'add' });
    flash.setSize(s.w, s.h);
    sun.addChild(fill, fall, flash);
    // The edge of the safe light is exact.
    for (const [ex, ey, w, h] of [[s.x, s.y, s.w, 2.5], [s.x, s.y + s.h - 2.5, s.w, 2.5], [s.x, s.y, 2.5, s.h], [s.x + s.w - 2.5, s.y, 2.5, s.h]]) {
      const edge = new Sprite({ texture: Texture.WHITE, x: ex, y: ey, tint: REEF_ART.sun, alpha: 0.85 });
      edge.setSize(w, h);
      sun.addChild(edge);
    }
    root.addChild(sun, ...range, eye, web);
    this.container.addChild(root);
    const look = { root, web, eye, range, sun, flash };
    this.cracks.set(crack, look);
    return look;
  }

  private showCrack(crack: Crack, look: CrackLook, band: WorldBand): void {
    const { x, y, sun } = crack.def;
    look.root.visible = inBand(band, Math.min(y - M.CRACK_R, sun.y), Math.max(y + M.CRACK_R, sun.y + sun.h));
    if (!look.root.visible) return;
    look.sun.visible = crack.broken;
    look.web.visible = !crack.broken;
    const active = !crack.broken && this.runtime.reef?.roof?.active === crack;
    look.eye.visible = active;
    for (const dash of look.range) dash.visible = active;
    if (crack.broken) {
      look.flash.alpha = 0.5 * Math.max(0, 1 - crack.age / 0.5);
      return;
    }
    // Its turn comes later: only a faint web. Bait close enough: it pulses.
    const baited = active && (this.runtime.trench?.flashes ?? []).some((f) => Math.hypot(f.x - x, f.y - y) <= M.CRACK_R);
    const pulse = baited ? 0.5 + 0.5 * Math.sin(this.time * 16) : 0;
    look.web.alpha = active ? 0.9 + 0.1 * pulse : 0.28;
    look.web.scale.set(1 + 0.12 * pulse);
    look.eye.scale.set((14 + pulse * 5) / 50);
    look.eye.alpha = 0.6 + 0.4 * pulse;
    for (const dash of look.range) dash.alpha = 0.35 + 0.4 * pulse;
  }
}
