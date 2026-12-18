import { describe, expect, it } from 'vitest';
import { LevelScript, type ScriptAction, type ScriptTrigger } from '../LevelScript';
import { StationState } from '../StationState';

function record(triggers: ScriptTrigger[]) {
  const log: { action: ScriptAction; instant: boolean }[] = [];
  const script = new LevelScript(triggers, (action, instant) => log.push({ action, instant }));
  return { script, log, types: () => log.map((e) => e.action.type) };
}

const at = (y: number) => ({ x: 100, y });

describe('LevelScript', () => {
  it('holds the start trigger while the start menu is up (O8), and a reset clears the hold', () => {
    const { script, types } = record([{ id: 'intro', when: { kind: 'start' }, steps: [{ type: 'hint' }] }]);
    script.resetTo(0, true);
    script.introHeld = true;
    for (let i = 0; i < 30; i++) script.update(0.1, at(0));
    expect(types()).toEqual([]);
    script.introHeld = false;
    script.update(0.1, at(0));
    expect(types()).toEqual(['hint']);
    script.introHeld = true;
    script.resetTo(0, true);
    expect(script.introHeld).toBe(false);
  });

  it('fires a height trigger once, when the player reaches it', () => {
    const { script, log } = record([{ id: 'a', when: { kind: 'above', y: -100 }, steps: [{ type: 'station', state: 'ANOMALY' }] }]);
    script.resetTo(0, false);
    script.update(0.016, at(-50));
    expect(log).toHaveLength(0);
    script.update(0.016, at(-120));
    script.update(0.016, at(-200));
    expect(log).toEqual([{ action: { type: 'station', state: 'ANOMALY' }, instant: false }]);
  });

  it('runs timed steps in order and reports when a cutscene is in progress', () => {
    const { script, types } = record([
      {
        id: 'cut',
        when: { kind: 'above', y: 0 },
        steps: [
          { type: 'controls', locked: false, at: 1 },
          { type: 'controls', locked: true },
          { type: 'shake', amount: 3, at: 0.5 },
        ],
      },
    ]);
    script.resetTo(10, false);
    script.update(0.1, at(0));
    expect(types()).toEqual(['controls']);
    expect(script.busy).toBe(true);
    for (let i = 0; i < 10; i++) script.update(0.1, at(0));
    expect(types()).toEqual(['controls', 'shake', 'controls']);
    expect(script.busy).toBe(false);
  });

  it('fires "after" and "enter" triggers', () => {
    const { script, types } = record([
      { id: 'a', when: { kind: 'enter', rect: { kind: 'rect', x: 0, y: -50, w: 200, h: 50 } }, steps: [{ type: 'flicker' }] },
      { id: 'b', when: { kind: 'after', trigger: 'a', delay: 0.5 }, steps: [{ type: 'blackout', on: true }] },
    ]);
    script.resetTo(100, false);
    script.update(0.1, at(-20));
    expect(types()).toEqual(['flicker']);
    for (let i = 0; i < 4; i++) script.update(0.1, at(-20));
    expect(types()).toEqual(['flicker']);
    script.update(0.11, at(-20));
    expect(types()).toEqual(['flicker', 'blackout']);
  });

  it('plays the intro only on a fresh start', () => {
    const intro: ScriptTrigger = { id: 'intro', when: { kind: 'start' }, steps: [{ type: 'door', id: 'lid', open: true, at: 0.5 }, { type: 'hint' }] };
    const fresh = record([intro]);
    fresh.script.resetTo(0, true);
    expect(fresh.log).toHaveLength(0);
    for (let i = 0; i < 40; i++) fresh.script.update(0.016, at(0));
    expect(fresh.types()).toEqual(['hint', 'door']);

    // A restart applies the lasting result (lid open) instantly and skips the hint.
    const restart = record([intro]);
    restart.script.resetTo(0, false);
    expect(restart.log).toEqual([{ action: { type: 'door', id: 'lid', open: true }, instant: true }]);
  });

  it('replays the lasting actions of triggers below a restart point, in order', () => {
    const { script, log } = record([
      { id: 'low', when: { kind: 'above', y: -100 }, steps: [{ type: 'station', state: 'WARNING' }, { type: 'shake', amount: 4 }] },
      { id: 'on', when: { kind: 'above', y: -200 }, steps: [{ type: 'blackout', on: true }] },
      { id: 'off', when: { kind: 'above', y: -300 }, steps: [{ type: 'blackout', on: false }, { type: 'station', state: 'ALARM' }] },
      { id: 'later', when: { kind: 'after', trigger: 'off', delay: 2 }, steps: [{ type: 'armChase', at: 1 }] },
      { id: 'high', when: { kind: 'above', y: -900 }, steps: [{ type: 'station', state: 'LOCKDOWN' }] },
      { id: 'end', when: { kind: 'signal', name: 'finish' }, steps: [{ type: 'complete' }] },
    ]);
    script.resetTo(-350, false);
    expect(log.every((e) => e.instant)).toBe(true);
    expect(log.map((e) => e.action)).toEqual([
      { type: 'station', state: 'WARNING' },
      { type: 'blackout', on: true },
      { type: 'blackout', on: false },
      { type: 'station', state: 'ALARM' },
      { type: 'armChase' },
    ]);
    expect(script.hasFired('high')).toBe(false);
    expect(script.hasFired('end')).toBe(false);

    // Signals fire their trigger on the next update.
    script.signal('finish');
    script.update(0.016, at(-350));
    expect(log[log.length - 1]).toEqual({ action: { type: 'complete' }, instant: false });
  });

  it('a reset drops steps that were still waiting', () => {
    const { script, types } = record([{ id: 'a', when: { kind: 'above', y: 0 }, steps: [{ type: 'fade', duration: 1, at: 1 }] }]);
    script.resetTo(10, false);
    script.update(0.1, at(0));
    script.resetTo(10, false);
    for (let i = 0; i < 20; i++) script.update(0.1, at(10));
    expect(types()).toEqual([]);
  });

  it('rejects duplicate ids and "after" triggers listed before their parent', () => {
    expect(() => record([{ id: 'a', when: { kind: 'start' }, steps: [] }, { id: 'a', when: { kind: 'start' }, steps: [] }])).toThrow();
    expect(() => record([{ id: 'b', when: { kind: 'after', trigger: 'a', delay: 1 }, steps: [] }])).toThrow();
  });
});

describe('StationState', () => {
  it('uses the state panel text unless overridden', () => {
    const station = new StationState();
    expect(station.panel).toBe('NOMINAL');
    station.set('WARNING', 'PRESSURE SURGE');
    expect(station.panel).toBe('PRESSURE SURGE');
    station.set('LOCKDOWN');
    expect(station.panel).toBe('LOCKDOWN');
    expect(station.look.alarm).toBe(true);
    station.reset();
    expect(station.state).toBe('NOMINAL');
  });
});
