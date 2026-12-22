import gsap from 'gsap';
import { killTweens } from '../anim/killTweens';
import { BitmapFont, BitmapText, Container, NineSliceSprite, Sprite, Text } from 'pixi.js';
import { UI_PALETTE as P } from '../art/palette';
import type { TextureFactory } from '../art/TextureFactory';
import { UI_BAR_SLICE, UI_PILL_SLICE, uiTextures, type UiTextures } from '../art/uiTextures';
import { PHYSICS_CONSTANTS as C } from '../physics/constants';
import { inkBarLook } from '../render/looks/hudLooks';
import { UI_FONT } from '../app/fonts';
import { formatTime } from './formatTime';

const FONT_FAMILY = UI_FONT;
/** Bitmap font of the HUD numbers (a text change only moves glyph quads, §3.9). */
const DIGITS_FONT = 'HudDigits';
const PILL_W = 124;
const PILL_H = 50;
const HP_STEP = 24;
const INK_BAR_W = 96;
const INK_BAR_H = 10;
const EDGE = 14;

let digitsInstalled = false;

function installDigits(): void {
  if (digitsInstalled) return;
  digitsInstalled = true;
  BitmapFont.install({
    name: DIGITS_FONT,
    chars: '0123456789 m-',
    resolution: 2,
    padding: 4,
    style: { fontFamily: FONT_FAMILY, fontSize: 26, fontWeight: '800', fill: 0xffffff },
  });
}

/** A bar piece from the nine-sliced rounded texture. */
function bar(texture: UiTextures['barFill']): NineSliceSprite {
  return new NineSliceSprite({ texture, leftWidth: UI_BAR_SLICE, rightWidth: UI_BAR_SLICE, topHeight: 4, bottomHeight: 4 });
}

interface HpIcon {
  icon: Sprite;
  glow: Sprite;
}

/**
 * In-game HUD (plan 03, O1, design §3.9): a dark translucent pill with the depth counter and the
 * section under it, HP as small glowing octopuses and the ink bar in bright cyan with a preview of
 * the aimed shot's cost. The depth is a `BitmapText`; everything else changes only when the value
 * does. Pieces come from the `ui` atlas. UI animations run on GSAP's global timeline (real time).
 */
export class Hud extends Container {
  private readonly tex: UiTextures;
  private readonly hp: HpIcon[] = [];
  /** The depth pill with its texts; origin = the middle of the pill's top edge. */
  private readonly depthGroup = new Container();
  /** The HP icons; origin = the last (rightmost) one. */
  private readonly hpGroup = new Container();
  private sideways = false;
  private viewW = 0;
  private viewH = 0;
  private rowTop = 0;
  private readonly pill: NineSliceSprite;
  private readonly inkGroup = new Container();
  private readonly inkTrack: NineSliceSprite;
  private readonly inkKeep: NineSliceSprite;
  private readonly inkSpend: NineSliceSprite;
  private readonly inkDrop: Sprite;
  private readonly depthLabel = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 9, fontWeight: '700', fill: P.accent, letterSpacing: 2 },
  });
  private readonly depthText: BitmapText;
  private readonly sectionText = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 10, fontWeight: '700', fill: P.textSoft, letterSpacing: 1, stroke: { color: P.pill, width: 3 } },
  });

  /** The live run clock under the ink bar. */
  private readonly timeText = new Text({
    text: '0:00.0',
    style: { fontFamily: FONT_FAMILY, fontSize: 13, fontWeight: '800', fill: P.textSoft, letterSpacing: 0.5, stroke: { color: P.pill, width: 3 } },
  });

  private lastDepth = Number.NaN;
  private lastHp = -1;

  constructor(maxHp: number, textures: TextureFactory) {
    super();
    installDigits();
    this.tex = uiTextures(textures);
    this.pill = new NineSliceSprite({ texture: this.tex.pill, leftWidth: UI_PILL_SLICE, rightWidth: UI_PILL_SLICE, topHeight: UI_PILL_SLICE, bottomHeight: UI_PILL_SLICE });
    this.pill.setSize(PILL_W, PILL_H);
    this.depthText = new BitmapText({ text: '', style: { fontFamily: DIGITS_FONT, fontSize: 22, fill: P.text } });

    for (let i = 0; i < maxHp; i++) {
      const glow = new Sprite({ texture: this.tex.glow, tint: P.hpGlow, alpha: 0.55, blendMode: 'add' });
      glow.anchor.set(0.5);
      const icon = new Sprite({ texture: this.tex.octopus, tint: P.hp });
      this.hp.push({ icon, glow });
      const x = -(maxHp - 1 - i) * HP_STEP;
      icon.position.set(x, 0);
      glow.position.set(x, 0);
      this.hpGroup.addChild(glow, icon);
    }

    this.inkTrack = bar(this.tex.barTrack);
    this.inkTrack.setSize(INK_BAR_W, INK_BAR_H);
    this.inkKeep = bar(this.tex.barFill);
    this.inkKeep.height = INK_BAR_H;
    this.inkSpend = bar(this.tex.barFill);
    this.inkSpend.height = INK_BAR_H;
    this.inkDrop = new Sprite({ texture: this.tex.drop, tint: P.ink });
    this.inkDrop.position.set(-10, INK_BAR_H / 2);
    this.inkGroup.addChild(this.inkTrack, this.inkKeep, this.inkSpend, this.inkDrop);

    this.depthLabel.anchor.set(0.5, 0);
    this.depthText.anchor.set(0.5, 0);
    this.sectionText.anchor.set(0.5, 0);
    this.timeText.anchor.set(1, 0);
    this.pill.position.set(-PILL_W / 2, 0);
    this.depthLabel.position.set(0, 7);
    this.depthText.position.set(0, 19);
    this.sectionText.position.set(0, PILL_H + 4);
    this.depthGroup.addChild(this.pill, this.depthLabel, this.depthText, this.sectionText);
    this.addChild(this.hpGroup, this.depthGroup, this.inkGroup, this.timeText);
  }

  /** @param top the top edge of the HUD row (the back and restart buttons sit on its left). */
  public layout(width: number, height: number, top: number): void {
    this.viewW = width;
    this.viewH = height;
    this.rowTop = top;
    const right = width - EDGE;
    this.inkGroup.position.set(right - INK_BAR_W, top + 30);
    this.timeText.position.set(right, top + 46);
    this.placeCounters();
  }

  /**
   * A phone locked in portrait plays a sideways stretch unturned (plan 11): the player holds it
   * turned clockwise, so the screen's left edge is up. The depth counter and HP move there.
   */
  public setSideways(on: boolean): void {
    if (on === this.sideways) return;
    this.sideways = on;
    this.placeCounters();
  }

  private placeCounters(): void {
    const turn = this.sideways ? -Math.PI / 2 : 0;
    this.depthGroup.rotation = turn;
    this.hpGroup.rotation = turn;
    if (this.sideways) {
      this.depthGroup.position.set(EDGE, this.viewH / 2);
      // Past the pill towards the screen's top (the player's right), clear of the buttons.
      const fromPill = this.viewH / 2 - PILL_W / 2 - 16 - (this.hp.length - 1) * HP_STEP;
      this.hpGroup.position.set(EDGE + 12, Math.max(this.rowTop + 56, fromPill));
    } else {
      this.depthGroup.position.set(this.viewW / 2, this.rowTop);
      this.hpGroup.position.set(this.viewW - EDGE - 9, this.rowTop + 12);
    }
  }

  /** Screen position of the middle of the ink bar (what the ink tip points at). */
  public inkBarCenter(): { x: number; y: number } {
    const p = this.inkGroup.getGlobalPosition();
    return { x: p.x + INK_BAR_W / 2, y: p.y + INK_BAR_H / 2 };
  }

  /** The run time shown live (only redrawn when the tenth changes). */
  public setRunTime(seconds: number): void {
    const text = formatTime(seconds);
    if (this.timeText.text !== text) this.timeText.text = text;
  }

  public setDepthLabel(label: string): void {
    this.depthLabel.text = label;
  }

  public setSection(label: string): void {
    if (this.sectionText.text !== label) this.sectionText.text = label;
  }

  public update(hp: number, ink: number, depthMeters: number, previewCost: number | null, infiniteInk: boolean): void {
    if (hp !== this.lastHp) {
      if (this.lastHp >= 0 && hp < this.lastHp) {
        for (let i = hp; i < this.lastHp; i++) {
          const lost = this.hp[i];
          if (lost) gsap.fromTo(lost.icon.scale, { x: 1.7, y: 1.7 }, { x: 1, y: 1, duration: 0.4, ease: 'back.out(3)' });
        }
      }
      this.hp.forEach(({ icon, glow }, i) => {
        const alive = i < hp;
        icon.tint = alive ? P.hp : P.hpLost;
        icon.alpha = alive ? 1 : 0.7;
        glow.visible = alive;
      });
      this.lastHp = hp;
    }

    const look = inkBarLook(ink, C.INK_MAX, previewCost, C.INK_COST_MIN, infiniteInk);
    this.sizeBar(this.inkKeep, 0, look.keep);
    this.inkKeep.tint = look.color;
    this.inkDrop.tint = look.color;
    this.inkSpend.visible = look.spend > 0;
    if (this.inkSpend.visible) {
      this.sizeBar(this.inkSpend, look.keep, look.spend);
      this.inkSpend.tint = P.text;
      this.inkSpend.alpha = 0.45 + 0.25 * Math.sin(performance.now() / 120);
    }

    const depth = Math.round(depthMeters);
    if (depth !== this.lastDepth) {
      this.depthText.text = `${depth} m`;
      this.lastDepth = depth;
    }
  }

  /** Red pulse on the ink bar when a shot is blocked by an empty tank. */
  public flashNoInk(): void {
    gsap.killTweensOf(this.inkGroup);
    this.inkTrack.tint = P.danger;
    gsap.fromTo(this.inkGroup, { alpha: 0.2 }, { alpha: 1, duration: 0.12, repeat: 3, yoyo: true, onComplete: () => void (this.inkTrack.tint = 0xffffff) });
  }

  /** Soft pulse when a stranded reserve of ink appears. */
  public flashInk(): void {
    gsap.killTweensOf(this.inkGroup);
    gsap.fromTo(this.inkGroup, { alpha: 0.4 }, { alpha: 1, duration: 0.2, repeat: 3, yoyo: true });
  }

  public override destroy(): void {
    killTweens([this.inkGroup, ...this.hp.map((h) => h.icon.scale)]);
    super.destroy({ children: true });
  }

  /** A bar segment from `from` to `from + size` (fractions of the bar); hidden when too short to draw. */
  private sizeBar(piece: NineSliceSprite, from: number, size: number): void {
    const w = size * INK_BAR_W;
    piece.visible = w >= 1;
    if (!piece.visible) return;
    // A nine-slice narrower than its two caps would fold; very low ink keeps the caps' width.
    piece.width = Math.max(UI_BAR_SLICE * 2, w);
    piece.x = Math.min(from * INK_BAR_W, INK_BAR_W - piece.width);
  }
}
