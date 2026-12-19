import { Container, Sprite, Texture } from 'pixi.js';
import { backdropTextures } from '../art/backdropTextures';
import { CONE_HALF, CONE_LENGTH, lightTextures, type LightTextures } from '../../../art/lightTextures';
import { LIGHT_PALETTE } from '../art/labPalette';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { StationStateId } from '../../../game/script/StationState';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import type { WorldVfx } from '../../../vfx/WorldVfx';
import type { LabBackdropDef } from '../data/level1Backdrop';
import { alarmPulse, beaconLook, lampLook, vignetteStrength, washColor } from './lightingLooks';
import { atmosphereTextures, CAUSTIC_SIZE, WASH_H, type AtmosphereTextures } from '../art/atmosphereTextures';
import { lampLight, type Box } from './lampLightLooks';

const CONE_REACH = 240;
/** Share of the screen height covered by the top and bottom vignette bands. */
const VIGNETTE_BAND = 0.3;
/** Side bands are weak: they lie over the walls, whose edges must stay readable (§3.7). */
const VIGNETTE_SIDE = 0.35;
const VIGNETTE_SIDE_WIDTH = 0.18;
/** How fast lamps follow a state change (1/s): a change of mood, not a switch. */
const LAMP_FOLLOW = 6;
/** Dust motes drifting in each lamp cone (plan 03, M4). */
const MOTES = 5;
const MOTE_SCALE = 0.07;
/** In alarm states a lamp shorts out every SHORT_MIN..SHORT_MIN+SHORT_SPREAD seconds. */
const SHORT_MIN_S = 4;
const SHORT_SPREAD_S = 6;
const SHORT_DIP_S = 0.12;

interface Mote {
  sprite: Sprite;
  /** Across the cone, -1..1. */
  u: number;
  /** Down the cone, 0..1. */
  v: number;
  speed: number;
  phase: number;
}

/** Light a lamp lays on the world (plan 06): a glow at its head, pools, wall washes, caustics. */
interface Splash {
  sprite: Sprite;
  /** Brightness of this piece at full lamp light. */
  strength: number;
  /** Caustic shimmer: rest X and phase (null for steady pieces). */
  ripple: { x: number; phase: number } | null;
}

/** How bright the light a lamp lays on things is, relative to its cone. */
const SPLASH = { head: 0.85, pool: 0.8, wash: 0.75, caustic: 0.8 } as const;
/** Width of a wall wash, world px into the wall. */
const WASH_DEPTH = 18;

interface Lamp {
  x: number;
  y: number;
  fixture: Sprite;
  cone: Sprite;
  splashes: Splash[];
  /** Lowest point its light reaches (band test). */
  reach: number;
  seed: number;
  alpha: number;
  motes: Mote[];
  /** Time of the next short (alarm states) and the end of the current one. */
  nextShort: number;
  shortUntil: number;
  /** The WARNING flicker was on last frame (a new flicker throws sparks). */
  flickering: boolean;
}

interface Beacon {
  y: number;
  dome: Sprite;
  beams: Sprite[];
  halo: Sprite;
  seed: number;
}

/**
 * Station light of the lab (plan 03, J4), the art view of the `lighting` slot:
 * - `world` (under the blackout): ceiling lamps with additive cones, rotating beacons with two
 *   additive beams and a halo; additive sprites sit together, so `normal` and `add` never alternate;
 * - `screen` (over the world, under the HUD): a `multiply` colour wash of the station state
 *   (pulsing in alarm states) and a vignette, strong at the top and bottom, weak at the sides.
 *
 * Every look comes from the pure functions of `lightingLooks` (tests).
 */
export class LabLighting {
  public readonly world = new Container({ label: 'lab-light' });
  public readonly screen = new Container({ label: 'lab-light-screen' });
  private readonly fixtures = new Container();
  private readonly glows = new Container();
  private readonly wash = new Sprite(Texture.WHITE);
  private readonly vignette: Sprite[];
  private readonly lamps: Lamp[] = [];
  private readonly beacons: Beacon[] = [];
  private readonly tex: LightTextures;
  private time = 0;

  private readonly atmo: AtmosphereTextures;

  /** @param solids the level's rect solids: where the lamps' light lands (pools, wall washes). */
  constructor(
    def: LabBackdropDef,
    textures: TextureFactory,
    private readonly vfx: WorldVfx | null = null,
    private readonly solids: readonly Box[] = [],
  ) {
    this.tex = lightTextures(textures);
    this.atmo = atmosphereTextures(textures);
    def.lamps.forEach((p, i) => this.addLamp(p.x, p.y, i));
    def.beacons.forEach((p, i) => this.addBeacon(p.x, p.y, i));
    this.world.addChild(this.glows, this.fixtures);

    this.wash.blendMode = 'multiply';
    const gradient = backdropTextures(textures).gradient;
    // Top, bottom (flipped), left and right (rotated) bands of one gradient.
    this.vignette = [0, 1, 2, 3].map(() => new Sprite({ texture: gradient, tint: LIGHT_PALETTE.vignette }));
    this.screen.addChild(this.wash, ...this.vignette);
  }

  public layout(width: number, height: number): void {
    this.wash.setSize(width, height);
    const [top, bottom, left, right] = this.vignette;
    const band = height * VIGNETTE_BAND;
    const side = width * VIGNETTE_SIDE_WIDTH;
    top.position.set(0, 0);
    top.setSize(width, band);
    // Flipped vertically: the dark end at the bottom of the screen.
    bottom.position.set(0, height);
    bottom.width = width;
    bottom.height = -band;
    // Rotated a quarter turn: the gradient runs from the screen edge inwards.
    left.rotation = -Math.PI / 2;
    left.position.set(0, height);
    left.width = height;
    left.height = side;
    right.rotation = Math.PI / 2;
    right.position.set(width, 0);
    right.width = height;
    right.height = side;
  }

  /** @param dip how far a script flicker dips the lamps (0–1, the prologue tremor). */
  public update(dt: number, band: WorldBand, state: StationStateId, reduced: boolean, dip = 0): void {
    this.time += dt;
    const pulse = alarmPulse(state, this.time, reduced);
    this.wash.tint = washColor(state, pulse);
    const v = vignetteStrength(state, pulse);
    const [top, bottom, left, right] = this.vignette;
    top.alpha = v;
    bottom.alpha = v;
    left.alpha = v * VIGNETTE_SIDE;
    right.alpha = v * VIGNETTE_SIDE;

    const follow = Math.min(1, dt * LAMP_FOLLOW);
    for (const lamp of this.lamps) {
      const on = inBand(band, lamp.y - 30, Math.max(lamp.y + CONE_REACH, lamp.reach));
      lamp.fixture.visible = on;
      lamp.cone.visible = on;
      for (const splash of lamp.splashes) splash.sprite.visible = on;
      if (!on) continue;
      const look = lampLook(state, this.time, lamp.seed, reduced);
      this.shorts(lamp, look.alpha, state, on);
      if (!reduced && this.time < lamp.shortUntil) look.alpha *= 0.2;
      // A flicker drops at once; recovering and colour changes are eased.
      lamp.alpha = look.alpha < lamp.alpha * 0.5 ? look.alpha : lamp.alpha + (look.alpha - lamp.alpha) * follow;
      lamp.cone.alpha = lamp.alpha * 0.55 * (1 - dip);
      lamp.cone.tint = look.color;
      this.drift(lamp, dt, on, look.color);
      this.splash(lamp, look.color, dip, reduced);
      lamp.fixture.tint = look.color;
    }

    for (const beacon of this.beacons) {
      const on = inBand(band, beacon.y);
      beacon.dome.visible = on;
      const look = beaconLook(state, this.time, beacon.seed, reduced);
      const lit = on && look.on;
      beacon.halo.visible = lit;
      for (const b of beacon.beams) b.visible = lit;
      beacon.dome.tint = look.color;
      if (!lit) continue;
      beacon.beams[0].rotation = look.rotation;
      beacon.beams[1].rotation = look.rotation + Math.PI;
      beacon.halo.alpha = look.glow;
    }
  }

  public destroy(): void {
    // Textures belong to the factory's atlases.
    this.world.destroy({ children: true });
    this.screen.destroy({ children: true });
  }

  private addLamp(x: number, y: number, i: number): void {
    const cone = new Sprite({ texture: this.tex.cone, anchor: { x: 0.5, y: 0 }, x, y: y + 2, blendMode: 'add' });
    const fixture = new Sprite({ texture: this.tex.lamp, anchor: 0.5, x, y });
    this.glows.addChild(cone);
    this.fixtures.addChild(fixture);
    const motes: Mote[] = [];
    for (let m = 0; m < MOTES; m++) {
      const sprite = new Sprite({ texture: this.tex.halo, anchor: 0.5, blendMode: 'add', scale: MOTE_SCALE });
      this.glows.addChild(sprite);
      motes.push({ sprite, u: Math.random() * 2 - 1, v: Math.random(), speed: 0.03 + Math.random() * 0.04, phase: Math.random() * 6 });
    }
    const { splashes, reach } = this.splashesFor(x, y);
    this.lamps.push({ x, y, fixture, cone, splashes, reach, seed: i * 1.37, alpha: 1, motes, nextShort: SHORT_MIN_S + i * 1.7, shortUntil: 0, flickering: false });
  }

  /** The light a lamp lays on the world: a glow at its head, a pool below, washes on wall faces. */
  private splashesFor(x: number, y: number): { splashes: Splash[]; reach: number } {
    const light = lampLight(x, y, this.solids, CONE_HALF, CONE_LENGTH);
    const splashes: Splash[] = [];
    const add = (sprite: Sprite, strength: number, ripple = false): void => {
      sprite.blendMode = 'add';
      this.glows.addChild(sprite);
      splashes.push({ sprite, strength, ripple: ripple ? { x: sprite.x, phase: splashes.length * 2.3 + x * 0.01 } : null });
    };
    const head = new Sprite({ texture: this.tex.halo, anchor: 0.5, x, y: y + 2 });
    head.scale.set(0.9, 0.7);
    add(head, SPLASH.head);
    let reach = y + CONE_LENGTH;
    if (light.pool) {
      const p = light.pool;
      const pool = new Sprite({ texture: this.tex.halo, anchor: 0.5, x: p.x, y: p.y });
      pool.scale.set((p.width * 1.3) / 66, 0.42);
      add(pool, SPLASH.pool * p.strength);
      for (let k = 0; k < 2; k++) {
        const c = new Sprite({ texture: this.atmo.caustic, anchor: 0.5, x: p.x, y: p.y - 3 });
        c.scale.set(((k ? -1 : 1) * p.width) / CAUSTIC_SIZE, 0.24);
        add(c, SPLASH.caustic * p.strength, true);
      }
      reach = Math.max(reach, p.y + 10);
    }
    for (const w of light.washes) {
      const span = w.bottom - w.top;
      const wash = new Sprite({ texture: this.atmo.wash, x: w.x, y: w.top });
      // The texture is bright at x = 0 and fades toward +x: flipped for a wall on the left of its face.
      wash.scale.set(((w.side === 'left' ? -1 : 1) * WASH_DEPTH) / 16, span / WASH_H);
      add(wash, SPLASH.wash * w.strength);
      for (let k = 0; k < 2; k++) {
        const into = w.side === 'left' ? -WASH_DEPTH * 0.5 : WASH_DEPTH * 0.5;
        const c = new Sprite({ texture: this.atmo.caustic, anchor: 0.5, x: w.x + into, y: w.top + span / 2 });
        c.scale.set((k ? -1 : 1) * 0.34, Math.min(1.6, span / CAUSTIC_SIZE));
        add(c, SPLASH.caustic * w.strength * 0.8, true);
      }
      reach = Math.max(reach, w.bottom);
    }
    return { splashes, reach };
  }

  /** Follows the lamp's light (colour, flicker, dips) and lets the caustics shimmer. */
  private splash(lamp: Lamp, color: number, dip: number, reduced: boolean): void {
    const level = lamp.alpha * (1 - dip);
    for (const s of lamp.splashes) {
      s.sprite.tint = color;
      let a = level * s.strength;
      if (s.ripple) {
        const t = reduced ? 0 : this.time;
        // Two copies drifting against each other, cross-fading: the light ripples like water.
        a *= 0.55 + 0.45 * Math.sin(t * 1.1 + s.ripple.phase);
        s.sprite.x = s.ripple.x + Math.sin(t * 0.7 + s.ripple.phase) * 3;
      }
      s.sprite.alpha = a;
    }
  }

  /** Dust in the light: motes sink slowly through the cone and show only where it is bright. */
  private drift(lamp: Lamp, dt: number, on: boolean, color: number): void {
    for (const m of lamp.motes) {
      m.sprite.visible = on;
      if (!on) continue;
      m.v += m.speed * dt;
      if (m.v > 1) {
        m.v = 0;
        m.u = Math.random() * 2 - 1;
      }
      const v = 0.08 + m.v * 0.8;
      const half = CONE_HALF * (0.1 + 0.6 * v);
      m.sprite.position.set(lamp.x + (m.u * 0.8 + 0.15 * Math.sin(this.time * 0.7 + m.phase)) * half, lamp.y + 2 + v * CONE_LENGTH * 0.75);
      m.sprite.alpha = lamp.alpha * 0.7 * Math.sin(Math.PI * m.v) * (1 - Math.abs(m.u) * 0.5);
      m.sprite.tint = color;
    }
  }

  /** Electricity (M4): a WARNING flicker and the random shorts of alarm states throw sparks. */
  private shorts(lamp: Lamp, alpha: number, state: StationStateId, on: boolean): void {
    const flicker = state === 'WARNING' && alpha < 0.5;
    if (flicker && !lamp.flickering && on) this.vfx?.sparks(lamp.x, lamp.y + 3, 3);
    lamp.flickering = flicker;
    const alarm = state === 'ALARM' || state === 'LOCKDOWN' || state === 'CHASE';
    if (this.time < lamp.nextShort) return;
    lamp.nextShort = this.time + SHORT_MIN_S + Math.random() * SHORT_SPREAD_S;
    if (!alarm || !on) return;
    lamp.shortUntil = this.time + SHORT_DIP_S;
    this.vfx?.sparks(lamp.x, lamp.y + 3, 6);
  }

  private addBeacon(x: number, y: number, i: number): void {
    const beams = [0, 1].map(() => new Sprite({ texture: this.tex.beam, anchor: { x: 0, y: 0.5 }, x, y, blendMode: 'add', tint: LIGHT_PALETTE.alarm }));
    const halo = new Sprite({ texture: this.tex.halo, anchor: 0.5, x, y, blendMode: 'add', tint: LIGHT_PALETTE.alarm });
    halo.scale.set(1.3);
    const dome = new Sprite({ texture: this.tex.beacon, anchor: 0.5, x, y });
    this.glows.addChild(...beams, halo);
    this.fixtures.addChild(dome);
    this.beacons.push({ y, dome, beams, halo, seed: i * 0.9 });
  }
}
