import { describe, expect, it } from 'vitest';
import { BulkheadChase } from '../BulkheadChase';
import { TRENCH_CONSTANTS as T } from '../trenchConstants';

function moray() {
  const chase = new BulkheadChase(
    {
      triggerY: -1000,
      stopY: -9000,
      look: 'moray',
      baseSpeed: T.MORAY_BASE_SPEED,
      startGap: T.MORAY_START_GAP,
      farGap: T.MORAY_FAR_GAP,
      catchupPerPx: T.MORAY_CATCHUP_PER_PX,
      maxSpeed: T.MORAY_MAX_SPEED,
      mercyGap: T.MORAY_MERCY_GAP,
      mercyFactor: T.MORAY_MERCY_FACTOR,
      mercyS: T.MORAY_MERCY_S,
      lunge: { ...T.MORAY_LUNGE },
    },
    1,
  );
  return chase;
}

describe('moray chase', () => {
  it('starts 450 px below the hero', () => {
    const c = moray();
    expect(c.update(1 / 60, -1000)).toBe('started');
    expect(c.gap(-1000)).toBe(T.MORAY_START_GAP);
  });

  it('lunges only when the gap is in range, with a telegraph first and a bounded reach', () => {
    const c = moray();
    c.update(1 / 60, -1000);
    let player = -1000;
    const phases = new Set<string>();
    let maxOffset = 0;
    let telegraphS = 0;
    for (let i = 0; i < 60 * 40; i++) {
      // The hero holds a gap of ~220 px by climbing at the chase speed.
      player = c.lineY - 220;
      c.update(1 / 60, player);
      phases.add(c.lungePhase);
      maxOffset = Math.max(maxOffset, c.lungeOffset);
      if (c.lungePhase === 'telegraph') telegraphS += 1 / 60;
      expect(c.gap(player) - c.lungeOffset).toBeGreaterThan(0);
    }
    expect(phases.has('telegraph')).toBe(true);
    expect(phases.has('lunge')).toBe(true);
    expect(maxOffset).toBeLessThanOrEqual(T.MORAY_LUNGE.reach);
    expect(maxOffset).toBeGreaterThan(T.MORAY_LUNGE.reach * 0.9);
    expect(telegraphS).toBeGreaterThanOrEqual(T.MORAY_LUNGE.telegraph);
  });

  it('does not lunge when the hero is far ahead', () => {
    const c = moray();
    c.update(1 / 60, -1000);
    for (let i = 0; i < 60 * 12; i++) c.update(1 / 60, c.lineY - 600);
    expect(c.lungePhase).toBe('none');
  });

  it('eases off when the hero is nearly caught', () => {
    const near = moray();
    const far = moray();
    near.update(1 / 60, -1000);
    far.update(1 / 60, -1000);
    const near0 = near.lineY;
    const far0 = far.lineY;
    for (let i = 0; i < 60; i++) {
      near.update(1 / 60, near.lineY - 120);
      far.update(1 / 60, far.lineY - 400);
    }
    expect(near0 - near.lineY).toBeLessThan(far0 - far.lineY);
  });

  it('catches the hero at the (lunged) line and resets cleanly', () => {
    const c = moray();
    c.update(1 / 60, -1000);
    expect(c.update(1 / 60, c.lineY + 5)).toBe('caught');
    c.reset();
    expect(c.state).toBe('idle');
    expect(c.lungeOffset).toBe(0);
  });
});
