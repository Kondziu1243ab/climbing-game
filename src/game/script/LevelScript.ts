import type { SoundId } from '../../audio/types';
import type { RectShape, Vec2 } from '../../physics/types';
import type { StationStateId } from './StationState';

/**
 * Level script (§3.11–3.12 of the Level 1 plan): triggers fire once when their condition is met
 * and run timed steps. A cutscene is a trigger whose steps lock the controls, do things over
 * time and unlock them again. Pure logic: the runtime applies actions that change the
 * simulation (doors, chase, controls, scripted flight) and forwards every action to the scene.
 *
 * Restarting from a checkpoint (`resetTo`) treats every trigger the player has already passed
 * on the way to that point as fired and replays its lasting actions instantly (station state,
 * doors, blackout, scientists' final poses), so the station looks as it did when the
 * checkpoint was reached.
 */

export type ScriptCondition =
  /** The level intro: runs on a fresh start of the level, never on a restart. */
  | { kind: 'start' }
  /** The player's centre is at or above this Y. */
  | { kind: 'above'; y: number }
  /** The player's centre is inside the rectangle. */
  | { kind: 'enter'; rect: RectShape }
  /** `delay` seconds after another trigger fired (list it after that trigger). */
  | { kind: 'after'; trigger: string; delay: number }
  /** The player's centre is inside the rectangle while holding on to a surface (a safe spot). */
  | { kind: 'perched'; rect: RectShape; after?: string }
  /**
   * A gameplay signal from the runtime; with `after` only once that trigger has fired (and a
   * restart past it counts it as passed, so a two-part cutscene replays whole).
   */
  | { kind: 'signal'; name: ScriptSignal; after?: string };

/**
 * `crumble:<id>`: that crumbling floor or wall gave way;
 * `finish`: the player reached the exit; `sensor:<group>`: that group's sensor was shorted by ink;
 * `crackBroken`, `roofBroken`: the moray broke a crack of its arena, the last one (Level 3);
 * `bubblesOn`: the arena's gravity turned; `glowing`: the hero starts to glow from standing still;
 * `glass:<id>`: that breakable glass broke; `valve:<id>`: that valve wheel opened its hatch.
 */
export type ScriptSignal = 'finish' | 'viewTurned' | 'quake' | 'mastStrike' | 'mastTopple' | 'boarded' | 'roofBroken' | 'crackBroken' | 'bubblesOn' | 'glowing' | `sensor:${string}` | `glass:${string}` | `valve:${string}` | `crumble:${string}`;

export type ScientistReaction =
  | 'idle'
  | 'notice'
  | 'tapGlass'
  | 'pressPanel'
  | 'backAway'
  | 'runLevers'
  | 'cutPower'
  | 'pressButton'
  | 'restrain'
  /** Slams the console in anger, then spreads the arms helplessly (the hall operator). */
  | 'slamConsole';

export type ScriptAction =
  | { type: 'station'; state: StationStateId; panel?: string }
  | { type: 'scientist'; id: string; reaction: ScientistReaction }
  | { type: 'blackout'; on: boolean }
  | { type: 'door'; id: string; open: boolean }
  /** Starts a lift (moving platform of kind `lift`) by id; a restart past it puts the lift at its end. */
  | { type: 'platform'; id: string }
  | { type: 'armChase' }
  /** Level 2: eases the darkness to `to` × its normal opacity (0 = clear water); lasting. */
  | { type: 'darkness'; to: number; duration: number }
  /** Level 2: the hero's light grows from `from` to 1 × its size (the eyes adapting); lasting. */
  | { type: 'aura'; from: number; duration: number }
  /**
   * Level 2: a countdown (the wreck sliding away). When it runs out the run fails (`timeout`);
   * `seconds: 0` stops it. Real time; Easy gets more of it. Not replayed after a restart.
   */
  | { type: 'timer'; seconds: number }
  /** Level 2: the wreck's quakes start (`now`: the first one right away) or stop. */
  | { type: 'quakes'; on: boolean; now?: boolean }
  /** Level 2 (plan 11): the wreck's hidden collapse clock — a fresh budget for this stretch, 0 stops it. */
  | { type: 'collapse'; seconds: number }
  /** Level 2: the mast starts to lean (the finale of the wreck). */
  | { type: 'mast' }
  /** Level 2: the probe of the depths comes for the hero on the ledge and carries them away (finale). */
  | { type: 'rescue' }
  /**
   * Level 2's river (plan 10): gravity turns sideways (+X) or back down; replayed on restarts. With
   * `drop` the hero lets go of what they hold and falls to the shelf now beneath them (not on a restart).
   */
  | { type: 'gravity'; side: boolean; drop?: boolean }
  /** The camera turns the world on its side (landscape screens) or back upright; replayed on restarts. */
  | { type: 'turnView'; on: boolean }
  /**
   * Camera pans to `target` (world) over `duration`, holds `hold` s and comes back (a cutscene;
   * lock the controls around it). Lasting effects only: not replayed after a restart.
   */
  | { type: 'cameraPan'; target: Vec2; duration: number; hold: number }
  /** Loose things fly as the wreck rolls onto its side or rights itself (plan 11 D; scene-side). */
  | { type: 'tumble'; way: 'over' | 'upright' }
  /** A crack runs along the hull from `from` to `to` (plan 11 B); replayed whole on restarts. */
  | { type: 'hullCrack'; from: Vec2; to: Vec2; duration: number }
  /** The far glint of the moray's collar passes in the dark (Level 2, scene-side). */
  | { type: 'collarGlint'; from: Vec2; to: Vec2; duration: number }
  /** Level 3: the free moray comes in (it starts at the hero's next shot) or leaves for good. */
  | { type: 'morayWake'; id?: string }
  | { type: 'morayLeave'; id?: string }
  /** Level 3: a stream starts or stops flowing. */
  | { type: 'stream'; id: string; on: boolean }
  /** Level 3: the moray crushes the probe's lamp (scene-side: a flash of teeth, the light goes out). */
  | { type: 'probeCrash'; pos: Vec2 }
  /** Level 3: the screen fills with warm white light that clears over `duration`. */
  | { type: 'whiteOut'; duration: number }
  | { type: 'controls'; locked: boolean }
  /** Camera shake (screen px). */
  | { type: 'shake'; amount: number }
  /** Short dip of the station lights. */
  | { type: 'flicker' }
  | { type: 'bubbles'; pos: Vec2 }
  /** First-shot hint ("drag and release"), shown once per session. */
  | { type: 'hint' }
  /** A one-off gameplay tip (e.g. the net sensor), shown once per session by the level scene. */
  | { type: 'tip'; id: 'sensor' | 'liftCall' | 'inkFlash' | 'angler' | 'valve' | 'isopod' | 'hook' | 'skylight' | 'jelly' | 'shoal' | 'river' | 'chimney' | 'shrimp' | 'ink' | 'sting' | 'restart' | 'morayBurrow' | 'morayRoof' | 'morayGlow' | 'morayAir' | 'morayFlip' | 'bubbleWater' | 'puffer' | 'clam' | 'turtle' | 'stream'; target: Vec2 }
  /**
   * A brief slow-motion beat (the octopus "slows down" as a scientist scene starts). The frame
   * leans toward the scene's window; `push` (every scientist scene) also pushes the camera in (§7, 3).
   */
  | { type: 'beat'; scale: number; duration: number; push?: boolean }
  /** Scripted flight: sends the player upward, drifting toward `towardX`, unable to attach. */
  | { type: 'launchPlayer'; speed: number; towardX: number }
  /** The end of the game: the hero is carried along a curve bent toward `over` and settles at `to`. */
  | { type: 'homecoming'; to: Vec2; over: Vec2; duration: number }
  /** Puts the hero onto a hold (a safe spot), e.g. when they skipped past the place a cutscene needs. */
  | { type: 'catch'; pos: Vec2; normal: Vec2 }
  /** Camera zoom (< 1 shows more). Lasting: a restart past it applies the zoom at once. */
  | { type: 'zoom'; to: number; duration: number }
  | { type: 'fade'; duration: number; color?: number }
  /**
   * The level's closing cutscene on screen (Level 1: the ABYSS dome seen from the trench). Scenes
   * without one, and the greybox, fade to black over part of `duration` instead.
   */
  | { type: 'outro'; duration: number }
  /** Sound hook (played by the scene's AudioManager). */
  | { type: 'sfx'; sound: SoundId }
  /** The level is complete (save progress, show the summary). */
  | { type: 'complete' };

/** An action, optionally delayed by `at` seconds from the moment its trigger fired. */
export type ScriptStep = ScriptAction & { at?: number };

export interface ScriptTrigger {
  id: string;
  when: ScriptCondition;
  steps: ScriptStep[];
}

/** Receives every action; `instant` marks the replay of a restart (no transitions, no effects). */
export type ScriptHandler = (action: ScriptAction, instant: boolean) => void;

/** Actions that only exist as a moment (effects, the finale); they are not replayed on restarts. */
const TRANSIENT: ReadonlySet<ScriptAction['type']> = new Set([
  'shake',
  'flicker',
  'bubbles',
  'hint',
  'tip',
  'beat',
  'launchPlayer',
  'catch',
  'homecoming',
  'fade',
  'outro',
  'complete',
  'sfx',
  'timer',
  'cameraPan',
  'collarGlint',
  'rescue',
  'tumble',
  'probeCrash',
  'whiteOut',
]);

interface PendingStep {
  due: number;
  order: number;
  action: ScriptAction;
}

export class LevelScript {
  /** Script clock (seconds since the last reset). */
  public time = 0;
  private readonly fired = new Map<string, number>();
  private readonly signals = new Set<ScriptSignal>();
  private pending: PendingStep[] = [];
  private order = 0;
  private introAllowed = false;
  /** While set, the start trigger waits (the start menu lies over the prologue, plan 03 O8). */
  public introHeld = false;

  constructor(
    public readonly triggers: readonly ScriptTrigger[],
    private readonly handler: ScriptHandler,
  ) {
    const ids = new Set<string>();
    for (const trigger of triggers) {
      if (ids.has(trigger.id)) throw new Error(`Duplicate script trigger id: ${trigger.id}`);
      if (trigger.when.kind === 'signal' && trigger.when.after !== undefined && !ids.has(trigger.when.after)) {
        throw new Error(`Script trigger ${trigger.id} must come after ${trigger.when.after}`);
      }
      if (trigger.when.kind === 'perched' && trigger.when.after !== undefined && !ids.has(trigger.when.after)) {
        throw new Error(`Script trigger ${trigger.id} must come after ${trigger.when.after}`);
      }
      if (trigger.when.kind === 'after' && !ids.has(trigger.when.trigger)) {
        throw new Error(`Script trigger ${trigger.id} must come after ${trigger.when.trigger}`);
      }
      ids.add(trigger.id);
    }
  }

  public hasFired(id: string): boolean {
    return this.fired.has(id);
  }

  /** Steps still waiting for their time (cutscenes in progress). */
  public get busy(): boolean {
    return this.pending.length > 0;
  }

  /**
   * Restart at a point: every trigger already passed on the way to `spawnY` counts as fired and
   * its lasting actions are applied instantly (in list order). With `intro`, the start trigger
   * is left to play normally.
   */
  public resetTo(spawnY: number, intro: boolean): void {
    this.time = 0;
    this.fired.clear();
    this.signals.clear();
    this.pending = [];
    this.introAllowed = intro;
    this.introHeld = false;
    for (const trigger of this.triggers) {
      if (!this.passedBefore(trigger.when, spawnY, intro)) continue;
      this.fired.set(trigger.id, 0);
      const steps = [...trigger.steps].sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
      for (const step of steps) {
        if (!TRANSIENT.has(step.type)) this.handler(stripAt(step), true);
      }
    }
  }

  /** Raises a gameplay signal; triggers waiting for it fire on the next update. */
  public signal(name: ScriptSignal): void {
    this.signals.add(name);
  }

  /** Advance by `dt` seconds with the player's position. */
  public update(dt: number, player: Vec2, attached = false): void {
    this.time += dt;
    for (const trigger of this.triggers) {
      if (this.fired.has(trigger.id) || !this.conditionMet(trigger.when, player, attached)) continue;
      this.fire(trigger);
    }
    this.runDue();
  }

  private fire(trigger: ScriptTrigger): void {
    this.fired.set(trigger.id, this.time);
    // A new turn of the view is asked for: forget an earlier `viewTurned` (a level may turn twice).
    if (trigger.steps.some((s) => s.type === 'turnView')) this.signals.delete('viewTurned');
    for (const step of trigger.steps) {
      this.pending.push({ due: this.time + (step.at ?? 0), order: this.order++, action: stripAt(step) });
    }
    this.pending.sort((a, b) => a.due - b.due || a.order - b.order);
  }

  private runDue(): void {
    while (this.pending.length > 0 && this.pending[0].due <= this.time + 1e-9) {
      const step = this.pending.shift()!;
      this.handler(step.action, false);
    }
  }

  private conditionMet(when: ScriptCondition, p: Vec2, attached: boolean): boolean {
    switch (when.kind) {
      case 'start':
        return this.introAllowed && !this.introHeld;
      case 'above':
        return p.y <= when.y;
      case 'enter': {
        const r = when.rect;
        return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
      }
      case 'perched': {
        const r = when.rect;
        if (when.after !== undefined && !this.fired.has(when.after)) return false;
        return attached && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
      }
      case 'after': {
        const at = this.fired.get(when.trigger);
        return at !== undefined && this.time >= at + when.delay;
      }
      case 'signal':
        return this.signals.has(when.name) && (when.after === undefined || this.fired.has(when.after));
    }
  }

  private passedBefore(when: ScriptCondition, spawnY: number, intro: boolean): boolean {
    switch (when.kind) {
      case 'start':
        return !intro;
      case 'above':
        return spawnY <= when.y;
      case 'enter':
      case 'perched':
        return spawnY <= when.rect.y + when.rect.h;
      case 'after':
        return this.fired.has(when.trigger);
      case 'signal':
        return when.after !== undefined && this.fired.has(when.after);
    }
  }
}

function stripAt(step: ScriptStep): ScriptAction {
  const { at: _at, ...action } = step;
  return action as ScriptAction;
}
