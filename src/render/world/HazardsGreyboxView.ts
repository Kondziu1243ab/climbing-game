import { Container, Graphics } from 'pixi.js';
import type { BubbleJet } from '../../game/hazards/BubbleJet';
import type { GroupSensor } from '../../game/hazards/GroupSensor';
import { LAB_CONSTANTS as L } from '../../game/hazards/labConstants';
import type { LiveWire } from '../../game/hazards/LiveWire';
import type { BreakableGlass } from '../../game/hazards/BreakableGlass';
import type { MovingPlatform } from '../../game/hazards/MovingPlatform';
import type { NetArm } from '../../game/hazards/NetArm';
import type { SideClamp } from '../../game/hazards/SideClamp';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import type { RectShape, Vec2 } from '../../physics/types';
import { SURFACE_COLORS } from './GreyboxWorldView';
import type { HazardKind } from '../contracts/hazardArt';
import { diodeLook } from '../looks/hazardVisuals';
import { ALL_WORLD, inBand, type WorldBand } from '../looks/worldBand';

const STEEL = 0x64748b;
const STEEL_DARK = 0x334155;
const WARN_YELLOW = 0xfacc15;
const DANGER_RED = 0xef4444;
const ELECTRIC = 0x93c5fd;

/** Status diode colour per phase (shared mapping, plan 03 K1): never colour alone. */
const diodeColor = diodeLook;

function dashedLine(g: Graphics, a: Vec2, b: Vec2, dash = 8, gap = 6): Graphics {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  if (len < 1) return g;
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  for (let d = 0; d < len; d += dash + gap) {
    const e = Math.min(len, d + dash);
    g.moveTo(a.x + ux * d, a.y + uy * d).lineTo(a.x + ux * e, a.y + uy * e);
  }
  return g;
}

function dashedRect(g: Graphics, r: RectShape): Graphics {
  dashedLine(g, { x: r.x, y: r.y }, { x: r.x + r.w, y: r.y });
  dashedLine(g, { x: r.x + r.w, y: r.y }, { x: r.x + r.w, y: r.y + r.h });
  dashedLine(g, { x: r.x + r.w, y: r.y + r.h }, { x: r.x, y: r.y + r.h });
  return dashedLine(g, { x: r.x, y: r.y + r.h }, { x: r.x, y: r.y });
}

/** Cheap deterministic pseudo-random in [0, 1) for spark/bubble jitter. */
function hash(n: number): number {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Greybox views of the Level 1 mechanics: bubble jets, net arms with sensors, live wires,
 * side clamps and ink clouds. Reads runtime state every frame; draws with simple Graphics.
 * The `lit` container holds everything that keeps its own light during a blackout.
 */
export class HazardsGreyboxView {
  /** Drawn under the blackout overlay (housings, nozzles). */
  public readonly unlit = new Container();
  /** Drawn above the blackout overlay (diodes, arcs, nets, bubbles, ink). */
  public readonly lit = new Container();
  /** Static parts per kind (nozzles, housings, junction boxes), hidden when an art view draws that kind. */
  private readonly staticG = { jets: new Graphics(), nets: new Graphics(), wires: new Graphics(), clamps: new Graphics() };
  /** Kinds drawn by art views instead (plan 03, K): skipped here. */
  public skip: ReadonlySet<HazardKind> = new Set();
  /** Moving platforms: solid world geometry, so they sit under the blackout like the static solids. */
  private readonly platformsG = new Graphics();
  private readonly dynamicG = new Graphics();
  private readonly inkG = new Graphics();
  private readonly debugG = new Graphics();
  private elapsed = 0;
  /** Vertical extent of each hazard's drawing (world Y), for band culling. */
  private readonly extents = new Map<object, [number, number]>();
  /** Hazards drawn in the last frame (debug and perf checks). */
  public drawnCount = 0;

  constructor(private readonly runtime: GameplayRuntime) {
    this.unlit.addChild(this.staticG.jets, this.staticG.nets, this.staticG.wires, this.staticG.clamps, this.platformsG);
    this.lit.addChild(this.inkG, this.dynamicG, this.debugG);
    this.drawStatic();
    this.measureExtents();
  }

  /**
   * Redraws the hazards inside `band` (the camera's world Y range). Off-screen hazards are skipped:
   * their logic still runs in the runtime, only the drawing waits.
   */
  public update(dt: number, showDebug: boolean, band: WorldBand = ALL_WORLD): void {
    this.elapsed += dt;
    const g = this.dynamicG.clear();
    const skip = this.skip;
    this.staticG.jets.visible = !skip.has('jets');
    this.staticG.nets.visible = !skip.has('nets');
    this.staticG.wires.visible = !skip.has('wires');
    this.staticG.clamps.visible = !skip.has('clamps');
    const shown = (hazard: object) => {
      const extent = this.extents.get(hazard);
      const visible = !extent || inBand(band, extent[0], extent[1]);
      if (visible) this.drawnCount++;
      return visible;
    };
    this.drawnCount = 0;
    this.platformsG.visible = !skip.has('platforms');
    const pg = this.platformsG.clear();
    if (!skip.has('platforms')) for (const platform of this.runtime.platforms) if (shown(platform)) this.drawPlatform(pg, platform);
    if (!skip.has('glass')) for (const glass of this.runtime.breakables) if (shown(glass)) this.drawGlass(pg, glass);
    if (!skip.has('platforms')) for (const [belt, speed] of this.runtime.conveyors) if (shown(belt)) this.drawConveyor(pg, belt.shape as RectShape, speed);
    if (!skip.has('jets')) for (const jet of this.runtime.jets) if (shown(jet)) this.drawJet(g, jet);
    if (!skip.has('nets')) for (const net of this.runtime.nets) if (shown(net)) this.drawNet(g, net);
    if (!skip.has('sensors')) for (const sensor of this.runtime.sensors) if (shown(sensor)) this.drawGroupSensor(g, sensor);
    if (!skip.has('wires')) for (const wire of this.runtime.wires) if (shown(wire)) this.drawWire(g, wire);
    if (!skip.has('clamps')) for (const clamp of this.runtime.clamps) if (shown(clamp)) this.drawClamp(g, clamp);

    const ink = this.inkG.clear();
    for (const cloud of skip.has('ink') ? [] : this.runtime.inkClouds) {
      if (!inBand(band, cloud.position.y - cloud.radius, cloud.position.y + cloud.radius)) continue;
      const s = cloud.strength;
      const r = cloud.radius * (0.55 + 0.45 * (1 - s));
      ink.circle(cloud.position.x, cloud.position.y, r).fill({ color: 0x1e1b4b, alpha: 0.55 * s });
      ink.circle(cloud.position.x + r * 0.3, cloud.position.y - r * 0.2, r * 0.6).fill({ color: 0x312e81, alpha: 0.4 * s });
    }

    this.debugG.clear();
    if (showDebug) this.drawJetReach();
  }

  public destroy(): void {
    this.unlit.destroy({ children: true });
    this.lit.destroy({ children: true });
  }

  // ---------------------------------------------------------------------------

  /** World Y extents of what each hazard draws (geometry is fixed; only hanging wires sway in X). */
  private measureExtents(): void {
    const pad = 24;
    const set = (hazard: object, ...ys: number[]) => this.extents.set(hazard, [Math.min(...ys) - pad, Math.max(...ys) + pad]);
    for (const jet of this.runtime.jets) {
      const { origin, axis, halfWidth, length } = jet.zone;
      set(jet, origin.y - halfWidth, origin.y + halfWidth, origin.y + axis.y * length - halfWidth, origin.y + axis.y * length + halfWidth);
    }
    for (const net of this.runtime.nets) {
      const h = net.housing.shape as RectShape;
      const ys = [h.y, h.y + h.h, net.def.y - L.NET_HEAD_H, net.def.y + L.NET_HEAD_H];
      if (net.sensorPosition) ys.push(net.sensorPosition.y - L.SENSOR_RADIUS, net.sensorPosition.y + L.SENSOR_RADIUS);
      set(net, ...ys);
    }
    for (const belt of this.runtime.conveyors.keys()) {
      const r = belt.shape as RectShape;
      set(belt, r.y, r.y + r.h);
    }
    for (const sensor of this.runtime.sensors) {
      // The cables run to every housing of the group.
      const ys = [sensor.pos.y - L.GROUP_SENSOR_RADIUS - 10, sensor.pos.y + L.GROUP_SENSOR_RADIUS + 10];
      for (const net of this.runtime.nets) {
        if (net.def.group !== sensor.group) continue;
        const h = net.housing.shape as RectShape;
        ys.push(h.y + h.h / 2);
      }
      set(sensor, ...ys);
    }
    for (const wire of this.runtime.wires) set(wire, wire.a.y, wire.b.y);
    for (const clamp of this.runtime.clamps) set(clamp, clamp.def.y - 12, clamp.def.y + clamp.def.height + 12);
    for (const glass of this.runtime.breakables) set(glass, glass.shape.y - 20, glass.shape.y + glass.shape.h + 20);
    for (const platform of this.runtime.platforms) set(platform, platform.def.from.y, platform.def.to.y, platform.def.from.y + platform.def.h, platform.def.to.y + platform.def.h);
  }

  private drawStatic(): void {
    let g = this.staticG.jets;
    for (const jet of this.runtime.jets) {
      // A wreck pipe is drawn live: nothing shows its stream until it has burst.
      if (jet.def.quake) continue;
      const { origin, axis, halfWidth, length } = jet.zone;
      const px = -axis.y;
      const py = axis.x;
      // Faint stream box
      const corners = [
        { x: origin.x + px * halfWidth, y: origin.y + py * halfWidth },
        { x: origin.x + px * halfWidth + axis.x * length, y: origin.y + py * halfWidth + axis.y * length },
        { x: origin.x - px * halfWidth + axis.x * length, y: origin.y - py * halfWidth + axis.y * length },
        { x: origin.x - px * halfWidth, y: origin.y - py * halfWidth },
      ];
      g.poly(corners.flatMap((c) => [c.x, c.y])).fill({ color: 0x38bdf8, alpha: 0.05 });
      // Nozzle cup (steel chalice with a grille) behind the outlet
      const w0 = halfWidth * 0.55;
      const w1 = halfWidth * 0.9;
      const depth = 22;
      const cup = [
        { x: origin.x - px * w1, y: origin.y - py * w1 },
        { x: origin.x + px * w1, y: origin.y + py * w1 },
        { x: origin.x + px * w0 - axis.x * depth, y: origin.y + py * w0 - axis.y * depth },
        { x: origin.x - px * w0 - axis.x * depth, y: origin.y - py * w0 - axis.y * depth },
      ];
      g.poly(cup.flatMap((c) => [c.x, c.y])).fill({ color: STEEL_DARK }).stroke({ width: 2, color: 0x7dd3fc });
      for (let k = -2; k <= 2; k++) {
        const ox = origin.x + px * (k * w1 * 0.35);
        const oy = origin.y + py * (k * w1 * 0.35);
        g.moveTo(ox, oy).lineTo(ox - axis.x * depth * 0.7, oy - axis.y * depth * 0.7);
      }
      g.stroke({ width: 1.5, color: 0x0f172a, alpha: 0.8 });
    }

    g = this.staticG.nets;
    for (const net of this.runtime.nets) {
      const h = net.housing.shape as RectShape;
      const colors = SURFACE_COLORS[net.housing.surface];
      g.rect(h.x, h.y, h.w, h.h).fill({ color: colors.fill }).stroke({ width: 1.5, color: colors.stroke, alignment: 1 });
      // Hazard stripes on the housing face
      const faceX = net.dir > 0 ? h.x + h.w - 5 : h.x;
      for (let y = h.y; y < h.y + h.h; y += 8) g.rect(faceX, y, 5, 4).fill({ color: WARN_YELLOW, alpha: 0.85 });
    }

    g = this.staticG.wires;
    for (const wire of this.runtime.wires) {
      // Junction box at the anchor
      const a = wire.a;
      g.roundRect(a.x - 9, a.y - 7, 18, 14, 3).fill({ color: 0x1f2937 }).stroke({ width: 1.5, color: WARN_YELLOW });
    }
  }

  /**
   * Greybox platform: a slab in its surface colour on a dashed rail, with chevrons showing the
   * direction. It trembles in the telegraph (before every ride), never by colour alone.
   */
  private drawPlatform(g: Graphics, platform: MovingPlatform): void {
    const { def, shape } = platform;
    const colors = SURFACE_COLORS[platform.collider.surface];
    const half = { x: def.w / 2, y: def.h / 2 };
    const a = { x: def.from.x + half.x, y: def.from.y + half.y };
    const b = { x: def.to.x + half.x, y: def.to.y + half.y };
    dashedLine(g, a, b, 6, 8).stroke({ width: 2, color: STEEL, alpha: 0.5 });
    // End stops of the rail
    for (const p of [a, b]) g.circle(p.x, p.y, 4).fill({ color: STEEL_DARK }).stroke({ width: 1.5, color: STEEL });
    // Trembles across the direction of travel.
    const shake = platform.phase === 'telegraph' ? Math.sin(this.elapsed * 60) * (1 + 2 * platform.telegraphProgress) : 0;
    const horizontal = Math.abs(def.to.x - def.from.x) >= Math.abs(def.to.y - def.from.y);
    const x = shape.x + (horizontal ? 0 : shake);
    const y = shape.y + (horizontal ? shake : 0);
    g.rect(x, y, shape.w, shape.h).fill({ color: colors.fill }).stroke({ width: 1.5, color: colors.stroke, alignment: 1 });
    // Chevrons toward the next stop
    const toward = platform.u < 0.5 || (def.kind === 'lift' && platform.u < 1) ? b : a;
    const here = { x: x + half.x, y: y + half.y };
    const len = Math.hypot(toward.x - here.x, toward.y - here.y) || 1;
    const ux = (toward.x - here.x) / len;
    const uy = (toward.y - here.y) / len;
    for (const k of [-1, 0, 1]) {
      const cx = here.x + ux * k * 12;
      const cy = here.y + uy * k * 12;
      g.moveTo(cx - ux * 4 - uy * 4, cy - uy * 4 + ux * 4).lineTo(cx + ux * 3, cy + uy * 3).lineTo(cx - ux * 4 + uy * 4, cy - uy * 4 - ux * 4);
    }
    g.stroke({ width: 1.5, color: platform.phase === 'telegraph' ? WARN_YELLOW : STEEL, alpha: platform.phase === 'telegraph' ? 1 : 0.7 });
  }

  /** Glass block with cracks that grow with every hit; a short stream of bubbles while it surges. */
  /** Conveyor belt: a dark belt with chevrons moving its way and rollers at both ends. */
  private drawConveyor(g: Graphics, r: RectShape, speed: number): void {
    g.roundRect(r.x, r.y, r.w, r.h, r.h / 2).fill({ color: 0x334155 }).stroke({ width: 1.5, color: 0x94a3b8 });
    for (const cx of [r.x + r.h / 2, r.x + r.w - r.h / 2]) g.circle(cx, r.y + r.h / 2, r.h / 2 - 2).stroke({ width: 1.5, color: 0xcbd5e1 });
    const dir = Math.sign(speed) || 1;
    const step = 22;
    const shift = (((this.elapsed * speed) % step) + step) % step;
    for (let x = r.x + r.h + shift; x < r.x + r.w - r.h; x += step) {
      g.moveTo(x - dir * 4, r.y + 4).lineTo(x + dir * 3, r.y + r.h / 2).lineTo(x - dir * 4, r.y + r.h - 4);
    }
    g.stroke({ width: 2, color: 0xfbbf24, alpha: 0.85 });
  }

  private drawGlass(g: Graphics, glass: BreakableGlass): void {
    const s = glass.shape;
    if (!glass.broken) {
      const colors = SURFACE_COLORS.NON_STICKY;
      g.rect(s.x, s.y, s.w, s.h).fill({ color: colors.fill, alpha: 0.8 }).stroke({ width: 1.5, color: colors.stroke, alignment: 1 });
      const lines = Math.ceil(glass.crack * 4);
      for (let i = 0; i < lines; i++) {
        const k = (i + 1) / 5;
        g.moveTo(s.x + s.w * k, s.y).lineTo(s.x + s.w * (0.25 + k * 0.5), s.y + s.h * 0.5).lineTo(s.x + s.w * (1 - k), s.y + s.h);
      }
      if (lines > 0) g.stroke({ width: 1.5, color: 0xe0f2fe, alpha: 0.9 });
    } else if (glass.surgeLeft > 0) {
      const t = this.elapsed;
      for (let i = 0; i < 10; i++) {
        const along = ((t * 260 + hash(i) * 150) % 150) * glass.surgeDir;
        const x = glass.surgeDir > 0 ? s.x + along : s.x + s.w + along;
        g.circle(x, s.y + hash(i + 5) * s.h, 2 + hash(i + 9) * 3);
      }
      g.stroke({ width: 1.3, color: 0xe0f2fe, alpha: 0.7 * (glass.surgeLeft / 0.9) });
    }
  }

  private drawJet(g: Graphics, jet: BubbleJet): void {
    const { origin, axis, halfWidth, length, enabled } = jet.zone;
    const px = -axis.y;
    const py = axis.x;
    const t = this.elapsed;
    const phase = jet.timeline?.phase ?? 'active';

    if (jet.def.quake) {
      // The pipe: a stub out of the wall, capped while whole, torn open once burst.
      const back = { x: origin.x - axis.x * 24, y: origin.y - axis.y * 24 };
      g.moveTo(back.x, back.y).lineTo(origin.x, origin.y).stroke({ width: 18, color: STEEL_DARK });
      g.moveTo(back.x, back.y).lineTo(origin.x, origin.y).stroke({ width: 2, color: 0x7dd3fc });
      if (jet.intact) {
        g.moveTo(origin.x - px * 12, origin.y - py * 12).lineTo(origin.x + px * 12, origin.y + py * 12).stroke({ width: 5, color: 0x94a3b8 });
        return;
      }
    }
    if (enabled) {
      // Steady stream: two sizes of bubbles accelerating along the axis.
      const count = Math.round(length / 22);
      for (let i = 0; i < count; i++) {
        const speed = 220 + hash(i) * 160;
        const along = (t * speed + hash(i + 7) * length) % length;
        const k = along / length;
        const lateral = (hash(i + 3) - 0.5) * 2 * halfWidth * (0.35 + 0.5 * k) + Math.sin(t * 3 + i) * 3;
        const r = i % 3 === 0 ? 4.5 : 2.5;
        g.circle(origin.x + axis.x * along + px * lateral, origin.y + axis.y * along + py * lateral, r);
      }
      g.stroke({ width: 1.3, color: 0xe0f2fe, alpha: 0.75 });
    } else if (phase === 'telegraph') {
      // Warning: a few big, slow bubbles and a trembling grille.
      const p = jet.timeline!.progress;
      for (let i = 0; i < 4; i++) {
        const along = ((t * 40 + i * 30) % 90) * (0.5 + p);
        const lateral = (hash(i + 11) - 0.5) * halfWidth;
        g.circle(origin.x + axis.x * along + px * lateral, origin.y + axis.y * along + py * lateral, 7);
      }
      g.stroke({ width: 2, color: WARN_YELLOW, alpha: 0.8 });
      const jitter = Math.sin(t * 60) * 2;
      g.moveTo(origin.x - px * halfWidth * 0.8 + jitter, origin.y - py * halfWidth * 0.8)
        .lineTo(origin.x + px * halfWidth * 0.8 + jitter, origin.y + py * halfWidth * 0.8)
        .stroke({ width: 3, color: WARN_YELLOW });
    }
    if (jet.pulsed) {
      const d = diodeColor(phase, jet.timeline!.progress, t);
      g.circle(origin.x + px * (halfWidth + 8), origin.y + py * (halfWidth + 8), 4).fill({ color: d.color, alpha: d.alpha });
    }
  }

  private drawNet(g: Graphics, net: NetArm): void {
    const t = this.elapsed;
    const tl = net.timeline;
    const h = net.housing.shape as RectShape;

    // Telegraph: dashed outline of the band the net will block, plus a trembling housing edge.
    if (net.armed && tl.phase === 'telegraph') {
      const reachRect: RectShape = {
        kind: 'rect',
        x: net.dir > 0 ? net.faceX : net.faceX - net.reach,
        y: net.def.y - L.NET_HEAD_H / 2,
        w: net.reach,
        h: L.NET_HEAD_H,
      };
      dashedRect(g, reachRect).stroke({ width: 1.5, color: tl.progress < 0.5 ? WARN_YELLOW : DANGER_RED, alpha: 0.85 });
      const jitter = Math.sin(t * 70) * 1.5;
      g.rect(net.faceX - (net.dir > 0 ? 3 : 0) + jitter, h.y, 3, h.h).fill({ color: WARN_YELLOW });
    }

    // Shaft and head
    const shaft = net.shaft.shape as RectShape;
    if (net.shaft.enabled) {
      g.rect(shaft.x, shaft.y, shaft.w, shaft.h).fill({ color: STEEL }).stroke({ width: 1, color: 0xcbd5e1, alignment: 1 });
    }
    if (net.extension > 0.02) {
      const head = net.head.shape as RectShape;
      const danger = net.head.enabled;
      g.roundRect(head.x, head.y, head.w, head.h, 4).fill({ color: danger ? 0x7f1d1d : STEEL_DARK, alpha: 0.9 });
      // Net mesh
      for (let y = head.y + 6; y < head.y + head.h - 2; y += 8) g.moveTo(head.x, y).lineTo(head.x + head.w, y + 4);
      g.stroke({ width: 1, color: danger ? 0xfca5a5 : 0x94a3b8, alpha: 0.9 });
      g.roundRect(head.x, head.y, head.w, head.h, 4).stroke({ width: 2, color: danger ? DANGER_RED : 0x94a3b8 });
    }

    // Status diode on the housing
    const d = net.armed ? diodeColor(tl.phase, tl.progress, t) : { color: 0x1e293b, alpha: 1 };
    g.circle(h.x + h.w / 2, h.y + h.h - 7, 3.5).fill({ color: d.color, alpha: d.alpha });

    // Sensor lens: a red "eye"; ink-covered and dark when blinded.
    if (net.sensorPosition) {
      const s = net.sensorPosition;
      const hx = h.x + h.w / 2;
      const hy = h.y + h.h / 2;
      if (Math.hypot(s.x - hx, s.y - hy) > h.h / 2 + L.SENSOR_RADIUS) {
        // Separate sensor: a cable back to the arm's housing.
        g.moveTo(s.x, s.y).lineTo(hx, hy).stroke({ width: 2, color: STEEL_DARK });
      }
      g.circle(s.x, s.y, L.SENSOR_RADIUS).fill({ color: 0x0f172a }).stroke({ width: 2, color: 0xcbd5e1 });
      if (net.blinded) {
        g.circle(s.x - 2, s.y + 1, L.SENSOR_RADIUS * 0.8).fill({ color: 0x312e81, alpha: 0.95 });
        g.circle(s.x + 3, s.y - 2, L.SENSOR_RADIUS * 0.45).fill({ color: 0x1e1b4b });
      } else {
        const pulse = 0.6 + 0.4 * Math.sin(t * 5);
        g.circle(s.x, s.y, L.SENSOR_RADIUS * 0.45).fill({ color: DANGER_RED, alpha: pulse });
      }
    }
  }

  /**
   * Group sensor: a big red eye on a steel plate, cables to every arm it controls.
   * TODO(animacje): soczewka skanuje (obraca się wiązka), po trafieniu atramentem zalewa ją
   * tusz, iskra biegnie kablami do ramion i ramiona po kolei gasną (zob. NetArm.shutDown).
   */
  private drawGroupSensor(g: Graphics, sensor: GroupSensor): void {
    const t = this.elapsed;
    const { x, y } = sensor.pos;
    const r = L.GROUP_SENSOR_RADIUS * 0.6;
    const live = !sensor.tripped;

    // Cables to the housings of the group's arms
    for (const net of this.runtime.nets) {
      if (net.def.group !== sensor.group) continue;
      const h = net.housing.shape as RectShape;
      dashedLine(g, { x, y }, { x: h.x + h.w / 2, y: h.y + h.h / 2 }, 5, 7).stroke({
        width: 1.5,
        color: live ? DANGER_RED : STEEL_DARK,
        alpha: live ? 0.22 + 0.1 * Math.sin(t * 4) : 0.25,
      });
    }

    g.roundRect(x - r - 7, y - r - 7, (r + 7) * 2, (r + 7) * 2, 6).fill({ color: STEEL_DARK }).stroke({ width: 2, color: 0xcbd5e1 });
    g.circle(x, y, r).fill({ color: 0x0f172a }).stroke({ width: 2, color: 0xcbd5e1 });
    if (live) {
      const pulse = 0.6 + 0.4 * Math.sin(t * 5);
      g.circle(x, y, r * 0.5).fill({ color: DANGER_RED, alpha: pulse });
      // Scanning sweep
      const a = t * 2.4;
      g.moveTo(x, y).lineTo(x + Math.cos(a) * r * 2.2, y + Math.sin(a) * r * 2.2).stroke({ width: 2, color: DANGER_RED, alpha: 0.35 });
      g.circle(x, y, L.GROUP_SENSOR_RADIUS + 4 + 3 * Math.sin(t * 3)).stroke({ width: 1, color: DANGER_RED, alpha: 0.3 });
    } else {
      g.circle(x - 2, y + 1, r * 0.85).fill({ color: 0x312e81, alpha: 0.95 });
      g.circle(x + 3, y - 2, r * 0.45).fill({ color: 0x1e1b4b });
    }
  }

  private drawWire(g: Graphics, wire: LiveWire): void {
    const t = this.elapsed;
    const tl = wire.timeline;
    const a = wire.a;
    const b = wire.b;
    // Gentle sway of a hanging cable (visual only).
    const sway = wire.def.kind === 'hanging' ? Math.sin(t * 1.3 + a.x) * 4 : 0;
    const bx = b.x + sway;

    // Black/yellow cable
    g.moveTo(a.x, a.y).lineTo(bx, b.y).stroke({ width: 5, color: 0x111827, cap: 'round' });
    dashedLine(g, a, { x: bx, y: b.y }, 6, 6).stroke({ width: 3, color: WARN_YELLOW, alpha: 0.85 });
    // Exposed copper end
    g.circle(bx, b.y, 3.5).fill({ color: 0xd97706 });

    if (tl.phase === 'telegraph') {
      // Charging: a pulse running along the cable, sparks at the end.
      const k = (t * (1.5 + tl.progress * 4)) % 1;
      g.circle(a.x + (bx - a.x) * k, a.y + (b.y - a.y) * k, 4 + tl.progress * 3).fill({ color: ELECTRIC, alpha: 0.9 });
      for (let i = 0; i < 5; i++) {
        const ang = hash(Math.floor(t * 20) + i) * Math.PI * 2;
        const r = 5 + hash(i + Math.floor(t * 20)) * 10 * (0.5 + tl.progress);
        g.moveTo(bx, b.y).lineTo(bx + Math.cos(ang) * r, b.y + Math.sin(ang) * r);
      }
      g.stroke({ width: 1.5, color: 0xfef08a, alpha: 0.9 });
    } else if (tl.phase === 'active') {
      // Discharge: glow + jagged lightning refreshed a few times per second.
      g.moveTo(a.x, a.y).lineTo(bx, b.y).stroke({ width: L.WIRE_RADIUS_ARC * 2, color: 0x60a5fa, alpha: 0.25, cap: 'round' });
      const frame = Math.floor(t * 18);
      const len = Math.hypot(bx - a.x, b.y - a.y) || 1;
      const nx = -(b.y - a.y) / len;
      const ny = (bx - a.x) / len;
      const segments = Math.max(4, Math.round(len / 14));
      g.moveTo(a.x, a.y);
      for (let i = 1; i < segments; i++) {
        const k = i / segments;
        const off = (hash(frame * 31 + i) - 0.5) * L.WIRE_RADIUS_ARC * 1.6;
        g.lineTo(a.x + (bx - a.x) * k + nx * off, a.y + (b.y - a.y) * k + ny * off);
      }
      g.lineTo(bx, b.y).stroke({ width: 2.5, color: 0xeff6ff, join: 'round' });
    }
  }

  private drawClamp(g: Graphics, clamp: SideClamp): void {
    const tl = clamp.timeline;
    const { y, height } = clamp.def;
    const out = clamp.boltOut;
    const left = clamp.leftX;
    const right = clamp.rightX;

    // Rails on the walls
    g.rect(left, y - 6, 8, height + 12).fill({ color: STEEL_DARK });
    g.rect(right - 8, y - 6, 8, height + 12).fill({ color: STEEL_DARK });

    if (tl.phase === 'telegraph') {
      const color = tl.progress < 0.5 ? WARN_YELLOW : DANGER_RED;
      const lx = left + clamp.boltLength;
      const rx = right - clamp.boltLength;
      dashedLine(g, { x: lx, y: y - 4 }, { x: lx, y: y + height + 4 }).stroke({ width: 2, color });
      dashedLine(g, { x: rx, y: y - 4 }, { x: rx, y: y + height + 4 }).stroke({ width: 2, color });
      const on = Math.sin(this.elapsed * (6 + tl.progress * 10) * Math.PI) > 0;
      g.circle(left + 4, y - 10, 4).fill({ color: DANGER_RED, alpha: on ? 1 : 0.2 });
      g.circle(right - 4, y - 10, 4).fill({ color: DANGER_RED, alpha: on ? 1 : 0.2 });
    }
    if (out > 1) {
      for (const side of [0, 1]) {
        const x = side === 0 ? left : right - out;
        g.rect(x, y, out, height).fill({ color: STEEL }).stroke({ width: 1, color: 0xcbd5e1, alignment: 1 });
        const faceX = side === 0 ? left + out - L.CLAMP_FACE_W : right - out;
        for (let yy = y; yy < y + height; yy += 10) {
          g.rect(faceX, yy, L.CLAMP_FACE_W, 5).fill({ color: WARN_YELLOW });
          g.rect(faceX, yy + 5, L.CLAMP_FACE_W, 5).fill({ color: 0x111827 });
        }
      }
    }
  }

  /** Debug: where a player released at rest at each jet outlet would fly (the stream's real reach). */
  private drawJetReach(): void {
    const g = this.debugG;
    for (const jet of this.runtime.jets) {
      if (!jet.zone.enabled && !jet.pulsed) continue;
      const wasEnabled = jet.zone.enabled;
      jet.zone.enabled = true;
      const start = { x: jet.zone.origin.x, y: jet.zone.origin.y + jet.zone.axis.y * 4 };
      const dots = this.runtime.physics.predict(start, { x: 0, y: 0 }, C.PLAYER_PHYSICS_R, 2.2, 44);
      jet.zone.enabled = wasEnabled;
      for (const p of dots) g.circle(p.x, p.y, 2.5);
      g.fill({ color: 0xf0abfc, alpha: 0.8 });
      const top = dots.reduce((m, p) => Math.min(m, p.y), start.y);
      g.moveTo(jet.zone.origin.x - 40, top).lineTo(jet.zone.origin.x + 40, top).stroke({ width: 2, color: 0xf0abfc });
    }
  }
}
