import gsap from 'gsap';
import { describe, expect, it } from 'vitest';
import { AnimClock } from '../../../../../anim/AnimClock';
import type { ScientistReaction } from '../../../../../game/script/LevelScript';
import { copyPose, POSE_KEYS, restPose, type RigPose } from '../rigPose';
import { buildReaction, endReaction, type SceneSpots } from '../scientistScenes';

const REACTIONS: ScientistReaction[] = ['idle', 'notice', 'tapGlass', 'pressPanel', 'backAway', 'runLevers', 'cutPower', 'pressButton', 'slamConsole', 'restrain'];

const WINDOW = { x: 100, w: 200 };

function spots(): SceneSpots {
  return {
    rest: restPose(160, { look: 0.6, nod: 0.25, hold: 1 }),
    propX: 270,
    glassX: 190,
    partnerX: 220,
  };
}

/** Plays a reaction to its end on a world clock and returns the pose. */
function played(reaction: ScientistReaction, hooks = {}): RigPose {
  const at = spots();
  const pose = copyPose(restPose(0), at.rest);
  const clock = new AnimClock();
  buildReaction(clock.sequence(), reaction, pose, at, hooks);
  for (let i = 0; i < 400; i++) clock.advance(1 / 60);
  clock.destroy();
  return pose;
}

describe('scientist scenes', () => {
  it('jumping to the end gives the same pose as playing the reaction (restarts)', () => {
    for (const reaction of REACTIONS) {
      const at = spots();
      const jumped = copyPose(restPose(0), at.rest);
      endReaction(reaction, jumped, at);
      const live = played(reaction);
      for (const key of POSE_KEYS) {
        expect(jumped[key], `${reaction}.${key}`).toBeCloseTo(live[key], 5);
      }
    }
  });

  it('every reaction ends in a held pose inside the window, standing on the floor', () => {
    for (const reaction of REACTIONS) {
      const pose = played(reaction);
      expect(pose.x, reaction).toBeGreaterThan(WINDOW.x);
      expect(pose.x, reaction).toBeLessThan(WINDOW.x + WINDOW.w);
      expect(pose.bob, reaction).toBeCloseTo(0, 5);
      expect(pose.depth, reaction).toBeGreaterThanOrEqual(-0.4);
      expect(pose.depth, reaction).toBeLessThanOrEqual(1);
    }
  });

  it('night watch: looks at the glass, puts the mug down, stands at the pane with a hand on it', () => {
    const pose = played('notice');
    expect(pose.look).toBe(0);
    expect(pose.hold).toBe(0);
    expect(pose.depth).toBe(1);
    expect(pose.x).toBe(190);
    expect(pose.armR).toBeGreaterThan(0.8);
    expect(pose.fog).toBeGreaterThan(0);
  });

  it('the tapper taps three times; the clicker presses the panel once', () => {
    let taps = 0;
    played('tapGlass', { tap: () => taps++ });
    expect(taps).toBe(3);
    let presses = 0;
    const pose = played('pressPanel', { press: () => presses++ });
    expect(presses).toBe(1);
    expect(pose.x).toBe(270 - 16);
  });

  it('the young researcher backs away with wide eyes and drops the notes', () => {
    const pose = played('backAway');
    expect(pose.depth).toBeLessThan(0);
    expect(pose.eyes).toBe(1);
    expect(pose.hold).toBe(0);
    expect(pose.foreR).toBeLessThan(0);
  });

  it('jumping to the end runs no side effects', () => {
    let calls = 0;
    const at = spots();
    const pose = copyPose(restPose(0), at.rest);
    const tl = buildReaction(gsap.timeline({ paused: true }), 'tapGlass', pose, at, { tap: () => calls++ });
    tl.progress(1, true);
    expect(calls).toBe(0);
  });
});
