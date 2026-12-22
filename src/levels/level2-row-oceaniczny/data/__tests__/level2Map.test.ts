import { describe, expect, it } from 'vitest';
import { FallingMast } from '../../../../game/wreck/FallingMast';
import { depthAtY } from '../../../../game/level/depthMapping';
import { validateLevel } from '../../../../game/level/levelValidation';
import { ABYSS_START, BAY, BRIDGE_WINDOWS, CHIMNEY, RIVER, MAIN_DECK, MAST_BASE, MAST_FALL_Y, HULL_CRACK_Y, CREW_FLOOR } from '../level2Map';
import { LEVEL2 as MAP } from '../level2Script';

describe('level 2 map: the Abyss and the Wreck (plans 09–10)', () => {
  it('passes the structural level checks', () => {
    expect(validateLevel(MAP)).toEqual([]);
  });

  it('has the Abyss (2000 → 1500 m) and the Wreck (→ 1350 m)', () => {
    expect(MAP.sections.map((s) => s.id)).toEqual(['abyss', 'wreck']);
    expect(depthAtY(MAP.depth, ABYSS_START)).toBe(2000);
    expect(MAP.sections[0].bottom).toBe(ABYSS_START);
    expect(depthAtY(MAP.depth, MAP.sections[0].top)).toBeCloseTo(1500);
    expect(depthAtY(MAP.depth, MAP.sections[1].top)).toBeCloseTo(1350);
  });

  it('has 11 checkpoints in climbing order, the last one on the main deck', () => {
    expect(MAP.checkpoints.map((c) => c.id)).toEqual([
      'start',
      'cp-shoal',
      'cp-chimney',
      'cp-river',
      'cp-wreck',
      'cp-junction',
      'cp-crew',
      'cp-stairs',
      'cp-bridge',
      'cp-side',
      'cp-deck',
    ]);
    const ys = MAP.checkpoints.map((c) => c.spawn.y);
    expect([...ys].sort((a, b) => b - a)).toEqual(ys);
    expect(ys[ys.length - 1]).toBeLessThan(MAIN_DECK);
  });

  it('is really dark: no darkness stop under 0.93', () => {
    for (const stop of MAP.darkness ?? []) expect(stop.opacity).toBeGreaterThanOrEqual(0.93);
  });

  it('has the Abyss living platforms', () => {
    expect(MAP.giantJellies?.length).toBeGreaterThanOrEqual(5);
    expect(MAP.crates?.length).toBeGreaterThanOrEqual(3);
    expect(MAP.siphonophores?.length).toBe(1);
    expect(MAP.schools?.length).toBeGreaterThanOrEqual(1);
    expect(MAP.shoals?.length).toBeGreaterThanOrEqual(3);
  });

  it('the chimney has no abyss band (a fall drops you to its floor); the river has a sideways one', () => {
    const bands = MAP.abyss ?? [];
    const down = bands.filter((b) => !b.side);
    for (let y = CHIMNEY.top; y <= CHIMNEY.floor; y += 50) expect(down.some((b) => y >= b.top && y <= b.bottom), `y ${y}`).toBe(false);
    const river = bands.find((b) => b.side);
    expect(river?.top).toBe(RIVER.top);
    expect(river?.deep).toBeLessThan(RIVER.floorX);
    // Twice sideways and back: the river, then the lying wreck.
    const steps = (MAP.script ?? []).flatMap((t) => t.steps);
    expect(steps.filter((s) => s.type === 'gravity').map((s) => (s as { side: boolean }).side)).toEqual([true, false, true, false]);
    // The view turns before gravity does, and turns back after it.
    const order = (MAP.script ?? []).flatMap((t) => t.steps).filter((s) => s.type === 'gravity' || s.type === 'turnView').map((s) => s.type + ':' + JSON.stringify(s.type === 'gravity' ? s.side : (s as { on: boolean }).on));
    expect(order).toEqual(['turnView:true', 'turnView:true', 'gravity:true', 'gravity:false', 'turnView:false', 'turnView:true', 'gravity:true', 'gravity:false', 'turnView:false']);
  });

  it('every valve opens an existing closed door', () => {
    const doors = new Map((MAP.doors ?? []).map((d) => [d.id, d]));
    for (const v of MAP.valves ?? []) {
      const door = doors.get(v.door);
      expect(door, v.door).toBeDefined();
      expect(door?.open ?? false).toBe(false);
      expect(v.y).toBeGreaterThan(door!.shape.kind === 'rect' ? door!.shape.y : -Infinity);
    }
    // The bay wheel opens the bulkhead door of route 1.
    expect(MAP.valves?.find((v) => v.id === 'bay')?.door).toBe('door-bulkhead');
  });

  it('has abyss bands for the Abyss and the lower hold', () => {
    expect(MAP.abyss?.length).toBe(5);
    const bay = MAP.abyss![4];
    expect(bay.bottom).toBe(BAY.bottom);
    expect(bay.top).toBeLessThan(BAY.top);
  });

  it('has the captain\'s log as a secret', () => {
    expect(MAP.secrets?.map((s) => s.id)).toEqual(['compass', 'captain-log', 'ship-bell']);
  });

  it('the finale: the hull crack past the door, windows under the deck, the mast, the probe, the escape', () => {
    expect(HULL_CRACK_Y).toBeLessThan(CREW_FLOOR);
    expect(MAP.breakables?.some((g) => g.id === 'bridge-windows')).toBe(true);
    expect(BRIDGE_WINDOWS.y).toBeGreaterThan(MAIN_DECK - 1);
    expect(MAP.mast?.base).toEqual(MAST_BASE);
    expect(MAST_FALL_Y).toBeLessThan(MAIN_DECK);
    // Only the mast: no canyon walls beside it (open water), the probe hovers above the leaned tip.
    const nearMast = (MAP.solids ?? []).filter((so) => so.shape.kind === 'rect' && so.shape.y < MAIN_DECK - 100 && so.shape.y > MAIN_DECK - 1500);
    expect(nearMast).toEqual([]);
    const mast = new FallingMast(MAP.mast!);
    mast.start();
    for (let t = 0; t < 10 && mast.state !== 'holding'; t += 0.05) mast.update(0.05);
    expect(mast.state).toBe('holding');
    expect(MAP.rescue!.hover.y).toBeLessThan(mast.tip.y - 60);
    expect(MAP.rescue!.start.x).toBeGreaterThan(MAP.rescue!.hover.x);
    expect(MAP.mast!.fallDeg).toBeLessThan(MAP.mast!.leanDeg);
    // Hard has one shrimp beside the mast, Normal and Easy two.
    const beside = (MAP.shrimps ?? []).filter((sh) => sh.y > MAIN_DECK - 1000 && sh.y < MAIN_DECK);
    expect(beside.length).toBe(2);
    expect(beside.filter((sh) => (sh.maxDifficulty ?? 2) >= 2)).toHaveLength(1);
    const ids = (MAP.script ?? []).map((s) => s.id);
    expect(ids).toEqual(expect.arrayContaining(['intro', 'hull-crack', 'mast-fall', 'escape']));
    // No countdown timer any more: the quakes replace it.
    const steps = (MAP.script ?? []).flatMap((s) => s.steps);
    expect(steps.some((s) => s.type === 'timer')).toBe(false);
  });
});
