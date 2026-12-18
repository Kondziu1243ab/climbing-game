import type { TextureFactory } from '../../art/TextureFactory';
import { OCTOPUS_SKINS } from '../../game/entities/skins';
import { bubbleTexture, inkPuffTexture, ringTexture, sparkTexture, suctionMarksTexture, tentacleStrip } from '../../art/heroTextures';

/** Bakes the hero's textures (every skin's tentacles and the effect pieces) so the asset list shows them. */
export function heroPieces(factory: TextureFactory): void {
  for (const skin of OCTOPUS_SKINS) {
    tentacleStrip(factory, skin, 'a');
    tentacleStrip(factory, skin, 'b');
  }
  inkPuffTexture(factory);
  bubbleTexture(factory);
  ringTexture(factory);
  suctionMarksTexture(factory);
  sparkTexture(factory);
}
