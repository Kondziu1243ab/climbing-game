import { Container, Sprite, Texture } from 'pixi.js';
import { backdropTextures } from '../../../art/backdropTextures';
import { lightTextures, type LightTextures } from '../../../art/lightTextures';
import { LIGHT_PALETTE } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { StationStateId } from '../../../game/script/StationState';
import { inBand, type WorldBand } from '../../../ui/gameplay/worldBand';
import type { LabBackdropDef } from '../level1Backdrop';
import { alarmPulse, beaconLook, lampLook, vignetteStrength, washColor } from './lightingLooks';

const CONE_REACH = 240;
/** Share of the screen height covered by the top and bottom vignette bands. */
const VIGNETTE_BAND = 0.3;
/** Side bands are weak: they lie over the walls, whose edges must stay readable (§3.7). */
const VIGNETTE_SIDE = 0.35;
const VIGNETTE_SIDE_WIDTH = 0.18;
/** How fast lamps follow a state change (1/s): a change of mood, not a switch. */
const LAMP_FOLLOW = 6;

interface Lamp {
  x: number;
  y: number;
  fixture: Sprite;
  cone: Sprite;
  seed: number;
  alpha: number;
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

  constructor(def: LabBackdropDef, textures: TextureFactory) {
    this.tex = lightTextures(textures);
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
      const on = inBand(band, lamp.y, lamp.y + CONE_REACH);
      lamp.fixture.visible = on;
      lamp.cone.visible = on;
      if (!on) continue;
      const look = lampLook(state, this.time, lamp.seed, reduced);
      // A flicker drops at once; recovering and colour changes are eased.
      lamp.alpha = look.alpha < lamp.alpha * 0.5 ? look.alpha : lamp.alpha + (look.alpha - lamp.alpha) * follow;
      lamp.cone.alpha = lamp.alpha * 0.55 * (1 - dip);
      lamp.cone.tint = look.color;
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
    this.lamps.push({ x, y, fixture, cone, seed: i * 1.37, alpha: 1 });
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
