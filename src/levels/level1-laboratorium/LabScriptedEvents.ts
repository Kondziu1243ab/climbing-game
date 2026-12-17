import gsap from 'gsap';
import { Container, Graphics } from 'pixi.js';
import type { Engine } from '../../engine/Engine';
import type { Hero } from '../../hero';
import { recordLevelCompletion } from '../shared/ProgressStore';
import { LEVEL1_CONSTANTS } from './constants';
import { altToY } from './types';

export interface ScriptedEventCallbacks {
  onPrologueReady: () => void;
  onScientist1Notice: () => void;
  onWarningState: () => void;
  onAlarmState: () => void;
  onLockdownButton: () => void;
  onStartChase: () => void;
  onExitComplete: () => void;
}

/**
 * Orchestrates Stage 1 narrative & gameplay scripted events via GSAP timelines:
 *  - Prologue (tank lid opening, quake shake, bubble burst)
 *  - Altitude triggers (scientist notice, warning, alarm, lockdown)
 *  - Exit transition (Emergency Purge Valve -> Stage 2)
 */
export class LabScriptedEvents {
  public readonly tankLid = new Container();
  public readonly exitValve = new Container();
  public readonly fadeOverlay = new Graphics();

  private readonly valveLeftLatches = new Graphics();
  private readonly valveRightLatches = new Graphics();
  private readonly bubbleBurstLayer = new Container();

  private readonly engine: Engine;
  private readonly hero: Hero;
  private readonly callbacks: ScriptedEventCallbacks;

  private prologueTl: gsap.core.Timeline | null = null;
  private exitTl: gsap.core.Timeline | null = null;
  private lidOpen = false;
  private triggeredNotice = false;
  private triggeredWarning = false;
  private triggeredAlarm = false;
  private triggeredLockdown = false;
  private triggeredChase = false;
  private triggeredExit = false;

  constructor(engine: Engine, hero: Hero, callbacks: ScriptedEventCallbacks) {
    this.engine = engine;
    this.hero = hero;
    this.callbacks = callbacks;

    this.buildTankLid();
    this.buildExitValve();
    this.fadeOverlay.visible = false;
  }

  public getWorldContainer(): Container {
    const c = new Container();
    c.addChild(this.tankLid, this.exitValve, this.bubbleBurstLayer);
    return c;
  }

  public layoutScreen(width: number, height: number): void {
    this.fadeOverlay.clear();
    this.fadeOverlay.rect(0, 0, width, height).fill(0x03060d);
  }

  public isTankLidClosed(): boolean {
    return !this.lidOpen;
  }

  public playPrologue(skipPrologue: boolean): void {
    this.prologueTl?.kill();
    this.tankLid.rotation = 0;

    if (skipPrologue) {
      this.lidOpen = true;
      this.tankLid.rotation = -0.61;
      this.hero.setAnimationOverride(null);
      this.callbacks.onPrologueReady();
      return;
    }

    this.lidOpen = false;
    this.hero.setAnimationOverride('IDLE_TANK');
    this.hero.setEyeExpressionOverride('surprised');

    this.prologueTl = gsap.timeline();
    this.prologueTl
      .addLabel('quake', 0)
      .call(
        () => {
          this.engine.camera.addShake(4);
          this.engine.audio.playSfx('prologue_quake');
        },
        undefined,
        'quake',
      )
      .to(
        this.tankLid,
        {
          rotation: -0.61, // ~35 deg
          duration: 0.28,
          ease: 'back.out(1.6)',
          onStart: () => {
            this.lidOpen = true;
            this.spawnBubbleBurst(225, -145, 26);
          },
        },
        0.2,
      )
      .call(
        () => {
          this.hero.setAnimationOverride(null);
          this.hero.setEyeExpressionOverride(null);
          this.callbacks.onPrologueReady();
        },
        undefined,
        0.35,
      );
  }

  public checkAltitudeTriggers(altitudePx: number): void {
    if (!this.triggeredNotice && altitudePx >= LEVEL1_CONSTANTS.TRIGGERS.SCIENTIST_NOTICE) {
      this.triggeredNotice = true;
      this.callbacks.onScientist1Notice();
    }
    if (!this.triggeredWarning && altitudePx >= LEVEL1_CONSTANTS.TRIGGERS.WARNING_STATE) {
      this.triggeredWarning = true;
      this.callbacks.onWarningState();
    }
    if (!this.triggeredAlarm && altitudePx >= LEVEL1_CONSTANTS.TRIGGERS.ALARM_STATE) {
      this.triggeredAlarm = true;
      this.callbacks.onAlarmState();
    }
    if (!this.triggeredLockdown && altitudePx >= LEVEL1_CONSTANTS.TRIGGERS.LOCKDOWN_BUTTON) {
      this.triggeredLockdown = true;
      this.callbacks.onLockdownButton();
    }
    if (!this.triggeredChase && altitudePx >= LEVEL1_CONSTANTS.CHASE_TRIGGER_ALTITUDE) {
      this.triggeredChase = true;
      this.callbacks.onStartChase();
    }
  }

  public playExitTransition(elapsedSeconds: number, shrimpsCollected: number): void {
    if (this.triggeredExit) return;
    this.triggeredExit = true;
    this.exitTl?.kill();

    this.hero.cancelAim();
    this.hero.body.velocity.x = 0;
    this.hero.body.velocity.y = -420;
    this.hero.view.playLaunchStretch(1);
    this.engine.audio.playSfx('valve_purge');

    recordLevelCompletion(
      'level1-laboratorium',
      elapsedSeconds,
      shrimpsCollected,
      'level2-row-oceaniczny',
    );

    this.fadeOverlay.visible = true;
    this.fadeOverlay.alpha = 0;

    const proxy = {
      y: this.hero.body.position.y,
      zoom: this.engine.camera.zoom,
    };

    this.exitTl = gsap.timeline();
    this.exitTl
      .to(this.valveLeftLatches, { x: -55, duration: 0.35, ease: 'power3.out' }, 0)
      .to(this.valveRightLatches, { x: 55, duration: 0.35, ease: 'power3.out' }, 0)
      .call(() => this.spawnBubbleBurst(225, altToY(15000), 36), undefined, 0.05)
      .to(
        proxy,
        {
          y: altToY(15280),
          zoom: 0.9,
          duration: 1.1,
          ease: 'power2.out',
          onUpdate: () => {
            this.hero.body.position.y = proxy.y;
            this.engine.camera.zoom = proxy.zoom;
          },
        },
        0.2,
      )
      .to(this.valveLeftLatches, { x: 0, duration: 0.22, ease: 'power3.in' }, 1.25)
      .to(this.valveRightLatches, { x: 0, duration: 0.22, ease: 'power3.in' }, 1.25)
      .to(
        this.fadeOverlay,
        {
          alpha: 1,
          duration: 0.75,
          ease: 'power2.inOut',
        },
        1.45,
      )
      .call(() => {
        this.callbacks.onExitComplete();
      });
  }

  public resetFlags(startAltitudePx = 0): void {
    this.prologueTl?.kill();
    this.exitTl?.kill();
    this.fadeOverlay.visible = false;
    this.fadeOverlay.alpha = 0;
    this.engine.camera.zoom = 1;
    this.valveLeftLatches.x = 0;
    this.valveRightLatches.x = 0;

    this.triggeredNotice = startAltitudePx >= LEVEL1_CONSTANTS.TRIGGERS.SCIENTIST_NOTICE;
    this.triggeredWarning = startAltitudePx >= LEVEL1_CONSTANTS.TRIGGERS.WARNING_STATE;
    this.triggeredAlarm = startAltitudePx >= LEVEL1_CONSTANTS.TRIGGERS.ALARM_STATE;
    this.triggeredLockdown = startAltitudePx >= LEVEL1_CONSTANTS.TRIGGERS.LOCKDOWN_BUTTON;
    this.triggeredChase = startAltitudePx >= LEVEL1_CONSTANTS.CHASE_TRIGGER_ALTITUDE;
    this.triggeredExit = false;
  }

  private buildTankLid(): void {
    // Pivot at left edge of tank (x = 165, y = -150)
    this.tankLid.position.set(165, -150);
    const g = new Graphics()
      .roundRect(0, -10, 120, 12, 4)
      .fill(0x334155)
      .stroke({ width: 2, color: 0x52b7d8 });
    this.tankLid.addChild(g);
  }

  private buildExitValve(): void {
    this.exitValve.position.set(225, altToY(LEVEL1_CONSTANTS.EXIT_VALVE_ALTITUDE));
    const frame = new Graphics()
      .roundRect(-80, -24, 160, 48, 8)
      .fill({ color: 0x0f172a, alpha: 0.7 })
      .stroke({ width: 3, color: 0x38bdf8 });

    this.valveLeftLatches
      .roundRect(-72, -14, 68, 28, 4)
      .fill(0x334155)
      .stroke({ width: 2, color: 0xfbbf24 });
    this.valveRightLatches
      .roundRect(4, -14, 68, 28, 4)
      .fill(0x334155)
      .stroke({ width: 2, color: 0xfbbf24 });

    this.exitValve.addChild(frame, this.valveLeftLatches, this.valveRightLatches);
  }

  private spawnBubbleBurst(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const r = 2.5 + Math.random() * 4.5;
      const b = new Graphics()
        .circle(0, 0, r)
        .fill({ color: 0xe0f2fe, alpha: 0.75 })
        .stroke({ width: 1, color: 0x7dd3fc });
      b.position.set(x + (Math.random() - 0.5) * 80, y + (Math.random() - 0.5) * 20);
      this.bubbleBurstLayer.addChild(b);

      gsap.to(b, {
        y: b.y - (80 + Math.random() * 140),
        x: b.x + (Math.random() - 0.5) * 50,
        alpha: 0,
        duration: 0.55 + Math.random() * 0.45,
        ease: 'power2.out',
        onComplete: () => {
          b.destroy();
        },
      });
    }
  }

  public destroy(): void {
    this.prologueTl?.kill();
    this.exitTl?.kill();
    gsap.killTweensOf(this.bubbleBurstLayer.children);
  }
}
