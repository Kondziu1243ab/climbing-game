import { Container, Graphics } from 'pixi.js';
import type { TextureFactory } from '../../art/TextureFactory';
import { MORAY as M } from '../../game/moray/morayConstants';
import { creatureTextures } from './art/creatureTextures';
import { lifeTextures } from './art/lifeTextures';
import { REEF_ART, REEF_LOOKS } from './art/reefPalette';
import { reefSurfaceTextures } from './art/surfaceTextures';
import { REEF_ZONES } from './data/level3Look';
import { LEVEL3_TEXTURE_BAKES } from './preload';
import { MorayRig, SPINE_POINTS } from './view/MorayRig';
import { ReefBackdropView } from './view/ReefBackdropView';
import type { AnimationEntry, LevelStudio, StudioPaletteGroup } from '../types';

function bakeAssets(factory: TextureFactory): void {
  for (const bake of LEVEL3_TEXTURE_BAKES) bake(factory);
  const rock = reefSurfaceTextures(factory);
  rock.boulder(90, 20, 0);
  rock.foot(80);
  for (const r of [15, 42, 58]) rock.urchin(r);
  creatureTextures(factory).niche(76, 70);
  const life = lifeTextures(factory);
  life.lionFan(20);
  life.lionBody(20);
}

function backdrop(engine: Parameters<LevelStudio['backdrop']>[0], sectionIndex: number, width: number, height: number) {
  const zone = REEF_ZONES[sectionIndex] ?? REEF_ZONES[0];
  const view = new ReefBackdropView(engine.textures);
  const scale = width / 450;
  const centre = (zone.top + zone.bottom) / 2;
  const half = height / scale / 2;
  const band = { top: centre - half, bottom: centre + half };
  const container = new Container({ label: 'studio-backdrop' });
  view.container.scale.set(scale);
  view.container.y = -band.top * scale;
  const clip = new Graphics().rect(0, 0, width, height).fill({ color: 0xffffff });
  container.addChild(view.container, clip);
  container.mask = clip;
  return {
    container,
    update: (dt: number) => view.update(dt, band, 3, false),
    destroy: () => {
      view.destroy();
      container.destroy({ children: true });
    },
  };
}

function animations(): AnimationEntry[] {
  return [
    {
      group: 'Murena',
      label: 'Pływanie i kłapnięcie',
      hint: 'Ciało ma falować od głowy do ogona, płetwa zostaje na grzbiecie, także gdy płynie w lewo.',
      mount: ({ engine, container }) => {
        const rig = new MorayRig(creatureTextures(engine.textures));
        container.addChild(rig.body, rig.glow);
        const spine = Array.from({ length: SPINE_POINTS }, () => ({ x: 0, y: 0 }));
        let age = 0;
        return {
          update: (dt) => {
            age += dt;
            const at = (i: number) => {
              const a = age * 1.2 - i * 0.11;
              return { x: Math.cos(a) * 150, y: Math.sin(a * 2) * 45 };
            };
            spine.forEach((p, i) => Object.assign(p, at(i)));
            const ahead = at(-0.3);
            rig.pose(spine, Math.atan2(ahead.y - spine[0].y, ahead.x - spine[0].x), Math.max(0, Math.sin(age * 3)));
          },
          replay: () => (age = 0),
          destroy: () => container.destroy({ children: true }),
          view: { x: -220, y: -110 - M.HEAD_R, width: 440, height: 220 + M.HEAD_R * 2 },
          section: 0,
        };
      },
    },
  ];
}

function palette(): StudioPaletteGroup[] {
  return [
    {
      title: 'Miejsca rafy (woda, skała, chwyt, tło)',
      rows: REEF_ZONES.map((z) => {
        const l = REEF_LOOKS[z.id];
        return {
          name: z.label,
          colors: [['woda góra', l.waterTop], ['woda dół', l.waterBottom], ['skała', l.rock], ['chwyt', l.crust], ['śliskie', l.slick], ['dalekie', l.far], ['bliskie', l.near], ['światło', l.light]],
        };
      }),
    },
    {
      title: 'Kto pomaga, kto rani',
      rows: [
        { name: 'Rani', colors: [['kolce', REEF_ART.hazard], ['środek', REEF_ART.hazardDark], ['czubki', REEF_ART.hazardTip], ['paszcza', REEF_ART.jaws]] },
        { name: 'Pomaga', colors: [['ukwiał', REEF_ART.anemone], ['rozdymka', REEF_ART.puffer], ['płetwy', REEF_ART.pufferFin], ['kryjówka', REEF_ART.niche]] },
      ],
    },
  ];
}

export const LEVEL3_STUDIO: LevelStudio = {
  bakeAssets,
  sections: REEF_ZONES.map((z) => ({ id: z.id, label: z.label })),
  backdrop,
  animations,
  palette,
};
