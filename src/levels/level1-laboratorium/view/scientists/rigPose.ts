/**
 * Pose of a scientist behind the glass (plan 03, L1): plain numbers that GSAP tweens and
 * `ScientistRig` turns into part transforms. Kept free of Pixi so the choreography can be tested.
 *
 * The figure faces the viewer; the armoured glass is between them and the shaft.
 */
export interface RigPose {
  /** World x of the feet. */
  x: number;
  /** How close to the glass: -0.4 at the back of the room … 0 at its spot … 1 against the pane. */
  depth: number;
  /** Vertical offset of the whole figure (steps, slams), px. */
  bob: number;
  /** Torso lean (radians). */
  lean: number;
  /** Where the head looks: -1 left … 0 straight at the glass (at Oktuś) … 1 right. */
  look: number;
  /** Head tilt (radians; positive = down, over the notes). */
  nod: number;
  /** Upper arms, radians out from hanging (0) to straight up (π), each to its own side. */
  armL: number;
  armR: number;
  /** Elbows: positive bends the forearm further out and up, negative across the chest. */
  foreL: number;
  foreR: number;
  /** Wide eyes (0 calm … 1 frightened). */
  eyes: number;
  /** Brows: -1 angry … 0 … 1 worried. */
  brow: number;
  /** Mouth: 0 closed … 1 wide open. */
  mouth: number;
  /** 1 while the right hand holds the scientist's item (mug, notes), 0 once put down. */
  hold: number;
  /** Breath mist on the glass in front of the face (0–1). */
  fog: number;
}

export function restPose(x: number, partial: Partial<RigPose> = {}): RigPose {
  return { x, depth: 0, bob: 0, lean: 0, look: 0, nod: 0, armL: 0.12, armR: 0.12, foreL: 0.1, foreR: 0.1, eyes: 0, brow: 0, mouth: 0, hold: 0, fog: 0, ...partial };
}

/** Every pose field (GSAP adds its own cache property to tweened objects; it is never copied). */
export const POSE_KEYS: readonly (keyof RigPose)[] = Object.keys(restPose(0)) as (keyof RigPose)[];

export function copyPose(into: RigPose, from: RigPose): RigPose {
  for (const key of POSE_KEYS) into[key] = from[key];
  return into;
}

/** Only the pose fields of `pose`, as a fresh plain object (a tween target to animate to). */
export function poseValues(pose: RigPose): RigPose {
  return copyPose(restPose(0), pose);
}

/** Feet-to-feet scale of a figure at `depth` (nearer the glass = bigger). */
export function depthScale(depth: number): number {
  return 1 + 0.18 * depth;
}
