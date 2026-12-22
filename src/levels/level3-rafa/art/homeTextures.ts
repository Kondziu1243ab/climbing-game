import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { OCTOPUS_SKINS, type OctopusPalette, type OctopusSkin } from '../../../game/entities/skins';
import { REEF_HOME as C } from './reefPalette';

/** Size of a mound of the crown; (0, 0) is its top edge at the gap, the rock runs to −X and down. */
export const MOUND = { w: 760, h: 620 };

const rand = (i: number, s = 0): number => {
  const v = Math.sin(i * 73.1 + s * 29.7) * 43758.5453;
  return v - Math.floor(v);
};

/** The sunlit rock of the crown: a pale living top, a lit body and a shaded side at the gap. */
function mound(): Graphics {
  const { w, h } = MOUND;
  const g = new Graphics()
    .moveTo(-w, 4)
    .lineTo(-14, 4)
    .quadraticCurveTo(0, 4, 0, 20)
    .bezierCurveTo(2, 90, -34, 130, -30, 210)
    .bezierCurveTo(-26, 330, -70, 420, -64, h)
    .lineTo(-w, h)
    .closePath()
    .fill({ color: C.rock });
  // Shade under the lip and down the side by the gap
  g.moveTo(-14, 26).bezierCurveTo(-10, 100, -52, 130, -48, 210).bezierCurveTo(-44, 330, -92, 420, -86, h).lineTo(-64, h).bezierCurveTo(-70, 420, -26, 330, -30, 210).bezierCurveTo(-34, 130, 2, 90, 0, 24).closePath().fill({ color: C.rockDark });
  for (let i = 0; i < 26; i++) {
    const x = -70 - rand(i, 1) * (w - 90);
    const y = 50 + rand(i, 2) * (h - 100);
    const r = 12 + rand(i, 3) * 26;
    g.ellipse(x, y, r * 1.5, r).fill({ color: i % 3 ? C.rockDark : C.rockLight, alpha: 0.3 });
  }
  // The living crust the octopuses sit on
  for (let i = 0; i < w / 13; i++) g.circle(-6 - i * 13, 9 + rand(i, 4) * 5, 9 + rand(i, 5) * 4).fill({ color: C.crustShade });
  for (let i = 0; i < w / 13; i++) g.circle(-6 - i * 13, 5 + rand(i, 6) * 3, 6 + rand(i, 7) * 3).fill({ color: C.crust });
  return g.rect(-w, 0, w - 6, 9).fill({ color: C.crust });
}

/** A small reef fish swimming toward +X, in white (tinted per fish). */
function fish(): Graphics {
  return new Graphics()
    .ellipse(0, 0, 9, 5)
    .fill({ color: 0xffffff })
    .poly([-7, 0, -14, -5, -14, 5])
    .fill({ color: 0xffffff })
    .circle(5, -1, 1.2)
    .fill({ color: C.fishEye });
}

export interface HomeTextures {
  mound: Texture;
  fish: Texture;
}

export function homeTextures(factory: TextureFactory): HomeTextures {
  return {
    mound: factory.bake('reefhome/mound', mound, new Rectangle(-MOUND.w, -12, MOUND.w + 6, MOUND.h + 12)),
    fish: factory.bake('reefhome/fish', fish, new Rectangle(-15, -7, 26, 14)),
  };
}

const [OKTUS] = OCTOPUS_SKINS;
const relative = (id: keyof typeof C.family): OctopusSkin => ({
  ...OKTUS,
  id: `home-${id}`,
  palette: { ...OKTUS.palette, ...C.family[id] } satisfies OctopusPalette,
});

/** The octopuses that live on the reef: Oktuś's shape, their own colours. */
export const HOME_FAMILY = { elder: relative('elder'), friend: relative('friend'), little: relative('little') } as const;
