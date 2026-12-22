import { Container, Graphics, Sprite, Text, Texture } from 'pixi.js';
import { prefersReducedMotion } from '../../../anim/motion';
import { UI_PALETTE } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';
import { UI_FONT } from '../../../app/fonts';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import type { OctopusSkin } from '../../../game/entities/skins';
import { t } from '../../../i18n';
import { HeroRig } from '../../../render/hero/HeroRig';
import type { WorldBand } from '../../../render/looks/worldBand';
import { reefBackdropTextures, type SilhouetteKind } from '../art/backdropTextures';
import { HOME_FAMILY, homeTextures } from '../art/homeTextures';
import { REEF_HOME as C } from '../art/reefPalette';
import { HOME_GAP, HOME_TOP } from '../data/level3Home';

/** The sunny water comes in over this long (s). */
const FADE_S = 1.6;
/** One after another the others look out, from this long after the flight starts. */
const PEEK_FROM_S = 2.1;
const PEEK_STEP_S = 0.45;
const PEEK_S = 0.6;
/** The water reaches far past the channel, like the level's backdrop. */
const WATER = { min: -1200, max: 1650 };

const FAMILY: { skin: OctopusSkin; x: number; size: number }[] = [
  { skin: HOME_FAMILY.elder, x: 80, size: 96 },
  { skin: HOME_FAMILY.friend, x: 394, size: 80 },
  { skin: HOME_FAMILY.little, x: 134, size: 46 },
];

/** Corals of the crown: `front` ones stand before the octopuses, which peek out from behind them. */
const CORALS: { kind: SilhouetteKind; x: number; scale: number; color: number; front?: boolean }[] = [
  { kind: 'fan', x: -30, scale: 0.95, color: 0 },
  { kind: 'tubes', x: 30, scale: 0.8, color: 3 },
  { kind: 'fan', x: 455, scale: 0.8, color: 2 },
  { kind: 'tubes', x: 520, scale: 0.9, color: 1 },
  { kind: 'brain', x: 28, scale: 0.42, color: 4, front: true },
  { kind: 'brain', x: 440, scale: 0.4, color: 0, front: true },
  { kind: 'fan', x: 222, scale: 0.24, color: 1, front: true },
  { kind: 'tubes', x: 362, scale: 0.24, color: 3, front: true },
];
/** Lowest point of each silhouette under its (0, 0), so it stands on the rock. */
const FOOT: Partial<Record<SilhouetteKind, number>> = { fan: 68, tubes: 68, brain: 64 };

const smooth = (v: number) => {
  const k = Math.min(1, Math.max(0, v));
  return k * k * (3 - 2 * k);
};

interface Relative {
  root: Container;
  rig: HeroRig;
  size: number;
}

/**
 * The end of the game (plan 15): sunlit water, the crown of the reef with its corals and fish, and
 * the octopuses that live there looking out at Oktuś. `back` lies behind the rock of the level,
 * `front` over it (and under the hero). `greybox` is the Basic look. World time.
 */
export class ReefHome {
  public readonly back = new Container({ label: 'reef-home-back', visible: false });
  public readonly front = new Container({ label: 'reef-home', visible: false });
  public readonly greybox = new Container({ label: 'reef-home-greybox', visible: false });
  private readonly water = new Container();
  private readonly shafts: Sprite[] = [];
  private readonly shoal: { sprite: Sprite; x: number; y: number; speed: number }[] = [];
  private readonly family: Relative[] = [];
  private readonly dots: Graphics[] = [];
  private readonly sign = new Text({ text: '', style: { fontFamily: UI_FONT, fontSize: 26, fontWeight: '900', fill: UI_PALETTE.text } });
  private time = Infinity;

  constructor(
    private readonly runtime: GameplayRuntime,
    textures: TextureFactory,
  ) {
    const bg = reefBackdropTextures(textures);
    const tex = homeTextures(textures);
    this.water.addChild(new Sprite({ texture: Texture.WHITE, tint: C.waterBottom }), new Sprite({ texture: bg.gradient, tint: C.waterTop }));
    this.back.addChild(this.water);
    for (let i = 0; i < 5; i++) {
      const s = new Sprite({ texture: bg.shaft, anchor: { x: 0.5, y: 0 }, x: -60 + i * 150, y: HOME_TOP - 900, tint: C.sun, alpha: 0.75, blendMode: 'add' });
      s.scale.set(2.2 + (i % 3) * 0.5, 2.6);
      this.shafts.push(s);
      this.back.addChild(s);
    }
    // Far reef in the haze
    ([['pillar', -20, 1], ['brain', 150, 1.5], ['fan', 300, 1.2], ['pillar', 480, 0.9]] as const).forEach(([kind, x, scale]) => {
      const s = new Sprite({ texture: bg.silhouettes[kind], anchor: 0.5, x, y: HOME_TOP - 30, tint: C.far, alpha: 0.55 });
      s.scale.set(scale);
      this.back.addChild(s);
    });
    for (let i = 0; i < 16; i++) {
      const sprite = new Sprite({ texture: tex.fish, anchor: 0.5, tint: C.fish[i % C.fish.length] });
      sprite.scale.set(0.8 + (i % 4) * 0.12);
      this.shoal.push({ sprite, x: (i * 47) % 260, y: ((i * 31) % 90) - 45, speed: 34 + (i % 5) * 2 });
      this.back.addChild(sprite);
    }

    const coral = (c: (typeof CORALS)[number]) => {
      const y = HOME_TOP + 6 - (FOOT[c.kind] ?? 60) * c.scale;
      const shade = new Sprite({ texture: bg.silhouettes[c.kind], anchor: 0.5, x: c.x + 5 * c.scale, y: y + 5 * c.scale, tint: C.coralShade[c.color] });
      const lit = new Sprite({ texture: bg.silhouettes[c.kind], anchor: 0.5, x: c.x, y, tint: C.corals[c.color] });
      shade.scale.set(c.scale);
      lit.scale.set(c.scale);
      this.front.addChild(shade, lit);
    };
    CORALS.filter((c) => !c.front).forEach(coral);
    for (const { skin, x, size } of FAMILY) {
      const rig = new HeroRig(textures);
      rig.setSkin(skin);
      const b = rig.getLocalBounds();
      const scale = size / Math.max(b.width, b.height);
      rig.scale.set(scale);
      // The root stands on the crown under the middle of the body.
      rig.position.set(-(b.x + b.width / 2) * scale, -(b.y + b.height) * scale + size * 0.1);
      const root = new Container({ x, y: HOME_TOP });
      root.addChild(rig);
      this.front.addChild(root);
      this.family.push({ root, rig, size });
      const dot = new Graphics().circle(0, -size * 0.35, size * 0.35).fill({ color: skin.palette.mantle });
      dot.position.set(x, HOME_TOP);
      this.dots.push(dot);
    }
    const left = new Sprite({ texture: tex.mound, anchor: tex.mound.defaultAnchor, x: HOME_GAP.left, y: HOME_TOP });
    const right = new Sprite({ texture: tex.mound, anchor: tex.mound.defaultAnchor, x: HOME_GAP.right, y: HOME_TOP });
    right.scale.x = -1;
    this.front.addChild(left, right);
    CORALS.filter((c) => c.front).forEach(coral);

    const ground = new Graphics()
      .rect(-300, HOME_TOP, HOME_GAP.left + 300, 24)
      .rect(HOME_GAP.right, HOME_TOP, 400, 24)
      .fill({ color: 0x22c55e });
    this.sign.anchor.set(0.5);
    this.sign.position.set(225, HOME_TOP - 150);
    this.greybox.addChild(ground, ...this.dots, this.sign);
  }

  /** The great stream lifts the hero out: the crown comes into the picture. */
  public start(): void {
    this.time = 0;
    this.sign.text = t('level3_home');
  }

  public reset(): void {
    this.time = Infinity;
    this.back.visible = this.front.visible = this.greybox.visible = false;
  }

  public update(dt: number, band: WorldBand, art: boolean): void {
    if (!Number.isFinite(this.time)) return;
    this.time += dt;
    const reduced = prefersReducedMotion();
    this.back.visible = this.front.visible = art;
    this.greybox.visible = !art;
    this.back.alpha = this.front.alpha = this.greybox.alpha = smooth(this.time / FADE_S);
    this.family.forEach(({ root, rig, size }, i) => {
      const k = smooth((this.time - PEEK_FROM_S - i * PEEK_STEP_S) / PEEK_S);
      // They rise from behind the edge of the rock; with reduced motion they only fade in.
      const y = HOME_TOP + (reduced ? 0 : (1 - k) * size);
      root.y = this.dots[i].y = y;
      root.alpha = this.dots[i].alpha = reduced ? k : Math.min(1, k * 4);
      if (!art || k <= 0) return;
      const eyes = this.front.toGlobal(this.runtime.player.body.position);
      rig.lookAt(eyes.x, eyes.y);
      rig.update(reduced ? dt * 0.3 : dt);
    });
    if (!art || !Number.isFinite(band.top) || !Number.isFinite(band.bottom)) return;
    for (const s of this.water.children as Sprite[]) {
      s.position.set(WATER.min, band.top);
      s.setSize(WATER.max - WATER.min, band.bottom - band.top);
    }
    const clock = reduced ? 0 : this.time;
    this.shafts.forEach((s, i) => (s.rotation = 0.16 + Math.sin(clock * 0.5 + i * 1.9) * 0.04));
    for (const f of this.shoal) f.sprite.position.set(-90 + f.x + clock * f.speed, HOME_TOP - 250 + f.y + Math.sin(clock * 2 + f.x) * 5);
  }

  public destroy(): void {
    this.back.destroy({ children: true });
    this.front.destroy({ children: true });
    this.greybox.destroy({ children: true });
  }
}
