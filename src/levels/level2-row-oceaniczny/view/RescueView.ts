import { BLEND_MODES, Color, Container, FillGradient, Graphics, Sprite } from 'pixi.js';
import { lightTextures } from '../../../art/lightTextures';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { LightSource } from '../../../game/light/LightField';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { trenchBackdropTextures, type TrenchBackdropTextures } from '../art/backdropTextures';
import { RESCUE_ART } from '../art/trenchPalette';
import { REEF_Y } from '../data/level2Map';
import { rand } from './backdropLooks';

/** Where the reef spreads (world X): wide, so the zoomed-out camera sees it end to end. */
const REEF_X0 = -760;
const REEF_X1 = 1210;

/** The probe's light on the darkness: a big soft hole round it, and a smaller one where it looks. */
const PROBE_LIGHT_R = 560;
const PROBE_AHEAD_R = 280;

/**
 * The finale of Level 2 (the hero's rescue): the probe of the depths — the little light that crossed
 * the far background all along — comes for the hero, and carries them up toward the coral reef that
 * glows in the distance. Drawn over the darkness, in both graphics looks (it is a cutscene, like the
 * moray's silhouettes); the probe is one baked sprite plus soft glows, the reef a one-off drawing.
 */
export class RescueView {
  public readonly container = new Container({ label: 'rescue' });

  private readonly tex: TrenchBackdropTextures;
  private readonly probe = new Container();
  private readonly body: Sprite;
  private readonly lampGlow: Sprite;
  private readonly beam: Sprite;
  private readonly aura: Sprite;
  private readonly exhaust: Sprite;
  private readonly reef = new Container({ label: 'reef' });
  private readonly reefGlow: Sprite;
  private elapsed = 0;

  constructor(
    private readonly runtime: GameplayRuntime,
    textures: TextureFactory,
  ) {
    this.tex = trenchBackdropTextures(textures);
    const light = lightTextures(textures);

    this.reefGlow = new Sprite({ texture: this.tex.soft, anchor: 0.5, blendMode: 'add' as BLEND_MODES, tint: RESCUE_ART.haze });
    this.reefGlow.position.set((REEF_X0 + REEF_X1) / 2, REEF_Y - 160);
    this.reefGlow.scale.set(((REEF_X1 - REEF_X0) / 66) * 0.9, 24);
    const drawing = new Graphics();
    drawReef(drawing);
    this.reef.addChild(this.reefGlow, drawing);
    this.reef.visible = false;

    this.aura = new Sprite({ texture: this.tex.soft, anchor: 0.5, blendMode: 'add' as BLEND_MODES, tint: RESCUE_ART.lamp });
    this.beam = new Sprite({ texture: light.beam, anchor: { x: 0, y: 0.5 }, blendMode: 'add' as BLEND_MODES, tint: RESCUE_ART.lamp });
    this.body = new Sprite({ texture: this.tex.rescue, anchor: 0.5, tint: RESCUE_ART.body });
    this.lampGlow = new Sprite({ texture: this.tex.soft, anchor: 0.5, blendMode: 'add' as BLEND_MODES, tint: RESCUE_ART.lamp });
    this.exhaust = new Sprite({ texture: this.tex.soft, anchor: 0.5, blendMode: 'add' as BLEND_MODES, tint: RESCUE_ART.thruster });
    // The sprite's nose is at +x; the probe container is flipped so the nose points left.
    this.lampGlow.position.set(54, 0);
    this.exhaust.position.set(-78, 0);
    this.probe.addChild(this.body, this.lampGlow, this.exhaust);
    this.probe.visible = false;
    this.beam.visible = false;
    this.aura.visible = false;
    this.container.addChild(this.reef, this.aura, this.beam, this.probe);
  }

  /** The probe's lights for the darkness view (an empty list while it is not there). */
  public addLights(out: LightSource[]): void {
    const ride = this.runtime.rescue;
    if (!ride || !ride.active || ride.lamp <= 0) return;
    const { angle, glance } = beamLook(ride);
    out.push({ x: ride.probe.x, y: ride.probe.y, r: PROBE_LIGHT_R * ride.lamp, a: 1 });
    out.push({
      x: ride.probe.x + Math.cos(angle) * 340,
      y: ride.probe.y + Math.sin(angle) * 340,
      r: PROBE_AHEAD_R * ride.lamp,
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
      this.reset();
      return;
    }
    this.probe.visible = true;
    this.beam.visible = true;
    this.aura.visible = true;
    // The reef shows once the ride starts, and brightens as the probe rises toward it.
    const reefA = Math.min(1, ride.rideU * 1.5);
    this.reef.visible = reefA > 0.01 && inBand(band, REEF_Y - 900, REEF_Y + 500);
    this.elapsed += dt;
    const sway = reducedMotion ? 0 : Math.sin(this.elapsed * 0.8);

    this.reef.alpha = reefA;
    this.reefGlow.alpha = 0.55 + 0.12 * sway;

    const { probe, rot, facing } = ride;
    this.probe.position.set(probe.x, probe.y);
    this.probe.rotation = rot;
    this.probe.scale.set(facing, 1);
    const lamp = ride.lamp;
    this.lampGlow.alpha = 0.9 * lamp;
    this.lampGlow.scale.set(1.1);
    // Thrusters: only while it climbs.
    this.exhaust.alpha = ride.phase === 'ride' ? 0.55 + 0.15 * Math.sin(this.elapsed * 14) : 0.15;
    this.exhaust.scale.set(0.9);

    // A soft halo round the probe, and the lamp's beam along its nose (sweeping while it looks around).
    this.aura.position.set(probe.x, probe.y);
    this.aura.scale.set(11);
    this.aura.alpha = 0.22 * lamp;
    const sweep = ride.phase === 'approach' && !reducedMotion ? Math.sin(this.elapsed * 1.7) * 0.22 : 0;
    const look = beamLook(ride).angle + sweep;
    this.beam.position.set(probe.x + Math.cos(look) * 70, probe.y + Math.sin(look) * 70);
    this.beam.rotation = look;
    this.beam.scale.set(6.5, 3.2);
    this.beam.alpha = 0.34 * lamp;
  }

  public reset(): void {
    this.elapsed = 0;
    this.probe.visible = false;
    this.beam.visible = false;
    this.aura.visible = false;
    this.reef.visible = false;
  }

  public destroy(): void {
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
function drawReef(g: Graphics): void {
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

  // The corals on top of it.
  const count = 46;
  for (let i = 0; i < count; i++) {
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
