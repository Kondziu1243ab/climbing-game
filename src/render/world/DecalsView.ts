import { Container, Graphics, Text } from 'pixi.js';
import { UI_FONT } from '../../app/fonts';
import type { DecalDef } from '../../game/level/LevelDef';
import { tText } from '../../i18n';

/** Colours of the decals: flat greybox ones by default (exempt from the palette rule), or a level's own look. */
export interface DecalLook {
  stencil: number;
  rib: number;
  porthole: number;
  glass: number;
  pipe: number;
  /** Extra detail: rivet dots on ribs, a brass rim on portholes, joints and a dark edge on pipes. */
  detail?: boolean;
  /** A bolted plate behind each written label, so the lettering does not hang in the water. */
  plate?: { fill: number; edge: number; rivet: number };
}

export const GREYBOX_DECALS: DecalLook = { stencil: 0xe7e5e4, rib: 0x64748b, porthole: 0x94a3b8, glass: 0x0c4a6e, pipe: 0x78716c };

/**
 * Ship-likeness for the wreck (plan 09 §2): stencilled deck names, hull ribs, portholes and pipes,
 * drawn once from `LevelDef.decals`. It sits under the darkness: in the real dark of Level 2 they
 * show only near lights, in the hero's aura and in ink flashes (finding them is part of the play).
 */
export class DecalsView {
  public readonly container = new Container();

  constructor(decals: readonly DecalDef[], private readonly look: DecalLook = GREYBOX_DECALS) {
    const g = new Graphics();
    this.container.addChild(g);
    for (const d of decals) {
      switch (d.kind) {
        case 'ribs': {
          const step = d.step ?? 120;
          for (let y = d.bottom - step / 2; y > d.top; y -= step) {
            g.moveTo(d.x + 2, y).lineTo(d.x + 14, y).moveTo(d.x + d.w - 2, y).lineTo(d.x + d.w - 14, y);
          }
          g.stroke({ width: 4, color: this.look.rib, alpha: 0.6 });
          if (this.look.detail) {
            for (let y = d.bottom - step / 2; y > d.top; y -= step) g.circle(d.x + 8, y, 1.4).circle(d.x + d.w - 8, y, 1.4);
            g.fill({ color: this.look.stencil, alpha: 0.35 });
          }
          break;
        }
        case 'porthole': {
          const r = d.r ?? 11;
          if (!this.look.detail) {
            g.circle(d.x, d.y, r).fill({ color: this.look.glass, alpha: 0.6 }).stroke({ width: 3, color: this.look.porthole });
            break;
          }
          g.circle(d.x, d.y, r + 3).fill({ color: this.look.rib });
          g.circle(d.x, d.y, r + 1).fill({ color: this.look.porthole, alpha: 0.8 });
          g.circle(d.x, d.y, r - 3).fill({ color: this.look.glass });
          for (let i = 0; i < 6; i++) g.circle(d.x + Math.cos((i * Math.PI) / 3) * (r - 1), d.y + Math.sin((i * Math.PI) / 3) * (r - 1), 0.9).fill({ color: this.look.rib });
          g.moveTo(d.x + Math.cos(Math.PI * 1.15) * r * 0.45, d.y + Math.sin(Math.PI * 1.15) * r * 0.45).arc(d.x, d.y, r * 0.45, Math.PI * 1.15, Math.PI * 1.6).stroke({ width: 1.4, color: this.look.stencil, alpha: 0.5 });
          break;
        }
        case 'pipe': {
          const p = d.points;
          if (p.length < 4) break;
          const w = d.w ?? 6;
          const run = (width: number, color: number, alpha: number): void => {
            g.moveTo(p[0], p[1]);
            for (let i = 2; i + 1 < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
            g.stroke({ width, color, alpha, join: 'round' });
          };
          if (!this.look.detail) {
            run(w, this.look.pipe, 0.75);
            break;
          }
          run(w + 3, this.look.rib, 1);
          run(w, this.look.pipe, 1);
          run(1.2, this.look.porthole, 0.55);
          // Flanges at the bends and every so often along the straight runs.
          const flange = (x: number, y: number, upright: boolean): void => {
            const long = w + 6;
            g.rect(x - (upright ? long / 2 : 2), y - (upright ? 2 : long / 2), upright ? long : 4, upright ? 4 : long).fill({ color: this.look.porthole, alpha: 0.75 });
          };
          for (let i = 0; i + 3 < p.length; i += 2) {
            const [ax, ay, bx, by] = [p[i], p[i + 1], p[i + 2], p[i + 3]];
            const length = Math.hypot(bx - ax, by - ay);
            const upright = Math.abs(by - ay) > Math.abs(bx - ax);
            for (let at = 14; at < length - 8; at += 96) flange(ax + ((bx - ax) * at) / length, ay + ((by - ay) * at) / length, upright);
          }
          break;
        }
        case 'label': {
          const text = new Text({
            text: tText(d.text),
            style: { fontFamily: UI_FONT, fontSize: d.size ?? 14, fontWeight: '900', fill: this.look.stencil, letterSpacing: 2 },
          });
          text.anchor.set(0.5);
          text.alpha = 0.55;
          text.position.set(d.x, d.y);
          text.rotation = ((d.rot ?? 0) * Math.PI) / 180;
          const plate = this.look.plate;
          // Arrows and other single marks are painted straight on the wall.
          if (plate && !d.rot && text.text.length > 1) {
            const pw = text.width + 16;
            const ph = text.height + 4;
            g.roundRect(d.x - pw / 2, d.y - ph / 2, pw, ph, 3).fill({ color: plate.fill, alpha: 0.92 }).stroke({ width: 1.5, color: plate.edge });
            for (const side of [-1, 1]) g.circle(d.x + side * (pw / 2 - 4), d.y, 1.3).fill({ color: plate.rivet });
            text.alpha = 0.8;
          }
          this.container.addChild(text);
          break;
        }
      }
    }
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }
}
