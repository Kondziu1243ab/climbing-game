import { describe, expect, it } from 'vitest';
import type { RectShape, Vec2 } from '../../../physics/types';
import { CrackedRoof } from '../CrackedRoof';
import { GlowUp } from '../GlowUp';
import { grow, inside } from '../lanes';
import { brightestLight, type HuntedLights } from '../lightHunt';
import { MorayBurrows } from '../MorayBurrows';
import { MorayChase, type MorayChaseDef } from '../MorayChase';
import { MORAY as M, morayTuning } from '../morayConstants';
import { MorayHunter, type HunterEvent } from '../MorayHunter';
import { Roar } from '../Roar';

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
    run(h, 40, () => lights({ x: 65, y: -276 }, [{ x: 65, y: -276, age: 0.3 }]), () => {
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

describe('GlowUp', () => {
  const HUNT = { hunted: true, hidden: false, safe: false };
  const timeToFull = (g: GlowUp, at: (t: number) => Vec2, around = HUNT) => {
    for (let t = 0; t < 30; t += DT) {
      g.update(DT, at(t), t % 1 < 0.6, around);
      if (g.full) return t;
    }
    return null;
  };
  it('grows while the hero stays, also when they hop on the spot', () => {
    expect(timeToFull(new GlowUp(NORMAL), () => ({ x: 0, y: 0 }))).toBeCloseTo(NORMAL.glowS, 0);
    expect(timeToFull(new GlowUp(NORMAL), (t) => ({ x: 0, y: -70 * Math.abs(Math.sin(t * 3)) }))).toBeCloseTo(NORMAL.glowS, 0);
  });
  it('never fills for a hero who keeps moving on', () => {
    expect(timeToFull(new GlowUp(NORMAL), (t) => ({ x: 0, y: -160 * Math.floor(t / 1.4) }))).toBeNull();
  });
  it('is slower in a hide and stands still in the sun and away from the moray', () => {
    expect(timeToFull(new GlowUp(NORMAL), () => ({ x: 0, y: 0 }), { ...HUNT, hidden: true })).toBeCloseTo(NORMAL.glowS * 3, 0);
    expect(timeToFull(new GlowUp(NORMAL), () => ({ x: 0, y: 0 }), { ...HUNT, safe: true })).toBeNull();
    expect(timeToFull(new GlowUp(NORMAL), () => ({ x: 0, y: 0 }), { ...HUNT, hunted: false })).toBeNull();
  });
});

describe('MorayChase', () => {
  const def: MorayChaseDef = { id: 'c', left: 40, right: 410, top: -1900, burrows: [0, 1, 2, 3, 4, 5].map((i) => ({ x: i % 2 ? 410 : 40, y: -150 - i * 300 })) };
  /** Bites of the hero climbing `step` px every `every` seconds (the flash stays where they shot from). */
  const climb = (step: number, every: number, seconds: number, rank = 1) => {
    const c = new MorayChase(def, morayTuning(rank));
    c.wake();
    let flash = { x: 0, y: 0, age: 9 };
    let bites = 0;
    let jump = -1;
    for (let t = 0; t < seconds; t += DT) {
      const n = Math.floor(t / every);
      const hero = { x: n % 2 ? 320 : 130, y: -n * step };
      if (n !== jump) {
        flash = { x: (n - 1) % 2 ? 320 : 130, y: hero.y + step, age: 0 };
        c.onLaunch(hero.y);
        jump = n;
      }
      flash.age += DT;
      const before = c.brain.collider.enabled;
      c.update(DT, lights(hero, [flash]));
      if (c.brain.collider.enabled && !before && Math.hypot(c.brain.target.x - hero.x, c.brain.target.y - hero.y) < 30) bites++;
      expect(c.trail).toBeGreaterThanOrEqual(hero.y + M.CHASE_NEAR - 1e-6);
    }
    return bites;
  };
  it('lets a steady climber go and bites one who dawdles', () => {
    expect(climb(190, 1.4, 12)).toBe(0);
    expect(climb(190, 4.5, 20)).toBeGreaterThan(0);
  });
  it('only strikes from burrows it has reached', () => {
    const c = new MorayChase(def, NORMAL);
    c.wake();
    c.onLaunch(-900);
    for (let t = 0; t < 12; t += DT) {
      c.update(DT, lights({ x: 200, y: -900 }));
      if (c.brain.phase === 'telegraph') expect(def.burrows[c.brain.active].y).toBeGreaterThanOrEqual(c.trail - M.CHASE_AT_BURROW - 1);
    }
  });
});

describe('the final fight', () => {
  const sun = (x: number, y: number) => ({ kind: 'rect' as const, x, y, w: 90, h: 100 });
  const cracks = [
    { x: 26, y: -300, sun: sun(20, -460) },
    { x: 424, y: -600, sun: sun(340, -760) },
    { x: 225, y: -794, sun: sun(180, -800) },
  ];
  const fight = (broken: number, rank = 1) => {
    const roof = new CrackedRoof(cracks);
    for (let i = 0; i < broken; i++) roof.cracks[i].broken = true;
    return { roof, h: hunter({ roof, rank }) };
  };
  it('a hero sitting by the crack never draws the moray into it; a flash does, in turn only', () => {
    const { h, roof } = fight(0);
    run(h, 30, () => lights({ x: 60, y: -260 }));
    expect(roof.brokenCount).toBe(0);
    run(h, 8, () => lights({ x: 380, y: -100 }, [{ x: 400, y: -600, age: 0.2 }]));
    expect(roof.brokenCount).toBe(0);
    run(h, 8, () => lights({ x: 380, y: -100 }, [{ x: 60, y: -300, age: 0.2 }]), (_t, e) => e === 'crack' && expect(roof.cracks[0].broken).toBe(true));
    expect(roof.cracks[0].broken).toBe(true);
  });
  it('attacks twice in a row from the second phase (Easy: only in the last), then roars', () => {
    for (const [rank, broken, strikes, roars] of [[1, 0, 1, false], [1, 1, 2, true], [0, 1, 1, true], [0, 2, 2, true]] as const) {
      const { h } = fight(broken, rank);
      const events: string[] = [];
      run(h, 25, (t) => lights({ x: 225 + 60 * Math.sin(t), y: -200 }), (_t, e) => e && events.push(e));
      const between: number[] = [];
      let row = 0;
      for (const e of events) {
        if (e === 'lunge') row++;
        if (e === 'miss' || e === 'roarWarn') {
          between.push(row);
          row = 0;
        }
      }
      expect(Math.max(...between)).toBe(strikes);
      expect(events.includes('roar')).toBe(roars);
    }
  });
  it('never attacks while the ring of its roar spreads', () => {
    const { h } = fight(2);
    let rings = 0;
    run(h, 40, (t) => lights({ x: 225 + 60 * Math.sin(t), y: -200 }), () => {
      if (!h.ring) return;
      rings++;
      expect(['aim', 'lunge']).not.toContain(h.state);
    });
    expect(rings).toBeGreaterThan(50);
  });
  it('waits for the first shot after the second crack', () => {
    const { h } = fight(1);
    run(h, 10, () => lights({ x: 60, y: -100 }, [{ x: 380, y: -600, age: 0.2 }]));
    expect(h.state).toBe('waiting');
  });
});

describe('Roar', () => {
  it('pushes away from the moray, only where the ring is', () => {
    const r = new Roar({ x: 0, y: 0 });
    let pushed = 0;
    for (let i = 0; i < 90; i++) {
      r.update(DT);
      const v = r.shove({ x: 200, y: 0 });
      if (!v) continue;
      pushed++;
      expect(v.x).toBeCloseTo(M.ROAR_PUSH);
      expect(Math.abs(r.radius - 200)).toBeLessThanOrEqual(M.ROAR_WIDTH / 2);
    }
    expect(pushed).toBeGreaterThan(2);
  });
});
