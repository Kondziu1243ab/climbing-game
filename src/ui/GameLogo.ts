import gsap from 'gsap';
import { Container, FillGradient, Graphics, Text } from 'pixi.js';
import { prefersReducedMotion } from '../anim/motion';
import { UI_FONT } from '../app/fonts';
import { START_MENU_PALETTE as P } from '../art/palette';
import { getSelectedOctopusSkin } from '../game/entities/skins';
import { t } from '../i18n';

/** Room the logo needs (its own units), used by the menu to scale it. Origin: middle of the top. */
export const LOGO_SIZE = { w: 340, h: 128 } as const;

const TENTACLE_LENGTH = 176;
const TENTACLE_WIDTH = 20;
const TENTACLE_STEPS = 60;

/** Half of the width along the tentacle (u: 0 root … 1 tip). */
const halfWidth = (u: number) => (TENTACLE_WIDTH / 2) * (1 - u) ** 0.7 + 1.5;

/** Points and headings of the left tentacle: out from behind the letters, up, then a curl outwards. */
function tentaclePath(): { x: number; y: number; a: number }[] {
  const path = [{ x: 0, y: 0, a: Math.PI * 0.95 }];
  for (let i = 1; i <= TENTACLE_STEPS; i++) {
    const u = i / TENTACLE_STEPS;
    const p = path[i - 1];
    const turn = u < 0.42 ? 0.075 : -0.02 - 0.27 * ((u - 0.42) / 0.58) ** 1.1;
    const a = p.a + turn;
    const step = TENTACLE_LENGTH / TENTACLE_STEPS;
    path.push({ x: p.x + Math.cos(a) * step, y: p.y + Math.sin(a) * step, a });
  }
  return path;
}

/** A tapering tentacle in white and greys: the skin tints it. */
function drawTentacle(): Graphics {
  const path = tentaclePath();
  // Outline between two offsets across the tentacle (-1 … 1 of its half width).
  const strip = (from: number, to: number): number[] => {
    const a: number[] = [];
    const b: number[] = [];
    path.forEach((p, i) => {
      const half = halfWidth(i / TENTACLE_STEPS);
      const nx = -Math.sin(p.a) * half;
      const ny = Math.cos(p.a) * half;
      a.push(p.x + nx * from, p.y + ny * from);
      b.unshift(p.x + nx * to, p.y + ny * to);
    });
    return [...a, ...b];
  };
  const g = new Graphics();
  const root = halfWidth(0);
  g.circle(0, 0, root + 2.5).fill({ color: P.logoEdge }).poly(strip(-1, 1)).stroke({ width: 5, color: P.logoEdge, join: 'round' });
  g.circle(0, 0, root).poly(strip(-1, 1)).fill({ color: P.logoGrey });
  g.poly(strip(-0.35, 1)).fill({ color: P.logoWhite });
  // Suckers along the inner side of the curl.
  for (let i = 8; i < TENTACLE_STEPS - 6; i += 5) {
    const p = path[i];
    const half = halfWidth(i / TENTACLE_STEPS);
    const x = p.x + Math.sin(p.a) * half * 0.6;
    const y = p.y - Math.cos(p.a) * half * 0.6;
    g.circle(x, y, half * 0.34).fill({ color: P.logoWhite }).circle(x, y, half * 0.16).fill({ color: P.logoGrey });
  }
  return g;
}

/**
 * The game's logo: two lines of thick letters lit from the surface, sinking into the dark, with
 * the hero's tentacles holding on to them. The tentacles take the colour of the chosen skin.
 */
export class GameLogo extends Container {
  private readonly tentacles: Graphics[] = [];
  private readonly letters = new Container();
  private readonly gradients: FillGradient[] = [];
  private readonly sway: gsap.core.Tween[] = [];

  constructor() {
    super({ label: 'game-logo' });
    for (const side of [-1, 1]) {
      const tentacle = drawTentacle();
      tentacle.position.set(side * 118, 98);
      tentacle.scale.set(-side * 0.76, 0.76);
      this.tentacles.push(tentacle);
    }
    // Their roots hide behind the letters.
    this.addChild(...this.tentacles, this.letters);
    this.refreshText();
    this.refreshSkin();
    if (!prefersReducedMotion()) {
      this.tentacles.forEach((g, i) => {
        g.rotation = i ? 0.05 : -0.05;
        this.sway.push(gsap.to(g, { rotation: i ? -0.07 : 0.07, duration: 2.3 + i * 0.5, repeat: -1, yoyo: true, ease: 'sine.inOut' }));
      });
    }
  }

  public refreshSkin(): void {
    for (const g of this.tentacles) g.tint = getSelectedOctopusSkin().palette.mantle;
  }

  public refreshText(): void {
    for (const child of this.letters.removeChildren()) child.destroy();
    this.dropGradients();
    this.addLine(t('logo_top'), 30, 18, 7, 200);
    this.addLine(t('logo_main'), 70, 76, 1, 296);
  }

  public override destroy(): void {
    for (const tween of this.sway) tween.kill();
    super.destroy({ children: true });
    this.dropGradients();
  }

  private addLine(text: string, size: number, y: number, spacing: number, maxWidth: number): void {
    const gradient = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0.12 },
      end: { x: 0, y: 0.9 },
      colorStops: [
        { offset: 0, color: P.logoTop },
        { offset: 0.5, color: P.logoMid },
        { offset: 1, color: P.logoDeep },
      ],
    });
    this.gradients.push(gradient);
    const base = { fontFamily: UI_FONT, fontSize: size, fontWeight: '800' as const, letterSpacing: spacing, padding: 14 };
    const rim = size * 0.13;
    // Dark block behind the letters gives them thickness.
    const back = new Text({ text, anchor: 0.5, style: { ...base, fill: P.logoEdge, stroke: { color: P.logoEdge, width: rim, join: 'round' }, dropShadow: { color: P.titleGlow, alpha: 0.55, blur: 14, distance: 0, angle: 0 } } });
    const face = new Text({ text, anchor: 0.5, style: { ...base, fill: gradient } });
    back.position.set(0, y + size * 0.06);
    face.position.set(0, y);
    const line = new Container();
    line.addChild(back, face);
    const scale = Math.min(1, maxWidth / face.width);
    line.scale.set(scale);
    line.y = y * (1 - scale);
    this.letters.addChild(line);
  }

  private dropGradients(): void {
    for (const gradient of this.gradients) gradient.destroy();
    this.gradients.length = 0;
  }
}
