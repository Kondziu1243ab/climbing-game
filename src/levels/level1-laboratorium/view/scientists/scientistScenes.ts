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
  /** The hand starts pulling the main lever down. */
  pull?: () => void;
  /** The cover over the red button flips open. */
  cover?: () => void;
  /** The hand is on the valve: from now on it keeps tugging. */
  grab?: () => void;
  /** A valve gives way under a tug (the technician's levers puff steam). */
  steam?: () => void;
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

    case 'notice':      // Night watch: a start (shoulders up, eyes wide), a double take, the mug goes down, then slow steps
      // to the pane, a hand on it and breath mist.
      tl.addLabel('start', 0)
        .to(pose, { look: 0, nod: -0.1, eyes: 1, brow: 0.8, mouth: 0.7, bob: -2.5, armL: 0.4, duration: 0.12, ease: 'power3.out' }, 'start')
        .to(pose, { bob: 0, armL: 0.12, duration: 0.25, ease: 'bounce.out' }, 'start+=0.14')
        .addLabel('putDown', 0.32)
        .to(pose, { armR: 0.75, foreR: 0.7, lean: 0.12, duration: 0.2, ease: 'power2.out' }, 'putDown')
        .set(pose, { hold: 0 }, 'putDown+=0.22')
        .to(pose, { armR: 0.15, foreR: 0.15, lean: 0, duration: 0.22, ease: 'power2.inOut' }, 'putDown+=0.26')
        .to(pose, { eyes: 0.5, mouth: 0.2, duration: 0.6 }, 'putDown+=0.3')
        .addLabel('walk', 0.75)
        .to(pose, { x: at.glassX, depth: 1, duration: 0.95, ease: 'sine.inOut' }, 'walk')
        .addLabel('touch', 1.65)
        .to(pose, { armR: 1.15, foreR: 2.05, duration: 0.28, ease: 'power2.out' }, 'touch')
        .to(pose, { armR: 1.0, foreR: 1.9, lean: 0.05, duration: 0.3, ease: 'sine.inOut' }, 'touch+=0.28')
        .to(pose, { nod: 0.06, brow: 0.35, duration: 0.6, ease: 'sine.inOut' }, 'touch+=0.2')
        .to(pose, { fog: 0.6, duration: 0.35 }, 'touch+=0.25')
        .to(pose, { fog: 0.25, mouth: 0, duration: 1.2, ease: 'sine.out' }, '>');
      break;

    case 'tapGlass':      // Already close: leans in to the pane, a raised hand and three taps (rings on the glass), a smirk.
      tl.addLabel('approach', 0)
        .to(pose, { depth: 1, look: 0, lean: 0.09, nod: 0.08, brow: -0.4, duration: 0.25, ease: 'power2.out' }, 'approach')
        .to(pose, { armR: 1.1, foreR: 1.9, duration: 0.2, ease: 'back.out(1.6)' }, 'approach+=0.1');
      for (let i = 0; i < 3; i++) {
        const t = 0.35 + i * 0.16;
        tl.to(pose, { foreR: 2.35, nod: 0.12, duration: 0.06, ease: 'power2.in' }, t)
          .call(() => hooks.tap?.(), undefined, t + 0.06)
          .to(pose, { foreR: 1.95, nod: 0.06, duration: 0.09, ease: 'power2.out' }, t + 0.06);
      }
      tl.to(pose, { armR: 0.35, foreR: 0.5, lean: 0.03, nod: -0.05, duration: 0.45, ease: 'sine.inOut' }, 1.0).to(pose, { brow: 0.3, duration: 0.4 }, 1.3);
      break;

    case 'pressPanel':      // A turn to the wall panel, a step, rapid clicks (the panel goes red, light runs to the nets), then a
      // look over the shoulder at what it did.
      tl.addLabel('turn', 0)
        .to(pose, { look: 1, brow: -0.7, duration: 0.15, ease: 'power2.out' }, 'turn')
        .to(pose, { x: at.propX - 16, depth: 0.2, duration: 0.35, ease: 'power2.inOut' }, 'turn+=0.1')
        .to(pose, { armR: 0.9, foreR: 1.8, duration: 0.15, ease: 'back.out(2)' }, 'turn+=0.38')
        .addLabel('click', 0.55)
        .call(() => hooks.press?.(), undefined, 'click');
      for (let i = 0; i < 3; i++) {
        tl.to(pose, { foreR: 1.45, duration: 0.07, yoyo: true, repeat: 1, ease: 'power2.inOut' }, `click+=${i * 0.15}`);
      }
      tl.to(pose, { look: 0, nod: -0.04, duration: 0.3, ease: 'sine.inOut' }, 'click+=0.5').to(pose, { armR: 0.2, foreR: 0.25, brow: 0, duration: 0.5, ease: 'sine.inOut' }, 'click+=0.6');
      break;

    case 'backAway':      // The young researcher jumps, throws the notes up and backs off, hands to the chest, eyes wide on Oktuś.
      tl.addLabel('drop', 0)
        .to(pose, { eyes: 1, brow: 1, mouth: 1, look: 0, nod: -0.1, bob: -4, duration: 0.12, ease: 'power3.out' }, 'drop')
        .to(pose, { armR: 0.9, foreR: 0.8, armL: 0.8, foreL: 0.8, duration: 0.12, ease: 'power3.out' }, 'drop')
        .set(pose, { hold: 0 }, 'drop+=0.12')
        .to(pose, { bob: 0, duration: 0.12, ease: 'power2.in' }, 'drop+=0.12')
        .addLabel('back', 0.26)
        .to(pose, { x: rest.x - 22, depth: -0.35, duration: 0.9, ease: 'power1.inOut' }, 'back')
        .to(pose, { lean: -0.1, duration: 0.4 }, 'back')
        .to(pose, { armL: 0.15, armR: 0.15, foreL: -2.0, foreR: -2.0, duration: 0.4, ease: 'power2.out' }, 'back')
        .to(pose, { bob: 0.8, duration: 0.07, yoyo: true, repeat: 9, ease: 'none' }, 'back+=0.95')
        .to(pose, { mouth: 0.4, lean: -0.04, duration: 0.5 }, 'back+=0.95');
      break;

    case 'runLevers':      // The technician crouches, sprints along the catwalk, skids to a stop at the levers and tugs at them.
      tl.addLabel('run', 0)
        .to(pose, { look: 1, eyes: 0.5, brow: 0.6, lean: -0.08, duration: 0.12, ease: 'power2.out' }, 'run')
        .to(pose, { x: at.propX - 18, duration: 1.45, ease: 'power1.inOut' }, 'run+=0.12')
        .to(pose, { lean: 0.2, armL: 0.35, armR: 0.35, foreL: 0.9, foreR: 0.9, duration: 0.2 }, 'run+=0.12')
        .to(pose, { lean: -0.16, duration: 0.18, ease: 'power2.out' }, 'run+=1.42')
        .addLabel('pull', 1.6)
        .to(pose, { lean: 0, armL: 0.12, foreL: 0.1, armR: 1.01, foreR: 0.82, brow: -0.8, duration: 0.2, ease: 'power2.out' }, 'pull')
        .call(() => hooks.grab?.(), undefined, 'pull+=0.2')
        .to(pose, { mouth: 0.6, duration: 0.15 }, 'pull+=0.2')
        .call(() => hooks.steam?.(), undefined, 'pull+=0.35')
        .call(() => hooks.steam?.(), undefined, 'pull+=0.95')
        .to(pose, { mouth: 0, duration: 0.3 }, 'pull+=1.1');
      break;

    case 'cutPower':      // The operator reaches up for the main lever and throws his weight on it.
      tl.to(pose, { x: at.propX - 14, look: 1, brow: -0.8, armR: 2.4, foreR: 0.2, bob: -1.5, lean: -0.06, duration: 0.25, ease: 'back.out(1.5)' }, 0)
        .call(() => hooks.pull?.(), undefined, 0.3)
        .to(pose, { armR: 0.9, bob: 2.5, lean: 0.16, mouth: 0.6, duration: 0.15, ease: 'power3.in' }, 0.3)
        .call(() => hooks.press?.(), undefined, 0.42)
        .to(pose, { bob: 0, lean: 0, mouth: 0, duration: 0.35, ease: 'back.out(2)' }, 0.5)
        .to(pose, { look: 0, nod: -0.05, duration: 0.4 }, 0.75);
      break;

    case 'pressButton':      // The chief flips the cover, winds up and slams the red button, then slowly turns to the glass.
      tl.to(pose, { x: at.propX - 22, depth: 0.1, armR: 1.2, foreR: 0.5, look: 1, brow: -1, duration: 0.16, ease: 'power2.out' }, 0)
        .call(() => hooks.cover?.(), undefined, 0.12)
        .to(pose, { armR: 2.6, foreR: -0.4, bob: -2, lean: -0.08, duration: 0.17, ease: 'power2.out' }, 0.17)
        .to(pose, { armR: 1.78, foreR: -1.6, bob: 2.5, lean: 0.14, duration: 0.1, ease: 'power4.in' }, 0.35)
        .call(() => hooks.press?.(), undefined, 0.45)
        .to(pose, { bob: 0, lean: 0.05, duration: 0.3, ease: 'back.out(3)' }, 0.46)
        .to(pose, { look: 0, nod: 0.08, duration: 0.5, ease: 'sine.inOut' }, 0.9);
      break;

    case 'slamConsole':      // The hall operator slams the console twice, shouting, steps back, spreads his arms and shakes his head.
      tl.to(pose, { x: at.propX - 14, depth: 0.1, look: 1, brow: -1, armR: 2.4, foreR: 0.3, bob: -1.5, duration: 0.3, ease: 'power2.out' }, 0)
        .call(() => hooks.flash?.(), undefined, 0.4);
      for (const t of [0.32, 0.66]) {
        tl.to(pose, { armR: 1.1, bob: 2.5, lean: 0.14, mouth: 1, duration: 0.09, ease: 'power4.in' }, t)
          .to(pose, { armR: 2.4, bob: -1, lean: 0, mouth: 0.3, duration: 0.2, ease: 'power2.out' }, t + 0.13);
      }
      tl.call(() => hooks.press?.(), undefined, 0.8)
        .to(pose, { x: at.propX - 30, depth: 0, bob: 0, duration: 0.5, ease: 'power1.inOut' }, 1.0)
        .to(pose, { armL: 1.0, armR: 1.0, foreL: 0.5, foreR: 0.5, brow: 0.9, bob: -1.5, duration: 0.35, ease: 'back.out(2)' }, 1.51)
        .to(pose, { look: -0.5, duration: 0.15 }, 1.6)
        .to(pose, { look: 0.5, duration: 0.15, yoyo: true, repeat: 2 }, '>')
        .to(pose, { look: 0, mouth: 0, duration: 0.15 }, '>')
        .to(pose, { armL: 0.2, armR: 0.2, foreL: 0.15, foreR: 0.15, bob: 0, nod: 0.12, duration: 0.6, ease: 'sine.inOut' }, '>');
      break;

    case 'restrain':      {
      // The young researcher runs up, grabs the chief's arm, is shaken off, stumbles and stares at Oktuś.
      const near = (at.partnerX ?? rest.x + 30) - 18;
      tl.to(pose, { x: near, look: 1, eyes: 0.6, brow: 1, mouth: 0.9, armR: 1.4, foreR: 0.3, armL: 0.5, duration: 0.3, ease: 'power2.out' }, 0)
        .to(pose, { lean: 0.12, duration: 0.09, yoyo: true, repeat: 1 }, 0.32)
        .to(pose, { x: rest.x - 10, armR: 0.9, foreR: 0.6, armL: 0.9, foreL: 0.6, lean: -0.24, duration: 0.35, ease: 'power2.out' }, 0.55)
        .to(pose, { lean: 0, look: 0, eyes: 1, duration: 0.3, ease: 'back.out(2)' }, 0.95)
        .to(pose, { armR: 0.15, foreR: -1.9, armL: 0.15, foreL: -1.9, mouth: 0.4, duration: 0.45, ease: 'sine.inOut' }, 1.05);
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
