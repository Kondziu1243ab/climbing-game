import { describe, expect, it } from 'vitest';
import { LEVEL1_BACKDROP } from '../../data/level1Backdrop';
import { LEVEL1 } from '../../data/level1Script';
import { overlaps, roomBays, roomProps } from '../roomLayout';

const windows = LEVEL1_BACKDROP.windows;
const bays = roomBays(LEVEL1.sections, windows);

describe('lab rooms', () => {
  it('covers every section with bays, without gaps or overlaps', () => {
    expect(bays[0].bottom).toBe(LEVEL1.sections[0].bottom);
    for (let i = 1; i < bays.length; i++) expect(bays[i].bottom).toBeCloseTo(bays[i - 1].top);
    expect(bays[bays.length - 1].top).toBe(LEVEL1.sections[LEVEL1.sections.length - 1].top);
  });

  it('gives every section both a wall and an opening', () => {
    for (const s of LEVEL1.sections) {
      const own = bays.filter((b) => b.section === s.id);
      expect(own.some((b) => b.kind === 'opening'), s.id).toBe(true);
      expect(own.some((b) => b.kind === 'wall'), s.id).toBe(true);
    }
  });

  it('sets every scientists window into solid wall', () => {
    for (const w of windows) {
      const bay = bays.find((b) => b.kind === 'wall' && b.top <= w.y && b.bottom >= w.y + w.h);
      expect(bay, `window at ${w.y}`).toBeTruthy();
    }
  });

  it('places equipment on walls, clear of the windows and of each other', () => {
    const props = roomProps(bays, windows);
    expect(props.length).toBeGreaterThan(40);
    props.forEach((p, i) => {
      expect(windows.some((w) => overlaps(p, w))).toBe(false);
      expect(props.slice(i + 1).some((q) => overlaps(p, q))).toBe(false);
      expect(bays.some((b) => b.kind === 'wall' && b.top <= p.y && b.bottom >= p.y + p.h)).toBe(true);
    });
  });
});
