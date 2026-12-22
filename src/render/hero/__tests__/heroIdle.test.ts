import { describe, expect, it } from 'vitest';
import { idleLook, nearestThreat, THREAT_RANGE, type ThreatSource } from '../heroIdle';

const source = (over: object): ThreatSource =>
  ({ player: { body: { position: { x: 0, y: 0 } } }, enemies: [], pulsing: [], nets: [], wires: [], chase: null, trench: null, ...over }) as unknown as ThreatSource;

describe('idleLook', () => {
  it('waits, then looks around, then yawns once in a while', () => {
    expect(idleLook(1)).toEqual({ glance: null, yawn: 0 });
    expect(idleLook(3).glance).not.toBeNull();
    expect(idleLook(10.1).yawn).toBeGreaterThan(0.9);
    expect(idleLook(14).yawn).toBe(0);
    expect(idleLook(26.1).yawn).toBeGreaterThan(0.9);
  });
});

describe('nearestThreat', () => {
  const enemy = (x: number) => ({ position: { x, y: 0 } });
  const circle = (x: number) => ({ shape: { kind: 'circle', x, y: 0, r: 5 } });

  it('picks the nearest danger in range', () => {
    expect(nearestThreat(source({}))).toBeNull();
    expect(nearestThreat(source({ enemies: [enemy(THREAT_RANGE + 1)] }))).toBeNull();
    expect(nearestThreat(source({ enemies: [enemy(150), enemy(-80)] }))).toEqual({ x: -80, y: 0 });
  });

  it('ignores what is off and looks back at a running bulkhead', () => {
    expect(nearestThreat(source({ pulsing: [{ phase: 'off', collider: circle(20) }] }))).toBeNull();
    expect(nearestThreat(source({ pulsing: [{ phase: 'warning', collider: circle(20) }] }))).toEqual({ x: 20, y: 0 });
    expect(nearestThreat(source({ chase: { running: true, lineY: 120 } }))).toEqual({ x: 0, y: 120 });
    expect(nearestThreat(source({ chase: { running: false, lineY: 120 } }))).toBeNull();
  });
});
