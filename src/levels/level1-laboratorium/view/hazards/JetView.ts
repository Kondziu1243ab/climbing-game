import { Container, Sprite } from 'pixi.js';
import { hazardTextures, NOZZLE_WIDTH, type HazardTextures } from '../../../../art/hazardTextures';
import { HAZARD_PALETTE } from '../../../../art/palette';
import type { TextureFactory } from '../../../../art/TextureFactory';
import type { BubbleJet } from '../../../../entities/hazards/BubbleJet';
import type { HazardArt, HazardKind } from '../../../../ui/gameplay/hazardArt';
import { diodeLook, housingShake, jetLook } from '../../../../ui/gameplay/hazardVisuals';
import { inBand, type WorldBand } from '../../../../ui/gameplay/worldBand';
import type { WorldVfx } from '../../../../vfx/WorldVfx';
import { RateEmitter } from '../../../../vfx/emitters';

/** Stream bubbles per second per 100 px of jet length at full strength. */
const STREAM_RATE_PER_100PX = 9;
const STREAM_SPEED = 260;
/** Extra push along the stream (px/s²): the bubbles speed up inside the zone. */
const STREAM_ACCEL = 160;
const WARNING_RATE = 5;
const BAND_PAD = 40;

interface JetParts {
  jet: BubbleJet;
  root: Container;
  grille: Sprite;
  glow: Sprite;
  diode: Sprite | null;
  diodeGlow: Sprite | null;
  stream: RateEmitter;
  warning: RateEmitter;
  /** World Y extent (outlet to stream end) for the band test. */
  top: number;
  bottom: number;
}

/**
 * Bubble jets in their art look (plan 03, K2, §3.3): a steel chalice with a grille and a lit
 * inside, a status LED on pulsed jets, and the bubble stream from the world particle pool.
 * Continuous jets always stream; pulsed ones gather pressure in the telegraph (big slow bubbles,
 * the glow comes up, the grille trembles), stream while active and die out with a few bubbles.
 * Every look comes from `jetLook` / `diodeLook` / `housingShake` (K1, tests).
 */
export class JetView implements HazardArt {
  public readonly kinds: readonly HazardKind[] = ['jets'];
  public readonly unlit = new Container({ label: 'jets' });
  public readonly lit = new Container({ label: 'jets-lit' });
  private readonly glows = new Container();
  private readonly parts: JetParts[] = [];
  private readonly tex: HazardTextures;
  private time = 0;

  constructor(
    jets: readonly BubbleJet[],
    textures: TextureFactory,
    private readonly vfx: WorldVfx,
  ) {
    this.tex = hazardTextures(textures);
    for (const jet of jets) this.parts.push(this.build(jet));
    this.lit.addChild(this.glows);
  }

  public update(dt: number, band: WorldBand, reduced: boolean): void {
    this.time += dt;
    for (const p of this.parts) {
      const on = inBand(band, p.top, p.bottom);
      p.root.visible = on;
      p.glow.visible = on;
      if (p.diode) p.diode.visible = on;
      if (p.diodeGlow) p.diodeGlow.visible = on;
      const phase = p.jet.timeline?.phase ?? 'active';
      const progress = p.jet.timeline?.progress ?? 0;
      const look = jetLook(p.jet.pulsed, phase, progress);
      if (!on) {
        // No backlog for off-screen jets: they start streaming fresh when they come into view.
        p.stream.tick(0, false);
        p.warning.tick(0, false);
        continue;
      }
      p.glow.alpha = look.glow * 0.8;
      const shake = housingShake(phase, progress, reduced);
      p.grille.x = shake > 0 ? Math.sin(this.time * 70) * shake : 0;
      if (p.diode && p.diodeGlow) {
        const d = diodeLook(phase, progress, this.time);
        p.diode.tint = d.color;
        p.diode.alpha = d.alpha;
        p.diodeGlow.tint = d.color;
        p.diodeGlow.alpha = 0.5 * d.alpha;
      }
      if (dt > 0) this.emit(p, look.stream, look.warning, dt);
    }
  }

  public reset(): void {
    for (const p of this.parts) {
      p.stream.tick(0, false);
      p.warning.tick(0, false);
    }
  }

  public destroy(): void {
    // Textures belong to the factory's atlas.
    this.unlit.destroy({ children: true });
    this.lit.destroy({ children: true });
  }

  private emit(p: JetParts, stream: number, warning: number, dt: number): void {
    const { origin, axis, halfWidth, length } = p.jet.zone;
    const px = -axis.y;
    const py = axis.x;
    p.stream.rate = ((STREAM_RATE_PER_100PX * length) / 100) * stream;
    const n = p.stream.tick(dt, stream > 0.01);
    for (let i = 0; i < n; i++) {
      const lateral = (Math.random() - 0.5) * halfWidth * 1.3;
      const speed = STREAM_SPEED * (0.75 + Math.random() * 0.5) * (0.5 + 0.5 * stream);
      // Life to reach about the end of the zone (with the extra push along the axis).
      const life = Math.min(2.5, length / (speed + STREAM_ACCEL * 0.4));
      // Two sizes of bubbles: mostly small, every fourth a big one.
      const size = Math.random() < 0.25 ? 0.85 : 0.45;
      this.vfx.streamBubble(
        origin.x + px * lateral,
        origin.y + py * lateral,
        axis.x * speed,
        axis.y * speed,
        -axis.y * STREAM_ACCEL,
        life,
        size,
      );
    }
    p.warning.rate = WARNING_RATE * warning;
    const w = p.warning.tick(dt, warning > 0.01);
    for (let i = 0; i < w; i++) {
      const lateral = (Math.random() - 0.5) * halfWidth;
      // Big, slow bubbles rising from the grille: pressure is building.
      this.vfx.streamBubble(origin.x + px * lateral, origin.y + py * lateral, axis.x * 45, axis.y * 45, 0, 1.4, 1.5, 0.9);
    }
  }

  private build(jet: BubbleJet): JetParts {
    const { origin, axis, halfWidth, length } = jet.zone;
    // The nozzle is drawn pointing up: rotate it onto the stream axis.
    const rotation = Math.atan2(axis.y, axis.x) + Math.PI / 2;
    const root = new Container({ x: origin.x, y: origin.y, rotation });
    const width = halfWidth * 1.8;
    const nozzle = new Sprite({ texture: this.tex.nozzle, anchor: { x: 0.5, y: 6 / 37 } });
    nozzle.scale.set(width / NOZZLE_WIDTH, 1);
    const grille = new Sprite({ texture: this.tex.grille, anchor: 0.5, y: 2 });
    grille.scale.x = width / NOZZLE_WIDTH;
    root.addChild(nozzle, grille);
    this.unlit.addChild(root);

    // Lit inside of the outlet (additive, above the blackout: you see where the jets are).
    const glow = new Sprite({ texture: this.tex.glow, anchor: 0.5, x: origin.x, y: origin.y, blendMode: 'add', tint: HAZARD_PALETTE.bubble });
    glow.scale.set((halfWidth * 1.4) / 25, 0.6);
    glow.rotation = rotation;
    this.glows.addChild(glow);

    let diode: Sprite | null = null;
    let diodeGlow: Sprite | null = null;
    if (jet.pulsed) {
      const px = -axis.y;
      const py = axis.x;
      const dx = origin.x + px * (halfWidth + 10) - axis.x * 8;
      const dy = origin.y + py * (halfWidth + 10) - axis.y * 8;
      diodeGlow = new Sprite({ texture: this.tex.glow, anchor: 0.5, x: dx, y: dy, blendMode: 'add', scale: 0.45 });
      diode = new Sprite({ texture: this.tex.diode, anchor: 0.5, x: dx, y: dy });
      this.glows.addChild(diodeGlow);
      this.lit.addChild(diode);
    }
    const endY = origin.y + axis.y * length;
    return {
      jet,
      root,
      grille,
      glow,
      diode,
      diodeGlow,
      stream: new RateEmitter(0),
      warning: new RateEmitter(0),
      top: Math.min(origin.y, endY) - halfWidth - BAND_PAD,
      bottom: Math.max(origin.y, endY) + halfWidth + BAND_PAD,
    };
  }
}
