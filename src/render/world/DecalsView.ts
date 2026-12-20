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
  /** Extra detail: rivet dots on ribs, a glint on portholes, a dark edge under pipes. */
  detail?: boolean;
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
          g.circle(d.x, d.y, r).fill({ color: this.look.glass, alpha: 0.6 }).stroke({ width: 3, color: this.look.porthole });
          if (this.look.detail) g.moveTo(d.x + Math.cos(Math.PI * 1.15) * r * 0.6, d.y + Math.sin(Math.PI * 1.15) * r * 0.6).arc(d.x, d.y, r * 0.6, Math.PI * 1.15, Math.PI * 1.6).stroke({ width: 1.6, color: this.look.stencil, alpha: 0.5 });
          break;
        }
        case 'pipe': {
          const p = d.points;
          if (p.length < 4) break;
          g.moveTo(p[0], p[1]);
          for (let i = 2; i + 1 < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
          g.stroke({ width: d.w ?? 6, color: this.look.pipe, alpha: 0.75, join: 'round' });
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
