import { describe, expect, it } from 'vitest';
import { DRAWN_ASSETS, drawnCount, drawnFrame, drawnSource, keyOfDrawnFile, parseViewBox } from '../../../art/drawnAssets';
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
  it('names a drawing by the texture key it replaces', () => {
    expect(keyOfDrawnFile('../../assets/drawn/fauna/shrimp.svg')).toBe('fauna/shrimp');
    expect(keyOfDrawnFile('/assets/drawn/hazard/jet/nozzle.svg')).toBe('hazard/jet/nozzle');
  });

  it('reads the frame from the viewBox', () => {
    const r = parseViewBox('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-23 -10 50 20">');
    expect([r?.x, r?.y, r?.width, r?.height]).toEqual([-23, -10, 50, 20]);
    expect(parseViewBox('<svg viewBox="0,0,12,8">')?.width).toBe(12);
    expect(parseViewBox('<svg width="10">')).toBeNull();
    expect(parseViewBox('<svg viewBox="0 0 0 5">')).toBeNull();
  });

  it('has the shrimp drawing, framed like the code version', () => {
    expect(DRAWN_ASSETS['fauna/shrimp']).toBe('fauna/shrimp.svg');
    const frame = drawnFrame('fauna/shrimp');
    expect([frame?.x, frame?.y, frame?.width, frame?.height]).toEqual([-23, -10, 50, 20]);
  });

  it('falls back to the code version until a drawing is loaded', () => {
    expect(drawnSource('fauna/shrimp')).toBeNull();
    expect(drawnSource('hazard/jet/nozzle')).toBeNull();
    expect(drawnCount(['hazard/jet/nozzle', 'hero/fx/ink', 'fauna/shrimp'])).toBe(1);
  });
});
