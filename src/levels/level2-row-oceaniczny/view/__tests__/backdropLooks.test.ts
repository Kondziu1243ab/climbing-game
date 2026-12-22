import { describe, expect, it } from 'vitest';
import { LEVEL2_ZONES } from '../../data/level2Look';
import { ZONE_LOOKS } from '../../art/trenchPalette';
import {
  EXPLORER_PASS_S,
  ExplorerClock,
  explorerPose,
  deepLightFade,
  layoutDeepLights,
  layoutSilhouettes,
  silhouetteWorldY,
  SILHOUETTE_X,
  TRENCH_PARALLAX,
  PASSER_PASS_S,
  PasserClock,
  passerPose,
} from '../backdropLooks';

describe('silhouette layout', () => {
  const items = layoutSilhouettes();

  it('is deterministic and stays inside the level', () => {
    expect(layoutSilhouettes()).toEqual(items);
    const top = LEVEL2_ZONES[LEVEL2_ZONES.length - 1].top;
    for (const it of items) {
      expect(it.y).toBeLessThanOrEqual(LEVEL2_ZONES[0].bottom);
      expect(it.y).toBeGreaterThan(top);
      expect(it.x).toBeGreaterThanOrEqual(SILHOUETTE_X.min);
      expect(it.x).toBeLessThanOrEqual(SILHOUETTE_X.max);
    }
  });

  it('is sparse: a gloom, not a cluttered backdrop', () => {
    expect(items.length).toBeLessThan(260);
    expect(items.length).toBeGreaterThan(15);
  });

  it('keeps a layer from stacking silhouettes: on screen they are at least ~300 px apart', () => {
    for (const layer of ['far', 'mid', 'near'] as const) {
      const ys = items.filter((i) => i.layer === layer).map((i) => i.y * TRENCH_PARALLAX[layer]).sort((a, b) => a - b);
      for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1], `${layer} ${i}`).toBeGreaterThan(300);
    }
  });

  it('stands level with the camera where it is placed', () => {
    const it = items[0];
    expect(silhouetteWorldY(it, it.y)).toBeCloseTo(it.y, 6);
  });
});

describe('deep lights', () => {
  const lights = layoutDeepLights(LEVEL2_ZONES, ZONE_LOOKS);

  it('are rare: never more than five possible in a screen of route', () => {
    expect(lights.length).toBeGreaterThan(4);
    const near = (y: number) => lights.filter((l) => deepLightFade(l.y, y) > 0).length;
    for (let y = 3600; y > -13600; y -= 250) expect(near(y), `y ${y}`).toBeLessThanOrEqual(5);
  });

  it('fade out smoothly with distance along the route', () => {
    expect(deepLightFade(100, 100)).toBe(1);
    expect(deepLightFade(100, 100 + 550)).toBeGreaterThan(0);
    expect(deepLightFade(100, 100 + 550)).toBeLessThan(1);
    expect(deepLightFade(100, 100 + 1100)).toBe(0);
  });

  it('are absent from the closed dark of the wreck', () => {
    const wreck = LEVEL2_ZONES.find((z) => z.id === 'wreck')!;
    expect(lights.some((l) => l.y < wreck.bottom && l.y > wreck.top)).toBe(false);
  });
});

describe('the explorer of the depths', () => {
  it('fades in and out and never jumps at the ends of a pass', () => {
    expect(explorerPose(0, 0).strength).toBe(0);
    expect(explorerPose(EXPLORER_PASS_S, 0).strength).toBe(0);
    expect(explorerPose(EXPLORER_PASS_S / 2, 0).strength).toBe(1);
    for (let v = 0; v < 4; v++) {
      let last = explorerPose(0, v);
      for (let t = 0.1; t <= EXPLORER_PASS_S; t += 0.1) {
        const p = explorerPose(t, v);
        expect(Math.hypot(p.x - last.x, p.y - last.y), `track ${v} at ${t}`).toBeLessThan(25);
        last = p;
      }
    }
  });

  it('takes a different track every pass', () => {
    const poses = [0, 1, 2, 3].map((v) => explorerPose(EXPLORER_PASS_S / 2, v));
    expect(new Set(poses.map((p) => `${Math.round(p.x)}:${Math.round(p.y)}`)).size).toBe(4);
  });

  it('shows up once in a while, only where allowed, and waits between passes', () => {
    const clock = new ExplorerClock(1);
    for (let i = 0; i < 100; i++) clock.update(1, false);
    expect(clock.t).toBe(-1);
    let started = 0;
    let wasOn = false;
    for (let i = 0; i < 600; i++) {
      clock.update(1, true);
      const on = clock.t >= 0;
      if (on && !wasOn) started++;
      wasOn = on;
    }
    expect(started).toBeGreaterThanOrEqual(5);
    expect(started).toBeLessThanOrEqual(12);
  });
});

describe('passing animals', () => {
  it('cross the screen slowly, fade at both ends and swim the way they face', () => {
    for (let pass = 0; pass < 4; pass++) {
      const start = passerPose(0, pass);
      const end = passerPose(PASSER_PASS_S, pass);
      expect(start.strength).toBe(0);
      expect(end.strength).toBe(0);
      expect(Math.sign(end.x - start.x)).toBe(start.heading);
      for (let t = 0.1; t < PASSER_PASS_S; t += 0.1) {
        expect(Math.hypot(passerPose(t, pass).x - passerPose(t - 0.1, pass).x, passerPose(t, pass).y - passerPose(t - 0.1, pass).y)).toBeLessThan(8);
      }
    }
  });

  it('start only where allowed, with a long gap between crossings', () => {
    const clock = new PasserClock();
    for (let i = 0; i < 100; i++) clock.update(1, false);
    expect(clock.t).toBe(-1);
    let starts = 0;
    for (let i = 0; i < 3000; i++) {
      const away = clock.t < 0;
      clock.update(0.1, true);
      if (away && clock.t >= 0) starts++;
    }
    expect(starts).toBeGreaterThanOrEqual(4);
    expect(starts).toBeLessThanOrEqual(7);
  });
});
