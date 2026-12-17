import { Container, Sprite, type Texture } from 'pixi.js';
import { RIG, type ScientistTextures, type ScientistVariant } from '../../../../art/scientistTextures';
import { depthScale, restPose, type RigPose } from './rigPose';

/** Loops played while nobody animates the scientist (only when the window is on screen). */
export type IdleLoop = 'desk' | 'breathe' | 'tug';

/** Overall figure size per variant (the young researcher is shorter, the chief taller). */
const VARIANT_SCALE: Record<ScientistVariant, number> = { scientist: 1, young: 0.92, chief: 1.08, technician: 1 };

interface Arm {
  root: Container;
  elbow: Container;
}

/**
 * A scientist built from parts (plan 03, L1, §3.5): legs, torso, head with eyes, two arms
 * (upper arm + forearm) and an item in the right hand. `pose` is the state GSAP animates;
 * `apply` writes it, plus the idle loop, to the parts once per frame.
 */
export class ScientistRig {
  public readonly view = new Container();
  /** The animated state (tween this, never the sprites). */
  public readonly pose: RigPose;
  public idle: IdleLoop;

  private readonly torso = new Container();
  private readonly head = new Container();
  private readonly eyes: Sprite;
  private readonly armL: Arm;
  private readonly armR: Arm;
  private readonly held: Sprite | null;
  private readonly size: number;
  private readonly phase: number;
  private time = 0;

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
    item: 'mug' | 'notes' | null,
  ) {
    const parts = textures.parts[variant];
    this.size = VARIANT_SCALE[variant];
    this.pose = restPose(0);
    Object.assign(this.pose, rest);
    this.idle = idle;
    this.phase = (rest.x * 0.37) % (Math.PI * 2);

    // Atlas pieces anchor on their drawing origin, i.e. on the part's joint.
    const place = (texture: Texture): Sprite => new Sprite(texture);

    const legs = place(parts.legs);
    this.torso.position.set(0, RIG.hipY);
    this.torso.addChild(place(parts.torso));

    const arm = (side: -1 | 1): Arm => {
      const root = new Container();
      root.position.set(side * RIG.shoulderX, RIG.shoulderY);
      root.addChild(place(parts.upperArm));
      const elbow = new Container();
      elbow.position.set(0, RIG.upperArm);
      elbow.addChild(place(parts.forearm));
      root.addChild(elbow);
      return { root, elbow };
    };
    this.armL = arm(-1);
    this.armR = arm(1);
    this.held = item ? place(item === 'mug' ? textures.mug : textures.notes) : null;
    if (this.held) {
      this.held.position.set(0, RIG.forearm + 1);
      this.armR.elbow.addChild(this.held);
    }

    this.head.position.set(0, RIG.neckY);
    this.head.addChild(place(parts.head));
    this.eyes = place(textures.eyes);
    this.eyes.position.set(0, RIG.eyesY);
    this.head.addChild(this.eyes);
    if (variant === 'young') {
      const glasses = place(textures.glasses);
      glasses.position.set(0, RIG.eyesY);
      this.head.addChild(glasses);
    }
    this.torso.addChild(this.armL.root, this.armR.root, this.head);
    this.view.addChild(legs, this.torso);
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

  /** Writes the pose (and the idle loop, when `idleOn`) to the parts; `dt` is world time. */
  public apply(dt: number, idleOn = true): void {
    this.time += dt;
    const p = this.pose;
    const t = this.time + this.phase;
    let nod = p.nod;
    let foreR = p.foreR;
    let armR = p.armR;
    let breathe = Math.sin(t * 1.9) * 0.012;
    if (idleOn) {
      switch (this.idle) {
        case 'desk':
          // Nodding over the notes, a scribbling hand.
          nod += Math.sin(t * 1.3) * 0.06;
          foreR += Math.sin(t * 9) * 0.05;
          break;
        case 'tug':
          // Keeps tugging at the stuck lever.
          armR += Math.max(0, Math.sin(t * 5)) * -0.5;
          breathe *= 2;
          break;
        default:
          break;
      }
    } else breathe = 0;

    const s = this.size * depthScale(p.depth);
    this.view.position.set(p.x, this.floorY + p.depth * 4 + p.bob);
    this.view.scale.set(s);
    this.torso.rotation = p.lean;
    this.torso.scale.set(1, 1 + breathe);
    this.head.rotation = nod;
    this.head.scale.x = 1 - 0.1 * Math.abs(p.look);
    this.eyes.x = p.look * 2.4;
    this.eyes.scale.set(1 + 0.35 * p.eyes);
    this.armL.root.rotation = p.armL;
    this.armL.elbow.rotation = p.foreL;
    this.armR.root.rotation = -armR;
    this.armR.elbow.rotation = -foreR;
    if (this.held) this.held.visible = this.holding;
  }

  public destroy(): void {
    this.view.destroy({ children: true });
  }
}
