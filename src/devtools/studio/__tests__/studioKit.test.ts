import { describe, expect, it } from 'vitest';
import { drawnCount, drawnTexture } from '../../../art/drawnAssets';
import { GROUP_LABELS, groupOfKey } from '../studioKit';

describe('studioKit', () => {
  it('groups a texture key by its first path segment', () => {
    expect(groupOfKey('hazard/jet/nozzle')).toBe('hazard');
    expect(groupOfKey('hero/tentacle/classic/a')).toBe('hero');
    expect(groupOfKey('solo')).toBe('solo');
  });

  it('names the groups of the shared and the level art', () => {
    for (const id of ['hero', 'hazard', 'surface', 'scientist', 'vfx', 'ui']) expect(GROUP_LABELS[id]).toBeTruthy();
  });
});

describe('drawnAssets', () => {
  it('has no hand-drawn art yet: every key falls back to the code version', () => {
    expect(drawnTexture('hazard/jet/nozzle')).toBeNull();
    expect(drawnCount(['hazard/jet/nozzle', 'hero/fx/ink'])).toBe(0);
  });
});
