import { Container, Graphics, Text } from 'pixi.js';
import { UI_FONT } from '../../app/fonts';
import type { DecalDef } from '../../game/level/LevelDef';

// Flat greybox colours (greybox views are exempt from the palette rule).
const STENCIL = 0xe7e5e4;
const RIB = 0x64748b;
const PORTHOLE = 0x94a3b8;
const GLASS = 0x0c4a6e;
const PIPE = 0x78716c;

/**
 * Ship-likeness for the wreck (plan 09 §2): stencilled deck names, hull ribs, portholes and pipes,
 * drawn once from `LevelDef.decals`. It sits under the darkness: in the real dark of Level 2 they
 * show only near lights, in the hero's aura and in ink flashes (finding them is part of the play).
 */
export class DecalsView {
  public readonly container = new Container();

  constructor(decals: readonly DecalDef[]) {
    const g = new Graphics();
    this.container.addChild(g);
    for (const d of decals) {
      switch (d.kind) {
        case 'ribs': {
          const step = d.step ?? 120;
          for (let y = d.bottom - step / 2; y > d.top; y -= step) {
            g.moveTo(d.x + 2, y).lineTo(d.x + 14, y).moveTo(d.x + d.w - 2, y).lineTo(d.x + d.w - 14, y);
          }
          g.stroke({ width: 4, color: RIB, alpha: 0.6 });
          break;
        }
        case 'porthole': {
          const r = d.r ?? 11;
          g.circle(d.x, d.y, r).fill({ color: GLASS, alpha: 0.6 }).stroke({ width: 3, color: PORTHOLE });
          break;
        }
        case 'pipe': {
          const p = d.points;
          if (p.length < 4) break;
          g.moveTo(p[0], p[1]);
          for (let i = 2; i + 1 < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
          g.stroke({ width: d.w ?? 6, color: PIPE, alpha: 0.75, join: 'round' });
          break;
        }
        case 'label': {
          const text = new Text({
            text: d.text,
            style: { fontFamily: UI_FONT, fontSize: d.size ?? 14, fontWeight: '900', fill: STENCIL, letterSpacing: 2 },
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
