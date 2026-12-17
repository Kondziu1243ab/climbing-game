import gsap from 'gsap';
import { CanvasSource, Container, Graphics, MeshRope, Point, Texture } from 'pixi.js';
import type { Vec2 } from '../physics/types';
import type {
  HeroAnimationState,
  HeroEyeExpression,
  InkLevelTier,
} from './types';

const TENTACLE_COUNT = 6;
const TENTACLE_POINTS = 10;
const TENTACLE_LENGTH = 23;

let cachedTentacleTexture: Texture | null = null;

function getTentacleTexture(): Texture {
  if (cachedTentacleTexture) return cachedTentacleTexture;

  // High-DPI canvas (192x16 at resolution 2 => 96x8 logical px; MeshRope thickness = texture.height = 8 px)
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const midY = canvas.height / 2;

    // Tapered organic tentacle silhouette from base (x=0) to tip (x=width)
    ctx.beginPath();
    const steps = 24;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = t * canvas.width;
      const halfH = (1 - Math.pow(t, 0.85) * 0.78) * (midY - 0.5);
      if (i === 0) ctx.moveTo(x, midY - halfH);
      else ctx.lineTo(x, midY - halfH);
    }
    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      const x = t * canvas.width;
      const halfH = (1 - Math.pow(t, 0.85) * 0.78) * (midY - 0.5);
      ctx.lineTo(x, midY + halfH);
    }
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
    grad.addColorStop(0, '#ff8570');
    grad.addColorStop(0.55, '#f0685a');
    grad.addColorStop(0.9, '#d95358');
    grad.addColorStop(1, '#c4455d');
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle purple-coral ventral rim
    ctx.strokeStyle = 'rgba(130, 48, 86, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Tiny pale suckers along the inner edge
    ctx.fillStyle = 'rgba(255, 214, 204, 0.65)';
    for (let s = 1; s <= 5; s++) {
      const t = s / 6.2;
      const x = t * canvas.width;
      const yOffset = (1 - t * 0.75) * 3.2;
      ctx.beginPath();
      ctx.arc(x, midY + yOffset, 1.5 * (1 - t * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const source = new CanvasSource({
    resource: canvas,
    resolution: 2,
  });
  cachedTentacleTexture = new Texture({ source });
  return cachedTentacleTexture;
}

interface TentacleRig {
  rope: MeshRope;
  points: Point[];
  tipGlow: Graphics;
  baseX: number;
  baseY: number;
  spreadAngle: number;
  lengthScale: number;
  phase: number;
}

/**
 * Canonical PixiJS v8 visual representation of Oktuś (Obiekt #08).
 *
 * Layered strictly according to `designs/design-bohatera.md`:
 * 1. Bioluminescent glow layer (scales with ink reserve & ambient darkness)
 * 2. Flexible procedural MeshRope tentacles (6 tentacles with glowing sucker tips)
 * 3. Coral-peach mantle with purple shading, bioluminescent spots, squash & stretch, hurt flash
 * 4. Independent expressive eyes layer with gaze tracking, blinking, and emotional states
 */
export class HeroView extends Container {
  private readonly glowLayer = new Graphics();
  private readonly poseContainer = new Container();
  private readonly tentaclesLayer = new Container();
  private readonly squashContainer = new Container();
  private readonly mantleLayer = new Graphics();
  private readonly bioSpotsLayer = new Graphics();
  private readonly hurtOutline = new Graphics();
  private readonly eyesLayer = new Container();

  private readonly leftEyeContainer = new Container();
  private readonly rightEyeContainer = new Container();
  private readonly leftSclera = new Graphics();
  private readonly rightSclera = new Graphics();
  private readonly leftPupil = new Graphics();
  private readonly rightPupil = new Graphics();
  private readonly leftLid = new Graphics();
  private readonly rightLid = new Graphics();
  private readonly hurtXEyes = new Graphics();

  private readonly tentacles: TentacleRig[] = [];
  private readonly localScratch = new Point();

  private elapsed = 0;
  private animState: HeroAnimationState = 'ATTACHED';
  private eyeOverride: HeroEyeExpression | null = null;
  private activeEyeExpression: HeroEyeExpression = 'calm';

  private inkRatio = 1;
  private inkTier: InkLevelTier = 'full';
  private ambientDarkness = 0.25; // 0 = bright reef/surface, 1 = deep trench

  private aimPower = 0;
  private aimDir: Vec2 = { x: 0, y: -1 };
  private surfaceNormal: Vec2 = { x: 0, y: -1 };
  private velocity: Vec2 = { x: 0, y: 0 };
  private currentFlow: Vec2 = { x: 0, y: 0 };

  private invulnTimer = 0;
  private hurtFlashTimer = 0;
  private bounceSquashTimer = 0;

  private targetLookX = 0;
  private targetLookY = 0;
  private currentLookX = 0;
  private currentLookY = 0;
  private hasManualLookTarget = false;

  private blinkTimer = 2.6;
  private blinkAmount = 0;

  private squashTween: gsap.core.Tween | null = null;

  constructor() {
    super();

    this.buildGlow();
    this.buildTentacles();
    this.buildMantle();
    this.buildEyes();

    this.squashContainer.addChild(
      this.mantleLayer,
      this.bioSpotsLayer,
      this.hurtOutline,
      this.eyesLayer,
    );
    this.poseContainer.addChild(this.tentaclesLayer, this.squashContainer);
    this.addChild(this.glowLayer, this.poseContainer);
  }

  private buildGlow(): void {
    this.glowLayer
      .circle(0, -2, 54)
      .fill({ color: 0x22d3ee, alpha: 0.14 })
      .circle(0, -2, 34)
      .fill({ color: 0x3ae8ff, alpha: 0.24 });
    this.glowLayer.blendMode = 'add';
  }

  private buildTentacles(): void {
    const tex = getTentacleTexture();
    // 6 symmetrically fanned tentacles across the bottom of the 32 px mantle
    const baseXs = [-11.5, -7, -2.5, 2.5, 7, 11.5];
    const baseYs = [9, 12, 13, 13, 12, 9];
    const angles = [2.25, 1.9, 1.66, 1.48, 1.24, 0.89]; // radians (PI/2 = straight down)
    const lengths = [0.92, 1.04, 1.0, 1.0, 1.04, 0.92];

    for (let i = 0; i < TENTACLE_COUNT; i++) {
      const points: Point[] = [];
      for (let p = 0; p < TENTACLE_POINTS; p++) {
        const dist = (p / (TENTACLE_POINTS - 1)) * TENTACLE_LENGTH * lengths[i];
        points.push(
          new Point(
            baseXs[i] + Math.cos(angles[i]) * dist,
            baseYs[i] + Math.sin(angles[i]) * dist,
          ),
        );
      }

      const rope = new MeshRope({ texture: tex, points, textureScale: 0 });
      const tipGlow = new Graphics()
        .circle(0, 0, 2.1)
        .fill({ color: 0x67f3ff, alpha: 0.95 });
      tipGlow.blendMode = 'add';
      tipGlow.position.copyFrom(points[TENTACLE_POINTS - 1]);

      this.tentaclesLayer.addChild(rope, tipGlow);
      this.tentacles.push({
        rope,
        points,
        tipGlow,
        baseX: baseXs[i],
        baseY: baseYs[i],
        spreadAngle: angles[i],
        lengthScale: lengths[i],
        phase: i * 0.85,
      });
    }
  }

  private buildMantle(): void {
    // Visual silhouette ~32-35 px matching physicsRadius = 16 px
    // Subtle purple under-shadow + warm coral-peach rounded droplet mantle
    this.mantleLayer
      .ellipse(0, -2.5, 17, 18)
      .fill({ color: 0x9e4770, alpha: 0.5 })
      .ellipse(0, -4, 16, 17.5)
      .fill({ color: 0xff8a75 })
      // Cute rounded crown highlight
      .ellipse(-4.5, -10.5, 7, 5)
      .fill({ color: 0xffb8a8, alpha: 0.58 })
      // Subtle side cheek shadow
      .ellipse(7, -1, 5, 7)
      .fill({ color: 0xe6675c, alpha: 0.28 });

    // Bioluminescent turquoise dorsal spots
    this.bioSpotsLayer
      .circle(0, -16, 2.2)
      .fill({ color: 0x67f3ff, alpha: 0.98 })
      .circle(-6.5, -13.5, 1.8)
      .fill({ color: 0x3ae8ff, alpha: 0.92 })
      .circle(6.5, -13.5, 1.8)
      .fill({ color: 0x3ae8ff, alpha: 0.92 })
      .circle(-10.5, -8, 1.3)
      .fill({ color: 0x3ae8ff, alpha: 0.82 })
      .circle(10.5, -8, 1.3)
      .fill({ color: 0x3ae8ff, alpha: 0.82 });

    // Invulnerability / hurt red flash outline
    this.hurtOutline
      .ellipse(0, -3.5, 18, 19.5)
      .stroke({ width: 2.5, color: 0xff3b5c, alpha: 0.95 });
    this.hurtOutline.visible = false;
  }

  private buildEyes(): void {
    this.eyesLayer.position.set(0, -3);

    this.leftEyeContainer.position.set(-6.5, 0);
    this.rightEyeContainer.position.set(6.5, 0);

    this.leftSclera
      .circle(0, 0, 5.1)
      .fill({ color: 0xf8fafc })
      .stroke({ width: 1.2, color: 0x7c2d3e, alpha: 0.4 });

    this.rightSclera
      .circle(0, 0, 5.1)
      .fill({ color: 0xf8fafc })
      .stroke({ width: 1.2, color: 0x7c2d3e, alpha: 0.4 });

    this.drawPupil(this.leftPupil, 2.6);
    this.drawPupil(this.rightPupil, 2.6);

    this.leftEyeContainer.addChild(this.leftSclera, this.leftPupil, this.leftLid);
    this.rightEyeContainer.addChild(this.rightSclera, this.rightPupil, this.rightLid);

    // Classic 'X' hurt eyes overlay
    this.hurtXEyes
      .moveTo(-9.2, -2.8)
      .lineTo(-3.8, 2.8)
      .moveTo(-3.8, -2.8)
      .lineTo(-9.2, 2.8)
      .moveTo(3.8, -2.8)
      .lineTo(9.2, 2.8)
      .moveTo(9.2, -2.8)
      .lineTo(3.8, 2.8)
      .stroke({ width: 2.2, color: 0x071320, cap: 'round' });
    this.hurtXEyes.visible = false;

    this.eyesLayer.addChild(this.leftEyeContainer, this.rightEyeContainer, this.hurtXEyes);
  }

  private drawPupil(gfx: Graphics, radius: number): void {
    gfx
      .clear()
      .circle(0, 0, radius)
      .fill({ color: 0x071320 })
      .circle(-0.8, -0.9, radius * 0.35)
      .fill({ color: 0xffffff });
  }

  public setAnimationState(state: HeroAnimationState): void {
    if (this.animState === state) return;
    this.animState = state;
  }

  public getAnimationState(): HeroAnimationState {
    return this.animState;
  }

  public setEyeExpressionOverride(expression: HeroEyeExpression | null): void {
    this.eyeOverride = expression;
  }

  public getActiveEyeExpression(): HeroEyeExpression {
    return this.activeEyeExpression;
  }

  public setInkState(inkRatio: number, tier: InkLevelTier): void {
    this.inkRatio = Math.max(0, Math.min(1, inkRatio));
    this.inkTier = tier;
  }

  public setAmbientDarkness(darkness: number): void {
    this.ambientDarkness = Math.max(0, Math.min(1, darkness));
  }

  public setPhysicsContext(params: {
    velocity: Vec2;
    surfaceNormal: Vec2;
    aimPower: number;
    aimDir: Vec2;
    isAiming: boolean;
    invulnerabilityTimer: number;
    currentFlow?: Vec2;
  }): void {
    this.velocity.x = params.velocity.x;
    this.velocity.y = params.velocity.y;
    this.surfaceNormal.x = params.surfaceNormal.x;
    this.surfaceNormal.y = params.surfaceNormal.y;
    this.aimPower = params.aimPower;
    this.aimDir.x = params.aimDir.x;
    this.aimDir.y = params.aimDir.y;
    this.invulnTimer = params.invulnerabilityTimer;
    if (params.currentFlow) {
      this.currentFlow.x = params.currentFlow.x;
      this.currentFlow.y = params.currentFlow.y;
    } else {
      this.currentFlow.x = 0;
      this.currentFlow.y = 0;
    }

    if (params.isAiming && !this.hasManualLookTarget) {
      this.setGazeDirection(params.aimDir.x, params.aimDir.y);
    }
  }

  /**
   * Directs gaze toward a global stage point (used in tank idle or pointer tracking).
   */
  public lookAtGlobal(globalX: number, globalY: number): void {
    this.toLocal({ x: globalX, y: globalY }, undefined, this.localScratch);
    const dx = this.localScratch.x;
    const dy = this.localScratch.y + 3;
    const dist = Math.hypot(dx, dy);

    this.hasManualLookTarget = true;
    if (dist < 1) {
      this.targetLookX = 0;
      this.targetLookY = 0;
      return;
    }

    const maxOffset = 1.9;
    const factor = Math.min(1, dist / 120) * maxOffset;
    this.targetLookX = (dx / dist) * factor;
    this.targetLookY = (dy / dist) * factor;
  }

  public clearManualLookTarget(): void {
    this.hasManualLookTarget = false;
  }

  public setGazeDirection(dx: number, dy: number): void {
    const len = Math.hypot(dx, dy);
    if (len < 0.001) {
      this.targetLookX = 0;
      this.targetLookY = 0;
      return;
    }
    const maxOffset = 1.9;
    this.targetLookX = (dx / len) * maxOffset;
    this.targetLookY = (dy / len) * maxOffset;
  }

  // --- GSAP Procedural Accent Triggers ---

  public playLaunchStretch(power: number): void {
    this.squashTween?.kill();
    const stretchY = 1.18 + power * 0.18;
    const squashX = 1 / Math.sqrt(stretchY);
    this.squashContainer.scale.set(squashX, stretchY);
    this.squashTween = gsap.to(this.squashContainer.scale, {
      x: 1,
      y: 1,
      duration: 0.34,
      ease: 'elastic.out(1, 0.5)',
    });
  }

  public playAttachSquash(): void {
    this.squashTween?.kill();
    this.squashContainer.scale.set(1.22, 0.78);
    this.squashTween = gsap.to(this.squashContainer.scale, {
      x: 1,
      y: 1,
      duration: 0.28,
      ease: 'back.out(2.2)',
    });
  }

  public playBounceSquash(isBouncePad: boolean): void {
    this.squashTween?.kill();
    this.bounceSquashTimer = 0.22;
    const sx = isBouncePad ? 1.28 : 1.18;
    const sy = isBouncePad ? 0.72 : 0.82;
    this.squashContainer.scale.set(sx, sy);
    this.squashTween = gsap.to(this.squashContainer.scale, {
      x: 1,
      y: 1,
      duration: isBouncePad ? 0.34 : 0.24,
      ease: 'elastic.out(1, 0.45)',
    });
  }

  public playHurtReaction(): void {
    this.squashTween?.kill();
    this.hurtFlashTimer = 0.28;
    this.squashContainer.scale.set(0.7, 0.72);
    this.squashTween = gsap.to(this.squashContainer.scale, {
      x: 1,
      y: 1,
      duration: 0.32,
      ease: 'back.out(2)',
    });
  }

  public playStrugglePulse(): void {
    this.squashTween?.kill();
    this.squashContainer.scale.set(1.16, 0.86);
    this.squashTween = gsap.to(this.squashContainer.scale, {
      x: 1,
      y: 1,
      duration: 0.2,
      ease: 'back.out(2.5)',
    });
  }

  public playFinaleLanding(): void {
    this.squashTween?.kill();
    this.squashContainer.scale.set(1.24, 0.76);
    this.squashTween = gsap.to(this.squashContainer.scale, {
      x: 1,
      y: 1,
      duration: 0.42,
      ease: 'elastic.out(1, 0.55)',
    });
  }

  public update(dt: number): void {
    this.elapsed += dt;
    if (this.hurtFlashTimer > 0) this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);
    if (this.bounceSquashTimer > 0) {
      this.bounceSquashTimer = Math.max(0, this.bounceSquashTimer - dt);
    }

    this.updateDiegeticInkVisuals();
    this.updateInvulnerabilityVisuals();
    this.updatePoseOrientation(dt);
    this.updateTentacles(dt);
    this.updateEyes(dt);
  }

  private updateDiegeticInkVisuals(): void {
    // Design spec:
    // Full (70-100%): bright vivid glow, saturated coral body
    // Medium (36-69%): slightly softer
    // Low (1-35%): dim & gently pulsing
    // Empty (0%): glow turns off, mantle slightly pales
    const darkBoost = 0.65 + this.ambientDarkness * 0.75;

    if (this.inkTier === 'empty') {
      this.glowLayer.alpha = 0;
      this.bioSpotsLayer.alpha = 0.14;
      this.mantleLayer.tint = 0xd8c8cc; // subtly faded/pale coral
      for (const t of this.tentacles) {
        t.tipGlow.alpha = 0.08;
      }
      return;
    }

    this.mantleLayer.tint = 0xffffff;

    if (this.inkTier === 'low') {
      const warnPulse = 0.32 + Math.sin(this.elapsed * 9.5) * 0.25;
      this.glowLayer.alpha = Math.min(1, warnPulse * darkBoost);
      this.glowLayer.scale.set(0.76 + Math.sin(this.elapsed * 9.5) * 0.08);
      this.bioSpotsLayer.alpha = 0.38 + Math.sin(this.elapsed * 9.5) * 0.32;
      for (const t of this.tentacles) {
        t.tipGlow.alpha = 0.35 + Math.sin(this.elapsed * 9.5 + t.phase) * 0.3;
      }
      return;
    }

    const breath = 0.92 + Math.sin(this.elapsed * 2.5) * 0.08;
    const baseStrength = (this.inkTier === 'full' ? 0.78 : 0.56) + this.inkRatio * 0.25;
    this.glowLayer.alpha = Math.min(1, baseStrength * breath * darkBoost);
    this.glowLayer.scale.set(0.9 + this.inkRatio * 0.08 + Math.sin(this.elapsed * 2.5) * 0.04);
    this.bioSpotsLayer.alpha = (this.inkTier === 'full' ? 0.92 : 0.7) * breath;
    for (const t of this.tentacles) {
      t.tipGlow.alpha = (this.inkTier === 'full' ? 0.9 : 0.65) * breath;
    }
  }

  private updateInvulnerabilityVisuals(): void {
    if (this.invulnTimer > 0) {
      const flicker = Math.sin(this.elapsed * 32) > 0 ? 1 : 0.38;
      this.poseContainer.alpha = flicker;
      this.hurtOutline.visible = true;
      this.hurtOutline.alpha = this.hurtFlashTimer > 0 ? 0.95 : 0.55 * flicker;
    } else {
      this.poseContainer.alpha = 1;
      this.hurtOutline.visible = false;
    }
  }

  private updatePoseOrientation(dt: number): void {
    let targetRot = 0;
    let targetPosX = 0;
    let targetPosY = 0;
    let idleScaleX = 1;
    let idleScaleY = 1;

    switch (this.animState) {
      case 'IDLE_TANK': {
        targetRot = Math.sin(this.elapsed * 1.4) * 0.05;
        idleScaleX = 1 + Math.sin(this.elapsed * 2.4) * 0.03;
        idleScaleY = 1 - Math.sin(this.elapsed * 2.4) * 0.03;
        break;
      }
      case 'ATTACHED': {
        targetRot = Math.atan2(this.surfaceNormal.y, this.surfaceNormal.x) + Math.PI / 2;
        // Gently flatten slightly against wall & breathe
        const breath = Math.sin(this.elapsed * 3.0) * 0.035;
        idleScaleX = 1.06 + breath;
        idleScaleY = 0.92 - breath;
        break;
      }
      case 'AIMING': {
        targetRot = Math.atan2(this.aimDir.y, this.aimDir.x) + Math.PI / 2;
        // Squash opposite shot vector proportional to power
        idleScaleX = 1 + this.aimPower * 0.24;
        idleScaleY = 1 - this.aimPower * 0.26;
        // Slight recoil pull-back opposite aimDir
        const pullOffset = this.aimPower * 4.5;
        targetPosX = -Math.sin(targetRot) * pullOffset;
        targetPosY = Math.cos(targetRot) * pullOffset;
        break;
      }
      case 'SWIMMING': {
        const speed = Math.hypot(this.velocity.x, this.velocity.y);
        if (speed > 25) {
          const velAngle = Math.atan2(this.velocity.y, this.velocity.x) + Math.PI / 2;
          // Dampen upside-down flips when falling downward gently
          if (this.velocity.y > 40 && Math.abs(this.velocity.x) < 160) {
            targetRot = Math.max(-0.45, Math.min(0.45, this.velocity.x / 220));
          } else {
            targetRot = velAngle;
          }
        }
        break;
      }
      case 'HURT_KNOCKBACK': {
        targetRot = Math.sin(this.elapsed * 28) * 0.22;
        break;
      }
      case 'TRAPPED_IN_NET': {
        targetRot = Math.sin(this.elapsed * 22) * 0.1;
        targetPosX = Math.sin(this.elapsed * 35) * 1.4;
        targetPosY = Math.cos(this.elapsed * 29) * 1.1;
        idleScaleX = 0.92;
        idleScaleY = 1.08;
        break;
      }
      case 'FINALE': {
        targetRot = 0;
        const slowBreath = Math.sin(this.elapsed * ((Math.PI * 2) / 2.8));
        idleScaleX = 1.05 + slowBreath * 0.035;
        idleScaleY = 0.93 - slowBreath * 0.035;
        break;
      }
    }

    // Shortest-angle lerp for smooth rotation
    let diff = targetRot - this.poseContainer.rotation;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const rotRate = this.animState === 'AIMING' ? 20 : 12;
    this.poseContainer.rotation += diff * Math.min(1, dt * rotRate);

    this.poseContainer.position.set(
      this.poseContainer.position.x + (targetPosX - this.poseContainer.position.x) * Math.min(1, dt * 16),
      this.poseContainer.position.y + (targetPosY - this.poseContainer.position.y) * Math.min(1, dt * 16),
    );

    if (!this.squashTween || !this.squashTween.isActive()) {
      const sRate = Math.min(1, dt * 14);
      this.squashContainer.scale.set(
        this.squashContainer.scale.x + (idleScaleX - this.squashContainer.scale.x) * sRate,
        this.squashContainer.scale.y + (idleScaleY - this.squashContainer.scale.y) * sRate,
      );
    }
  }

  private updateTentacles(dt: number): void {
    const speed = Math.hypot(this.velocity.x, this.velocity.y);
    const flowMag = Math.hypot(this.currentFlow.x, this.currentFlow.y);

    for (let tIdx = 0; tIdx < this.tentacles.length; tIdx++) {
      const rig = this.tentacles[tIdx];
      const normIndex = (tIdx / (TENTACLE_COUNT - 1)) * 2 - 1; // -1 .. +1
      const totalLen = TENTACLE_LENGTH * rig.lengthScale;

      for (let p = 0; p < TENTACLE_POINTS; p++) {
        const u = p / (TENTACLE_POINTS - 1); // 0 at base, 1 at tip
        let px = rig.baseX;
        let py = rig.baseY;

        if (this.animState === 'ATTACHED') {
          // Spread outward flush along wall/floor surface (contact plane at ~15.5 px)
          const spreadX = normIndex * (8 + u * 16);
          const archY = Math.sin(u * Math.PI) * -3.5 + u * 3.0;
          const breathWave = Math.sin(this.elapsed * 2.8 + rig.phase + u * 2.5) * 1.1 * u;
          px = rig.baseX * (1 - u * 0.3) + spreadX + breathWave;
          py = Math.min(15.5, rig.baseY + archY);
        } else if (this.animState === 'AIMING') {
          // Pulled taut behind like bowstrings proportional to aimPower
          const tautSpread = normIndex * (1 - this.aimPower * 0.45) * u * 12;
          const pullStretch = totalLen * (0.95 + this.aimPower * 0.35) * u;
          const microTremor =
            this.aimPower > 0.65
              ? Math.sin(this.elapsed * 32 + rig.phase + u * 4) * 1.2 * this.aimPower * u
              : 0;
          px = rig.baseX + tautSpread + microTremor;
          py = rig.baseY + pullStretch;
        } else if (this.animState === 'HURT_KNOCKBACK') {
          // Tightly curled inward with shock jitter
          const curlAngle = rig.spreadAngle + normIndex * -0.9 * u;
          const r = totalLen * 0.68 * u;
          const jitter = Math.sin(this.elapsed * 42 + rig.phase + p) * 2.1 * u;
          px = rig.baseX + Math.cos(curlAngle) * r + jitter;
          py = rig.baseY + Math.sin(curlAngle) * r + jitter * 0.5;
        } else if (this.animState === 'TRAPPED_IN_NET') {
          // Tangled inward-outward spasm
          const angle = rig.spreadAngle + Math.sin(this.elapsed * 16 + rig.phase) * 0.45 * u;
          const r = totalLen * 0.85 * u;
          px = rig.baseX + Math.cos(angle) * r;
          py = rig.baseY + Math.sin(angle) * r;
        } else if (this.animState === 'FINALE') {
          // Relaxed horizontal spread resting on wet sand
          const spreadX = normIndex * (10 + u * 17);
          const settleY = Math.sin(u * Math.PI * 0.7) * -2 + u * 4.5;
          const gentleDrift = Math.sin(this.elapsed * 1.6 + rig.phase + u * 2) * 0.9 * u;
          px = rig.baseX + spreadX + gentleDrift;
          py = rig.baseY + settleY;
        } else {
          // IDLE_TANK & SWIMMING: fluid organic trailing wave
          const waveSpeed =
            this.animState === 'SWIMMING'
              ? 4.6 + Math.min(6, speed / 120) + Math.min(4, flowMag / 120)
              : 3.1;
          const waveAmp =
            this.animState === 'SWIMMING' ? 2.4 + Math.min(3.5, speed / 220) : 3.2;

          // When swimming fast, tentacles stream straighter behind the head
          const streamFactor = this.animState === 'SWIMMING' ? Math.min(1, speed / 350) : 0;
          const angle =
            rig.spreadAngle * (1 - streamFactor * 0.45) + (Math.PI / 2) * (streamFactor * 0.45);
          const r = totalLen * (1 + streamFactor * 0.14) * u;
          const wave = Math.sin(this.elapsed * waveSpeed + rig.phase - u * 3.4) * waveAmp * u;

          // Perp offset for the sinusoidal whip wave
          const perpX = -Math.sin(angle);
          const perpY = Math.cos(angle);
          px = rig.baseX + Math.cos(angle) * r + perpX * wave;
          py = rig.baseY + Math.sin(angle) * r + perpY * wave;
        }

        const pt = rig.points[p];
        const blend = Math.min(1, dt * 22);
        pt.x += (px - pt.x) * blend;
        pt.y += (py - pt.y) * blend;
      }

      const tip = rig.points[TENTACLE_POINTS - 1];
      rig.tipGlow.position.set(tip.x, tip.y);
    }
  }

  private resolveEyeExpression(): HeroEyeExpression {
    if (this.eyeOverride) return this.eyeOverride;

    if (this.hurtFlashTimer > 0.08) return 'hurt_x';
    if (this.animState === 'HURT_KNOCKBACK') return 'scared';
    if (this.bounceSquashTimer > 0.05) return 'surprised';
    if (this.animState === 'AIMING') return 'focused';
    if (this.animState === 'TRAPPED_IN_NET') return 'focused';
    if (this.animState === 'FINALE') return 'warm';
    if (this.animState === 'SWIMMING') {
      if (this.velocity.y > 230) return 'worried';
      return 'wide';
    }
    return 'calm';
  }

  private updateEyes(dt: number): void {
    const expr = this.resolveEyeExpression();
    this.activeEyeExpression = expr;

    // Periodic natural blink in calm / warm / idle states
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinkTimer = 2.4 + Math.random() * 2.8;
      this.blinkAmount = 1;
    }
    if (this.blinkAmount > 0) {
      this.blinkAmount = Math.max(0, this.blinkAmount - dt * 7.5);
    }

    // Automatic gaze target if not manually overridden by pointer tracking
    if (!this.hasManualLookTarget) {
      if (this.animState === 'AIMING') {
        this.setGazeDirection(this.aimDir.x, this.aimDir.y);
      } else if (this.animState === 'SWIMMING' && Math.hypot(this.velocity.x, this.velocity.y) > 20) {
        this.setGazeDirection(this.velocity.x, this.velocity.y);
      } else if (this.animState === 'FINALE') {
        this.setGazeDirection(0.65, -0.35);
      } else if (this.animState === 'ATTACHED') {
        this.setGazeDirection(this.surfaceNormal.x, this.surfaceNormal.y - 0.35);
      } else {
        this.targetLookX = Math.sin(this.elapsed * 0.9) * 0.7;
        this.targetLookY = Math.cos(this.elapsed * 0.7) * 0.4;
      }
    }

    const lookLerp = Math.min(1, dt * 12);
    this.currentLookX += (this.targetLookX - this.currentLookX) * lookLerp;
    this.currentLookY += (this.targetLookY - this.currentLookY) * lookLerp;

    // Transform world gaze into local eyes space when poseContainer is rotated
    const cos = Math.cos(-this.poseContainer.rotation);
    const sin = Math.sin(-this.poseContainer.rotation);
    const localLookX = this.hasManualLookTarget
      ? this.currentLookX
      : this.currentLookX * cos - this.currentLookY * sin;
    const localLookY = this.hasManualLookTarget
      ? this.currentLookY
      : this.currentLookX * sin + this.currentLookY * cos;

    this.leftPupil.position.set(localLookX, localLookY);
    this.rightPupil.position.set(localLookX, localLookY);

    // Apply expression geometry
    const isHurtX = expr === 'hurt_x';
    this.leftEyeContainer.visible = !isHurtX;
    this.rightEyeContainer.visible = !isHurtX;
    this.hurtXEyes.visible = isHurtX;

    this.leftLid.clear();
    this.rightLid.clear();

    if (isHurtX) return;

    let eyeScale = 1;
    let pupilScale = 1;

    switch (expr) {
      case 'focused':
        eyeScale = 0.96;
        pupilScale = 0.92;
        // Determined angled brow/eyelid slant
        this.leftLid
          .moveTo(-6, -5)
          .lineTo(6, -1.2)
          .lineTo(6, -7)
          .lineTo(-6, -7)
          .closePath()
          .fill({ color: 0xff8a75 });
        this.rightLid
          .moveTo(-6, -1.2)
          .lineTo(6, -5)
          .lineTo(6, -7)
          .lineTo(-6, -7)
          .closePath()
          .fill({ color: 0xff8a75 });
        break;
      case 'wide':
      case 'surprised':
        eyeScale = expr === 'surprised' ? 1.18 : 1.1;
        pupilScale = expr === 'surprised' ? 0.78 : 1.05;
        break;
      case 'scared':
        eyeScale = 1.16;
        pupilScale = 0.65;
        break;
      case 'worried':
        eyeScale = 1.06;
        pupilScale = 0.9;
        // Worried inner-raised brows
        this.leftLid
          .moveTo(-6, -2.4)
          .lineTo(5.5, -5.2)
          .lineTo(5.5, -7)
          .lineTo(-6, -7)
          .closePath()
          .fill({ color: 0xff8a75 });
        this.rightLid
          .moveTo(-5.5, -5.2)
          .lineTo(6, -2.4)
          .lineTo(6, -7)
          .lineTo(-5.5, -7)
          .closePath()
          .fill({ color: 0xff8a75 });
        break;
      case 'warm':
        eyeScale = 1.12;
        pupilScale = 1.15;
        // Gentle happy lower-cheek arc
        this.leftLid
          .arc(0, 4.5, 5.2, Math.PI * 1.15, Math.PI * 1.85)
          .stroke({ width: 1.8, color: 0xd95358, alpha: 0.7 });
        this.rightLid
          .arc(0, 4.5, 5.2, Math.PI * 1.15, Math.PI * 1.85)
          .stroke({ width: 1.8, color: 0xd95358, alpha: 0.7 });
        break;
      case 'calm':
      default: {
        // Apply natural blink on calm state
        const blinkY = Math.sin(this.blinkAmount * Math.PI);
        if (blinkY > 0.08) {
          this.leftEyeContainer.scale.set(1, Math.max(0.12, 1 - blinkY * 0.9));
          this.rightEyeContainer.scale.set(1, Math.max(0.12, 1 - blinkY * 0.9));
          return;
        }
        break;
      }
    }

    this.leftEyeContainer.scale.set(eyeScale);
    this.rightEyeContainer.scale.set(eyeScale);
    this.leftPupil.scale.set(pupilScale);
    this.rightPupil.scale.set(pupilScale);
  }

  public override destroy(options?: Parameters<Container['destroy']>[0]): void {
    this.squashTween?.kill();
    this.squashTween = null;
    gsap.killTweensOf([this.squashContainer.scale, this.poseContainer, this]);
    super.destroy(options);
  }
}
