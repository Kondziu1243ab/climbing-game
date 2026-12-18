import { Container, Graphics, MeshRope, Point, Sprite } from 'pixi.js';
import { HAZARD_PALETTE } from '../../../../art/palette';
import type { TextureFactory } from '../../../../art/TextureFactory';
import { wireTextures, type WireTextures } from '../../../../art/wireTextures';
import type { LiveWire } from '../../../../entities/hazards/LiveWire';
import type { HazardArt, HazardKind } from '../../../../ui/gameplay/hazardArt';
import { wireLook } from '../../../../ui/gameplay/hazardVisuals';
import { arcPoints, wirePoints } from '../../../../ui/gameplay/wireShape';
import { inBand, type WorldBand } from '../../../../ui/gameplay/worldBand';
import { RateEmitter } from '../../../../vfx/emitters';
import type { WorldVfx } from '../../../../vfx/WorldVfx';

const ROPE_POINTS = 12;
const BAND_PAD = 40;
/** The arc is redrawn this often (s); a calmer, slower flicker with reduced motion. */
const ARC_REFRESH_S = 1 / 30;
const ARC_REFRESH_REDUCED_S = 1 / 6;

interface WireParts {
  wire: LiveWire;
  rope: MeshRope;
  points: Point[];
  tapes: Sprite[];
  tip: Sprite | null;
  /** Pulse running along the cable while it charges. */
  pulse: Sprite;
  /** Glow along the cable while it discharges. */
  glows: Sprite[];
  sparks: RateEmitter;
  pulseAt: number;
  lastAngle: number;
  top: number;
  bottom: number;
}

/**
 * Damaged live cables in their art look (plan 03, K5, §3.3): a black cable with yellow tape
 * swaying in the water (`MeshRope` with a fixed number of points; bend from `wireShape`), a frayed
 * copper end, a bracket or a junction box (pendulum). Charging: a blue pulse runs ever faster
 * along the cable and the end spits sparks. Discharge: a jagged arc (the only `Graphics` redrawn
 * every frame, shared by all wires) with an additive glow. Phases from `wireLook` (K1, tests).
 */
export class WireView implements HazardArt {
  public readonly kinds: readonly HazardKind[] = ['wires'];
  public readonly unlit = new Container({ label: 'wires' });
  public readonly lit = new Container({ label: 'wires-lit' });
  private readonly tex: WireTextures;
  private readonly arcs = new Graphics();
  private readonly parts: WireParts[] = [];
  private time = 0;
  private arcClock = 0;
  private arcSeed = 1;

  constructor(
    wires: readonly LiveWire[],
    textures: TextureFactory,
    private readonly vfx: WorldVfx,
  ) {
    this.tex = wireTextures(textures);
    for (const wire of wires) this.parts.push(this.build(wire));
    this.arcs.blendMode = 'add';
    this.lit.addChild(this.arcs);
  }

  public update(dt: number, band: WorldBand, reduced: boolean): void {
    this.time += dt;
    this.arcClock += dt;
    const redrawArc = this.arcClock >= (reduced ? ARC_REFRESH_REDUCED_S : ARC_REFRESH_S) || dt === 0;
    if (redrawArc) {
      this.arcClock = 0;
      this.arcSeed++;
      this.arcs.clear();
    }
    for (const p of this.parts) {
      const w = p.wire;
      const top = Math.min(p.top, w.a.y, w.b.y) - BAND_PAD;
      const bottom = Math.max(p.bottom, w.a.y, w.b.y) + BAND_PAD;
      const on = inBand(band, top, bottom);
      p.rope.visible = on;
      for (const s of p.tapes) s.visible = on;
      if (p.tip) p.tip.visible = on;
      if (!on) {
        p.pulse.visible = false;
        for (const g of p.glows) g.visible = false;
        p.sparks.tick(0, false);
        continue;
      }
      const swing = dt > 0 ? (w.angle - p.lastAngle) / dt : 0;
      p.lastAngle = w.angle;
      wirePoints(w.def.kind, w.a, w.b, this.time, swing, p.points);
      this.placeAlong(p);

      const tl = w.timeline;
      const look = wireLook(tl.phase, tl.progress);
      // Charging pulse: a bright bead running from the bracket to the end, faster and faster.
      p.pulse.visible = look.pulse > 0;
      if (look.pulse > 0) {
        p.pulseAt = (p.pulseAt + dt * look.pulse * 0.9) % 1;
        const q = this.pointAt(p, p.pulseAt);
        p.pulse.position.set(q.x, q.y);
        p.pulse.alpha = 0.6 + 0.4 * Math.sin(this.time * 30);
      }
      for (const g of p.glows) {
        g.visible = look.arc;
        if (look.arc) g.alpha = reduced ? 0.45 : 0.35 + 0.25 * Math.random();
      }
      if (look.arc && redrawArc) this.drawArc(p, reduced);
      p.sparks.rate = look.sparks;
      const n = p.sparks.tick(dt, look.sparks > 0);
      if (n > 0) {
        const end = w.def.kind === 'gate' ? this.pointAt(p, 0.3 + Math.random() * 0.4) : p.points[ROPE_POINTS - 1];
        this.vfx.sparks(end.x, end.y, Math.min(4, n), HAZARD_PALETTE.electric);
      }
    }
  }

  public reset(): void {
    for (const p of this.parts) {
      p.sparks.tick(0, false);
      p.pulseAt = 0;
      p.lastAngle = p.wire.angle;
    }
    this.arcs.clear();
  }

  public destroy(): void {
    // Textures belong to the factory.
    this.unlit.destroy({ children: true });
    this.lit.destroy({ children: true });
  }

  /** Point at `t` (0..1) along the drawn cable. */
  private pointAt(p: WireParts, t: number): { x: number; y: number } {
    const f = t * (ROPE_POINTS - 1);
    const i = Math.min(ROPE_POINTS - 2, Math.floor(f));
    const k = f - i;
    const a = p.points[i];
    const b = p.points[i + 1];
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  }

  /** Tapes, the copper end and the glows follow the bent cable. */
  private placeAlong(p: WireParts): void {
    p.tapes.forEach((tape, i) => {
      const t = (i + 1) / (p.tapes.length + 1);
      const q = this.pointAt(p, t);
      const q2 = this.pointAt(p, Math.min(1, t + 0.02));
      tape.position.set(q.x, q.y);
      tape.rotation = Math.atan2(q2.y - q.y, q2.x - q.x);
    });
    const last = p.points[ROPE_POINTS - 1];
    const prev = p.points[ROPE_POINTS - 2];
    if (p.tip) {
      p.tip.position.set(last.x, last.y);
      p.tip.rotation = Math.atan2(last.y - prev.y, last.x - prev.x) - Math.PI / 2;
    }
    p.glows.forEach((g, i) => {
      const q = this.pointAt(p, (i + 0.5) / p.glows.length);
      g.position.set(q.x, q.y);
    });
  }

  private drawArc(p: WireParts, reduced: boolean): void {
    const a = p.points[0];
    const b = p.points[ROPE_POINTS - 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const segments = Math.max(4, Math.round(len / 12));
    const jag = reduced ? 3 : 8;
    for (const [width, color, alpha] of [
      [6, HAZARD_PALETTE.electric, 0.35],
      [2, HAZARD_PALETTE.electricCore, 0.95],
    ] as const) {
      const pts = arcPoints(a, b, segments, jag, this.arcSeed * 31 + p.top);
      this.arcs.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) this.arcs.lineTo(pts[i].x, pts[i].y);
      this.arcs.stroke({ width, color, alpha, cap: 'round', join: 'round' });
    }
  }

  private build(wire: LiveWire): WireParts {
    const def = wire.def;
    const points = Array.from({ length: ROPE_POINTS }, () => new Point());
    wirePoints(def.kind, wire.a, wire.b, 0, 0, points);
    const rope = new MeshRope({ texture: this.tex.cable, points, textureScale: 0 });
    this.unlit.addChild(rope);
    const length = Math.hypot(wire.b.x - wire.a.x, wire.b.y - wire.a.y);
    const tapes: Sprite[] = [];
    const tapeCount = Math.max(1, Math.round(length / 45));
    for (let i = 0; i < tapeCount; i++) {
      const tape = new Sprite({ texture: this.tex.tape });
      tapes.push(tape);
      this.unlit.addChild(tape);
    }
    // Mounts: brackets at both ends of a gate, a bracket on a hanging cable, a junction box on a pendulum.
    if (def.kind === 'gate') {
      this.unlit.addChild(new Sprite({ texture: this.tex.bracket, x: wire.a.x, y: wire.a.y }), new Sprite({ texture: this.tex.bracket, x: wire.b.x, y: wire.b.y }));
    } else {
      this.unlit.addChild(new Sprite({ texture: def.kind === 'pendulum' ? this.tex.box : this.tex.bracket, x: wire.a.x, y: wire.a.y }));
    }
    const tip = def.kind === 'gate' ? null : new Sprite({ texture: this.tex.tip });
    if (tip) this.unlit.addChild(tip);
    // Lit parts: they show through the blackout (you see the danger in the dark).
    const pulse = new Sprite({ texture: this.tex.glow, anchor: 0.5, blendMode: 'add', tint: HAZARD_PALETTE.electric, scale: 0.55, visible: false });
    const glows = Array.from({ length: Math.max(2, Math.round(length / 40)) }, () => {
      const g = new Sprite({ texture: this.tex.glow, anchor: 0.5, blendMode: 'add', tint: HAZARD_PALETTE.electric, scale: 1.1, visible: false });
      this.lit.addChild(g);
      return g;
    });
    this.lit.addChild(pulse);
    // A pendulum sweeps a circle around its anchor: the band test covers the whole reach.
    const reach = def.kind === 'pendulum' ? def.length : 0;
    return {
      wire,
      rope,
      points,
      tapes,
      tip,
      pulse,
      glows,
      sparks: new RateEmitter(0),
      pulseAt: 0,
      lastAngle: wire.angle,
      top: Math.min(wire.a.y, wire.b.y) - 12,
      bottom: Math.max(wire.a.y, wire.b.y) + reach + 12,
    };
  }
}
