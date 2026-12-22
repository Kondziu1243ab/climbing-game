import gsap from 'gsap';
import { killTweens } from '../anim/killTweens';
import { prefersReducedMotion } from '../anim/motion';
import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { UI_FONT } from '../app/fonts';
import { UI_PALETTE as P } from '../art/palette';
import type { TextureFactory } from '../art/TextureFactory';
import { getOctopusSkinName, type OctopusSkin } from '../game/entities/skins';
import { t } from '../i18n';
import { HeroRig } from '../render/hero/HeroRig';
import { PillButton } from './PillButton';

/** Tint of the hero before the reveal. */
const SILHOUETTE_TINT = 0x0c1c2e;
/** The hero on the card is drawn this much bigger than its rig. */
const HERO_SCALE = 2.1;
const CARD_W = 340;
const CARD_H = 400;

/**
 * The reward after a stage (over the summary's place): a dark shape lights up into the new skin,
 * with "wear it now" or "later". UI layer, global GSAP timeline; with reduced motion it appears
 * at once. Blocks the scene's input while shown.
 */
export class SkinRewardOverlay extends Container {
  private readonly shade = new Graphics();
  private readonly card = new Container();
  private readonly glow = new Graphics();
  private readonly flash = new Graphics();
  private readonly title = new Text({ text: '', style: { fontFamily: UI_FONT, fontSize: 22, fontWeight: '900', fill: P.gold, letterSpacing: 1.5 } });
  private readonly skinName = new Text({ text: '', style: { fontFamily: UI_FONT, fontSize: 18, fontWeight: '800', fill: P.text, letterSpacing: 2.5 } });
  private readonly equipButton: PillButton;
  private readonly laterButton: PillButton;
  private readonly hit = new Rectangle(0, 0, 1, 1);
  private hero: HeroRig | null = null;
  private done: ((wear: boolean) => void) | null = null;
  private seq: gsap.core.Timeline | null = null;

  constructor(private readonly textures: TextureFactory) {
    super({ label: 'skin-reward' });
    this.equipButton = new PillButton(t('reward_equip'), () => this.choose(true), { width: 200, height: 48, fontSize: 15 });
    this.equipButton.setActive(true);
    this.laterButton = new PillButton(t('reward_later'), () => this.choose(false), { width: 140, height: 38, fontSize: 13 });
    const panel = new Graphics().roundRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 24).fill({ color: P.panel, alpha: 0.96 }).stroke({ width: 2, color: P.gold, alpha: 0.7 });
    this.glow.circle(0, -35, 105).fill({ color: P.accent, alpha: 0.12 }).circle(0, -35, 70).fill({ color: P.accent, alpha: 0.18 });
    this.flash.circle(0, -35, 90).fill({ color: P.text });
    this.title.anchor.set(0.5);
    this.title.position.set(0, -CARD_H / 2 + 36);
    this.skinName.anchor.set(0.5);
    this.skinName.position.set(0, 72);
    this.equipButton.position.set(0, 122);
    this.laterButton.position.set(0, 170);
    this.card.addChild(panel, this.glow, this.title, this.skinName, this.flash, this.equipButton, this.laterButton);
    this.addChild(this.shade, this.card);
    this.eventMode = 'static';
    this.hitArea = this.hit;
    this.visible = false;
  }

  public show(skin: OctopusSkin, done: (wear: boolean) => void): void {
    this.done = done;
    this.hero?.destroy();
    const hero = (this.hero = new HeroRig(this.textures));
    hero.setSkin(skin);
    hero.scale.set(HERO_SCALE);
    hero.position.set(0, -40);
    this.card.addChildAt(hero, this.card.getChildIndex(this.flash));
    this.title.text = t('reward_title');
    this.skinName.text = getOctopusSkinName(skin);
    this.equipButton.setLabel(t('reward_equip'));
    this.laterButton.setLabel(t('reward_later'));
    this.visible = true;
    this.seq?.kill();
    const hidden = [this.skinName, this.equipButton, this.laterButton];
    if (prefersReducedMotion()) {
      hero.tint = 0xffffff;
      this.flash.alpha = 0;
      this.glow.alpha = 1;
      for (const item of hidden) item.alpha = 1;
      this.seq = gsap.timeline().fromTo(this, { alpha: 0 }, { alpha: 1, duration: 0.4 });
      return;
    }
    hero.tint = SILHOUETTE_TINT;
    this.flash.alpha = 0;
    this.glow.alpha = 0;
    for (const item of hidden) item.alpha = 0;
    this.seq = gsap
      .timeline()
      .fromTo(this, { alpha: 0 }, { alpha: 1, duration: 0.3 })
      .fromTo(hero.scale, { x: HERO_SCALE * 0.7, y: HERO_SCALE * 0.7 }, { x: HERO_SCALE, y: HERO_SCALE, duration: 0.5, ease: 'back.out(2)' }, 0.1)
      // The flash hides the moment the dark shape turns into the skin.
      .to(this.flash, { alpha: 0.95, duration: 0.18, ease: 'power2.in' }, 1)
      .set(hero, { tint: 0xffffff })
      .to(this.flash, { alpha: 0, duration: 0.5, ease: 'power2.out' })
      .to(this.glow, { alpha: 1, duration: 0.4 }, '<')
      .to(hidden, { alpha: 1, duration: 0.3, stagger: 0.12 }, '-=0.2');
  }

  public update(dt: number): void {
    if (this.visible) this.hero?.update(dt);
  }

  public layout(width: number, height: number): void {
    this.hit.width = width;
    this.hit.height = height;
    this.shade.clear().rect(0, 0, width, height).fill({ color: P.panel, alpha: 0.7 });
    this.card.position.set(width / 2, height / 2);
    this.card.scale.set(Math.min(1.1, (width - 24) / CARD_W, (height - 24) / CARD_H));
  }

  public override destroy(): void {
    this.seq?.kill();
    if (this.hero) killTweens([this.hero.scale]);
    super.destroy({ children: true });
  }

  private choose(wear: boolean): void {
    const done = this.done;
    if (!done) return;
    this.done = null;
    this.seq?.kill();
    this.visible = false;
    done(wear);
  }
}
