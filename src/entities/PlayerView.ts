import gsap from 'gsap';
import { Container } from 'pixi.js';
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

/**
 * Renders the player with the animated octopus: faces the wall normal while attached
 * and the swim direction in water, squash & stretch on launch/landing (GSAP),
 * blinking while invulnerable and a red flash on hits. Reads state only.
 */
export class PlayerView extends Container {
  private readonly octopus = new OctopusPreview();
  private readonly squash = { x: 1, y: 1 };
  private readonly flash = { amount: 0 };
  /** Colour the octopus is tinted toward during a hit flash (red; blue-white for electric shocks). */
  private flashColor = { r: 255, g: 77, b: 77 };
  private elapsed = 0;

  constructor() {
    super();
    this.octopus.setSkin(getSelectedOctopusSkin());
    const bounds = this.octopus.getLocalBounds();
    const size = Math.max(bounds.width, bounds.height) || 1;
    this.octopus.scale.set(VISUAL_SIZE / size);
    // Centre the drawing on the physics body
    this.octopus.position.set(
      -(bounds.x + bounds.width / 2) * this.octopus.scale.x,
      -(bounds.y + bounds.height / 2) * this.octopus.scale.y,
    );
    this.addChild(this.octopus);
  }

  public sync(player: Player, dt: number, lookTarget: Vec2 | null): void {
    this.elapsed += dt;
    const body = player.body;
    this.position.set(body.position.x, body.position.y);

    // Orientation: head away from the wall when attached, toward the velocity when swimming fast.
    let targetRotation = 0;
    if (body.state === 'ATTACHED') {
      targetRotation = Math.atan2(body.surfaceNormal.x, -body.surfaceNormal.y);
    } else if (Math.hypot(body.velocity.x, body.velocity.y) > MIN_SPEED_TO_FACE_VELOCITY) {
      targetRotation = Math.atan2(body.velocity.x, -body.velocity.y);
    }
    const ease = body.state === 'ATTACHED' ? 18 : 9;
    this.rotation += shortestAngle(this.rotation, targetRotation) * (1 - Math.exp(-ease * dt));

    // Squash & stretch on top of a gentle speed stretch
    const speed = Math.hypot(body.velocity.x, body.velocity.y);
    const speedStretch = body.state === 'ATTACHED' ? 0 : Math.min(speed / C.MAX_SPEED, 1) * 0.18;
    this.octopus.setSquashStretch(this.squash.x * (1 - speedStretch * 0.5), this.squash.y * (1 + speedStretch));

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

  public playLaunch(): void {
    gsap.killTweensOf(this.squash);
    gsap.fromTo(this.squash, { x: 0.72, y: 1.32 }, { x: 1, y: 1, duration: 0.5, ease: 'elastic.out(1, 0.45)' });
  }

  public playAttach(impactSpeed: number): void {
    const k = Math.min(impactSpeed / 900, 1);
    gsap.killTweensOf(this.squash);
    gsap.fromTo(
      this.squash,
      { x: 1 + 0.35 * k + 0.1, y: 1 - 0.3 * k - 0.08 },
      { x: 1, y: 1, duration: 0.45, ease: 'elastic.out(1, 0.5)' },
    );
  }

  /** @param kind 'electric' flickers blue-white sparks instead of the usual red flash. */
  public playHit(kind: 'normal' | 'electric' = 'normal'): void {
    gsap.killTweensOf(this.flash);
    if (kind === 'electric') {
      this.flashColor = { r: 120, g: 190, b: 255 };
      gsap.fromTo(this.flash, { amount: 1 }, { amount: 0.25, duration: 0.06, repeat: 5, yoyo: true, ease: 'none', onComplete: () => { this.flash.amount = 0; } });
    } else {
      this.flashColor = { r: 255, g: 77, b: 77 };
      gsap.fromTo(this.flash, { amount: 1 }, { amount: 0, duration: 0.35, ease: 'power2.out' });
    }
  }

  public playNoInk(): void {
    gsap.killTweensOf(this.octopus, 'x');
    const baseX = this.octopus.x;
    gsap.fromTo(
      this.octopus,
      { x: baseX - 4 },
      { x: baseX, duration: 0.3, ease: 'elastic.out(1, 0.2)' },
    );
  }

  public override destroy(): void {
    gsap.killTweensOf([this.squash, this.flash, this.octopus]);
    super.destroy({ children: true });
  }
}
