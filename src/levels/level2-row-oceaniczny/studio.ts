import { Container, Graphics } from 'pixi.js';
import type { TextureFactory } from '../../art/TextureFactory';
import { LEVEL2_ZONES } from './data/level2Look';
import { LEVEL2_TEXTURE_BAKES } from './preload';
import { LIGHT_CODE, SURFACE_RIM, ZONE_LOOKS } from './art/trenchPalette';
import { TrenchBackdropView } from './view/TrenchBackdropView';
import { EXPLORER_PASS_S } from './view/backdropLooks';
import type { AnimationEntry, LevelStudio, StudioPaletteGroup } from '../types';

function bakeAssets(factory: TextureFactory): void {
  for (const bake of LEVEL2_TEXTURE_BAKES) bake(factory);
}

/** The game's background of a zone: the water, the silhouettes and the far lights, without the darkness. */
function backdrop(engine: Parameters<LevelStudio['backdrop']>[0], sectionIndex: number, width: number, height: number) {
  const zone = LEVEL2_ZONES[sectionIndex] ?? LEVEL2_ZONES[0];
  const view = new TrenchBackdropView(engine.textures);
  const scale = width / 450;
  const worldH = height / scale;
  const centre = (zone.top + zone.bottom) / 2;
  const band = { top: centre - worldH / 2, bottom: centre + worldH / 2 };
  const container = new Container({ label: 'studio-backdrop' });
  view.container.scale.set(scale);
  view.container.y = -band.top * scale;
  view.lights.scale.set(scale);
  view.lights.y = -band.top * scale;
  const clip = new Graphics().rect(0, 0, width, height).fill({ color: 0xffffff });
  container.addChild(view.container, view.lights, clip);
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
      group: 'Tło i światła w tle',
      label: 'Eksplorator głębin',
      hint: 'Mała sonda z reflektorem przepływa przez dalekie tło. Każdy przelot ma inny tor. Światło ma być ledwie widoczne.',
      mount: ({ engine, container }) => {
        const view = new TrenchBackdropView(engine.textures);
        container.addChild(view.container, view.lights);
        const zone = LEVEL2_ZONES.find((z) => z.id === 'garden')!;
        const centre = (zone.top + zone.bottom) / 2;
        const band = { top: centre - 400, bottom: centre + 400 };
        let pass = 0;
        view.showExplorer(pass);
        let age = 0;
        return {
          update: (dt) => {
            age += dt;
            if (age > EXPLORER_PASS_S + 1) {
              age = 0;
              view.showExplorer(++pass);
            }
            view.update(dt, band, 3, false);
          },
          replay: () => {
            age = 0;
            view.showExplorer(pass);
          },
          destroy: () => {
            view.destroy();
            container.destroy({ children: true });
          },
          get view() {
            return { x: -160, y: band.top + 200, width: 770, height: 400 };
          },
          section: LEVEL2_ZONES.indexOf(zone),
        };
      },
    },
  ];
}


function palette(): StudioPaletteGroup[] {
  return [
    {
      title: 'Strefy trasy (tło, sylwetki, światło)',
      rows: LEVEL2_ZONES.map((z) => {
        const look = ZONE_LOOKS[z.id];
        return {
          name: z.label,
          colors: [
            ['woda góra', look.bgTop],
            ['woda dół', look.bgBottom],
            ['dalekie', look.far],
            ['środek', look.mid],
            ['bliskie', look.near],
            ['podpis światła', look.accent],
            ['kontur', look.rim],
          ],
        };
      }),
    },
    {
      title: 'Kod świateł (to samo światło = to samo znaczenie)',
      rows: [
        {
          name: 'Światła',
          colors: [
            ['bezpieczne (Oktuś, atrament)', LIGHT_CODE.safe],
            ['meduza (kapelusz)', LIGHT_CODE.jelly],
            ['parzy', LIGHT_CODE.sting],
            ['wabik ryby', LIGHT_CODE.lure],
            ['cel i wyjście', LIGHT_CODE.goal],
            ['alarm', LIGHT_CODE.alarm],
            ['murena', LIGHT_CODE.moray],
            ['eksplorator', LIGHT_CODE.probe],
          ],
        },
        { name: 'Kontur krawędzi', colors: [['śliskie', SURFACE_RIM.slick.color], ['groźne', SURFACE_RIM.hazard.color]] },
      ],
    },
  ].map((g) => ({
    ...g,
    rows: g.rows.map((r) => ({ name: r.name, colors: r.colors.map(([label, c]) => [label, c] as [string, number]) })),
  }));
}


export const LEVEL2_STUDIO: LevelStudio = {
  bakeAssets,
  sections: LEVEL2_ZONES.map((z) => ({ id: z.id, label: z.label })),
  backdrop,
  animations,
  palette,
};
