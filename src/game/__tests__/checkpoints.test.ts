import { describe, expect, it } from 'vitest';
import { CheckpointTracker } from '../checkpoints';
import type { CheckpointDef } from '../LevelDef';

const UP = { x: 0, y: -1 };
const CPS: CheckpointDef[] = [
  { id: 'start', spawn: { x: 100, y: -16 }, spawnNormal: UP, activateY: 0 },
  { id: 'cp1', spawn: { x: 200, y: -1016 }, spawnNormal: UP, activateY: -1000 },
  { id: 'cp2', spawn: { x: 300, y: -2016 }, spawnNormal: UP, activateY: -2000 },
];

describe('CheckpointTracker', () => {
  it('starts at the first checkpoint', () => {
    const tracker = new CheckpointTracker(CPS);
    expect(tracker.index).toBe(0);
    expect(tracker.current.spawn).toEqual(CPS[0].spawn);
  });

  it('activates only while attached, at or above activateY', () => {
    const tracker = new CheckpointTracker(CPS);
    expect(tracker.update(-1200, false)).toBeNull();
    expect(tracker.update(-900, true)).toBeNull();
    expect(tracker.update(-1200, true)).toBe(1);
    expect(tracker.update(-1300, true)).toBeNull();
    expect(tracker.current.spawn).toEqual(CPS[1].spawn);
  });

  it('never moves back down and may skip checkpoints', () => {
    const tracker = new CheckpointTracker(CPS);
    expect(tracker.update(-2100, true)).toBe(2);
    expect(tracker.update(-500, true)).toBeNull();
    expect(tracker.index).toBe(2);
  });

  it('a custom debug point holds until a checkpoint above it activates', () => {
    const tracker = new CheckpointTracker(CPS);
    tracker.setCustom({ spawn: { x: 50, y: -1500 }, spawnNormal: UP });
    expect(tracker.index).toBe(1);
    expect(tracker.update(-1500, true)).toBeNull();
    expect(tracker.current.spawn).toEqual({ x: 50, y: -1500 });
    expect(tracker.update(-2050, true)).toBe(2);
    expect(tracker.current.spawn).toEqual(CPS[2].spawn);
  });

  it('activate() and reset() jump to a chosen checkpoint', () => {
    const tracker = new CheckpointTracker(CPS);
    tracker.activate(2);
    expect(tracker.index).toBe(2);
    tracker.activate(1);
    expect(tracker.index).toBe(1);
    tracker.reset();
    expect(tracker.index).toBe(0);
  });

  it('rejects a level without checkpoints', () => {
    expect(() => new CheckpointTracker([])).toThrow();
  });
});
