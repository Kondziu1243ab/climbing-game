import { describe, expect, it } from 'vitest';
import type { SoundId } from '../../audio/types';
import { TimeController } from '../../engine/TimeController';
import { LAB_CONSTANTS as L } from '../hazards/labConstants';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import { GameplayRuntime } from '../GameplayRuntime';
import { HazardSoundTracker, HEARING_RANGE } from '../hazardSounds';
import type { LevelDef } from '../level/LevelDef';

const UP = { x: 0, y: -1 };

function level(netY: number): LevelDef {
  return {
    floorY: 60,
    topY: -4000,
    solids: [{ shape: { kind: 'rect', x: -40, y: 0, w: 530, h: 80 }, surface: 'SAFE_STICKY' }],
    zones: [],
    enemies: [],
    pulsing: [],
    shrimps: [],
    sections: [{ id: 'a', bottom: 0, top: -4000, spawn: { x: 225, y: -16 }, spawnNormal: UP }],
    checkpoints: [{ id: 'start', spawn: { x: 225, y: -16 }, spawnNormal: UP, activateY: 0 }],
    depth: [{ y: 0, meters: 3000 }, { y: -4000, meters: 2600 }],
    shrimpRespawnS: null,
    nets: [{ side: 'left', y: netY }],
    wires: [{ kind: 'hanging', anchor: { x: 300, y: netY }, length: 60 }],
  };
}

function collect(netY: number, seconds: number): SoundId[] {
  const runtime = new GameplayRuntime(level(netY), {
    time: new TimeController(),
    getPull: () => null,
    getMaxDrag: () => 160,
    maxHp: 3,
    inkRestoreMultiplier: 1,
    hazardSpeedMultiplier: 1,
  });
  runtime.respawn();
  const tracker = new HazardSoundTracker(runtime);
  const sounds: SoundId[] = [];
  for (let t = 0; t < seconds; t += C.FIXED_DT) {
    runtime.fixedUpdate(C.FIXED_DT);
    sounds.push(...tracker.update(runtime.player.body.position.y).map((s) => s.sound));
  }
  return sounds;
}

describe('hazard sound hooks', () => {
  it('a nearby net and wire announce each phase of their cycle', () => {
    const net = L.NET_TIMING;
    const sounds = collect(-200, net.rest + net.telegraph + net.active + net.recover + 0.1);
    expect(sounds).toEqual(expect.arrayContaining(['net_warning', 'net_extend', 'net_retract', 'wire_spark', 'wire_arc']));
    // Warning before the arm moves.
    expect(sounds.indexOf('net_warning')).toBeLessThan(sounds.indexOf('net_extend'));
  });

  it('hazards out of hearing range stay silent', () => {
    expect(collect(-(HEARING_RANGE + 200), 8)).toEqual([]);
  });

  it('a lift starting and glass cracking, then bursting, each sound once', () => {
    const def: LevelDef = {
      ...level(-3000),
      nets: [],
      wires: [],
      platforms: [{ id: 'lift', kind: 'lift', from: { x: 150, y: -120 }, to: { x: 150, y: -300 }, w: 100, h: 16, travel: 2 }],
      breakables: [{ shape: { kind: 'rect', x: 14, y: -200, w: 80, h: 120 } }],
    };
    const runtime = new GameplayRuntime(def, { time: new TimeController(), getPull: () => null, getMaxDrag: () => 160, maxHp: 3, inkRestoreMultiplier: 1, hazardSpeedMultiplier: 1 });
    runtime.respawn();
    const tracker = new HazardSoundTracker(runtime);
    const step = () => {
      runtime.fixedUpdate(C.FIXED_DT);
      return tracker.update(runtime.player.body.position.y).map((s) => s.sound);
    };
    expect(step()).toEqual([]);
    runtime.platforms[0].start();
    expect(step()).toEqual(['platform_start']);
    expect(step()).toEqual([]);
    const glass = runtime.breakables[0];
    glass.registerHit(1000);
    expect(step()).toEqual(['glass_crack']);
    for (let i = 0; i < 60; i++) step();
    glass.registerHit(1000);
    expect(step()).toEqual(['glass_break']);
  });
});
