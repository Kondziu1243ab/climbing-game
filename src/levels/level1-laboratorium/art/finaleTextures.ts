import { Container, Graphics, Rectangle, Text, type Texture } from 'pixi.js';
import { FINALE_PALETTE as P } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';
import { UI_FONT } from '../../../app/fonts';

/**
 * The finale (plan 03, L10): the ABYSS dome seen from the trench as the octopus is blown out.
 * Atlas `finale`: the dome body (windows unlit), its window band (tinted cyan, glows), an alarm
 * beacon dot and a soft glow. The dome's label is baked with the body.
 */
export interface FinaleTextures {
  dome: Texture;
  windows: Texture;
  beacon: Texture;
  glow: Texture;
}

export const DOME_W = 300;
export const DOME_H = 170;

/** Window centres of the dome (relative to its base centre), shared by the body and the band. */
function windowSpots(): [number, number][] {
  const spots: [number, number][] = [];
  for (const [ry, count, spread] of [
    [-40, 9, 230],
    [-82, 7, 180],
    [-118, 4, 110],
  ] as const) {
    for (let i = 0; i < count; i++) spots.push([-spread / 2 + (spread / (count - 1)) * i, ry]);
  }
  return spots;
}

function dome(): Container {
  const c = new Container();
  const g = new Graphics();
  const r = DOME_W / 2;
  // Legs into the rock, the hemisphere, a rim and a hatch on top (the purge valve).
  for (const x of [-r + 20, -40, 40, r - 20]) g.poly([x - 6, 0, x + 6, 0, x + 14, 26, x - 14, 26]);
  g.fill({ color: P.domeRim });
  g.arc(0, 0, r, Math.PI, 0).closePath().fill({ color: P.dome });
  g.arc(0, 0, r, Math.PI, 0).stroke({ width: 3, color: P.domeRim });
  for (const ry of [-60, -100]) g.moveTo(-Math.sqrt(r * r - ry * ry), ry).lineTo(Math.sqrt(r * r - ry * ry), ry);
  g.stroke({ width: 1.5, color: P.domeRim, alpha: 0.8 });
  g.rect(-r - 8, -6, DOME_W + 16, 10).fill({ color: P.domeRim });
  g.roundRect(-14, -r - 8, 28, 12, 3).fill({ color: P.domeRim });
  for (const [x, y] of windowSpots()) g.roundRect(x - 6, y - 5, 12, 10, 2);
  g.fill({ color: 0x000000, alpha: 0.6 });
  const label = new Text({ text: 'ABYSS', style: { fontFamily: UI_FONT, fontSize: 16, fontWeight: '900', fill: P.domeRim, letterSpacing: 6 } });
  label.anchor.set(0.5);
  label.position.set(0, -18);
  c.addChild(g, label);
  return c;
}

export function finaleTextures(factory: TextureFactory): FinaleTextures {
  const t = factory.atlas('finale', [
    { key: 'finale/dome', build: dome, frame: new Rectangle(-DOME_W / 2 - 10, -DOME_H, DOME_W + 20, DOME_H + 28) },
    {
      key: 'finale/windows',
      build: () => {
        const g = new Graphics();
        for (const [x, y] of windowSpots()) g.roundRect(x - 5, y - 4, 10, 8, 2);
        return g.fill({ color: 0xffffff });
      },
      frame: new Rectangle(-DOME_W / 2 - 10, -DOME_H, DOME_W + 20, DOME_H + 28),
    },
    { key: 'finale/beacon', build: () => new Graphics().circle(0, 0, 4).fill({ color: 0xffffff }), frame: new Rectangle(-5, -5, 10, 10) },
    {
      key: 'finale/glow',
      build: () => {
        const g = new Graphics();
        for (let i = 0; i < 12; i++) g.circle(0, 0, 48 - i * 4).fill({ color: 0xffffff, alpha: 0.04 + i * 0.012 });
        return g;
      },
      frame: new Rectangle(-49, -49, 98, 98),
    },
  ]);
  const get = (k: string) => t.get(k)!;
  return { dome: get('finale/dome'), windows: get('finale/windows'), beacon: get('finale/beacon'), glow: get('finale/glow') };
}
