import { describe, expect, it } from 'vitest';
import { BULKHEAD_APPROACH, BULKHEAD_SPACING, bulkheadDoors, doorClosure } from '../chaseLook';

describe('bulkhead chase look', () => {
  it('a door is open far above the line, closing as the line comes, shut once the line passed it', () => {
    expect(doorClosure(-1000, 0)).toBe(0);
    expect(doorClosure(-BULKHEAD_APPROACH, 0)).toBe(0);
    const half = doorClosure(-BULKHEAD_APPROACH / 2, 0);
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(0.5); // slow start, slam at the end
    expect(doorClosure(0, 0)).toBe(1);
    expect(doorClosure(200, 0)).toBe(1);
  });

  it('lists the moving and shut doors in a band, on the door grid', () => {
    const line = -1000;
    const doors = bulkheadDoors(line, -1400, -400);
    expect(doors.length).toBeGreaterThan(0);
    for (const d of doors) {
      expect(Math.abs(d.y % BULKHEAD_SPACING)).toBe(0);
      expect(d.y).toBeGreaterThanOrEqual(line - BULKHEAD_APPROACH);
      expect(d.closure).toBeGreaterThan(0);
    }
    expect(doors.at(-1)!.closure).toBe(1);
    expect(bulkheadDoors(Number.POSITIVE_INFINITY, -100, 100)).toEqual([]);
  });
});
