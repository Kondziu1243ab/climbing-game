/** Draws the app icons and the link preview from the real Oktuś (run by `scripts/make-icons.mjs`). */
import { Container, FillGradient, Graphics, Text } from 'pixi.js';
import { UI_FONT } from '../../src/app/fonts';
import type { Engine } from '../../src/engine/Engine';
import { OCTOPUS_SKINS } from '../../src/game/entities/skins';
import { HeroRig } from '../../src/render/hero/HeroRig';

function water(width: number, height: number): Graphics {
  const fill = new FillGradient({
    type: 'linear',
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
    colorStops: [
      { offset: 0, color: 0x0f4666 },
      { offset: 1, color: 0x030a14 },
    ],
  });
  return new Graphics().rect(0, 0, width, height).fill(fill);
}

function hero(engine: Engine, size: number, x: number, y: number): Container {
  const rig = new HeroRig(engine.textures);
  rig.setSkin(OCTOPUS_SKINS[0]);
  const b = rig.getLocalBounds();
  const scale = size / Math.max(b.width, b.height);
  rig.scale.set(scale);
  rig.position.set(x - (b.x + b.width / 2) * scale, y - (b.y + b.height / 2) * scale);
  return rig;
}

function bubbles(spots: ReadonlyArray<readonly [number, number, number]>): Graphics {
  const g = new Graphics();
  for (const [x, y, r] of spots) g.circle(x, y, r).stroke({ width: Math.max(2, r / 6), color: 0x7dd3fc, alpha: 0.5 });
  return g;
}

/** `zoom` = share of the square the octopus takes (smaller for a maskable icon). */
function icon(engine: Engine, zoom: number): Container {
  const s = 512;
  const c = new Container();
  c.addChild(water(s, s), bubbles([[96, 120, 22], [418, 96, 14], [440, 392, 26], [70, 400, 11]]), hero(engine, s * zoom, s / 2, s / 2));
  return c;
}

function preview(engine: Engine): Container {
  const c = new Container();
  const title = (text: string, size: number, fill: number, y: number) => {
    const t = new Text({ text, style: { fontFamily: UI_FONT, fontSize: size, fontWeight: '900', fill, letterSpacing: 6, stroke: { color: 0x07304a, width: size / 9 } } });
    t.anchor.set(0.5);
    t.position.set(780, y);
    return t;
  };
  c.addChild(
    water(1200, 630),
    bubbles([[90, 90, 26], [470, 520, 34], [520, 130, 14], [1130, 110, 18], [1100, 540, 30], [620, 560, 12]]),
    hero(engine, 420, 265, 315),
    title('UCIECZKA', 86, 0x7dd3fc, 250),
    title('Z GŁĘBIN', 130, 0xddf7ff, 380),
  );
  return c;
}

export async function renderIcons(engine: Engine): Promise<Record<string, string>> {
  const png = async (target: Container, size: number, width: number) => {
    const source = engine.app.renderer.extract.canvas({ target, resolution: 1, antialias: true }) as HTMLCanvasElement;
    const out = document.createElement('canvas');
    out.width = size;
    out.height = Math.round((size * source.height) / width);
    const ctx = out.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, out.width, out.height);
    return out.toDataURL('image/png');
  };
  return {
    'icons/icon-192.png': await png(icon(engine, 0.82), 192, 512),
    'icons/icon-512.png': await png(icon(engine, 0.82), 512, 512),
    'icons/icon-maskable-512.png': await png(icon(engine, 0.62), 512, 512),
    'icons/apple-touch-icon.png': await png(icon(engine, 0.78), 180, 512),
    'og-image.png': await png(preview(engine), 1200, 1200),
  };
}
