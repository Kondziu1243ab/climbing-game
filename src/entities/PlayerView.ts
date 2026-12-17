import gsap from 'gsap';
import { Container } from 'pixi.js';
import type { AnimClock } from '../anim/AnimClock';
import type { TextureFactory } from '../art/TextureFactory';
import { AIM_REST, aimLook, approach, fallWorry, flightTrail, inkGlow } from './heroLook';
import { PHYSICS_CONSTANTS as C } from '../physics/constants';
import type { Vec2 } from '../physics/types';
import { OctopusPreview } from '../ui/OctopusPreview';
import { getSelectedOctopusSkin } from './skins';
import type { Player } from './Player';

/** Visual size of the octopus relative to the physics radius. */
const VISUAL_SIZE = C.PLAYER_PHYSICS_R * 3.4;
const MIN_SPEED_TO_FACE_VELOCITY = 160;

function shortestAngle(from: number, to: number): number {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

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
  private readonly octopus: OctopusPreview;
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
  private elapsed = 0;
  /** Smoothed worry of a fast fall (0..1) and flight trail of the tentacles (0..1). */
  private worry = 0;
  private trail = 0;

  constructor(
    private readonly clock: AnimClock,
    textures: TextureFactory,
  ) {
    super();
    this.octopus = new OctopusPreview(textures);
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

  public sync(player: Player, dt: number, lookTarget: Vec2 | null, aim: AimInput | null = null): void {
    this.elapsed += dt;
    const body = player.body;
    this.position.set(body.position.x, body.position.y);

    const attached = body.state === 'ATTACHED';
    const speed = Math.hypot(body.velocity.x, body.velocity.y);
    // Fast fall: worried, head up (not diving head first), tentacles flared over the head.
    this.worry = approach(this.worry, attached ? 0 : fallWorry(body.velocity.x, body.velocity.y), attached ? 14 : 6, dt);
    this.trail = approach(this.trail, attached ? 0 : flightTrail(speed / C.MAX_SPEED), 8, dt);

    // Orientation: head away from the wall when attached, toward the velocity when swimming fast,
    // upright (slightly tilted with the drift) when falling in a panic.
    let targetRotation = 0;
    if (attached) {
      targetRotation = Math.atan2(body.surfaceNormal.x, -body.surfaceNormal.y);
    } else if (this.worry > 0.25) {
      targetRotation = Math.max(-0.5, Math.min(0.5, body.velocity.x / 900));
    } else if (speed > MIN_SPEED_TO_FACE_VELOCITY) {
      targetRotation = Math.atan2(body.velocity.x, -body.velocity.y);
    }
    const ease = body.state === 'ATTACHED' ? 18 : 9;
    this.rotation += shortestAngle(this.rotation, targetRotation) * (1 - Math.exp(-ease * dt));

    // Squash & stretch on top of a gentle speed stretch (none in a worried fall: head is upright)
    const speedStretch = attached ? 0 : Math.min(speed / C.MAX_SPEED, 1) * 0.18 * (1 - this.worry);
    // Attached: flattened a little against the wall, breathing slowly (design §4, ATTACHED).
    const breath = body.state === 'ATTACHED' ? Math.sin(this.elapsed * 2.2) * 0.025 : 0;
    const flat = body.state === 'ATTACHED' ? 0.04 : 0;
    this.octopus.setSquashStretch(
      this.squash.x * (1 - speedStretch * 0.5) * (1 + flat - breath * 0.5),
      this.squash.y * (1 + speedStretch) * (1 - flat + breath),
    );

    this.syncAim(aim, body.state === 'ATTACHED', dt);

    // Bioluminescence follows the ink on the body (design §3.1).
    const ink = player.infiniteInk ? 1 : player.ink / C.INK_MAX;
    const look = inkGlow(ink, this.elapsed, this.boost.v);
    this.octopus.setGlow(look.spots, look.glow, look.pale);

    // Invulnerability blink and hit flash
    this.alpha = player.invulnerabilityTimer > 0 && Math.floor(this.elapsed * 16) % 2 === 0 ? 0.35 : 1;
    const f = this.flash.amount;
    const mix = (target: number) => Math.round(255 + (target - 255) * f);
    this.octopus.tint = (mix(this.flashColor.r) << 16) | (mix(this.flashColor.g) << 8) | mix(this.flashColor.b);

    if (lookTarget) {
      this.octopus.lookAt(lookTarget.x, lookTarget.y);
    }
    this.octopus.update(dt);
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
    const trail = this.trail;
    const restSpread = attached ? 1.3 : 1;
    this.octopus.setTentacles(
      restSpread + 0.45 * tension,
      (1 - 0.85 * tension) * (1 + 0.3 * trail + 0.4 * this.worry),
      (1 + 0.6 * tension) * (1 + 0.9 * trail + 1.2 * this.worry),
      (1 + 0.12 * tension) * (1 + 0.14 * trail),
    );
    this.octopus.setTentacleTrail(trail);
    this.octopus.setTentacleFlare(this.worry);
    const wide = Math.max(this.worry * 0.28, this.surprise.v);
    this.octopus.setLids(now.squint * (1 - Math.min(1, this.worry + this.surprise.v * 3)));
    this.octopus.setEyeScale(1 + wide);
  }

  public playLaunch(): void {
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
    gsap.killTweensOf([this.squash, this.surprise]);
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
    gsap.killTweensOf(this.flash);
    if (kind === 'electric') {
      this.flashColor = { r: 120, g: 190, b: 255 };
      this.clock.fromTo(this.flash, { amount: 1 }, { amount: 0.25, duration: 0.06, repeat: 5, yoyo: true, ease: 'none', onComplete: () => { this.flash.amount = 0; } });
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

  /** Back to rest (restart, respawn): no flares, flashes or squash left over. */
  public reset(): void {
    gsap.killTweensOf([this.squash, this.flash, this.boost, this.surprise]);
    this.surprise.v = 0;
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
    gsap.killTweensOf([this.squash, this.flash, this.boost, this.surprise, this.octopus]);
    // Every Graphics of the octopus owns its context (none is shared): free them too.
    super.destroy({ children: true, context: true });
  }
}
