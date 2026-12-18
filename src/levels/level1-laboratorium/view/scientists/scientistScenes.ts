import gsap from 'gsap';
import type { ScientistReaction } from '../../../../game/script/LevelScript';
import { poseValues, type RigPose } from './rigPose';

/** Where a reaction happens: the scientist's rest pose and the spots in the room. */
export interface SceneSpots {
  /** The pose the scientist starts the level in. */
  rest: RigPose;
  /** X to stand at for the room's machinery (console, panel, levers, button). */
  propX: number;
  /** X to stand at against the glass. */
  glassX: number;
  /** Current x of the other person in the room (the chief, for `restrain`). */
  partnerX?: number;
}

/** Side effects that happen at a moment of a reaction (not replayed by `instant`). */
export interface SceneHooks {
  /** A finger hits the glass. */
  tap?: () => void;
  /** The machinery reacts to a press (panel, lever, button, console). */
  press?: () => void;
  /** The machinery flashes (console screen). */
  flash?: () => void;
  /** A valve gives way under a tug (the technician's levers puff steam). */
  steam?: () => void;
}

/** Steps while walking: the figure dips `count` times over `duration`. */
function steps(tl: gsap.core.Timeline, pose: RigPose, at: number | string, duration: number, count: number, height = 2): void {
  tl.to(pose, { bob: -height, duration: duration / (count * 2), yoyo: true, repeat: count * 2 - 1, ease: 'sine.inOut' }, at);
}

/**
 * Adds a scientist's reaction to `tl` (plan 03, §3.5): a choreography of the rig pose with
 * labels and position parameters. Every reaction ends in a held pose, so a restart can jump
 * there with `progress(1)` (see `endReaction`).
 */
export function buildReaction(tl: gsap.core.Timeline, reaction: ScientistReaction, pose: RigPose, at: SceneSpots, hooks: SceneHooks = {}): gsap.core.Timeline {
  const rest = at.rest;
  switch (reaction) {
    case 'idle':
      tl.to(pose, { ...poseValues(rest), duration: 0.3, ease: 'power2.out' });
      break;

    case 'notice':
      // Night watch: the head snaps to the glass, the mug goes down, three steps, a hand on the pane, breath mist.
      tl.addLabel('turn', 0)
        .to(pose, { look: 0, nod: -0.06, eyes: 1, duration: 0.12, ease: 'power3.out' }, 'turn')
        .to(pose, { eyes: 0.4, duration: 0.6 }, 'turn+=0.5')
        .addLabel('putDown', 0.25)
        .to(pose, { armR: 0.55, foreR: 0.9, duration: 0.22, ease: 'power2.out' }, 'putDown')
        .set(pose, { hold: 0 }, 'putDown+=0.24')
        .to(pose, { armR: 0.15, foreR: 0.15, duration: 0.2 }, 'putDown+=0.3')
        .addLabel('walk', 0.75)
        .to(pose, { x: at.glassX, depth: 1, duration: 0.9, ease: 'power1.inOut' }, 'walk')
        .addLabel('touch', 1.65)
        .to(pose, { armR: 1.0, foreR: 1.9, duration: 0.3, ease: 'power2.out' }, 'touch')
        .to(pose, { fog: 0.6, duration: 0.35 }, 'touch+=0.2')
        .to(pose, { fog: 0.25, duration: 1.2, ease: 'sine.out' }, '>');
      steps(tl, pose, 'walk', 0.9, 3);
      break;

    case 'tapGlass':
      // Already close: a step to the pane, a raised hand and three taps (rings on the glass).
      tl.addLabel('approach', 0)
        .to(pose, { depth: 1, look: 0, duration: 0.25, ease: 'power2.out' }, 'approach')
        .to(pose, { armR: 1.1, foreR: 2.0, duration: 0.18, ease: 'power2.out' }, 'approach+=0.12');
      for (let i = 0; i < 3; i++) {
        const t = 0.35 + i * 0.16;
        tl.to(pose, { foreR: 2.35, duration: 0.06, ease: 'power2.in' }, t)
          .call(() => hooks.tap?.(), undefined, t + 0.06)
          .to(pose, { foreR: 2.0, duration: 0.08, ease: 'power2.out' }, t + 0.06);
      }
      tl.to(pose, { armR: 0.6, foreR: 1.2, duration: 0.4, ease: 'sine.inOut' }, 1.0);
      break;

    case 'pressPanel':
      // A turn to the wall panel, a step, rapid clicks (the panel goes red, light runs to the nets), then a stare.
      tl.addLabel('turn', 0)
        .to(pose, { look: 1, duration: 0.15, ease: 'power2.out' }, 'turn')
        .to(pose, { x: at.propX - 16, depth: 0.2, duration: 0.35, ease: 'power2.inOut' }, 'turn+=0.1')
        .to(pose, { armR: 1.35, foreR: 0.5, duration: 0.15, ease: 'power2.out' }, 'turn+=0.4')
        .addLabel('click', 0.55)
        .call(() => hooks.press?.(), undefined, 'click');
      steps(tl, pose, 'turn+=0.1', 0.35, 1);
      for (let i = 0; i < 3; i++) {
        tl.to(pose, { foreR: 0.85, duration: 0.07, yoyo: true, repeat: 1, ease: 'power2.inOut' }, `click+=${i * 0.15}`);
      }
      tl.to(pose, { look: 0, duration: 0.3, ease: 'sine.inOut' }, 'click+=0.5');
      break;

    case 'backAway':
      // The young researcher drops the notes and backs off, hands to the chest, eyes wide on Oktuś.
      tl.addLabel('drop', 0)
        .to(pose, { eyes: 1, look: 0, nod: -0.05, duration: 0.15, ease: 'power3.out' }, 'drop')
        .to(pose, { armR: 0.3, foreR: 0.2, duration: 0.12 }, 'drop')
        .set(pose, { hold: 0 }, 'drop+=0.12')
        .addLabel('back', 0.2)
        .to(pose, { x: rest.x - 22, depth: -0.35, duration: 0.9, ease: 'power1.inOut' }, 'back')
        .to(pose, { armL: 0.15, armR: 0.15, foreL: -2.0, foreR: -2.0, duration: 0.4, ease: 'power2.out' }, 'back');
      steps(tl, pose, 'back', 0.9, 2, 1.5);
      break;

    case 'runLevers':
      // The technician runs along the catwalk to the levers and tugs at them.
      tl.addLabel('run', 0)
        .to(pose, { x: at.propX - 18, look: 1, lean: 0.12, duration: 1.6, ease: 'power1.inOut' }, 'run')
        .to(pose, { armL: 0.5, armR: 0.5, foreL: 0.6, foreR: 0.6, duration: 0.2 }, 'run')
        .addLabel('pull', 1.6)
        .to(pose, { lean: 0, armL: 0.12, foreL: 0.1, armR: 2.6, foreR: 0.2, duration: 0.2, ease: 'power2.out' }, 'pull')
        .to(pose, { armR: 1.4, duration: 0.15, yoyo: true, repeat: 3, ease: 'power2.in' }, 'pull+=0.2')
        .call(() => hooks.steam?.(), undefined, 'pull+=0.35')
        .call(() => hooks.steam?.(), undefined, 'pull+=0.95')
        .to(pose, { armR: 1.6, foreR: 0.3, duration: 0.15 }, '>');
      steps(tl, pose, 'run', 1.6, 8, 3);
      break;

    case 'cutPower':
      // The operator pulls the main lever down.
      tl.to(pose, { x: at.propX - 14, look: 1, armR: 2.4, foreR: 0.2, duration: 0.25, ease: 'power2.out' }, 0)
        .to(pose, { armR: 0.9, duration: 0.15, ease: 'power3.in' }, 0.3)
        .call(() => hooks.press?.(), undefined, 0.42)
        .to(pose, { look: 0, duration: 0.4 }, 0.7);
      break;

    case 'pressButton':
      // The chief lifts the cover and slams the red button.
      tl.to(pose, { x: at.propX - 16, depth: 0.1, armR: 2.6, foreR: 0.3, look: 1, duration: 0.3, ease: 'power2.out' }, 0)
        .to(pose, { armR: 1.3, foreR: 0.6, duration: 0.1, ease: 'power4.in' }, 0.35)
        .to(pose, { bob: 2, duration: 0.05, yoyo: true, repeat: 1 }, 0.45)
        .call(() => hooks.press?.(), undefined, 0.45);
      break;

    case 'slamConsole':
      // The hall operator slams the console twice, steps back, spreads his arms and shakes his head.
      tl.to(pose, { x: at.propX - 14, depth: 0.1, look: 1, armR: 2.4, foreR: 0.3, duration: 0.3, ease: 'power2.out' }, 0)
        .call(() => hooks.flash?.(), undefined, 0.4);
      for (const t of [0.32, 0.66]) {
        tl.to(pose, { armR: 1.2, duration: 0.09, ease: 'power4.in' }, t)
          .to(pose, { bob: 2, duration: 0.05, yoyo: true, repeat: 1 }, t + 0.09)
          .to(pose, { armR: 2.4, duration: 0.14, ease: 'power2.out' }, t + 0.18);
      }
      tl.call(() => hooks.press?.(), undefined, 0.8)
        .to(pose, { x: at.propX - 30, depth: 0, duration: 0.5, ease: 'power1.inOut' }, 1.0)
        .to(pose, { armL: 0.9, armR: 0.9, foreL: 0.3, foreR: 0.3, duration: 0.35, ease: 'back.out(2)' }, 1.15)
        .to(pose, { look: -0.5, duration: 0.15 }, 1.2)
        .to(pose, { look: 0.5, duration: 0.15, yoyo: true, repeat: 2 }, '>')
        .to(pose, { look: 0, duration: 0.15 }, '>');
      break;

    case 'restrain': {
      // The young researcher grabs the chief's arm, is pushed back and stares at Oktuś.
      const near = (at.partnerX ?? rest.x + 30) - 18;
      tl.to(pose, { x: near, look: 1, armR: 1.3, foreR: 0.3, duration: 0.3, ease: 'power2.out' }, 0)
        .to(pose, { x: rest.x - 10, armR: 0.15, foreR: 0.2, lean: -0.1, duration: 0.35, ease: 'power2.out' }, 0.55)
        .to(pose, { lean: 0, look: 0, eyes: 1, duration: 0.3 }, 0.95);
      break;
    }
  }
  return tl;
}

/** Jumps a pose to the end of a reaction without its side effects (restarts, `instant`). */
export function endReaction(reaction: ScientistReaction, pose: RigPose, at: SceneSpots): void {
  const tl = buildReaction(gsap.timeline({ paused: true }), reaction, pose, at);
  tl.progress(1, true);
  tl.kill();
}
