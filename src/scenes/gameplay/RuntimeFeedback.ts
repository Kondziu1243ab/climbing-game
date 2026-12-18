import { prefersReducedMotion } from '../../anim/motion';
import { SURFACE_PALETTE } from '../../art/palette';
import type { Engine } from '../../engine/Engine';
import { vibrate } from '../../engine/haptics';
import type { GameplayRuntime, LaunchOutcome } from '../../game/GameplayRuntime';
import { t } from '../../i18n';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import type { Collider, ContactEvent } from '../../physics/types';
import type { HeroFx } from '../../render/hero/HeroFx';
import type { PlayerView } from '../../render/hero/PlayerView';
import type { GreyboxWorldView } from '../../render/world/GreyboxWorldView';
import type { HitFlash } from '../../render/world/HitFlash';
import type { ToastIcon } from '../../ui/Toasts';
import type { ArtHost } from './ArtHost';
import type { GameplayChrome } from './GameplayChrome';

/** Impact speed (px/s) from which glass makes Oktuś flinch and leaves suction marks. */
const GLASS_REACT_SPEED = 160;

/** What the feedback needs from the scene. */
export interface FeedbackDeps {
  engine: Engine;
  runtime: GameplayRuntime;
  playerView: PlayerView;
  heroFx: HeroFx;
  hitFlash: HitFlash;
  worldView: GreyboxWorldView;
  art: ArtHost;
  chrome: GameplayChrome;
  shake(amount: number): void;
  hideHint(): void;
  onLaunch(outcome: LaunchOutcome): void;
  showToast(icon: ToastIcon, text: string, duration?: number): void;
}

/**
 * The shared reaction to runtime events (launch, contact, attach, hit, sensor, no ink): hero
 * animation, particles, sounds, shake and haptics. Every level gets the same feedback.
 */
export class RuntimeFeedback {
  /** Time until glass may trigger the bump reaction again (s, world time). */
  private glassCooldown = 0;

  constructor(private readonly d: FeedbackDeps) {}

  public update(worldDt: number): void {
    this.glassCooldown = Math.max(0, this.glassCooldown - worldDt);
  }

  public handleLaunch(outcome: LaunchOutcome): void {
    this.d.playerView.playLaunch();
    this.d.heroFx.shot(this.d.runtime.player.body.position, outcome.direction, outcome.power);
    this.d.hideHint();
    this.d.engine.audio.playSfx('slingshot_release');
    this.d.onLaunch(outcome);
  }

  /** A group sensor shorted out: its machines power down. */
  public handleSensorTripped(): void {
    this.d.engine.audio.playSfx('sensor_blind');
    this.d.engine.audio.playSfx('power_down');
    if (!prefersReducedMotion()) this.d.engine.camera.addShake(3);
    this.d.showToast('sensor', t('sensor_tripped'), 2.2);
  }

  public handleNoInk(): void {
    this.d.chrome.hud.flashNoInk();
    this.d.playerView.playNoInk();
    this.d.engine.audio.playSfx('ink_empty');
  }

  public handleContact(contact: ContactEvent): void {
    const surface = contact.collider.surface;
    if (surface === 'BOUNCE_PAD') {
      this.d.worldView.pulsePad(contact.collider);
      this.d.art.pulsePad(contact.collider);
      this.d.shake(2);
      this.d.playerView.playMembrane(contact.impactSpeed);
      this.d.engine.audio.playSfx('membrane_boing', 0.6 + 0.6 * Math.min(1, contact.impactSpeed / 900));
      this.d.heroFx.ring(contact.point, contact.normal, SURFACE_PALETTE.BOUNCE_PAD.contact, 1.4);
      for (let i = 0; i < 3; i++) this.d.heroFx.bubble(contact.point.x, contact.point.y, contact.normal.x * 60, contact.normal.y * 60);
    } else if (surface === 'NON_STICKY' && contact.impactSpeed > GLASS_REACT_SPEED && this.glassCooldown <= 0) {
      // Sliding along glass sends a contact every step: react to real bumps only, once in a while.
      this.glassCooldown = 0.3;
      this.d.playerView.playGlass(contact.impactSpeed);
      this.d.engine.audio.playSfx('glass_bump', 0.5 + 0.7 * Math.min(1, contact.impactSpeed / 900));
      this.d.heroFx.suctionMarks(contact.point, contact.normal, SURFACE_PALETTE.NON_STICKY.contact);
    }
  }

  public handleAttached(contact: ContactEvent): void {
    this.d.playerView.playAttach(contact.impactSpeed);
    this.d.heroFx.ring(contact.point, contact.normal, SURFACE_PALETTE[contact.collider.surface].contact, Math.min(1, contact.impactSpeed / 700));
    this.d.heroFx.bubble(contact.point.x, contact.point.y, contact.normal.x * 40, contact.normal.y * 40, 0.5);
    this.d.engine.audio.playSfx('attach_suction');
  }

  public handleHit(collider: Collider): void {
    this.d.shake(collider.tag === 'electric' ? 12 : 9);
    vibrate(collider.tag === 'electric' ? [25, 20, 25] : 40);
    this.d.hitFlash.play(collider.tag === 'electric', prefersReducedMotion());
    this.d.playerView.playHit(collider.tag === 'electric' ? 'electric' : 'normal');
    if (collider.tag === 'electric') this.d.heroFx.shockSparks(this.d.runtime.player.body.position, C.PLAYER_PHYSICS_R * 1.3);
    this.d.engine.audio.playSfx('hurt');
  }
}
