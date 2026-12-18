import { describe, expect, it } from 'vitest';
import { STATION_LOOKS } from '../../../../game/script/StationState';
import { lerpColor, shade, SURFACE_PALETTE, toHex } from '../../../../art/palette';
import { SECTION_BLEND_PX, SECTION_PALETTES, sectionPaletteAt, STATION_LIGHT } from '../labPalette';

const SECTIONS = [
  { id: 'quarantine', bottom: 0, top: -1800 },
  { id: 'aquariums', bottom: -1800, top: -4800 },
  { id: 'filtration', bottom: -4800, top: -7800 },
];

describe('colour helpers', () => {
  it('lerps per channel and clamps t', () => {
    expect(lerpColor(0x000000, 0xffffff, 0.5)).toBe(0x808080);
    expect(lerpColor(0xff0000, 0x0000ff, 0)).toBe(0xff0000);
    expect(lerpColor(0xff0000, 0x0000ff, 1)).toBe(0x0000ff);
    expect(lerpColor(0x102030, 0x405060, 2)).toBe(0x405060);
    expect(lerpColor(0x102030, 0x405060, -1)).toBe(0x102030);
  });

  it('shades toward black or white', () => {
    expect(shade(0x808080, -1)).toBe(0x000000);
    expect(shade(0x808080, 1)).toBe(0xffffff);
    expect(shade(0x336699, 0)).toBe(0x336699);
  });

  it('formats hex strings', () => {
    expect(toHex(0x0a0b0c)).toBe('#0a0b0c');
  });
});

describe('sectionPaletteAt', () => {
  it('returns a section’s own palette away from borders', () => {
    expect(sectionPaletteAt(SECTIONS, -900)).toEqual(SECTION_PALETTES.quarantine);
    expect(sectionPaletteAt(SECTIONS, -3300)).toEqual(SECTION_PALETTES.aquariums);
  });

  it('is 50 / 50 at a border and continuous across it', () => {
    const at = sectionPaletteAt(SECTIONS, -1800);
    expect(at.bgTop).toBe(lerpColor(SECTION_PALETTES.quarantine.bgTop, SECTION_PALETTES.aquariums.bgTop, 0.5));
    const below = sectionPaletteAt(SECTIONS, -1799);
    const above = sectionPaletteAt(SECTIONS, -1801);
    for (const key of Object.keys(at) as (keyof typeof at)[]) {
      for (const shift of [16, 8, 0]) {
        expect(Math.abs(((below[key] >> shift) & 0xff) - ((above[key] >> shift) & 0xff))).toBeLessThanOrEqual(2);
      }
    }
  });

  it('starts blending half a band from the border', () => {
    expect(sectionPaletteAt(SECTIONS, -1800 + SECTION_BLEND_PX / 2 + 1)).toEqual(SECTION_PALETTES.quarantine);
    expect(sectionPaletteAt(SECTIONS, -1800 - SECTION_BLEND_PX / 2 - 1)).toEqual(SECTION_PALETTES.aquariums);
  });

  it('clamps outside the level and tolerates unknown ids', () => {
    expect(sectionPaletteAt(SECTIONS, 500)).toEqual(SECTION_PALETTES.quarantine);
    expect(sectionPaletteAt(SECTIONS, -9000)).toEqual(SECTION_PALETTES.filtration);
    expect(sectionPaletteAt([{ id: 'nowhere', bottom: 0, top: -100 }], -50)).toEqual(SECTION_PALETTES.quarantine);
  });
});

describe('tokens', () => {
  it('station light follows the station looks', () => {
    for (const [id, look] of Object.entries(STATION_LOOKS)) {
      const light = STATION_LIGHT[id as keyof typeof STATION_LIGHT];
      expect(light.color).toBe(look.color);
      expect(light.alarm).toBe(look.alarm);
    }
  });

  it('every surface has all tokens', () => {
    for (const p of Object.values(SURFACE_PALETTE)) {
      expect(Object.keys(p).sort()).toEqual(['base', 'contact', 'dark', 'detail', 'rim']);
    }
  });
});
