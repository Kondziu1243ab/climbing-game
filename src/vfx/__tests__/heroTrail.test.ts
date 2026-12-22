import { describe, expect, it } from 'vitest';
import { PLAYABLE_SKINS, type OctopusTrail } from '../../game/entities/skins';
import { heroTrail, trailRate } from '../heroTrail';

const style = (kind: OctopusTrail['kind']): OctopusTrail => ({ kind, tints: [0x112233], rate: 20, size: 1 });

describe('hero trail', () => {
  it('starts above a drift, grows with speed up to the full rate and halves with reduced motion', () => {
    const s = style('motes');
    expect(trailRate(s, 100, false)).toBe(0);
    expect(trailRate(s, 300, false)).toBeLessThan(trailRate(s, 600, false));
    expect(trailRate(s, 5000, false)).toBe(20);
    expect(trailRate(s, 5000, true)).toBe(10);
  });

  it('leaves tinted pieces behind the body, glowing ones in the glow pool', () => {
    for (const kind of ['bubbles', 'motes', 'embers'] as const) {
      const normal: { x: number; tint?: number }[] = [];
      const glow: { x: number; tint?: number }[] = [];
      heroTrail((s) => normal.push({ ...s }), (s) => glow.push({ ...s }), () => 0.5, style(kind), 0, 0, 500, 0, 3);
      expect(glow.length).toBe(kind === 'bubbles' ? 0 : 3);
      expect(normal.length).toBe(kind === 'motes' ? 0 : 3);
      const coloured = kind === 'bubbles' ? normal : glow;
      for (const p of coloured) {
        expect(p.x).toBeLessThan(0);
        expect(p.tint).toBe(0x112233);
      }
    }
  });

  it('gives every skin on offer its own trail', () => {
    const looks = PLAYABLE_SKINS.map((s) => `${s.trail.kind}/${s.trail.tints.join()}/${s.trail.size}`);
    expect(new Set(looks).size).toBe(PLAYABLE_SKINS.length);
  });
});
