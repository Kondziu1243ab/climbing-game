import { BLEND_MODES, Color, Container, FillGradient, Graphics, Sprite } from 'pixi.js';
import gsap from 'gsap';
import { lightTextures } from '../../../art/lightTextures';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { AnimClock } from '../../../anim/AnimClock';
import type { LightSource } from '../../../game/light/LightField';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import type { WorldVfx } from '../../../vfx/WorldVfx';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { trenchBackdropTextures, type TrenchBackdropTextures } from '../art/backdropTextures';
import { RESCUE_ART } from '../art/trenchPalette';
import { REEF_Y } from '../data/level2Map';
import { rand } from './backdropLooks';

/** Where the reef spreads (world X): wide, so the zoomed-out camera sees it end to end. */
const REEF_X0 = -760;
const REEF_X1 = 1210;
const REEF_BASE = REEF_Y + 220;

/** The probe's light on the darkness: a big soft hole round it, and a smaller one where it looks. */
const PROBE_LIGHT_R = 560;
const PROBE_AHEAD_R = 280;

/** Light rays fanning out of the lamp: angle offsets from the beam (radians) and how long each is. */
const RAYS: readonly { off: number; len: number; alpha: number }[] = [
  { off: -0.34, len: 4.6, alpha: 0.13 },
  { off: 0, len: 7.4, alpha: 0.16 },
  { off: 0.3, len: 5.2, alpha: 0.12 },
];

/**
 * The finale of Level 2 (the hero's rescue): the probe of the depths — the little light that crossed
 * the far background all along — comes for the hero, and carries them up toward the coral reef that
 * glows in the distance. Drawn over the darkness, in both graphics looks (it is a cutscene, like the
 * moray's silhouettes); the probe is one baked sprite plus soft glows, the reef a one-off drawing.
 *
 * The motion is GSAP on the world clock (so it stops with the pause): the lamp flickers on like a
 * faulty neon, the glow and the thrusters pulse in loops, the probe bobs while it waits, boarding
 * sends a shockwave through the water and a burst of bubbles, then the light rays fan out, a bubble
 * trail streams behind and the reef rises out of the dark with its coral layers swaying.
 */
export class RescueView {
  public readonly container = new Container({ label: 'rescue' });

  private readonly tex: TrenchBackdropTextures;
  private readonly probe = new Container();
  private readonly body: Sprite;
  private readonly lampGlow: Sprite;
  private readonly beam: Sprite;
  private readonly rays: Sprite[];
  private readonly aura: Sprite;
  private readonly exhaust: Sprite;
  private readonly shock: Sprite;
  private readonly reef = new Container({ label: 'reef' });
  private readonly reefLayers: [Container, Container, Container];
  private readonly reefGlow: Sprite;
  private elapsed = 0;
  private trailT = 0;
  private lastPhase = 'idle';
  /** Values the GSAP tweens drive (multipliers and offsets applied each frame). */
  private readonly fx = { lampOn: 0, pulse: 1, flicker: 1, burst: 0, bobY: 0, bobR: 0, rays: 0, reveal: 0, shock: 0 };
  private loops: gsap.core.Animation[] = [];

  constructor(
    private readonly runtime: GameplayRuntime,
    textures: TextureFactory,
    private readonly clock: AnimClock,
    private readonly vfx: WorldVfx,
  ) {
    this.tex = trenchBackdropTextures(textures);
    const light = lightTextures(textures);

    this.reefGlow = new Sprite({ texture: this.tex.soft, anchor: 0.5, blendMode: 'add' as BLEND_MODES, tint: RESCUE_ART.haze });
    this.reefGlow.position.set((REEF_X0 + REEF_X1) / 2, REEF_Y - 160);
    this.reefGlow.scale.set(((REEF_X1 - REEF_X0) / 66) * 0.9, 24);
    const drawings: [Graphics, Graphics, Graphics] = [new Graphics(), new Graphics(), new Graphics()];
    drawReef(drawings);
    // Each layer sways about the foot of the reef, a little differently.
    this.reefLayers = [new Container(), new Container(), new Container()];
    this.reefLayers.forEach((layer, i) => {
      layer.pivot.set((REEF_X0 + REEF_X1) / 2, REEF_BASE);
      layer.position.set((REEF_X0 + REEF_X1) / 2, REEF_BASE);
      layer.addChild(drawings[i]);
    });
    this.reef.addChild(this.reefGlow, ...this.reefLayers);
    this.reef.visible = false;

    this.aura = new Sprite({ texture: this.tex.soft, anchor: 0.5, blendMode: 'add' as BLEND_MODES, tint: RESCUE_ART.lamp });
    this.beam = new Sprite({ texture: light.beam, anchor: { x: 0, y: 0.5 }, blendMode: 'add' as BLEND_MODES, tint: RESCUE_ART.lamp });
    this.rays = RAYS.map(() => new Sprite({ texture: light.beam, anchor: { x: 0, y: 0.5 }, blendMode: 'add' as BLEND_MODES, tint: RESCUE_ART.haze }));
    this.body = new Sprite({ texture: this.tex.rescue, anchor: 0.5, tint: RESCUE_ART.body });
    this.lampGlow = new Sprite({ texture: this.tex.soft, anchor: 0.5, blendMode: 'add' as BLEND_MODES, tint: RESCUE_ART.lamp });
    this.exhaust = new Sprite({ texture: this.tex.soft, anchor: 0.5, blendMode: 'add' as BLEND_MODES, tint: RESCUE_ART.thruster });
    this.shock = new Sprite({ texture: this.tex.soft, anchor: 0.5, blendMode: 'add' as BLEND_MODES, tint: RESCUE_ART.lamp });
    // The sprite's nose is at +x; the probe container is flipped so the nose points left.
    this.lampGlow.position.set(54, 0);
    this.exhaust.position.set(-78, 0);
    this.probe.addChild(this.body, this.lampGlow, this.exhaust);
    this.probe.visible = false;
    this.beam.visible = false;
    this.aura.visible = false;
    this.shock.visible = false;
    for (const ray of this.rays) ray.visible = false;
    this.container.addChild(this.reef, this.aura, ...this.rays, this.beam, this.probe, this.shock);
  }

  /** Lamp brightness now (the script's approach times the neon flicker-on). */
  private lampLevel(lamp: number): number {
    return lamp * this.fx.lampOn;
  }

  /** The probe's lights for the darkness view (an empty list while it is not there). */
  public addLights(out: LightSource[]): void {
    const ride = this.runtime.rescue;
    if (!ride || !ride.active) return;
    const lamp = this.lampLevel(ride.lamp) * this.fx.pulse;
    if (lamp <= 0.01) return;
    const { angle, glance } = beamLook(ride);
    out.push({ x: ride.probe.x, y: ride.probe.y, r: PROBE_LIGHT_R * lamp, a: 1 });
    out.push({
      x: ride.probe.x + Math.cos(angle) * 340,
      y: ride.probe.y + Math.sin(angle) * 340,
      r: PROBE_AHEAD_R * lamp,
      a: 0.8,
    });
    // Looking back at the wreck: its lamp reaches far down, so the ship below shows in the dark.
    if (glance > 0.01) {
      out.push({ x: ride.probe.x + Math.cos(angle) * 760, y: ride.probe.y + Math.sin(angle) * 760, r: 520 * glance, a: 0.95 * glance });
    }
  }

  public update(dt: number, band: WorldBand, reducedMotion: boolean): void {
    const ride = this.runtime.rescue;
    if (!ride || !ride.active) {
      if (this.lastPhase !== 'idle') this.reset();
      return;
    }
    if (ride.phase !== this.lastPhase) this.onPhase(ride.phase, reducedMotion);
    this.lastPhase = ride.phase;
    const fx = this.fx;
    this.probe.visible = true;
    this.beam.visible = true;
    this.aura.visible = true;
    // The reef rises out of the dark once the ride starts, and brightens as the probe nears it.
    const reefA = Math.min(1, ride.rideU * 1.5) * fx.reveal;
    this.reef.visible = reefA > 0.01 && inBand(band, REEF_Y - 900, REEF_Y + 700);
    this.elapsed += dt;
    this.reef.alpha = reefA;
    this.reef.y = (1 - fx.reveal) * 220;
    this.reefGlow.alpha = 0.55 + 0.12 * (reducedMotion ? 0 : Math.sin(this.elapsed * 0.8));

    const { probe, rot, facing } = ride;
    this.probe.position.set(probe.x, probe.y + fx.bobY);
    this.probe.rotation = rot + fx.bobR;
    this.probe.scale.set(facing, 1);
    const lamp = this.lampLevel(ride.lamp);
    const glow = lamp * fx.pulse;
    this.lampGlow.alpha = 0.9 * glow;
    this.lampGlow.scale.set(1.1 + 0.18 * (fx.pulse - 1) + 0.25 * fx.burst);
    // Thrusters: strong while it climbs (a burst on take-off), a faint idle otherwise.
    const climbing = ride.phase === 'ride';
    this.exhaust.alpha = (climbing ? 0.5 : 0.14) * fx.flicker + 0.4 * fx.burst;
    this.exhaust.scale.set((climbing ? 0.9 : 0.55) * fx.flicker + 1.4 * fx.burst);

    // A soft halo round the probe, and the lamp's beam along its nose (sweeping while it looks around).
    this.aura.position.set(probe.x, probe.y + fx.bobY);
    this.aura.scale.set(11 * (0.96 + 0.04 * fx.pulse));
    this.aura.alpha = 0.22 * glow;
    const sweep = ride.phase !== 'ride' && !reducedMotion ? Math.sin(this.elapsed * 1.7) * 0.22 : 0;
    const look = beamLook(ride).angle + sweep;
    const lx = probe.x + Math.cos(look) * 70;
    const ly = probe.y + fx.bobY + Math.sin(look) * 70;
    this.beam.position.set(lx, ly);
    this.beam.rotation = look;
    this.beam.scale.set(6.5, 3.2);
    this.beam.alpha = 0.34 * glow;
    // Rays: a wider, fainter fan that appears once the probe is carrying the hero.
    this.rays.forEach((ray, i) => {
      const def = RAYS[i];
      ray.visible = fx.rays > 0.01;
      ray.position.set(lx, ly);
      ray.rotation = look + def.off;
      ray.scale.set(def.len, 2.4 + 0.5 * i);
      ray.alpha = def.alpha * fx.rays * glow;
    });
    // The take-off shockwave: a ring of light spreading from where the hero sat down.
    this.shock.visible = fx.shock > 0.01;
    if (this.shock.visible) {
      this.shock.position.set(ride.hero.x, ride.hero.y);
      this.shock.scale.set(2 + (1 - fx.shock) * 16);
      this.shock.alpha = 0.7 * fx.shock;
    }
    if (!reducedMotion) this.trail(dt, ride.phase, probe.x, probe.y, rot);
  }

  /** A stream of bubbles behind the thrusters (fewer while it only hovers). */
  private trail(dt: number, phase: string, x: number, y: number, rot: number): void {
    this.trailT -= dt;
    if (this.trailT > 0) return;
    const climbing = phase === 'ride';
    this.trailT = climbing ? 0.045 : phase === 'wait' ? 0.28 : 0.1;
    // The exhaust sits behind the nose (nose points left, so behind is to the right).
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const bx = x + 78 * c;
    const by = y + 78 * s;
    const down = climbing ? 150 : 40;
    this.vfx.streamBubble(bx + (Math.random() - 0.5) * 14, by + (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 30 + 40 * c, down * 0.4 + 40 * s, climbing ? -60 : -25, climbing ? 1.5 : 1.1, 0.5 + Math.random() * 0.5, 0.7);
  }

  /** The probe changed phase: start (or stop) the animations that belong to it. */
  private onPhase(phase: string, reducedMotion: boolean): void {
    const fx = this.fx;
    const clock = this.clock;
    if (phase === 'approach') {
      this.stopLoops();
      Object.assign(fx, { lampOn: 0, pulse: 1, flicker: 1, burst: 0, bobY: 0, bobR: 0, rays: 0, reveal: 0, shock: 0 });
      // The lamp stutters on like a faulty neon, then steadies.
      if (reducedMotion) fx.lampOn = 1;
      else {
        this.loops.push(
          clock.add(
            gsap
              .timeline({ delay: 0.5 })
              .to(fx, { lampOn: 0.55, duration: 0.07 })
              .to(fx, { lampOn: 0.05, duration: 0.09 })
              .to(fx, { lampOn: 0.8, duration: 0.06 })
              .to(fx, { lampOn: 0.15, duration: 0.1 })
              .to(fx, { lampOn: 1, duration: 0.7, ease: 'power2.out' }),
          ),
        );
        this.startLoops();
      }
    } else if (phase === 'wait') {
      if (reducedMotion) return;
      // Hovering: a gentle bob and roll, as if holding station against the current.
      this.loops.push(
        clock.to(fx, { bobY: 5, duration: 1.7, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
        clock.to(fx, { bobR: 0.03, duration: 2.3, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
      );
    } else if (phase === 'ride') {
      // Settle the bob (the probe lifts the hero), flash a shockwave, fire the thrusters, fan the rays
      // out and raise the reef.
      this.loops.push(clock.to(fx, { bobY: 0, bobR: 0, duration: 0.6, ease: 'power2.out', overwrite: 'auto' }));
      if (reducedMotion) {
        Object.assign(fx, { rays: 1, reveal: 1 });
        return;
      }
      const ride = this.runtime.rescue!;
      this.vfx.bubbles(ride.hero.x, ride.hero.y + 10, 14, 1, 0, 30, 40);
      this.loops.push(
        clock.fromTo(fx, { shock: 1 }, { shock: 0, duration: 1.0, ease: 'power2.out' }),
        clock.fromTo(fx, { burst: 1 }, { burst: 0, duration: 1.6, ease: 'power3.out' }),
        clock.to(fx, { rays: 1, duration: 2.4, ease: 'sine.inOut', delay: 0.6 }),
        clock.to(fx, { reveal: 1, duration: 6, ease: 'power2.out', delay: 0.8 }),
      );
      // The corals sway for as long as the reef is in view; each layer at its own pace.
      this.reefLayers.forEach((layer, i) => {
        layer.skew.x = 0;
        this.loops.push(clock.to(layer.skew, { x: 0.03 + 0.012 * i, duration: 2.6 + 1.1 * i, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
      });
    }
  }

  /** Looping glow and thruster pulses (alive while the probe is). */
  private startLoops(): void {
    const fx = this.fx;
    this.loops.push(
      this.clock.to(fx, { pulse: 1.14, duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
      // Two beats of different lengths make the exhaust flicker without a visible rhythm.
      this.clock.fromTo(fx, { flicker: 0.8 }, { flicker: 1.2, duration: 0.13, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
    );
  }

  private stopLoops(): void {
    for (const a of this.loops) a.kill();
    this.loops.length = 0;
    for (const layer of this.reefLayers) layer.skew.x = 0;
  }

  public reset(): void {
    this.stopLoops();
    this.lastPhase = 'idle';
    this.elapsed = 0;
    this.trailT = 0;
    Object.assign(this.fx, { lampOn: 0, pulse: 1, flicker: 1, burst: 0, bobY: 0, bobR: 0, rays: 0, reveal: 0, shock: 0 });
    this.probe.visible = false;
    this.beam.visible = false;
    this.aura.visible = false;
    this.shock.visible = false;
    this.reef.visible = false;
    for (const ray of this.rays) ray.visible = false;
  }

  public destroy(): void {
    this.stopLoops();
    this.container.destroy({ children: true });
  }
}

/** Direction the probe's nose points (radians, screen). */
function noseAngle(rot: number, facing: number): number {
  return Math.atan2(Math.sin(rot) * facing, Math.cos(rot) * facing);
}

/** Where the beam points straight down the wreck (down and a little to the left). */
const WRECK_ANGLE = 1.95;

/**
 * The lamp's direction: along the nose, except early in the ride, when the probe looks back at the
 * wreck below (the beam swings down, holds, then swings back up toward the reef). `glance` is how
 * much it is looking back, 0..1.
 */
function beamLook(ride: { rot: number; facing: number; rideU: number; phase: string }): { angle: number; glance: number } {
  const nose = noseAngle(ride.rot, ride.facing);
  if (ride.phase !== 'ride') return { angle: nose, glance: 0 };
  const u = ride.rideU;
  const up = Math.min(1, Math.max(0, (u - 0.03) / 0.12));
  const down = Math.min(1, Math.max(0, (0.62 - u) / 0.14));
  const k = up * up * (3 - 2 * up) * (down * down * (3 - 2 * down));
  // Turn the short way round (through "left"), whatever the wrap.
  let d = WRECK_ANGLE - nose;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return { angle: nose + d * k, glance: k };
}

/** The reef: haze, a lit rock ridge and corals (branches, fans, tubes, domes) drawn once. */
function drawReef(layers: readonly [Graphics, Graphics, Graphics]): void {
  const g = layers[0];
  const { rock, rockLit, corals } = RESCUE_ART;
  const base = REEF_Y + 220;
  // The ridge: a long, lumpy shelf of rock.
  const ridge: number[] = [REEF_X0, base + 420];
  const crest: number[] = [];
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const x = REEF_X0 + ((REEF_X1 - REEF_X0) * i) / n;
    const y = base - 40 - rand(i, 3) * 150 - Math.sin(i * 0.4) * 40;
    ridge.push(x, y);
    crest.push(x, y);
  }
  ridge.push(REEF_X1, base + 420);
  // The rock fades into the water below (no hard edge): opaque at the top, clear at the bottom.
  const fade = new FillGradient({
    type: 'linear',
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
    colorStops: [
      { offset: 0, color: new Color(rock).toRgbaString() },
      { offset: 0.45, color: new Color(rock).setAlpha(0.7).toRgbaString() },
      { offset: 1, color: new Color(rock).setAlpha(0).toRgbaString() },
    ],
  });
  g.poly(ridge).fill(fade);
  // A lit rim along the crest.
  g.moveTo(crest[0], crest[1]);
  for (let i = 2; i < crest.length; i += 2) g.lineTo(crest[i], crest[i + 1]);
  g.stroke({ width: 7, color: rockLit, alpha: 0.7, join: 'round' });

  // The corals on top of it, spread over three layers that sway on their own (see `RescueView`).
  const count = 46;
  for (let i = 0; i < count; i++) {
    const g = layers[i % 3];
    const x = REEF_X0 + 30 + ((REEF_X1 - REEF_X0 - 60) * i) / (count - 1) + (rand(i, 5) - 0.5) * 30;
    const y = base - 70 - rand(i, 7) * 120;
    const color = corals[Math.floor(rand(i, 9) * corals.length)];
    const size = 50 + rand(i, 11) * 90;
    const kind = Math.floor(rand(i, 13) * 4);
    if (kind === 0) {
      // A branching coral: a trunk that forks twice.
      const fork = (fx: number, fy: number, len: number, ang: number, depth: number) => {
        const tx = fx + Math.sin(ang) * len;
        const ty = fy - Math.cos(ang) * len;
        g.moveTo(fx, fy).lineTo(tx, ty).stroke({ width: 4 + depth * 3, color, cap: 'round' });
        if (depth > 0) {
          fork(tx, ty, len * 0.7, ang - 0.5, depth - 1);
          fork(tx, ty, len * 0.7, ang + 0.5, depth - 1);
        }
      };
      fork(x, y, size * 0.55, (rand(i, 15) - 0.5) * 0.4, 2);
    } else if (kind === 1) {
      // A fan: ribs spread from a point.
      for (let k = -4; k <= 4; k++) {
        const ang = k * 0.2;
        g.moveTo(x, y).lineTo(x + Math.sin(ang) * size, y - Math.cos(ang) * size).stroke({ width: 3, color, cap: 'round', alpha: 0.9 });
      }
      g.moveTo(x - Math.sin(0.8) * size, y - Math.cos(0.8) * size).quadraticCurveTo(x, y - size * 1.25, x + Math.sin(0.8) * size, y - Math.cos(0.8) * size).stroke({ width: 3, color, alpha: 0.9 });
    } else if (kind === 2) {
      // Tube corals: a few rounded stalks.
      for (let k = 0; k < 4; k++) {
        const h = size * (0.5 + rand(i * 4 + k, 17) * 0.8);
        g.roundRect(x + k * 14 - 22, y - h, 10, h, 5).fill({ color });
      }
    } else {
      // A dome with rings.
      g.ellipse(x, y, size * 0.5, size * 0.38).fill({ color });
      g.ellipse(x, y, size * 0.34, size * 0.24).stroke({ width: 3, color: rockLit, alpha: 0.6 });
    }
  }
}
