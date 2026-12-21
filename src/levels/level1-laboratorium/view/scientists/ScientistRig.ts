import { Container, Sprite, type Texture } from 'pixi.js';
import { SCIENTIST_PALETTE as P } from '../../art/labPalette';
import { RIG, type ScientistTextures, type ScientistVariant } from '../../art/scientistTextures';
import { depthScale, restPose, type RigPose } from './rigPose';

/** Loops played while nobody animates the scientist (only when the window is on screen). */
export type IdleLoop = 'desk' | 'breathe' | 'tug';

/** Overall figure size per variant (the young researcher is shorter, the chief taller). */
const VARIANT_SCALE: Record<ScientistVariant, number> = { scientist: 1, young: 0.92, chief: 1.08, technician: 1 };

/** A step covers this many px (scale 1). */
const STEP = 12;
/** Walking speed at which the gait is at full swing (px/s). */
const FULL_STRIDE = 55;
/** A jump longer than this in one frame is a restart, not a step. */
const JUMP = 30;
const BLINK_S = 0.12;
const SIP_PERIOD = 6.5;
const SIP_S = 2.2;

interface Limb {
  root: Container;
  /** Elbow or knee. */
  joint: Container;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/**
 * A scientist built from parts (plan 03, L1, §3.5; face and gait: plan 12). `pose` is the state
 * GSAP animates; `apply` writes it to the parts once per frame and adds what nobody has to
 * choreograph: the walk (from how far the feet moved), arm swing, blinking, eyes and head that
 * follow Oktuś while the scientist looks at the glass, and the idle loop.
 */
export class ScientistRig {
  public readonly view = new Container();
  /** The animated state (tween this, never the sprites). */
  public readonly pose: RigPose;
  public idle: IdleLoop;
  /** How hard the `tug` loop pulls right now (0–1): the lever moves with the hand. */
  public tugging = 0;

  private readonly legs: Limb[];
  private readonly torso = new Container();
  private readonly head = new Container();
  private readonly faceParts = new Container();
  private readonly eyes: Sprite;
  private readonly pupils: Sprite;
  private readonly lids: Sprite;
  private readonly brows: Sprite[];
  private readonly mouth: Sprite;
  private readonly mouthOpen: Sprite;
  private readonly armL: Limb;
  private readonly armR: Limb;
  private readonly held: Sprite | null;
  private readonly size: number;
  private readonly phase: number;
  private time = 0;
  private lastX: number;
  private stride = 0;
  private walk = 0;
  private dir = 1;
  private gazeX = 0;
  private gazeY = 0;

  /**
   * @param floorY world y the feet stand on
   * @param item what the right hand holds at the start (`hold` = 1)
   */
  constructor(
    textures: ScientistTextures,
    variant: ScientistVariant,
    private readonly floorY: number,
    rest: RigPose,
    idle: IdleLoop,
    private readonly item: 'mug' | 'notes' | null,
  ) {
    const parts = textures.parts[variant];
    this.size = VARIANT_SCALE[variant];
    this.pose = restPose(0);
    Object.assign(this.pose, rest);
    this.idle = idle;
    this.phase = (rest.x * 0.37) % (Math.PI * 2);
    this.lastX = rest.x;

    // Atlas pieces anchor on their drawing origin, i.e. on the part's joint.
    const place = (texture: Texture, x = 0, y = 0): Sprite => {
      const s = new Sprite(texture);
      s.position.set(x, y);
      return s;
    };
    const limb = (x: number, y: number, upper: Texture, length: number, lower: Texture): Limb => {
      const root = new Container();
      root.position.set(x, y);
      const joint = new Container();
      joint.position.set(0, length);
      joint.addChild(place(lower));
      root.addChild(joint, place(upper));
      return { root, joint };
    };

    this.legs = [-1, 1].map((side) => limb(side * RIG.hipX, RIG.hipY, parts.thigh, RIG.thigh, parts.shin));
    this.torso.position.set(0, RIG.hipY);
    this.torso.addChild(place(parts.torso));
    this.armL = limb(-RIG.shoulderX, RIG.shoulderY, parts.upperArm, RIG.upperArm, parts.forearm);
    this.armR = limb(RIG.shoulderX, RIG.shoulderY, parts.upperArm, RIG.upperArm, parts.forearm);
    this.held = item ? place(item === 'mug' ? textures.mug : textures.notes, 0, RIG.forearm + 1) : null;
    if (this.held) this.armR.joint.addChildAt(this.held, 0);

    this.head.position.set(0, RIG.neckY);
    this.eyes = place(textures.eyes);
    this.pupils = place(textures.pupils);
    this.lids = place(textures.lids);
    const browTint = variant === 'young' || variant === 'technician' ? P.hairDark : P.hairGrey;
    this.brows = [-1, 1].map((side) => {
      const brow = place(textures.brow, side * 3, -3.8);
      brow.tint = browTint;
      return brow;
    });
    this.mouth = place(textures.mouth, 0, 5.4);
    this.mouthOpen = place(textures.mouthOpen, 0, 5.6);
    this.faceParts.addChild(this.eyes, this.pupils, this.lids, this.mouth, this.mouthOpen);
    if (variant === 'young') this.faceParts.addChild(place(textures.glasses));
    this.faceParts.addChild(...this.brows);
    this.head.addChild(place(parts.head), this.faceParts);
    // The head sits behind raised arms, in front of the coat.
    this.torso.addChild(this.head, this.armL.root, this.armR.root);
    this.view.addChild(place(textures.shadow), this.legs[0].root, this.legs[1].root, this.torso);
    this.apply(0);
  }

  /** Whether the item is in the hand now (the room shows it put down otherwise). */
  public get holding(): boolean {
    return this.pose.hold > 0.5;
  }

  /** World position of the face (breath mist on the glass). */
  public face(out: { x: number; y: number }): { x: number; y: number } {
    const s = this.size * depthScale(this.pose.depth);
    out.x = this.view.x;
    out.y = this.view.y + (RIG.hipY + RIG.neckY + RIG.eyesY + 3) * s;
    return out;
  }

  /** World position of the right hand (taps on the glass). */
  public handR(out: { x: number; y: number }): { x: number; y: number } {
    const s = this.size * depthScale(this.pose.depth);
    const a = -this.pose.armR;
    const b = a - this.pose.foreR;
    out.x = this.view.x + (RIG.shoulderX - Math.sin(a) * RIG.upperArm - Math.sin(b) * RIG.forearm) * s;
    out.y = this.view.y + (RIG.hipY + RIG.shoulderY + Math.cos(a) * RIG.upperArm + Math.cos(b) * RIG.forearm) * s;
    return out;
  }

  /**
   * Writes the pose (and the idle loop, when `idleOn`) to the parts.
   * @param dt world time
   * @param target where Oktuś is (world): the eyes follow him
   */
  public apply(dt: number, idleOn = true, target: { x: number; y: number } | null = null): void {
    this.time += dt;
    const p = this.pose;
    const t = this.time + this.phase;
    let { nod, foreR, armR, armL, lean } = p;
    let sway = 0;
    let breathe = Math.sin(t * 1.9) * 0.014;
    this.tugging = 0;
    this.updateGait(dt);
    if (idleOn) {
      // Weight slowly shifting from leg to leg.
      sway = Math.sin(t * 0.8) * 0.7 * (1 - this.walk);
      armL += Math.sin(t * 1.9 + 0.6) * 0.025;
      armR += Math.sin(t * 1.9) * 0.025;
      switch (this.idle) {
        case 'desk': {
          // Dozing over the work, a sip from the mug now and then.
          nod += Math.sin(t * 1.3) * 0.05;
          const since = t % SIP_PERIOD;
          const sip = this.item === 'mug' && this.holding && since < SIP_S ? Math.sin((since / SIP_S) * Math.PI) ** 0.6 : 0;
          armR += (0.5 - armR) * sip;
          foreR += (3.1 - foreR) * sip;
          nod *= 1 - sip * 0.8;
          if (this.item !== 'mug') foreR += Math.sin(t * 9) * 0.05;
          break;
        }
        case 'tug':
          // Keeps tugging at the stuck lever, the whole body behind it.
          this.tugging = Math.max(0, Math.sin(t * 5)) ** 0.7;
          armR -= this.tugging * 0.77;
          foreR += this.tugging * 1.1;
          lean -= this.tugging * 0.04;
          break;
        default:
          break;
      }
    } else breathe = 0;
    // Arms swing against the legs.
    const swing = Math.sin(this.stride) * 0.4 * this.walk;
    armL += swing;
    armR -= swing;
    lean += this.dir * this.walk * 0.07;

    const s = this.size * depthScale(p.depth);
    const sink = this.poseLegs(sway);
    this.view.position.set(p.x, this.floorY + p.depth * 4);
    this.view.scale.set(s);
    this.torso.position.set(sway, RIG.hipY + sink + p.bob);
    this.torso.rotation = lean;
    this.torso.scale.set(1, 1 + breathe);
    this.armL.root.rotation = armL;
    this.armL.joint.rotation = p.foreL;
    this.armR.root.rotation = -armR;
    this.armR.joint.rotation = -foreR;
    if (this.held) {
      this.held.visible = this.holding;
      // A mug stays upright whatever the arm does.
      if (this.item === 'mug') this.held.rotation = armR + foreR - lean;
    }
    this.updateFace(dt, target, nod - lean * 0.5, idleOn);
  }

  public destroy(): void {
    this.view.destroy({ children: true });
  }

  /** The walk comes from the distance the feet covered, so they never slide. */
  private updateGait(dt: number): void {
    const dx = this.pose.x - this.lastX;
    this.lastX = this.pose.x;
    if (Math.abs(dx) > JUMP || dt <= 0) {
      this.walk = 0;
      return;
    }
    const speed = Math.abs(dx) / dt;
    if (speed > 3) this.dir = Math.sign(dx);
    this.stride += ((Math.abs(dx) / (STEP * this.size)) * Math.PI) % (Math.PI * 2);
    this.walk += (Math.min(1, speed / FULL_STRIDE) - this.walk) * Math.min(1, dt * 14);
  }

  /** Bends the legs; returns how far the hips sink so that the lower foot stays on the floor. */
  private poseLegs(sway: number): number {
    let reach = 0;
    this.legs.forEach((leg, i) => {
      const phase = this.stride + i * Math.PI;
      const hip = -this.dir * Math.sin(phase) * 0.62 * this.walk + sway * 0.05;
      const knee = this.dir * Math.max(0, Math.cos(phase)) * 1.1 * this.walk;
      leg.root.rotation = hip;
      leg.joint.rotation = knee;
      reach = Math.max(reach, Math.cos(hip) * RIG.thigh + Math.cos(hip + knee) * RIG.shin);
    });
    const sink = RIG.thigh + RIG.shin - reach;
    for (const leg of this.legs) {
      leg.root.x = (leg === this.legs[0] ? -1 : 1) * RIG.hipX + sway;
      leg.root.y = RIG.hipY + sink;
    }
    return sink;
  }

  private updateFace(dt: number, target: { x: number; y: number } | null, nod: number, idleOn: boolean): void {
    const p = this.pose;
    // Looking at the glass means looking at Oktuś; busy with something else, the eyes stay there.
    const attention = target ? clamp(1 - Math.abs(p.look) * 1.6, 0, 1) : 0;
    let wantX = 0;
    let wantY = 0;
    if (target && attention > 0) {
      const dx = target.x - this.view.x;
      const dy = target.y - (this.view.y - 48);
      const d = Math.hypot(dx, dy);
      // The nearer he is, the more the head has to turn.
      wantX = (dx / Math.max(60, d)) * attention;
      wantY = (dy / Math.max(60, d)) * attention;
    }
    const follow = dt <= 0 ? 1 : Math.min(1, dt * 9);
    this.gazeX += (wantX - this.gazeX) * follow;
    this.gazeY += (wantY - this.gazeY) * follow;

    const look = clamp(p.look + this.gazeX * 0.7, -1, 1);
    this.head.rotation = nod + this.gazeX * 0.1;
    this.faceParts.position.set(look * 2, RIG.eyesY + this.gazeY * 0.9 + clamp(nod, 0, 0.4) * 4);
    this.faceParts.scale.x = 1 - 0.14 * Math.abs(look);
    this.eyes.scale.set(1 + 0.22 * p.eyes, 1 + 0.35 * p.eyes);
    this.pupils.position.set(look * 0.5 + this.gazeX * 0.7, this.gazeY * 0.9);

    const t = this.time + this.phase;
    const blink = (t % 3.7 < BLINK_S || (t + 1.1) % 8.3 < BLINK_S) && idleOn && p.eyes < 0.9;
    this.lids.visible = blink;
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      this.brows[i].y = -3.8 - p.eyes * 1.3 - Math.max(0, p.brow) * 0.6 + Math.max(0, -p.brow) * 0.9;
      // Worried: inner ends up; angry: inner ends down.
      this.brows[i].rotation = side * p.brow * 0.4;
    }
    const open = Math.max(p.mouth, p.eyes > 0.6 ? 0.55 : 0);
    this.mouthOpen.visible = open > 0.1;
    this.mouthOpen.scale.set(0.7 + open * 0.3, Math.max(0.3, open));
    this.mouth.visible = !this.mouthOpen.visible;
  }
}
