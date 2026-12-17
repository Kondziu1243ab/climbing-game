import { Container, NineSliceSprite, Sprite } from 'pixi.js';
import type { AnimClock } from '../../../../anim/AnimClock';
import { EASES } from '../../../../anim/gsapSetup';
import { hazardTextures, REACH_W, TUBE_SLICE, type HazardTextures } from '../../../../art/hazardTextures';
import { HAZARD_PALETTE } from '../../../../art/palette';
import type { TextureFactory } from '../../../../art/TextureFactory';
import { LAB_CONSTANTS as L } from '../../../../entities/hazards/labConstants';
import type { NetArm } from '../../../../entities/hazards/NetArm';
import type { RectShape } from '../../../../physics/types';
import type { HazardArt, HazardKind } from '../../../../ui/gameplay/hazardArt';
import { DIODE_OFF, netLook, shutdownDelay } from '../../../../ui/gameplay/hazardVisuals';
import { inBand, type WorldBand } from '../../../../ui/gameplay/worldBand';
import type { WorldVfx } from '../../../../vfx/WorldVfx';

/** Telescope segments: heights of the nested tubes, outermost first. */
const TUBE_HEIGHTS = [10, 8, 6] as const;
const TUBE_OVERLAP = 4;
const BAND_PAD = 30;
/** A limp arm: how far the head sags (px) and tilts (rad) once its machine is switched off. */
const DROOP_PX = 14;
const DROOP_TILT = 0.5;

interface ArmParts {
  net: NetArm;
  hall: boolean;
  housing: Sprite;
  housingX: number;
  tubes: NineSliceSprite[];
  head: Container;
  frame: Sprite;
  reach: Sprite;
  beam: Sprite | null;
  diode: Sprite;
  diodeGlow: Sprite;
  lens: { eye: Sprite; blot: Sprite } | null;
  /** 0 = working, 1 = limp (switched off); tweened on the world clock. */
  state: { droop: number };
  /** Index among the arms of its group (the shutdown runs down the cables one after another). */
  groupIndex: number;
  wasOffline: boolean;
  top: number;
  bottom: number;
}

/**
 * Net arms and the machine hall's robot arms in their art look (plan 03, K3, §3.3):
 * - housing with safety stripes (the hall's casings are slick and lacquered), trembling in the
 *   telegraph while a dashed outline of the reach grows (amber, then red; the hall arms add a
 *   beam of light from their sensor);
 * - a three-segment telescope and a hoop with a taut net (a gripper in the hall), following
 *   `net.extension` exactly, overshoot included: the look never leaves the hitbox;
 * - LED and lens (red eye, ink blot when blinded);
 * - switched off by the group sensor: the LED dies, sparks fly from the housing and the head sags
 *   limply (`limpDrop`), the arms of a group one after another (`shutdownDelay`).
 */
export class NetArmView implements HazardArt {
  public readonly kinds: readonly HazardKind[] = ['nets'];
  public readonly unlit = new Container({ label: 'nets' });
  public readonly lit = new Container({ label: 'nets-lit' });
  private readonly arms = new Container();
  private readonly glows = new Container();
  private readonly parts: ArmParts[] = [];
  private readonly tex: HazardTextures;
  private time = 0;
  /** After a reset the first frame applies the switched-off look without animation (restarts). */
  private fresh = true;

  constructor(
    nets: readonly NetArm[],
    textures: TextureFactory,
    private readonly clock: AnimClock,
    private readonly vfx: WorldVfx,
    /** Machine group of the hall (industrial look). */
    private readonly hallGroup: string | null,
  ) {
    this.tex = hazardTextures(textures);
    const groupCounts = new Map<string, number>();
    for (const net of nets) {
      const group = net.def.group ?? '';
      const index = groupCounts.get(group) ?? 0;
      groupCounts.set(group, index + 1);
      this.parts.push(this.build(net, index));
    }
    this.lit.addChild(this.arms, this.glows);
  }

  public update(dt: number, band: WorldBand, reduced: boolean): void {
    this.time += dt;
    const fresh = this.fresh;
    this.fresh = false;
    for (const p of this.parts) {
      const { net } = p;
      if (net.offline !== p.wasOffline) {
        p.wasOffline = net.offline;
        if (net.offline) this.switchOff(p, fresh);
      }
      const on = inBand(band, p.top, p.bottom);
      p.housing.visible = on;
      p.head.visible = on;
      p.diode.visible = on;
      p.diodeGlow.visible = on;
      for (const t of p.tubes) t.visible = on;
      p.reach.visible = on;
      if (p.beam) p.beam.visible = on;
      if (!on) continue;

      const tl = net.timeline;
      const look = netLook(tl.phase, tl.progress, this.time, net.armed, net.head.enabled, reduced);
      p.housing.x = p.housingX + (look.shake > 0 ? Math.sin(this.time * 70) * look.shake : 0);

      // Telescope: three nested tubes sharing the shaft's length.
      const shaft = net.shaft.shape as RectShape;
      const length = shaft.w;
      const seg = length / p.tubes.length;
      p.tubes.forEach((tube, k) => {
        const len = Math.max(0, Math.min(length - k * seg, seg + TUBE_OVERLAP));
        tube.visible = len > 1;
        if (len <= 1) return;
        tube.setSize(len, TUBE_HEIGHTS[k]);
        const start = k * seg;
        tube.x = net.dir > 0 ? net.faceX + start : net.faceX - start - len;
      });

      const head = net.head.shape as RectShape;
      const droop = p.state.droop;
      p.head.position.set(net.dir > 0 ? head.x : head.x + head.w, head.y + droop * DROOP_PX);
      p.head.rotation = -net.dir * droop * DROOP_TILT;
      const frameColor = look.danger ? HAZARD_PALETTE.ledDanger : p.hall ? HAZARD_PALETTE.armIndustrial : HAZARD_PALETTE.net;
      p.frame.tint = droop > 0 ? HAZARD_PALETTE.offline : frameColor;

      p.reach.alpha = look.outline;
      p.reach.tint = look.outlineColor;
      if (p.beam) {
        p.beam.alpha = look.outline * 0.3;
        p.beam.tint = look.outlineColor;
      }

      const diode = net.offline ? DIODE_OFF : look.diode;
      p.diode.tint = diode.color;
      p.diode.alpha = diode.alpha;
      p.diodeGlow.visible = !net.offline;
      p.diodeGlow.tint = diode.color;
      p.diodeGlow.alpha = 0.45 * diode.alpha;

      if (p.lens) {
        const blind = net.blinded;
        p.lens.blot.visible = blind;
        p.lens.eye.visible = !blind && !net.offline;
        p.lens.eye.alpha = 0.6 + 0.4 * Math.sin(this.time * 5);
      }
    }
  }

  public reset(): void {
    this.fresh = true;
    for (const p of this.parts) {
      this.clock.timeline.killTweensOf(p.state);
      p.state.droop = 0;
      p.wasOffline = false;
    }
  }

  public destroy(): void {
    for (const p of this.parts) this.clock.timeline.killTweensOf(p.state);
    // Textures belong to the factory's atlas.
    this.unlit.destroy({ children: true });
    this.lit.destroy({ children: true });
  }

  private switchOff(p: ArmParts, instant: boolean): void {
    if (instant) {
      p.state.droop = 1;
      return;
    }
    const h = p.net.housing.shape as RectShape;
    this.clock.to(p.state, {
      droop: 1,
      duration: 1.1,
      ease: EASES.limpDrop,
      delay: shutdownDelay(p.groupIndex),
      overwrite: true,
      onStart: () => this.vfx.sparks(p.net.faceX, h.y + h.h / 2, 7),
    });
  }

  private build(net: NetArm, groupIndex: number): ArmParts {
    const hall = this.hallGroup !== null && net.def.group === this.hallGroup;
    const h = net.housing.shape as RectShape;
    const mirror = net.dir < 0;

    const housing = new Sprite({ texture: hall ? this.tex.housingHall : this.tex.housing, y: h.y });
    const housingX = mirror ? h.x + h.w : h.x;
    housing.x = housingX;
    if (mirror) housing.scale.x = -1;
    this.unlit.addChild(housing);

    const tubeTint = hall ? HAZARD_PALETTE.armIndustrial : HAZARD_PALETTE.net;
    const tubes = TUBE_HEIGHTS.map((height) => {
      const tube = new NineSliceSprite({
        texture: this.tex.tube,
        leftWidth: TUBE_SLICE,
        rightWidth: TUBE_SLICE,
        topHeight: 0,
        bottomHeight: 0,
        width: 1,
        height,
        anchor: { x: 0, y: 0.5 },
      });
      tube.y = net.def.y;
      tube.tint = tubeTint;
      return tube;
    });
    // Innermost tube drawn first: the outer ones cover the overlaps.
    this.arms.addChild(...[...tubes].reverse());

    // Head: the hoop's (or gripper's) outer edge faces the channel; mirrored on the right wall.
    const head = new Container();
    if (mirror) head.scale.x = -1;
    const frame = new Sprite({ texture: hall ? this.tex.claw : this.tex.hoop });
    if (!hall) head.addChild(new Sprite({ texture: this.tex.mesh, tint: HAZARD_PALETTE.net }));
    head.addChild(frame);
    // The head's origin is its inner top corner: a limp head sags and tilts from where it hangs.
    this.arms.addChild(head);

    const reach = new Sprite({ texture: this.tex.reach, y: net.def.y - L.NET_HEAD_H / 2 });
    reach.scale.x = net.reach / REACH_W;
    reach.x = mirror ? net.faceX - net.reach : net.faceX;
    reach.alpha = 0;
    this.arms.addChild(reach);

    let beam: Sprite | null = null;
    if (hall) {
      // Sensor light sweeping the reach while the arm gets ready (additive).
      beam = new Sprite({ texture: this.tex.glow, anchor: { x: 0, y: 0.5 }, y: net.def.y, blendMode: 'add', alpha: 0 });
      beam.scale.set(net.reach / 50, (L.NET_HEAD_H * 0.9) / 50);
      beam.x = net.faceX;
      if (mirror) beam.scale.x *= -1;
      this.glows.addChild(beam);
    }

    const dx = h.x + h.w / 2;
    const dy = h.y + h.h - 7;
    const diodeGlow = new Sprite({ texture: this.tex.glow, anchor: 0.5, x: dx, y: dy, blendMode: 'add', scale: 0.4 });
    const diode = new Sprite({ texture: this.tex.diode, anchor: 0.5, x: dx, y: dy, scale: 0.8 });
    this.glows.addChild(diodeGlow);
    this.arms.addChild(diode);

    let lens: ArmParts['lens'] = null;
    const top = Math.min(h.y, net.def.y - L.NET_HEAD_H / 2) - BAND_PAD;
    let bottom = Math.max(h.y + h.h, net.def.y + L.NET_HEAD_H / 2) + BAND_PAD + DROOP_PX;
    if (net.sensorPosition) {
      const s = net.sensorPosition;
      const hx = h.x + h.w / 2;
      const hy = h.y + h.h / 2;
      if (Math.hypot(s.x - hx, s.y - hy) > h.h / 2 + L.SENSOR_RADIUS) {
        // A separate lens: a cable back to the arm's housing.
        const cable = new Sprite({ texture: this.tex.cable, anchor: { x: 0, y: 0.5 }, x: s.x, y: s.y, tint: HAZARD_PALETTE.housing });
        cable.width = Math.hypot(hx - s.x, hy - s.y);
        cable.rotation = Math.atan2(hy - s.y, hx - s.x);
        this.unlit.addChild(cable);
      }
      const plate = new Sprite({ texture: this.tex.lens, anchor: 0.5, x: s.x, y: s.y });
      const eye = new Sprite({ texture: this.tex.diode, anchor: 0.5, x: s.x, y: s.y, tint: HAZARD_PALETTE.ledDanger, scale: 1.1 });
      const blot = new Sprite({ texture: this.tex.inkBlot, anchor: 0.5, x: s.x, y: s.y, visible: false });
      this.arms.addChild(plate, eye, blot);
      lens = { eye, blot };
      bottom = Math.max(bottom, s.y + L.SENSOR_RADIUS + BAND_PAD);
    }

    return {
      net,
      hall,
      housing,
      housingX,
      tubes,
      head,
      frame,
      reach,
      beam,
      diode,
      diodeGlow,
      lens,
      state: { droop: 0 },
      groupIndex,
      wasOffline: false,
      top: Math.min(top, net.sensorPosition ? net.sensorPosition.y - L.SENSOR_RADIUS - BAND_PAD : top),
      bottom,
    };
  }
}
