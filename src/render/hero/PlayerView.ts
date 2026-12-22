import { prefersReducedMotion } from '../../anim/motion';
import gsap from 'gsap';
import { killTweens } from '../../anim/killTweens';
import { Container } from 'pixi.js';
import type { AnimClock } from '../../anim/AnimClock';
import type { TextureFactory } from '../../art/TextureFactory';
import { AIM_REST, aimLook, approach, fallWorry, flightTrail, inkGlow } from '../../game/entities/heroLook';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import type { Vec2 } from '../../physics/types';
import { CALM_MOOD, type HeroMood } from './heroMood';
import { idleLook } from './heroIdle';
import { HeroRig } from './HeroRig';
import { getSelectedOctopusSkin, type OctopusSkin } from '../../game/entities/skins';
import type { Player } from '../../game/entities/Player';

/** Visual size of the octopus relative to the physics radius. */
const VISUAL_SIZE = C.PLAYER_PHYSICS_R * 3.4;
/** Tint of a skin the player has not earned yet (start menu). */
const SILHOUETTE_TINT = 0x0c1c2e;
const MIN_SPEED_TO_FACE_VELOCITY = 160;
/** After a downward shot the hero dives head first this long, then turns upright to sink. */
const DIVE_HOLD_S = 0.45;

function shortestAngle(from: number, to: number): number {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/** What the scene knows about the hero's peace of mind (`heroIdle`). */
export interface Surroundings {
  /** The nearest danger: the eyes follow it. */
  threat: Vec2 | null;
  /** Whether the hero may get bored (not in a cutscene, not failing). */
  mayIdle: boolean;
}

const ALONE: Surroundings = { threat: null, mayIdle: false };

/** The slingshot as the view sees it: shot direction (world, unit) and power 0..1. */
export interface AimInput {
  direction: Vec2;
  power: number;
}

/**
 * Renders the player with the animated octopus: faces the wall normal while attached
 * and the swim direction in water, squash & stretch on launch/landing (GSAP),
 * blinking while invulnerable and a red flash on hits. Reads state only.
 *
 * Every tween runs on the scene's world clock, so the hero freezes with the world (tips,
 * debug pause) and slows down with it. The ink level drives the bioluminescence (`inkGlow`).
 */
export class PlayerView extends Container {
  private readonly octopus: HeroRig;
  /**
   * Squash along an arbitrary axis (aiming): `aimAxis` is turned to the shot axis and scaled,
   * `aimInner` turns back, so the octopus is pressed along that axis without rotating.
   */
  private readonly aimAxis = new Container();
  private readonly aimInner = new Container();
  /** Smoothed aim look (rest when not aiming). */
  private readonly aimNow = { ...AIM_REST };
  private aimAngle = 0;
  private readonly squash = { x: 1, y: 1 };
  private readonly flash = { amount: 0 };
  /** Colour the octopus is tinted toward during a hit flash (red; blue-white for electric shocks). */
  private flashColor = { r: 255, g: 77, b: 77 };
  /** Short glow flare on top of the ink level (stranded reserve, shrimp, membrane). */
  private readonly boost = { v: 0 };
  /** Wide-eyed surprise on top of the rest (glass, shocks): 0 = none. */
  private readonly surprise = { v: 0 };
  /** Beat: tentacles slow down (1 = normal speed). */
  private readonly calm = { v: 1 };
  /** Failure: sinks (px, world down) and fades out; `fade` multiplies the alpha. */
  private readonly failState = { sink: 0, fade: 1 };
  /** Tremble of a startle (tank lid) and of a jet (0..1). */
  private readonly tremble = { v: 0 };
  /** Smoothed "inside a bubble jet" (0..1). */
  private jet = 0;
  /** Time since the last shot: a downward shot dives head first for a moment. */
  private sinceLaunch = Infinity;
  /**
   * Glance (beat toward a window, finale look-around): the eyes look `x, y` (unit-ish, world axes)
   * away from the body while `on` > 0, when nothing else (aiming) sets the gaze.
   */
  private readonly glance = { x: 0, y: 0, on: 0 };
  private readonly glancePoint = { x: 0, y: 0 };
  private elapsed = 0;
  /** Smoothed pose of the surroundings (plan 14 §3.3). */
  private readonly mood = { ...CALM_MOOD };
  /** Narrowed eyes on coming out into bright light (1 → 0). */
  private readonly dazzle = { v: 0 };
  /** Joy at a checkpoint (1 → 0): a smile and tentacles thrown up. */
  private readonly joy = { v: 0 };
  /** Time spent on a hold with nothing going on, and the smoothed yawn it leads to. */
  private rest = 0;
  private yawn = 0;
  /** Smoothed worry of a fast fall (0..1) and flight trail of the tentacles (0..1). */
  private worry = 0;
  private trail = 0;

  constructor(
    private readonly clock: AnimClock,
    textures: TextureFactory,
  ) {
    super();
    this.octopus = new HeroRig(textures);
    this.octopus.setSkin(getSelectedOctopusSkin());
    const bounds = this.octopus.getLocalBounds();
    const size = Math.max(bounds.width, bounds.height) || 1;
    this.octopus.scale.set(VISUAL_SIZE / size);
    // Centre the drawing on the physics body
    this.octopus.position.set(
      -(bounds.x + bounds.width / 2) * this.octopus.scale.x,
      -(bounds.y + bounds.height / 2) * this.octopus.scale.y,
    );
    this.aimInner.addChild(this.octopus);
    this.aimAxis.addChild(this.aimInner);
    this.addChild(this.aimAxis);
  }

  /** Start menu only: the hero drawn bigger (1 = as in the game). */
  public readonly menuZoom = { v: 1 };
  /** Start menu only: a locked skin shown as a dark shape. */
  public silhouette = false;

  /** Changes the octopus skin (start menu, O8). */
  public setSkin(skin: OctopusSkin): void {
    this.octopus.setSkin(skin);
  }

  /**
   * Rotation of "upright": 0 with gravity down; −π/2 in Level 2's river (plan 10), where gravity
   * pulls toward +X — the hero then sinks feet toward +X like everywhere else.
   */
  public gravityAngle = 0;

  /**
   * @param inJet the body is inside an active bubble jet (vibration, faster tentacles).
   */
  public sync(player: Player, dt: number, lookTarget: Vec2 | null, aim: AimInput | null = null, inJet = false, mood: HeroMood = CALM_MOOD, around: Surroundings = ALONE): void {
    this.elapsed += dt;
    this.sinceLaunch += dt;
    const body = player.body;
    // Scaled up, the hero is lifted so it does not sink into the floor under it.
    const zoom = this.menuZoom.v;
    this.scale.set(zoom);
    this.position.set(body.position.x, body.position.y + this.failState.sink - ((zoom - 1) * VISUAL_SIZE) / 2);
    this.jet = approach(this.jet, inJet ? 1 : 0, 10, dt);
    for (const key of ['glow', 'hiding', 'fear', 'bubbles', 'current', 'ride', 'clam'] as const) {
      this.mood[key] = approach(this.mood[key], mood[key], 8, dt);
    }

    const attached = body.state === 'ATTACHED';
    const speed = Math.hypot(body.velocity.x, body.velocity.y);
    // Velocity in the gravity frame (down = +y), so a sideways river reads like normal water.
    const gc = Math.cos(-this.gravityAngle);
    const gs = Math.sin(-this.gravityAngle);
    const vx = body.velocity.x * gc - body.velocity.y * gs;
    const vy = body.velocity.x * gs + body.velocity.y * gc;
    // Fast fall: worried, head up (not diving head first), tentacles flared over the head.
    this.worry = approach(this.worry, attached ? 0 : fallWorry(vx, vy), attached ? 14 : 6, dt);
    this.trail = approach(this.trail, attached ? 0 : flightTrail(speed / C.MAX_SPEED), 8, dt);

    // Orientation: head away from the wall when attached, toward the velocity when swimming fast,
    // upright (slightly tilted with the drift) when falling in a panic.
    let targetRotation = 0;
    if (attached) {
      targetRotation = Math.atan2(body.surfaceNormal.x, -body.surfaceNormal.y);
    } else if (this.worry > 0.25 || (this.sinceLaunch > DIVE_HOLD_S && vy > Math.abs(vx))) {
      // Sinking under gravity (not a downward shot): stays upright, drifting with a slight tilt.
      targetRotation = this.gravityAngle + Math.max(-0.5, Math.min(0.5, vx / 900));
    } else if (speed > MIN_SPEED_TO_FACE_VELOCITY) {
      targetRotation = Math.atan2(body.velocity.x, -body.velocity.y);
    }
    const ease = body.state === 'ATTACHED' ? 18 : 9;
    this.rotation += shortestAngle(this.rotation, targetRotation) * (1 - Math.exp(-ease * dt));

    // Left alone on a hold the hero looks around and yawns; anything that happens wakes it up.
    const quiet = (around.mayIdle || zoom > 1) && attached && !aim && !lookTarget && !around.threat && !mood.watch && !inJet && mood.glow === 0;
    this.rest = quiet ? this.rest + dt : 0;
    const idle = idleLook(this.rest);
    this.yawn = approach(this.yawn, idle.yawn, quiet ? 10 : 24, dt);

    // Squash & stretch on top of a gentle speed stretch (none in a worried fall: head is upright)
    const speedStretch = attached ? 0 : Math.min(speed / C.MAX_SPEED, 1) * 0.18 * (1 - this.worry);
    // Attached: flattened a little against the wall, breathing slowly (design §4, ATTACHED).
    const breath = body.state === 'ATTACHED' ? Math.sin(this.elapsed * 2.2) * 0.025 : 0;
    const flat = body.state === 'ATTACHED' ? 0.04 : 0;
    const m = this.mood;
    // Curled up in hiding, sunk into a clam, drawn out by a current.
    const curl = 1 - 0.14 * m.hiding;
    this.octopus.setSquashStretch(
      this.squash.x * (1 - speedStretch * 0.5) * (1 + flat - breath * 0.5) * curl * (1 + 0.14 * m.clam - 0.1 * m.current) * (1 - 0.05 * this.yawn),
      this.squash.y * (1 + speedStretch) * (1 - flat + breath) * curl * (1 - 0.14 * m.clam + 0.12 * m.current) * (1 + 0.1 * this.yawn),
    );

    this.syncAim(aim, body.state === 'ATTACHED', dt);

    // Bioluminescence follows the ink on the body (design §3.1).
    const ink = player.infiniteInk ? 1 : player.ink / C.INK_MAX;
    const look = inkGlow(ink, this.elapsed, this.boost.v);
    // Lit up by fear the spots race; in hiding the light is held in.
    const pulse = this.mood.glow * (0.5 + 0.5 * Math.sin(this.elapsed * 13));
    const dim = 1 - 0.6 * this.mood.hiding;
    this.octopus.setGlow(Math.min(1, look.spots * dim + pulse * 0.6), Math.min(1, look.glow * dim + pulse * 0.5), look.pale);

    // Tremble (startle, jet): a fast jitter of the body inside the view.
    const shake = Math.max(this.tremble.v, this.jet * 0.6);
    this.aimInner.position.set(Math.sin(this.elapsed * 63) * 1.3 * shake, Math.cos(this.elapsed * 51) * 0.9 * shake);

    // Invulnerability blink and hit flash
    this.alpha = (player.invulnerabilityTimer > 0 && Math.floor(this.elapsed * 16) % 2 === 0 ? 0.35 : 1) * this.failState.fade;
    const f = this.flash.amount;
    const mix = (target: number) => Math.round(255 + (target - 255) * f);
    this.octopus.tint = this.silhouette ? SILHOUETTE_TINT : (mix(this.flashColor.r) << 16) | (mix(this.flashColor.g) << 8) | mix(this.flashColor.b);

    this.octopus.setMouth(this.yawn, this.joy.v);
    this.gaze(body.position, lookTarget, aim !== null, mood.watch, around.threat, idle.glance);
    this.octopus.update(dt);
  }

  /** Points the eyes at what matters most: a moray, the shot or touch, a beat, a danger, then idle glances. */
  private gaze(at: Vec2, lookTarget: Vec2 | null, aiming: boolean, watch: Vec2 | null, threat: Vec2 | null, idle: Vec2 | null): void {
    if (watch && !aiming) this.lookAtWorld(watch.x, watch.y);
    else if (this.mood.glow > 0.4 && !aiming) {
      // Darting eyes
      const step = Math.floor(this.elapsed * 5);
      this.lookAtWorld(at.x + Math.sin(step * 12.9) * 160, at.y + Math.sin(step * 7.7) * 100);
    } else if (lookTarget) this.octopus.lookAt(lookTarget.x, lookTarget.y);
    else if (this.glance.on > 0) this.lookAtWorld(at.x + this.glance.x * 140, at.y + this.glance.y * 140);
    else if (threat) this.lookAtWorld(threat.x, threat.y);
    else if (idle) this.lookAtWorld(at.x + idle.x * 140, at.y + idle.y * 140);
    else if (this.rest > 0) this.octopus.lookAhead();
  }

  private lookAtWorld(x: number, y: number): void {
    if (!this.parent) return;
    this.glancePoint.x = x;
    this.glancePoint.y = y;
    const g = this.parent.toGlobal(this.glancePoint);
    this.octopus.lookAt(g.x, g.y);
  }

  /**
   * Aiming (design §3.2): the body is pressed back against the shot in proportion to the power,
   * the tentacles go taut like a bowstring and the eyes narrow on the target. At rest the
   * attached octopus spreads its tentacles on the wall.
   */
  private syncAim(aim: AimInput | null, attached: boolean, dt: number): void {
    const target = aim ? aimLook(aim.power) : AIM_REST;
    const rate = aim ? 26 : 14;
    const now = this.aimNow;
    now.along = approach(now.along, target.along, rate, dt);
    now.across = approach(now.across, target.across, rate, dt);
    now.pullBack = approach(now.pullBack, target.pullBack, rate, dt);
    now.tension = approach(now.tension, target.tension, rate, dt);
    now.squint = approach(now.squint, target.squint, 12, dt);
    if (aim) {
      // Shot direction in the view's own (rotated) frame.
      const c = Math.cos(-this.rotation);
      const s = Math.sin(-this.rotation);
      const lx = aim.direction.x * c - aim.direction.y * s;
      const ly = aim.direction.x * s + aim.direction.y * c;
      this.aimAngle = Math.atan2(ly, lx);
    }
    this.aimAxis.rotation = this.aimAngle;
    this.aimAxis.scale.set(now.along, now.across);
    this.aimInner.rotation = -this.aimAngle;
    this.aimAxis.position.set(-Math.cos(this.aimAngle) * now.pullBack, -Math.sin(this.aimAngle) * now.pullBack);

    // Tentacles: taut while aiming, streaming in waves behind the head in flight (design §4),
    // flared over the head in a worried fall.
    const tension = now.tension;
    const m = this.mood;
    const trail = Math.max(this.trail, m.current, m.bubbles * 0.5);
    const restSpread = (attached ? 1.3 : 1) * (1 - 0.45 * m.fear - 0.35 * m.hiding) * (1 + 0.25 * m.ride);
    this.octopus.setTentacles(
      restSpread + 0.45 * tension,
      (1 - 0.85 * tension) * (1 + 0.3 * trail + 0.4 * this.worry),
      (1 + 0.6 * tension) * (1 + 0.9 * trail + 1.2 * this.worry + 1.6 * this.jet + 0.8 * m.ride) * this.calm.v,
      (1 + 0.12 * tension) * (1 + 0.14 * trail),
    );
    this.octopus.setTentacleTrail(trail);
    this.octopus.setTentacleFlare(Math.max(this.worry, m.bubbles * 0.5, this.joy.v * 0.8));
    const wide = Math.max(this.worry * 0.28, this.surprise.v, m.fear * 0.28, m.clam * 0.18, this.joy.v * 0.12);
    const lids = Math.max(now.squint * (1 - Math.min(1, this.worry + this.surprise.v * 3)), m.hiding * 0.35, this.dazzle.v, this.yawn * 0.9);
    this.octopus.setLids(lids);
    this.octopus.setEyeScale(1 + wide);
  }

  /** Out into bright light: the eyes narrow and get used to it. */
  public playDazzle(): void {
    gsap.killTweensOf(this.dazzle);
    this.clock.fromTo(this.dazzle, { v: 0.7 }, { v: 0, duration: 1.6, ease: 'power2.in' });
  }

  /** Checkpoint: a happy hop with a smile, a flare of the spots and tentacles in the air. */
  public playCheer(): void {
    killTweens([this.squash, this.joy]);
    this.clock.fromTo(this.squash, { x: 0.82, y: 1.24 }, { x: 1, y: 1, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    this.clock.fromTo(this.joy, { v: 1 }, { v: 0, duration: 1.4, ease: 'power2.in' });
    this.playInkFlash(0.8);
  }

  public playLaunch(): void {
    killTweens([this.joy]);
    this.joy.v = 0;
    this.sinceLaunch = 0;
    gsap.killTweensOf(this.squash);
    this.clock.fromTo(this.squash, { x: 0.72, y: 1.32 }, { x: 1, y: 1, duration: 0.5, ease: 'elastic.out(1, 0.45)' });
  }

  public playAttach(impactSpeed: number): void {
    const k = Math.min(impactSpeed / 900, 1);
    gsap.killTweensOf(this.squash);
    this.clock.fromTo(
      this.squash,
      { x: 1 + 0.35 * k + 0.1, y: 1 - 0.3 * k - 0.08 },
      { x: 1, y: 1, duration: 0.45, ease: 'elastic.out(1, 0.5)' },
    );
  }

  /**
   * Bump into glass (design §3.3, NON_STICKY): a squash against the pane and wide, surprised eyes.
   * The suction marks on the glass are the scene's effect (`HeroFx.suctionMarks`).
   */
  public playGlass(impactSpeed: number): void {
    const k = Math.min(impactSpeed / 900, 1);
    killTweens([this.squash, this.surprise]);
    this.clock.fromTo(
      this.squash,
      { x: 1 + 0.28 * k + 0.08, y: 1 - 0.24 * k - 0.06 },
      { x: 1, y: 1, duration: 0.4, ease: 'elastic.out(1, 0.55)' },
    );
    this.clock.fromTo(this.surprise, { v: 0.2 + 0.2 * k }, { v: 0, duration: 0.8, ease: 'power2.out' });
  }

  /**
   * Bounce off a membrane (design §3.3, BOUNCE_PAD): a stronger squash than an attach and the
   * flare of the ink refill (every bounce refills the ink).
   */
  public playMembrane(impactSpeed: number): void {
    const k = Math.min(impactSpeed / 900, 1);
    gsap.killTweensOf(this.squash);
    this.clock.fromTo(
      this.squash,
      { x: 1 + 0.5 * k + 0.15, y: 1 - 0.42 * k - 0.1 },
      { x: 1, y: 1, duration: 0.55, ease: 'elastic.out(1.1, 0.4)' },
    );
    this.playInkFlash(1);
  }

  /** @param kind 'electric' flickers blue-white sparks instead of the usual red flash. */
  public playHit(kind: 'normal' | 'electric' = 'normal'): void {
    killTweens([this.flash, this.squash, this.surprise]);
    // Shrinks from the blow, eyes wide open (design §3.3).
    this.clock.fromTo(this.squash, { x: 0.78, y: 0.78 }, { x: 1, y: 1, duration: 0.45, ease: 'back.out(2)' });
    this.clock.fromTo(this.surprise, { v: kind === 'electric' ? 0.45 : 0.3 }, { v: 0, duration: 0.9, ease: 'power2.out' });
    if (kind === 'electric') {
      this.flashColor = { r: 120, g: 190, b: 255 };
      // Reduced motion: one steady fade instead of the strobe (plan 03, M6).
      if (prefersReducedMotion()) this.clock.fromTo(this.flash, { amount: 0.7 }, { amount: 0, duration: 0.5, ease: 'power2.out' });
      else this.clock.fromTo(this.flash, { amount: 1 }, { amount: 0.25, duration: 0.06, repeat: 5, yoyo: true, ease: 'none', onComplete: () => { this.flash.amount = 0; } });
    } else {
      this.flashColor = { r: 255, g: 77, b: 77 };
      this.clock.fromTo(this.flash, { amount: 1 }, { amount: 0, duration: 0.35, ease: 'power2.out' });
    }
  }

  /** A flare of the spots (stranded reserve granted, shrimp eaten): `strength` 0..1. */
  public playInkFlash(strength = 1): void {
    gsap.killTweensOf(this.boost);
    this.clock.fromTo(this.boost, { v: strength }, { v: 0, duration: 1.1, ease: 'power2.out' });
  }

  /**
   * Beat at a scientist scene (design: tentacles slow down, a glance toward the window).
   * @param window world point to glance at, or null to only slow down.
   */
  public playBeat(duration: number, window: Vec2 | null, from: Vec2): void {
    killTweens([this.calm, this.glance]);
    const hold = Math.max(0.3, duration);
    this.clock
      .sequence()
      .to(this.calm, { v: 0.3, duration: 0.2, ease: 'power2.out' })
      .to(this.calm, { v: 1, duration: 0.5, ease: 'sine.inOut' }, `+=${hold}`);
    if (window) {
      const dx = window.x - from.x;
      const dy = window.y - from.y;
      const d = Math.hypot(dx, dy) || 1;
      this.glance.x = dx / d;
      this.glance.y = dy / d;
      this.clock
        .sequence()
        .to(this.glance, { on: 1, duration: 0.15 })
        .to(this.glance, { on: 0, duration: 0.2 }, `+=${hold + 0.3}`);
    }
  }

  /** Startle (tank lid pops open): wide eyes and a short tremble. */
  public playStartle(): void {
    killTweens([this.surprise, this.tremble]);
    this.clock.fromTo(this.surprise, { v: 0.4 }, { v: 0, duration: 1.2, ease: 'power2.out' });
    this.clock.fromTo(this.tremble, { v: 1 }, { v: 0, duration: 0.7, ease: 'power1.out' });
  }

  /** Failure: sinks, fades and closes its eyes over `duration` (before the restart). */
  public playFail(duration: number): void {
    gsap.killTweensOf(this.failState);
    this.clock.to(this.failState, { sink: 26, fade: 0.25, duration, ease: 'power1.in' });
  }

  /** Swallowed whole: gone the moment the jaws shut. */
  public playSwallowed(): void {
    gsap.killTweensOf(this.failState);
    this.clock.to(this.failState, { fade: 0, duration: 0.05, delay: 0.24 });
  }

  /**
   * Finale (valve): a strong stretch up in the foam, then a slow release, a calm look around in the
   * dark and a stronger own glow.
   */
  public playFinale(): void {
    killTweens([this.squash, this.boost, this.glance]);
    this.clock.fromTo(this.squash, { x: 0.6, y: 1.55 }, { x: 1, y: 1, duration: 1.6, ease: 'elastic.out(1, 0.35)' });
    this.clock.fromTo(this.boost, { v: 1 }, { v: 0.6, duration: 2.5, ease: 'sine.out' });
    this.clock
      .sequence()
      .set(this.glance, { x: -1, y: 0.2, on: 0 }, 0.9)
      .to(this.glance, { on: 1, duration: 0.2 })
      .to(this.glance, { x: 1, duration: 1, ease: 'sine.inOut' }, '+=0.3')
      .to(this.glance, { x: 0, y: -1, duration: 0.6, ease: 'sine.inOut' }, '+=0.2');
  }

  /** Back to rest (restart, respawn): no flares, flashes or squash left over. */
  public reset(): void {
    killTweens([this.squash, this.flash, this.boost, this.surprise, this.calm, this.failState, this.tremble, this.glance, this.joy]);
    this.joy.v = 0;
    this.rest = 0;
    this.yawn = 0;
    this.surprise.v = 0;
    this.calm.v = 1;
    this.failState.sink = 0;
    this.failState.fade = 1;
    this.tremble.v = 0;
    this.glance.on = 0;
    this.jet = 0;
    this.worry = 0;
    this.trail = 0;
    this.squash.x = 1;
    this.squash.y = 1;
    this.flash.amount = 0;
    this.boost.v = 0;
  }

  public playNoInk(): void {
    gsap.killTweensOf(this.octopus, 'x');
    const baseX = this.octopus.x;
    this.clock.fromTo(
      this.octopus,
      { x: baseX - 4 },
      { x: baseX, duration: 0.3, ease: 'elastic.out(1, 0.2)' },
    );
  }

  public override destroy(): void {
    killTweens([this.squash, this.flash, this.boost, this.surprise, this.calm, this.failState, this.tremble, this.glance, this.joy, this.octopus]);
    // Every Graphics of the octopus owns its context (none is shared): free them too.
    super.destroy({ children: true, context: true });
  }
}
