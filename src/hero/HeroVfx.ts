import { Container, Graphics } from 'pixi.js';
import type { Vec2 } from '../physics/types';
import type { HeroDamageKind } from './types';

interface ActiveParticle {
  gfx: Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  lifetime: number;
  startScale: number;
  endScale: number;
  startAlpha: number;
  endAlpha: number;
  gravityY: number;
  drag: number;
  target?: Vec2;
  converge?: boolean;
}

/**
 * Self-contained VFX particle layer for Oktuś:
 * - Slingshot ink cone + air bubbles
 * - Wall suction ring
 * - Bounce droplets
 * - Shrimp pickup turquoise flash & converging sparks
 * - Damage shockwave & contextual sparks (generic / electric / sting)
 */
export class HeroVfx extends Container {
  private readonly particles: ActiveParticle[] = [];

  public emitLaunch(origin: Vec2, direction: Vec2, power: number, inkRatio: number): void {
    const backX = -direction.x;
    const backY = -direction.y;
    const baseAngle = Math.atan2(backY, backX);

    // 1. Dark ink cloud cone + bioluminescent turquoise rim
    const puffCount = 5 + Math.round(power * 3);
    for (let i = 0; i < puffCount; i++) {
      const spread = (Math.random() - 0.5) * 0.85;
      const angle = baseAngle + spread;
      const speed = (70 + Math.random() * 110) * (0.65 + power * 0.6);
      const radius = 5 + Math.random() * 6 + power * 3;
      const isGlowPuff = i % 2 === 0 && inkRatio > 0.05;

      const gfx = new Graphics()
        .circle(0, 0, radius)
        .fill({
          color: isGlowPuff ? 0x22d3ee : 0x071b2e,
          alpha: isGlowPuff ? 0.55 * inkRatio : 0.78,
        });
      if (isGlowPuff) {
        gfx.blendMode = 'add';
      }

      const x = origin.x + backX * 8 + (Math.random() - 0.5) * 6;
      const y = origin.y + backY * 8 + (Math.random() - 0.5) * 6;
      gfx.position.set(x, y);
      this.addChild(gfx);

      this.particles.push({
        gfx,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        lifetime: 0.36 + Math.random() * 0.24,
        startScale: 0.6,
        endScale: 1.9 + power * 0.5,
        startAlpha: 0.85,
        endAlpha: 0,
        gravityY: -18,
        drag: 3.8,
      });
    }

    // 2. 3-6 rising air bubbles
    const bubbleCount = 3 + Math.floor(Math.random() * 4);
    for (let i = 0; i < bubbleCount; i++) {
      const spread = (Math.random() - 0.5) * 1.1;
      const angle = baseAngle + spread;
      const speed = 55 + Math.random() * 95;
      const r = 1.8 + Math.random() * 2.4;

      const gfx = new Graphics()
        .circle(0, 0, r)
        .fill({ color: 0x7dd3fc, alpha: 0.25 })
        .stroke({ width: 1, color: 0xe0f2fe, alpha: 0.8 });

      const x = origin.x + backX * 10 + (Math.random() - 0.5) * 10;
      const y = origin.y + backY * 10 + (Math.random() - 0.5) * 10;
      gfx.position.set(x, y);
      this.addChild(gfx);

      this.particles.push({
        gfx,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        lifetime: 0.45 + Math.random() * 0.35,
        startScale: 0.8,
        endScale: 1.15,
        startAlpha: 0.9,
        endAlpha: 0,
        gravityY: -90,
        drag: 2.2,
      });
    }
  }

  public emitAttach(contactPoint: Vec2, normal: Vec2): void {
    // Water suction ring aligned to surface tangent
    const ring = new Graphics()
      .ellipse(0, 0, 14, 6)
      .stroke({ width: 2, color: 0x67f3ff, alpha: 0.85 });
    ring.rotation = Math.atan2(normal.y, normal.x) + Math.PI / 2;
    ring.position.set(contactPoint.x, contactPoint.y);
    this.addChild(ring);

    this.particles.push({
      gfx: ring,
      x: contactPoint.x,
      y: contactPoint.y,
      vx: normal.x * 8,
      vy: normal.y * 8,
      age: 0,
      lifetime: 0.26,
      startScale: 0.5,
      endScale: 1.65,
      startAlpha: 0.9,
      endAlpha: 0,
      gravityY: 0,
      drag: 2,
    });

    // 3 tiny bubbles along tangent
    const tx = -normal.y;
    const ty = normal.x;
    for (let i = -1; i <= 1; i++) {
      const gfx = new Graphics()
        .circle(0, 0, 2)
        .fill({ color: 0xbae6fd, alpha: 0.3 })
        .stroke({ width: 1, color: 0xe0f2fe, alpha: 0.75 });
      const x = contactPoint.x + tx * i * 6;
      const y = contactPoint.y + ty * i * 6;
      gfx.position.set(x, y);
      this.addChild(gfx);

      this.particles.push({
        gfx,
        x,
        y,
        vx: normal.x * 24 + tx * i * 28,
        vy: normal.y * 24 + ty * i * 28,
        age: 0,
        lifetime: 0.35 + Math.random() * 0.15,
        startScale: 0.7,
        endScale: 1.1,
        startAlpha: 0.85,
        endAlpha: 0,
        gravityY: -75,
        drag: 2.5,
      });
    }
  }

  public emitBounce(contactPoint: Vec2, normal: Vec2, isBouncePad: boolean): void {
    const color = isBouncePad ? 0x3ae8ff : 0xe0f2fe;
    const ring = new Graphics()
      .ellipse(0, 0, 15, 7)
      .stroke({ width: isBouncePad ? 2.6 : 1.8, color, alpha: 0.9 });
    ring.rotation = Math.atan2(normal.y, normal.x) + Math.PI / 2;
    ring.position.set(contactPoint.x, contactPoint.y);
    this.addChild(ring);

    this.particles.push({
      gfx: ring,
      x: contactPoint.x,
      y: contactPoint.y,
      vx: normal.x * 16,
      vy: normal.y * 16,
      age: 0,
      lifetime: 0.28,
      startScale: 0.6,
      endScale: isBouncePad ? 2.1 : 1.5,
      startAlpha: 0.9,
      endAlpha: 0,
      gravityY: 0,
      drag: 2,
    });

    const count = isBouncePad ? 6 : 4;
    const baseAngle = Math.atan2(normal.y, normal.x);
    for (let i = 0; i < count; i++) {
      const a = baseAngle + (Math.random() - 0.5) * 1.2;
      const spd = 50 + Math.random() * 80;
      const gfx = new Graphics()
        .circle(0, 0, isBouncePad ? 2.6 : 2)
        .fill({ color, alpha: 0.85 });
      gfx.position.set(contactPoint.x, contactPoint.y);
      this.addChild(gfx);

      this.particles.push({
        gfx,
        x: contactPoint.x,
        y: contactPoint.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        age: 0,
        lifetime: 0.3 + Math.random() * 0.2,
        startScale: 0.9,
        endScale: 0.3,
        startAlpha: 0.9,
        endAlpha: 0,
        gravityY: -45,
        drag: 3,
      });
    }
  }

  public emitShrimpPickup(shrimpPos: Vec2, heroPos: Vec2): void {
    // Expanding turquoise ring (16 -> 44 px in ~0.22 s)
    const ring = new Graphics()
      .circle(0, 0, 16)
      .stroke({ width: 2.5, color: 0x3ae8ff, alpha: 0.95 });
    ring.blendMode = 'add';
    ring.position.set(shrimpPos.x, shrimpPos.y);
    this.addChild(ring);

    this.particles.push({
      gfx: ring,
      x: shrimpPos.x,
      y: shrimpPos.y,
      vx: 0,
      vy: 0,
      age: 0,
      lifetime: 0.24,
      startScale: 1,
      endScale: 2.75,
      startAlpha: 0.95,
      endAlpha: 0,
      gravityY: 0,
      drag: 0,
    });

    // 6 bioluminescence sparks flying toward Oktuś
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
      const offset = 12 + Math.random() * 10;
      const x = shrimpPos.x + Math.cos(angle) * offset;
      const y = shrimpPos.y + Math.sin(angle) * offset;

      const gfx = new Graphics()
        .circle(0, 0, 2.8)
        .fill({ color: i % 2 === 0 ? 0x67f3ff : 0xfef08a, alpha: 0.95 });
      gfx.blendMode = 'add';
      gfx.position.set(x, y);
      this.addChild(gfx);

      this.particles.push({
        gfx,
        x,
        y,
        vx: Math.cos(angle) * 40,
        vy: Math.sin(angle) * 40,
        age: 0,
        lifetime: 0.26 + Math.random() * 0.08,
        startScale: 1.1,
        endScale: 0.4,
        startAlpha: 1,
        endAlpha: 0,
        gravityY: 0,
        drag: 1,
        target: heroPos,
        converge: true,
      });
    }
  }

  public emitHurt(position: Vec2, normal: Vec2, kind: HeroDamageKind): void {
    const ringColor = kind === 'electric' ? 0x93c5fd : kind === 'sting' ? 0xf472b6 : 0xff4d6d;
    const sparkColor = kind === 'electric' ? 0xe0f2fe : kind === 'sting' ? 0xf9a8d4 : 0xff8585;

    const ring = new Graphics()
      .circle(0, 0, 18)
      .stroke({ width: 3, color: ringColor, alpha: 0.95 });
    ring.blendMode = 'add';
    ring.position.set(position.x, position.y);
    this.addChild(ring);

    this.particles.push({
      gfx: ring,
      x: position.x,
      y: position.y,
      vx: 0,
      vy: 0,
      age: 0,
      lifetime: 0.24,
      startScale: 0.7,
      endScale: 2.3,
      startAlpha: 1,
      endAlpha: 0,
      gravityY: 0,
      drag: 0,
    });

    if (kind === 'electric') {
      // 2-3 flashing blue-white electric arcs wrapping Oktuś for 0.18 s
      for (let arc = 0; arc < 3; arc++) {
        const arcGfx = new Graphics();
        const a0 = (arc / 3) * Math.PI * 2 + Math.random() * 0.6;
        const r = 17 + Math.random() * 4;
        arcGfx.moveTo(Math.cos(a0) * r, Math.sin(a0) * r);
        for (let s = 1; s <= 3; s++) {
          const a = a0 + s * 0.55;
          const rr = r + (Math.random() - 0.5) * 8;
          arcGfx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        arcGfx.stroke({ width: 2.2, color: 0x7dd3fc, alpha: 0.95 });
        arcGfx.stroke({ width: 1, color: 0xf0f9ff, alpha: 1 });
        arcGfx.blendMode = 'add';
        arcGfx.position.set(position.x, position.y);
        this.addChild(arcGfx);

        this.particles.push({
          gfx: arcGfx,
          x: position.x,
          y: position.y,
          vx: 0,
          vy: 0,
          age: 0,
          lifetime: 0.18,
          startScale: 0.95,
          endScale: 1.15,
          startAlpha: 1,
          endAlpha: 0,
          gravityY: 0,
          drag: 0,
        });
      }
    }

    if (kind === 'electric') {
      // 2-3 flashing blue-white electric arcs wrapping Oktuś for 0.18 s
      for (let arc = 0; arc < 3; arc++) {
        const arcGfx = new Graphics();
        const a0 = (arc / 3) * Math.PI * 2 + Math.random() * 0.6;
        const r = 17 + Math.random() * 4;
        arcGfx.moveTo(Math.cos(a0) * r, Math.sin(a0) * r);
        for (let s = 1; s <= 3; s++) {
          const a = a0 + s * 0.55;
          const rr = r + (Math.random() - 0.5) * 8;
          arcGfx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        arcGfx.stroke({ width: 2.2, color: 0x7dd3fc, alpha: 0.95 });
        arcGfx.stroke({ width: 1, color: 0xf0f9ff, alpha: 1 });
        arcGfx.blendMode = 'add';
        arcGfx.position.set(position.x, position.y);
        this.addChild(arcGfx);

        this.particles.push({
          gfx: arcGfx,
          x: position.x,
          y: position.y,
          vx: 0,
          vy: 0,
          age: 0,
          lifetime: 0.18,
          startScale: 0.95,
          endScale: 1.15,
          startAlpha: 1,
          endAlpha: 0,
          gravityY: 0,
          drag: 0,
        });
      }
    }

    const baseAngle = Math.atan2(normal.y, normal.x);
    const sparkCount = kind === 'electric' ? 8 : 6;
    for (let i = 0; i < sparkCount; i++) {
      const a = baseAngle + (Math.random() - 0.5) * Math.PI * 1.4;
      const spd = 95 + Math.random() * 140;
      const gfx = new Graphics();

      if (kind === 'electric') {
        gfx
          .moveTo(-4, -2)
          .lineTo(0, 2)
          .lineTo(5, -3)
          .stroke({ width: 2, color: sparkColor, alpha: 1 });
      } else {
        gfx.circle(0, 0, 2.5 + Math.random() * 1.5).fill({ color: sparkColor, alpha: 0.95 });
      }
      gfx.blendMode = 'add';
      gfx.position.set(position.x, position.y);
      this.addChild(gfx);

      this.particles.push({
        gfx,
        x: position.x,
        y: position.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        age: 0,
        lifetime: 0.22 + Math.random() * 0.16,
        startScale: 1,
        endScale: 0.25,
        startAlpha: 1,
        endAlpha: 0,
        gravityY: 20,
        drag: 4,
      });
    }
  }

  public emitInkEmpty(position: Vec2): void {
    const ring = new Graphics()
      .circle(0, 0, 14)
      .stroke({ width: 2, color: 0x94a3b8, alpha: 0.75 });
    ring.position.set(position.x, position.y);
    this.addChild(ring);

    this.particles.push({
      gfx: ring,
      x: position.x,
      y: position.y,
      vx: 0,
      vy: 0,
      age: 0,
      lifetime: 0.22,
      startScale: 0.9,
      endScale: 1.55,
      startAlpha: 0.8,
      endAlpha: 0,
      gravityY: 0,
      drag: 0,
    });
  }

  public emitSwimBubble(position: Vec2, velocity: Vec2): void {
    const speed = Math.hypot(velocity.x, velocity.y);
    const nx = speed > 1 ? -velocity.x / speed : 0;
    const ny = speed > 1 ? -velocity.y / speed : 1;

    const r = 1.4 + Math.random() * 1.8;
    const gfx = new Graphics()
      .circle(0, 0, r)
      .fill({ color: 0x7dd3fc, alpha: 0.22 })
      .stroke({ width: 1, color: 0xe0f2fe, alpha: 0.65 });
    const x = position.x + nx * 12 + (Math.random() - 0.5) * 10;
    const y = position.y + ny * 12 + (Math.random() - 0.5) * 10;
    gfx.position.set(x, y);
    this.addChild(gfx);

    this.particles.push({
      gfx,
      x,
      y,
      vx: nx * 24 + (Math.random() - 0.5) * 16,
      vy: ny * 24 + (Math.random() - 0.5) * 16,
      age: 0,
      lifetime: 0.4 + Math.random() * 0.25,
      startScale: 0.8,
      endScale: 1.2,
      startAlpha: 0.75,
      endAlpha: 0,
      gravityY: -65,
      drag: 1.8,
    });
  }

  public emitJetSwirlBubble(position: Vec2): void {
    const angle = Math.random() * Math.PI * 2;
    const dist = 12 + Math.random() * 8;
    const r = 1.6 + Math.random() * 2.2;
    const gfx = new Graphics()
      .circle(0, 0, r)
      .fill({ color: 0xbae6fd, alpha: 0.28 })
      .stroke({ width: 1, color: 0xe0f2fe, alpha: 0.8 });
    const x = position.x + Math.cos(angle) * dist;
    const y = position.y + Math.sin(angle) * dist;
    gfx.position.set(x, y);
    this.addChild(gfx);

    this.particles.push({
      gfx,
      x,
      y,
      vx: -Math.sin(angle) * 32,
      vy: -55 + Math.cos(angle) * 18,
      age: 0,
      lifetime: 0.28 + Math.random() * 0.15,
      startScale: 0.85,
      endScale: 1.2,
      startAlpha: 0.85,
      endAlpha: 0,
      gravityY: -95,
      drag: 1.5,
    });
  }

  public update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      const t = Math.min(1, p.age / p.lifetime);

      if (p.converge && p.target) {
        const pull = 1 - Math.exp(-12 * dt);
        p.x += (p.target.x - p.x) * pull;
        p.y += (p.target.y - p.y) * pull;
      } else {
        p.vy += p.gravityY * dt;
        const damp = Math.exp(-p.drag * dt);
        p.vx *= damp;
        p.vy *= damp;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      p.gfx.position.set(p.x, p.y);
      const scale = p.startScale + (p.endScale - p.startScale) * t;
      p.gfx.scale.set(scale);
      p.gfx.alpha = p.startAlpha + (p.endAlpha - p.startAlpha) * t;

      if (p.age >= p.lifetime) {
        p.gfx.removeFromParent();
        p.gfx.destroy();
        this.particles.splice(i, 1);
      }
    }
  }

  public clear(): void {
    for (const p of this.particles) {
      p.gfx.removeFromParent();
      p.gfx.destroy();
    }
    this.particles.length = 0;
  }

  public override destroy(options?: Parameters<Container['destroy']>[0]): void {
    this.clear();
    super.destroy(options);
  }
}
