import { describe, expect, it } from 'vitest';
import { HAZARD_PALETTE } from '../../../art/palette';
import type { CyclePhase } from '../../../entities/hazards/CycleTimeline';
import { clampLook, DIODE_OFF, diodeLook, housingShake, jetLook, netLook, sensorLook, shutdownDelay, wireLook } from '../hazardVisuals';

const PHASES: CyclePhase[] = ['rest', 'telegraph', 'active', 'recover'];

describe('diodeLook', () => {
  it('green at rest, red when active, amber when recovering', () => {
    expect(diodeLook('rest', 0, 0).color).toBe(HAZARD_PALETTE.ledSafe);
    expect(diodeLook('active', 0, 0)).toEqual({ color: HAZARD_PALETTE.ledDanger, alpha: 1 });
    expect(diodeLook('recover', 0, 0).color).toBe(HAZARD_PALETTE.ledWarn);
  });

  it('blinks in the telegraph (motion, not colour alone), amber then red, faster near the end', () => {
    const blinks = (progress: number) => {
      let changes = 0;
      let prev = diodeLook('telegraph', progress, 0).alpha;
      for (let i = 1; i <= 100; i++) {
        const a = diodeLook('telegraph', progress, i / 100).alpha;
        if (a !== prev) changes++;
        prev = a;
      }
      return changes;
    };
    expect(blinks(0.1)).toBeGreaterThan(2);
    expect(blinks(0.9)).toBeGreaterThan(blinks(0.1));
    expect(diodeLook('telegraph', 0.2, 0.05).color).toBe(HAZARD_PALETTE.ledWarn);
    expect(diodeLook('telegraph', 0.8, 0.05).color).toBe(HAZARD_PALETTE.ledDanger);
  });
});

describe('housingShake', () => {
  it('shakes only in the telegraph, more toward its end, less with reduced motion', () => {
    for (const phase of PHASES) if (phase !== 'telegraph') expect(housingShake(phase, 0.5)).toBe(0);
    expect(housingShake('telegraph', 0.9)).toBeGreaterThan(housingShake('telegraph', 0.1));
    expect(housingShake('telegraph', 0.9, true)).toBeLessThan(housingShake('telegraph', 0.9));
  });
});

describe('jetLook', () => {
  it('a continuous jet always streams', () => {
    expect(jetLook(false, 'rest', 0).stream).toBe(1);
  });

  it('a pulsed jet: calm → warning bubbles → stream → dying out', () => {
    expect(jetLook(true, 'rest', 0)).toMatchObject({ stream: 0, warning: 0 });
    expect(jetLook(true, 'telegraph', 0.9).warning).toBeGreaterThan(jetLook(true, 'telegraph', 0.1).warning);
    expect(jetLook(true, 'active', 0.5).stream).toBe(1);
    expect(jetLook(true, 'recover', 0.2).stream).toBeGreaterThan(jetLook(true, 'recover', 0.9).stream);
  });
});

describe('netLook', () => {
  it('an unarmed arm is dark and still', () => {
    expect(netLook('telegraph', 0.5, 0, false, true)).toMatchObject({ diode: DIODE_OFF, shake: 0, outline: 0, danger: false });
  });

  it('the reach outline grows through the telegraph and turns red', () => {
    expect(netLook('rest', 0, 0, true, false).outline).toBe(0);
    expect(netLook('telegraph', 0.9, 0, true, false).outline).toBeGreaterThan(netLook('telegraph', 0.1, 0, true, false).outline);
    expect(netLook('telegraph', 0.9, 0, true, false).outlineColor).toBe(HAZARD_PALETTE.ledDanger);
  });
});

describe('sensorLook', () => {
  it('scans while watching and goes dark, inked, when tripped', () => {
    const angles = Array.from({ length: 30 }, (_, i) => sensorLook(false, i * 0.2).beamAngle);
    expect(Math.max(...angles) - Math.min(...angles)).toBeGreaterThan(1);
    expect(sensorLook(true, 3)).toEqual({ beamAngle: 0, beamAlpha: 0, eye: 0, ink: 1 });
  });

  it('the shutdown spark reaches the machines one after another', () => {
    expect(shutdownDelay(1)).toBeGreaterThan(shutdownDelay(0));
    expect(shutdownDelay(9)).toBeLessThan(2.5);
  });
});

describe('wireLook and clampLook', () => {
  it('wire: pulse and sparks speed up in the telegraph; the arc only when active', () => {
    expect(wireLook('telegraph', 0.9).pulse).toBeGreaterThan(wireLook('telegraph', 0.1).pulse);
    for (const phase of PHASES) expect(wireLook(phase, 0.5).arc).toBe(phase === 'active');
  });

  it('clamp: rail light and outline only before and while closing', () => {
    expect(clampLook('rest', 0, 0)).toEqual({ rail: 0, outline: 0 });
    expect(clampLook('telegraph', 0.9, 0).outline).toBeGreaterThan(clampLook('telegraph', 0.1, 0).outline);
    expect(clampLook('active', 0, 0).rail).toBe(1);
  });
});
