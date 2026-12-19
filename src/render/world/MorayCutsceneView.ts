import { Container, Graphics } from 'pixi.js';
import type { Vec2 } from '../../physics/types';

// Flat greybox colours (greybox views are exempt from the palette rule): the moray is drawn as a
// dark silhouette with a glowing eye and the station's metal collar, so it reads in the dark.
const BODY = 0x1c1917;
const BODY_EDGE = 0x44403c;
const EYE = 0xfde047;
const PUPIL = 0x0c0a09;
const COLLAR = 0x94a3b8;
const COLLAR_GLINT = 0xf8fafc;

export type MorayLook = 'eye' | 'pass' | 'coil' | 'turn';

interface Appearance {
  look: MorayLook;
  at0: Vec2;
  at1: Vec2;
  duration: number;
  t: number;
}

const ease = (u: number): number => u * u * (3 - 2 * u);

/**
 * The moray in Level 2's scripted moments (plan 09 §3): an eye sliding past the portholes ('eye'),
 * a far glint of its collar in the Abyss ('pass'), its body coiled round the mast's foot ('coil')
 * and its head turning toward the hero at the escape ('turn'). Only a silhouette: section 3 brings
 * the real thing. Drawn above the darkness, on the world clock (it stops with the game).
 */
export class MorayCutsceneView {
  public readonly container = new Container();
  private readonly g = new Graphics();
  private shows: Appearance[] = [];
  private elapsed = 0;

  constructor() {
    this.container.addChild(this.g);
  }

  public play(look: MorayLook, at0: Vec2, at1: Vec2 | undefined, duration: number): void {
    this.shows.push({ look, at0, at1: at1 ?? at0, duration: Math.max(0.1, duration), t: 0 });
  }

  public clear(): void {
    this.shows = [];
    this.g.clear();
  }

  public update(dt: number): void {
    this.elapsed += dt;
    const g = this.g.clear();
    for (const s of this.shows) s.t += dt;
    this.shows = this.shows.filter((s) => s.t < s.duration);
    for (const s of this.shows) {
      const u = s.t / s.duration;
      // Fade in and out over the first and last fifth.
      const alpha = Math.min(1, u / 0.2, (1 - u) / 0.2);
      const p = { x: s.at0.x + (s.at1.x - s.at0.x) * ease(u), y: s.at0.y + (s.at1.y - s.at0.y) * ease(u) };
      switch (s.look) {
        case 'eye':
          this.drawEye(g, p.x, p.y, 13, alpha, 1);
          break;
        case 'pass':
          this.drawCollar(g, p.x, p.y, alpha * 0.8);
          break;
        case 'coil':
          this.drawCoil(g, p, alpha);
          break;
        case 'turn':
          this.drawHead(g, p, alpha, ease(Math.min(1, u * 2)));
          break;
      }
    }
  }

  private drawEye(g: Graphics, x: number, y: number, r: number, alpha: number, open: number): void {
    g.ellipse(x, y, r * 1.4, r * open).fill({ color: EYE, alpha });
    g.ellipse(x, y, r * 0.25, r * 0.9 * open).fill({ color: PUPIL, alpha });
  }

  private drawCollar(g: Graphics, x: number, y: number, alpha: number): void {
    g.ellipse(x, y, 26, 9).stroke({ width: 3, color: COLLAR, alpha });
    const glint = 0.5 + 0.5 * Math.sin(this.elapsed * 6);
    g.circle(x + 16, y - 4, 2.5).fill({ color: COLLAR_GLINT, alpha: alpha * glint });
  }

  private drawCoil(g: Graphics, p: Vec2, alpha: number): void {
    // Three loops of the body round the mast's foot, writhing.
    for (let k = 0; k < 3; k++) {
      const y = p.y - 26 - k * 30;
      const w = 52 - k * 6 + Math.sin(this.elapsed * 3 + k) * 4;
      g.ellipse(p.x, y, w, 15).stroke({ width: 16, color: BODY, alpha });
      g.ellipse(p.x, y, w, 15).stroke({ width: 2, color: BODY_EDGE, alpha });
    }
    this.drawCollar(g, p.x, p.y - 100, alpha);
    // The head rests on the deck to the right, its eye open.
    g.ellipse(p.x + 58, p.y - 14, 30, 16).fill({ color: BODY, alpha });
    this.drawEye(g, p.x + 70, p.y - 18, 6, alpha, 1);
  }

  private drawHead(g: Graphics, p: Vec2, alpha: number, turn: number): void {
    // A huge head rising out of the abyss, turning toward the hero (up).
    g.ellipse(p.x, p.y, 90, 60 + 30 * turn).fill({ color: BODY, alpha });
    this.drawCollar(g, p.x, p.y + 60, alpha);
    this.drawEye(g, p.x - 40 + 20 * turn, p.y - 20 * turn, 14, alpha, 0.4 + 0.6 * turn);
    this.drawEye(g, p.x + 40 - 20 * turn, p.y - 20 * turn, 14 * turn, alpha * turn, 0.4 + 0.6 * turn);
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }
}
