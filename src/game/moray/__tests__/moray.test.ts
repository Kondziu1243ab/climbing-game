import { describe, expect, it } from 'vitest';
import type { RectShape, Vec2 } from '../../../physics/types';
import { CrackedRoof } from '../CrackedRoof';
import { grow, inside } from '../lanes';
import { brightestLight, type HuntedLights } from '../lightHunt';
import { MorayBurrows } from '../MorayBurrows';
import { MORAY as M, morayTuning } from '../morayConstants';
import { MorayHunter, type HunterEvent } from '../MorayHunter';

const DT = 1 / 60;
const NORMAL = morayTuning(1);
const everywhere = () => true;
const lights = (hero: Vec2, flashes: HuntedLights['flashes'] = [], heroHidden = false): HuntedLights => ({ hero, flashes, heroHidden });

describe('what the moray sees', () => {
  const hero = { x: 100, y: 0 };
  it('a fresh flash outshines the hero, a dying one does not', () => {
    expect(brightestLight(lights(hero, [{ x: 0, y: 0, age: 0.5 }]), everywhere)?.kind).toBe('flash');
    expect(brightestLight(lights(hero, [{ x: 0, y: 0, age: 2.2 }]), everywhere)?.kind).toBe('hero');
  });
  it('the newest flash wins', () => {
    expect(brightestLight(lights(hero, [{ x: 1, y: 0, age: 1 }, { x: 2, y: 0, age: 0.1 }]), everywhere)?.x).toBe(2);
  });
  it('a hide covers the hero but not their flash', () => {
    expect(brightestLight(lights(hero, [], true), everywhere)).toBeNull();
    expect(brightestLight(lights(hero, [{ x: 7, y: 0, age: 0 }], true), everywhere)?.x).toBe(7);
  });
  it('ignores lights out of reach', () => {
    expect(brightestLight(lights(hero, [{ x: 0, y: 900, age: 0 }]), (p) => p.y < 500)?.kind).toBe('hero');
  });
});

describe('MorayBurrows', () => {
  const def = { left: 60, right: 390, burrows: [{ x: 60, y: -300 }, { x: 390, y: -500 }] };
  const until = (b: MorayBurrows, phase: string, l: HuntedLights) => {
    for (let i = 0; i < 600 && b.phase !== phase; i++) b.update(DT, l);
    expect(b.phase).toBe(phase);
  };

  it('strikes from the burrow nearest to the light, at the place locked by the warning', () => {
    const b = new MorayBurrows('b', def, NORMAL);
    until(b, 'telegraph', lights({ x: 300, y: -480 }));
    expect(b.active).toBe(1);
    until(b, 'hold', lights({ x: 80, y: -300 }));
    expect(b.head.x).toBeCloseTo(300);
    expect(b.head.y).toBeCloseTo(-480);
  });
  it('hurts only during the strike', () => {
    const b = new MorayBurrows('b', def, NORMAL);
    const seen = new Set<string>();
    for (let i = 0; i < 1200; i++) {
      b.update(DT, lights({ x: 200, y: -400 }));
      seen.add(b.phase);
      expect(b.collider.enabled).toBe(b.phase === 'strike');
    }
    expect(seen.size).toBe(5);
  });
  it('waits while it sees nothing', () => {
    const b = new MorayBurrows('b', def, NORMAL);
    for (let i = 0; i < 600; i++) b.update(DT, lights({ x: 200, y: -400 }, [], true));
    expect(b.phase).toBe('prowl');
    b.update(DT, lights({ x: 200, y: -2000 }));
    expect(b.phase).toBe('prowl');
  });
  it('warns for at least the fair minimum on every difficulty', () => {
    for (const rank of [0, 1, 2]) {
      const b = new MorayBurrows('b', def, morayTuning(rank));
      const l = lights({ x: 200, y: -400 });
      until(b, 'telegraph', l);
      let t = 0;
      while (b.phase === 'telegraph') {
        b.update(DT, l);
        t += DT;
      }
      expect(t).toBeGreaterThanOrEqual(M.MIN_WARNING_S);
    }
  });
});

const WATER: RectShape = { kind: 'rect', x: 20, y: -800, w: 410, h: 800 };
const HOME = { x: 225, y: -600 };

function hunter(options: { rank?: number; zones?: RectShape[]; roof?: CrackedRoof } = {}): MorayHunter {
  const h = new MorayHunter({ id: 'a', water: WATER, home: HOME }, morayTuning(options.rank ?? 1), options.zones, options.roof ?? null);
  h.wake();
  h.onLaunch();
  return h;
}

function run(h: MorayHunter, seconds: number, look: (t: number) => HuntedLights, each: (t: number, event: HunterEvent | null) => void = () => {}): void {
  for (let t = 0; t < seconds; t += DT) each(t, h.update(DT, look(t)));
}

describe('MorayHunter', () => {
  it('sleeps until woken and waits for the first shot', () => {
    const h = new MorayHunter({ id: 'a', water: WATER, home: HOME }, NORMAL);
    run(h, 3, () => lights({ x: 100, y: -200 }));
    expect(h.state).toBe('asleep');
    h.wake();
    run(h, 3, () => lights({ x: 100, y: -200 }));
    expect(h.state).toBe('waiting');
    h.onLaunch();
    expect(h.state).toBe('circle');
  });

  it('stays in its water and out of the sun, wherever the hero goes', () => {
    const zones: RectShape[] = [
      { kind: 'rect', x: 20, y: -460, w: 90, h: 200 },
      { kind: 'rect', x: 180, y: -800, w: 90, h: 110 },
    ];
    const h = hunter({ zones });
    const room = grow(WATER, -M.HEAD_R + 0.01);
    let attacks = 0;
    run(h, 90, (t) => lights({ x: 225 + 180 * Math.sin(t * 0.7), y: -400 + 370 * Math.sin(t * 0.31) }), (_t, event) => {
      if (event === 'lunge') attacks++;
      expect(inside(room, h.head)).toBe(true);
      for (const z of zones) expect(inside(grow(z, M.SUN_MARGIN - 0.01), h.head)).toBe(false);
    });
    expect(attacks).toBeGreaterThan(12);
  });

  it('locks the target when it aims, warns long enough and rests after a miss', () => {
    for (const rank of [0, 1, 2]) {
      const h = hunter({ rank });
      let aimed = -1;
      let missed = -1;
      let line = { x: 0, y: 0 };
      run(h, 8, (t) => lights({ x: 225, y: -300 - t * 20 }), (t, event) => {
        if (event === 'aim' && aimed < 0) {
          aimed = t;
          line = { ...h.strikeAt };
        }
        if (event === 'lunge' && missed < 0) {
          expect(t - aimed).toBeGreaterThanOrEqual(M.MIN_WARNING_S - 1e-6);
          expect(h.strikeAt).toEqual(line);
        }
        if (event === 'miss' && missed < 0) {
          missed = t;
          expect(h.state).toBe('recover');
        }
        expect(h.collider.enabled).toBe(h.state === 'lunge');
      });
      expect(missed).toBeGreaterThan(0);
    }
  });

  it('never attacks what it cannot see and goes home', () => {
    const h = hunter();
    run(h, 5.5, () => lights({ x: 100, y: -200 }, [], true), (_t, event) => expect(event).toBeNull());
    expect(Math.hypot(h.head.x - HOME.x, h.head.y - HOME.y)).toBeLessThan(120);
    run(h, 10, () => lights({ x: 100, y: -200 }, [], true), (_t, event) => expect(event).toBeNull());
  });

  it('moves smoothly: never faster than a lunge', () => {
    const roof = new CrackedRoof([{ x: 26, y: -335, sun: { kind: 'rect', x: 20, y: -460, w: 90, h: 200 } }]);
    const h = hunter({ roof });
    let last = { ...h.head };
    run(h, 40, () => lights({ x: 65, y: -276 }), () => {
      expect(Math.hypot(h.head.x - last.x, h.head.y - last.y)).toBeLessThanOrEqual(M.LUNGE_SPEED * DT + 1e-6);
      last = { ...h.head };
    });
    expect(roof.allBroken).toBe(true);
  });

  it('leaves for good', () => {
    const h = hunter();
    h.leave();
    run(h, 4, () => lights({ x: 100, y: -200 }));
    expect(h.state).toBe('gone');
    h.reset();
    expect(h.state).toBe('asleep');
  });
});

describe('CrackedRoof', () => {
  const crack = { x: 26, y: -335, sun: { kind: 'rect' as const, x: 20, y: -460, w: 90, h: 200 } };
  it('draws the lunge into the crack beside the light, and only there', () => {
    for (const [away, breaks] of [[60, true], [160, false]] as const) {
      const roof = new CrackedRoof([crack]);
      const h = hunter({ roof });
      let hit = false;
      run(h, 6, () => lights({ x: 400, y: -700 }, [{ x: 40, y: crack.y + away, age: 0.2 }]), (_t, event) => {
        if (event === 'crack') {
          hit = true;
          expect(h.state).toBe('stunned');
          expect(h.collider.enabled).toBe(false);
        }
      });
      expect(hit).toBe(breaks);
      expect(roof.allBroken).toBe(breaks);
    }
  });
  it('resets whole', () => {
    const roof = new CrackedRoof([crack]);
    roof.cracks[0].broken = true;
    expect(roof.suns()).toHaveLength(1);
    expect(roof.near({ x: 40, y: -335 })).toBeNull();
    roof.reset();
    expect(roof.suns()).toHaveLength(0);
    expect(roof.near({ x: 40, y: -335 })).not.toBeNull();
  });
});
