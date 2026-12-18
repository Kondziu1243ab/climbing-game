import { Container, Sprite } from 'pixi.js';
import { HAZARD_PALETTE, HERO_FX } from '../../../../art/palette';
import { sensorTextures, type SensorTextures } from '../../../../art/sensorTextures';
import type { TextureFactory } from '../../../../art/TextureFactory';
import type { GroupSensor } from '../../../../entities/hazards/GroupSensor';
import type { NetArm } from '../../../../entities/hazards/NetArm';
import type { RectShape } from '../../../../physics/types';
import type { HazardArt, HazardKind } from '../../../../ui/gameplay/hazardArt';
import { sensorLook, shutdownDelay } from '../../../../ui/gameplay/hazardVisuals';
import { inBand, type WorldBand } from '../../../../ui/gameplay/worldBand';
import type { WorldVfx } from '../../../../vfx/WorldVfx';

const BAND_PAD = 60;
/** Gap between the conduits of one bundle (px). */
const BUNDLE_GAP = 5;
/** Light packets travel the conduits at this speed (px/s) while the sensor watches. */
const PACKET_SPEED = 170;
/** Time for the blot to flood the lens (s). */
const INK_FLOOD_S = 0.35;
/** A conduit run longer than this across the shaft is drawn faint. */
const CROSS_RUN = 80;

interface Conduit {
  /** Polyline from the sensor to the housing and its cumulative lengths. */
  path: { x: number; y: number }[];
  lengths: number[];
  total: number;
  segments: Sprite[];
  packet: Sprite;
  /** Spark running down the cable once the sensor is shorted. */
  spark: Sprite;
  delay: number;
  arrived: boolean;
  phase: number;
}

interface SensorParts {
  sensor: GroupSensor;
  beam: Sprite;
  eye: Sprite;
  blot: Sprite;
  baseAngle: number;
  conduits: Conduit[];
  /** Time since it was shorted (s); -1 while it watches. */
  since: number;
  top: number;
  bottom: number;
}

/**
 * Group sensor in its art look (plan 03, K4, §3.3): a lens on a steel plate sweeping the shaft
 * with a red beam, conduits along the wall to every arm of its group with light running down them.
 * Shorted with ink: a blot floods the lens, the eye dies and a spark races down each conduit,
 * reaching arm `i` after `shutdownDelay(i)`, the same moment `NetArmView` drops that arm (the
 * shutdown chain). The beam, the eye and the light sit in `lit` (visible in a blackout).
 */
export class SensorView implements HazardArt {
  public readonly kinds: readonly HazardKind[] = ['sensors'];
  public readonly unlit = new Container({ label: 'sensors' });
  public readonly lit = new Container({ label: 'sensors-lit' });
  private readonly tex: SensorTextures;
  private readonly parts: SensorParts[];
  private time = 0;
  /** Right after a reset: a sensor already shorted (restored state) shows it without the spark run. */
  private fresh = true;

  constructor(
    sensors: readonly GroupSensor[],
    nets: readonly NetArm[],
    textures: TextureFactory,
    private readonly vfx: WorldVfx,
    /** X of the shaft centre: the beam looks away from the nearer wall. */
    private readonly centreX: number,
  ) {
    this.tex = sensorTextures(textures);
    this.parts = sensors.map((s) => this.build(s, nets));
  }

  public update(dt: number, band: WorldBand, reduced: boolean): void {
    this.time += dt;
    const fresh = this.fresh;
    this.fresh = false;
    for (const p of this.parts) {
      const on = inBand(band, p.top, p.bottom);
      p.beam.visible = on;
      p.eye.visible = on;
      for (const c of p.conduits) {
        c.packet.visible = false;
        c.spark.visible = false;
      }
      if (p.sensor.tripped && p.since < 0) this.short(p, on && !fresh);
      if (fresh && p.sensor.tripped) for (const c of p.conduits) c.arrived = true;
      if (p.since >= 0) p.since += dt;
      // The spark reaches arm `i` after `shutdownDelay(i)`, on screen or not (NetArmView drops it then).
      for (const c of p.conduits) {
        if (c.arrived || p.since < c.delay) continue;
        c.arrived = true;
        const end = c.path[c.path.length - 1];
        if (on) this.vfx.sparks(end.x, end.y, reduced ? 2 : 5);
      }
      if (!on) continue;

      const look = sensorLook(p.sensor.tripped, this.time);
      // A calmer, narrower sweep with reduced motion.
      p.beam.rotation = p.baseAngle + look.beamAngle * (reduced ? 0.4 : 1);
      p.beam.alpha = look.beamAlpha * 2.2;
      p.beam.visible = look.beamAlpha > 0;
      p.eye.alpha = look.eye;
      p.eye.visible = look.eye > 0;
      if (p.since >= 0) {
        const k = Math.min(1, p.since / INK_FLOOD_S);
        p.blot.visible = true;
        p.blot.scale.set(0.3 + 0.7 * (1 - (1 - k) * (1 - k)));
      }

      for (const c of p.conduits) {
        if (p.since < 0) {
          // Watching: a soft light runs from the sensor to the arm, again and again.
          c.phase = (c.phase + (dt * PACKET_SPEED) / c.total) % 1;
          this.place(c.packet, c, c.phase);
          c.packet.visible = true;
          c.packet.alpha = 0.55;
        } else if (!c.arrived) {
          this.place(c.spark, c, p.since / c.delay);
          c.spark.visible = true;
        }
      }
    }
  }

  public reset(): void {
    this.fresh = true;
    for (const p of this.parts) this.setWatching(p);
  }

  public destroy(): void {
    // Textures belong to the factory's atlas.
    this.unlit.destroy({ children: true });
    this.lit.destroy({ children: true });
  }

  private short(p: SensorParts, onScreen: boolean): void {
    p.since = 0;
    for (const c of p.conduits) for (const s of c.segments) s.tint = HAZARD_PALETTE.offline;
    if (onScreen) {
      this.vfx.inkSplash(p.sensor.pos.x, p.sensor.pos.y, 0.8);
      this.vfx.sparks(p.sensor.pos.x, p.sensor.pos.y, 6);
    }
  }

  private setWatching(p: SensorParts): void {
    p.since = -1;
    p.blot.visible = false;
    for (const c of p.conduits) {
      c.arrived = false;
      for (const s of c.segments) s.tint = 0xffffff;
    }
  }

  private place(s: Sprite, c: Conduit, t: number): void {
    const d = t * c.total;
    let i = 1;
    while (i < c.lengths.length - 1 && c.lengths[i] < d) i++;
    const a = c.path[i - 1];
    const b = c.path[i];
    const span = c.lengths[i] - c.lengths[i - 1] || 1;
    const k = (d - c.lengths[i - 1]) / span;
    s.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k);
  }

  private build(sensor: GroupSensor, nets: readonly NetArm[]): SensorParts {
    const { x, y } = sensor.pos;
    const group = nets.filter((n) => n.def.group === sensor.group);
    // Conduits first (under the plate): down/up along the sensor's wall to the arm's height, then
    // across to its housing (behind the arm itself). Bundled side by side, by group order.
    const conduits = group.map((net, i) => {
      const h = net.housing.shape as RectShape;
      const hy = h.y + h.h / 2;
      const off = (i - (group.length - 1) / 2) * BUNDLE_GAP;
      const endX = h.x + h.w / 2 > x ? h.x : h.x + h.w;
      const path = [
        { x, y },
        { x: x + off, y: y + (hy > y ? 22 : -22) },
        { x: x + off, y: hy + off * 0.4 },
        { x: endX, y: hy + off * 0.4 },
      ];
      return this.conduit(path, shutdownDelay(i));
    });
    const plate = new Sprite({ texture: this.tex.plate, x, y });
    const lens = new Sprite({ texture: this.tex.lens, x, y });
    const blot = new Sprite({ texture: this.tex.blot, x, y, tint: HERO_FX.ink, visible: false });
    this.unlit.addChild(plate, lens, blot);
    const baseAngle = x < this.centreX ? -Math.PI / 2 : Math.PI / 2;
    const beam = new Sprite({ texture: this.tex.beam, x, y, blendMode: 'add', tint: HAZARD_PALETTE.ledDanger, rotation: baseAngle });
    const eye = new Sprite({ texture: this.tex.eye, x, y, blendMode: 'add', tint: HAZARD_PALETTE.ledDanger });
    this.lit.addChild(beam, eye);
    const ys = conduits.flatMap((c) => c.path.map((q) => q.y));
    const parts: SensorParts = {
      sensor,
      beam,
      eye,
      blot,
      baseAngle,
      conduits,
      since: -1,
      top: Math.min(y - 30, ...ys) - BAND_PAD,
      bottom: Math.max(y + 30, ...ys) + BAND_PAD,
    };
    this.setWatching(parts);
    return parts;
  }

  private conduit(path: { x: number; y: number }[], delay: number): Conduit {
    const lengths = [0];
    const segments: Sprite[] = [];
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1];
      const b = path[i];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      lengths.push(lengths[i - 1] + len);
      const seg = new Sprite({ texture: this.tex.conduit, x: a.x, y: a.y, rotation: Math.atan2(b.y - a.y, b.x - a.x) });
      seg.width = len;
      // A run across the shaft stays faint, so it never reads as a ledge.
      if (Math.abs(b.x - a.x) > CROSS_RUN) seg.alpha = 0.4;
      segments.push(seg);
      this.unlit.addChild(seg);
      if (i > 1) this.unlit.addChild(new Sprite({ texture: this.tex.clip, x: a.x, y: a.y }));
    }
    const end = path[path.length - 1];
    this.unlit.addChild(new Sprite({ texture: this.tex.clip, x: end.x, y: end.y }));
    const packet = new Sprite({ texture: this.tex.packet, blendMode: 'add', tint: HAZARD_PALETTE.ledDanger, visible: false });
    const spark = new Sprite({ texture: this.tex.packet, blendMode: 'add', tint: HAZARD_PALETTE.electric, scale: 1.6, visible: false });
    this.lit.addChild(packet, spark);
    return { path, lengths, total: lengths[lengths.length - 1], segments, packet, spark, delay, arrived: false, phase: Math.random() };
  }
}
