import gsap from 'gsap';
import { Container, Graphics, Text } from 'pixi.js';
import type { PatrolEnemy } from '../../game/enemies/PatrolEnemy';
import type { PulsingHazard } from '../../game/enemies/PulsingHazard';
import { SHRIMP_RADIUS, type Shrimp } from '../../game/entities/Shrimp';
import type { LevelDef, SolidDef, ZoneDef } from '../../game/level/LevelDef';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import type { Collider, RectShape, Shape, SurfaceType } from '../../physics/types';
import { UI_FONT } from '../../app/fonts';

const FONT_FAMILY = UI_FONT;

export const SURFACE_COLORS: Record<SurfaceType, { fill: number; stroke: number }> = {
  SAFE_STICKY: { fill: 0x0f766e, stroke: 0x5eead4 },
  NON_STICKY: { fill: 0x1e3a5f, stroke: 0x93c5fd },
  BOUNCE_PAD: { fill: 0xca8a04, stroke: 0xfde047 },
  HAZARD: { fill: 0x991b1b, stroke: 0xf87171 },
};

export function drawShape(g: Graphics, shape: Shape): Graphics {
  switch (shape.kind) {
    case 'rect':
      return g.rect(shape.x, shape.y, shape.w, shape.h);
    case 'circle':
      return g.circle(shape.x, shape.y, shape.r);
    case 'capsule': {
      const angle = Math.atan2(shape.by - shape.ay, shape.bx - shape.ax);
      return g
        .moveTo(shape.ax + Math.cos(angle + Math.PI / 2) * shape.r, shape.ay + Math.sin(angle + Math.PI / 2) * shape.r)
        .arc(shape.ax, shape.ay, shape.r, angle + Math.PI / 2, angle + (Math.PI * 3) / 2)
        .arc(shape.bx, shape.by, shape.r, angle - Math.PI / 2, angle + Math.PI / 2)
        .closePath();
    }
  }
}

/**
 * Greybox graphics shared by levels and the physics sandbox: blocks coloured by surface type,
 * spikes, force zones with moving markers, enemies, a pulsing laser, shrimps and section labels.
 * Static geometry is drawn once; animation only changes transforms, tint and alpha.
 */
export class GreyboxWorldView extends Container {
  /**
   * Things that keep their own light during a blackout (hazards, shrimps, enemies).
   * Not a child of this view: the scene places it above the blackout overlay.
   */
  public readonly lit = new Container();
  /**
   * Water of the play channel. Not a child of this view: the scene places it under its
   * background scenery layer.
   */
  public readonly channel = new Graphics();
  /**
   * Solids, membranes and section labels: the part an art surfaces view replaces (`surfaces` slot).
   * Zones, shrimps and enemies stay in this view and keep animating in both looks.
   */
  public readonly surfaces = new Container();
  private readonly zonesLayer = new Container();
  /** Directional currents (an art view can take them over, see `setCovered`). */
  private readonly currentsLayer = new Container();
  private readonly solidsLayer = new Graphics();
  private readonly padsLayer = new Container();
  private readonly pulsingLayer = new Container();
  private readonly shrimpsLayer = new Container();
  private readonly enemiesLayer = new Container();
  private readonly labelsLayer = new Container();

  private readonly padViews = new Map<Collider, Graphics>();
  private readonly pulsingViews: { hazard: PulsingHazard; view: Graphics }[] = [];
  private readonly shrimpViews: { shrimp: Shrimp; view: Graphics }[] = [];
  private readonly enemyViews: { enemy: PatrolEnemy; view: Container }[] = [];
  private readonly scrollingMarkers: {
    container: Container;
    dx: number;
    dy: number;
    spacing: number;
    group?: string;
    holder?: Container;
    bg?: Graphics;
  }[] = [];
  /** Tells whether a machine group still runs (zones of an offline group stop and fade). */
  public groupOnline: (group: string) => boolean = () => true;
  private readonly vortexViews: Container[] = [];
  private elapsed = 0;

  constructor(
    map: LevelDef,
    padColliders: Collider[],
    pulsing: PulsingHazard[],
    shrimps: Shrimp[],
    enemies: PatrolEnemy[],
    sectionLabel: (id: string, index: number) => string,
  ) {
    super();

    // Channel background so the 450 px play area reads on wide screens.
    this.channel.rect(0, map.topY, C.WORLD_WIDTH, map.floorY - map.topY).fill({ color: 0x0a2033 });

    this.drawSections(map, sectionLabel);
    this.zonesLayer.addChild(this.currentsLayer);
    for (const zone of map.zones) this.drawZone(zone);

    for (const solid of map.solids) {
      if (solid.surface === 'BOUNCE_PAD') continue;
      this.drawSolid(solid);
    }
    for (const collider of padColliders) this.drawPad(collider);
    // A finish that is a door (Level 1's purge valve) is drawn by the doors view instead.
    if (map.finish && !map.doors?.some((d) => d.shape === map.finish)) this.drawFinishFlag(map.finish);

    for (const hazard of pulsing) {
      const view = drawShape(new Graphics(), hazard.collider.shape).fill({ color: 0xffffff });
      this.pulsingViews.push({ hazard, view });
      this.pulsingLayer.addChild(view);
    }

    for (const shrimp of shrimps) {
      const view = new Graphics()
        .ellipse(0, 0, SHRIMP_RADIUS + 2, SHRIMP_RADIUS - 2)
        .fill({ color: 0xfb7185 })
        .moveTo(SHRIMP_RADIUS + 1, 0)
        .lineTo(SHRIMP_RADIUS + 7, -4)
        .lineTo(SHRIMP_RADIUS + 7, 4)
        .closePath()
        .fill({ color: 0xfda4af })
        .circle(-SHRIMP_RADIUS + 3, -1.5, 1.4)
        .fill({ color: 0x0f172a });
      view.position.set(shrimp.position.x, shrimp.position.y);
      this.shrimpViews.push({ shrimp, view });
      this.shrimpsLayer.addChild(view);
    }

    for (const enemy of enemies) {
      const r = enemy.shape.r;
      const view = new Container();
      if (enemy.look === 'worm') {
        // A worm clinging to the ceiling (−X): a chain of rings along its path, the head toward the water.
        const body = new Graphics();
        const parts = 6;
        for (let i = 0; i < parts; i++) {
          const t = i / (parts - 1);
          const rr = r * (0.42 + 0.3 * Math.sin(t * Math.PI));
          body.circle(Math.sin(t * 5) * 4, (t - 0.5) * r * 1.5, rr).fill({ color: 0xc2410c }).stroke({ width: 2, color: 0xfdba74 });
        }
        const head = new Graphics().circle(r * 0.35, r * 0.75, 3).circle(-r * 0.2, r * 0.75, 3).fill({ color: 0xfef08a });
        view.addChild(body, head);
        this.enemyViews.push({ enemy, view });
        this.enemiesLayer.addChild(view);
        continue;
      }
      const body = new Graphics()
        .circle(0, 0, r)
        .fill({ color: 0x7f1d1d })
        .stroke({ width: 2, color: 0xf87171 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        body
          .moveTo(Math.cos(a) * r, Math.sin(a) * r)
          .lineTo(Math.cos(a) * (r + 7), Math.sin(a) * (r + 7))
          .stroke({ width: 2.5, color: 0xf87171, cap: 'round' });
      }
      const eyes = new Graphics()
        .circle(-r * 0.32, -r * 0.15, r * 0.24)
        .circle(r * 0.32, -r * 0.15, r * 0.24)
        .fill({ color: 0xfef08a })
        .circle(-r * 0.26, -r * 0.12, r * 0.1)
        .circle(r * 0.38, -r * 0.12, r * 0.1)
        .fill({ color: 0x111827 });
      view.addChild(body, eyes);
      this.enemyViews.push({ enemy, view });
      this.enemiesLayer.addChild(view);
    }

    this.surfaces.addChild(this.solidsLayer, this.padsLayer, this.labelsLayer);
    this.addChild(this.zonesLayer, this.surfaces);
    this.lit.addChild(this.pulsingLayer, this.shrimpsLayer, this.enemiesLayer);
  }

  public update(dt: number): void {
    this.elapsed += dt;

    for (const marker of this.scrollingMarkers) {
      if (marker.group !== undefined) {
        // TODO(animacje): prąd hali zamiera płynnie (chevrony zwalniają i bledną), nie znika naraz.
        const online = this.groupOnline(marker.group);
        if (marker.holder) marker.holder.visible = online;
        if (marker.bg) marker.bg.alpha = online ? 1 : 0.25;
        if (!online) continue;
      }
      marker.container.x = (marker.container.x + marker.dx * dt) % marker.spacing;
      marker.container.y = (marker.container.y + marker.dy * dt) % marker.spacing;
    }
    for (const vortex of this.vortexViews) vortex.rotation += dt * 1.8;

    for (const { hazard, view } of this.pulsingViews) {
      if (hazard.phase === 'warning') {
        // Blinks faster as activation approaches
        const freq = 4 + hazard.phaseProgress * 14;
        view.tint = 0xfacc15;
        view.alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(this.elapsed * freq * Math.PI));
      } else if (hazard.phase === 'active') {
        view.tint = 0xff3b3b;
        view.alpha = 0.85 + 0.15 * Math.sin(this.elapsed * 40);
      } else {
        view.tint = 0x7f1d1d;
        view.alpha = 0.18;
      }
    }

    for (const { shrimp, view } of this.shrimpViews) {
      view.visible = !shrimp.collected;
      view.y = shrimp.position.y + Math.sin(this.elapsed * 3 + shrimp.position.x) * 3;
      view.rotation = Math.sin(this.elapsed * 5 + shrimp.position.y) * 0.15;
    }

    for (const { enemy, view } of this.enemyViews) {
      view.position.set(enemy.shape.x, enemy.shape.y);
      view.scale.x = enemy.facing;
    }
  }

  /**
   * Hides what an art view draws instead in the art look (plan 03, K8): directional currents
   * (`zones`) and shrimps (`shrimps`). They still animate here, ready for the greybox look.
   */
  public setCovered(kinds: ReadonlySet<string>): void {
    this.currentsLayer.visible = !kinds.has('zones');
    this.shrimpsLayer.visible = !kinds.has('shrimps');
  }

  /** Squish feedback when the player hits a bounce pad. */
  public pulsePad(collider: Collider): void {
    const view = this.padViews.get(collider);
    if (!view) return;
    gsap.killTweensOf(view);
    gsap.fromTo(view, { alpha: 0.4 }, { alpha: 1, duration: 0.35, ease: 'power2.out' });
  }

  public override destroy(): void {
    gsap.killTweensOf([...this.padViews.values()]);
    this.lit.destroy({ children: true });
    this.channel.destroy();
    super.destroy({ children: true });
  }

  private drawSolid(solid: SolidDef): void {
    const colors = SURFACE_COLORS[solid.surface];
    const g = this.solidsLayer;
    if (solid.surface === 'HAZARD' && solid.shape.kind === 'rect') {
      this.drawSpikes(solid.shape);
      return;
    }
    drawShape(g, solid.shape).fill({ color: colors.fill }).stroke({ width: 1.5, color: colors.stroke, alignment: 1 });

    if (solid.surface === 'NON_STICKY' && solid.shape.kind === 'rect') {
      // Glass glints
      const { x, y, w, h } = solid.shape;
      for (let gx = x + 10; gx < x + w - 6; gx += 26) {
        g.moveTo(gx, y + h - 3).lineTo(Math.min(gx + 8, x + w - 2), y + 3);
      }
      g.stroke({ width: 1, color: 0xdbeafe, alpha: 0.35 });
    } else if (solid.surface === 'SAFE_STICKY' && solid.shape.kind === 'rect') {
      // Suction-friendly texture dots
      const { x, y, w, h } = solid.shape;
      for (let gx = x + 6; gx < x + w - 3; gx += 12) {
        for (let gy = y + 6; gy < y + h - 3; gy += 12) g.circle(gx, gy, 1.3);
      }
      g.fill({ color: 0x5eead4, alpha: 0.35 });
    }
  }

  private drawSpikes(rect: RectShape): void {
    const g = this.solidsLayer;
    const colors = SURFACE_COLORS.HAZARD;
    g.rect(rect.x, rect.y, rect.w, rect.h).fill({ color: colors.fill, alpha: 0.7 });
    const horizontal = rect.w >= rect.h;
    const size = horizontal ? rect.h : rect.w;
    const count = Math.max(1, Math.floor((horizontal ? rect.w : rect.h) / size));
    for (let i = 0; i < count; i++) {
      if (horizontal) {
        const sx = rect.x + (i * rect.w) / count;
        const sw = rect.w / count;
        g.moveTo(sx, rect.y + rect.h).lineTo(sx + sw / 2, rect.y - size * 0.4).lineTo(sx + sw, rect.y + rect.h).closePath();
      } else {
        const sy = rect.y + (i * rect.h) / count;
        const sh = rect.h / count;
        const leftSide = rect.x < C.WORLD_WIDTH / 2;
        const base = leftSide ? rect.x : rect.x + rect.w;
        const tip = leftSide ? rect.x + rect.w + size * 0.4 : rect.x - size * 0.4;
        g.moveTo(base, sy).lineTo(tip, sy + sh / 2).lineTo(base, sy + sh).closePath();
      }
    }
    g.fill({ color: colors.stroke });
  }

  private drawPad(collider: Collider): void {
    const colors = SURFACE_COLORS.BOUNCE_PAD;
    const view = drawShape(new Graphics(), collider.shape)
      .fill({ color: colors.fill })
      .stroke({ width: 2, color: colors.stroke, alignment: 1 });
    if (collider.shape.kind === 'rect') {
      const { x, y, w, h } = collider.shape;
      const horizontal = w >= h;
      const length = horizontal ? w : h;
      for (let s = 8; s < length - 4; s += 14) {
        if (horizontal) view.moveTo(x + s, y + h - 2).lineTo(x + s + 7, y + 2);
        else view.moveTo(x + 2, y + s).lineTo(x + w - 2, y + s + 7);
      }
      view.stroke({ width: 2, color: 0x422006, alpha: 0.6 });
    }
    this.padViews.set(collider, view);
    this.padsLayer.addChild(view);
  }

  private drawZone(zone: ZoneDef): void {
    if (zone.kind === 'directional') {
      const { x, y, w, h } = zone.rect;
      const bg = new Graphics().rect(x, y, w, h).fill({ color: 0x38bdf8, alpha: 0.08 }).stroke({ width: 1, color: 0x38bdf8, alpha: 0.35 });
      const mask = new Graphics().rect(x, y, w, h).fill({ color: 0xffffff });
      const strength = Math.hypot(zone.force.x, zone.force.y) || 1;
      const ux = zone.force.x / strength;
      const uy = zone.force.y / strength;
      const spacing = 44;
      const markers = new Container();
      const chevrons = new Graphics();
      for (let cx = x - spacing; cx < x + w + spacing; cx += spacing) {
        for (let cy = y - spacing; cy < y + h + spacing; cy += spacing) {
          // Chevron pointing along the force
          const px = -uy;
          const py = ux;
          chevrons
            .moveTo(cx - ux * 6 + px * 8, cy - uy * 6 + py * 8)
            .lineTo(cx + ux * 6, cy + uy * 6)
            .lineTo(cx - ux * 6 - px * 8, cy - uy * 6 - py * 8);
        }
      }
      chevrons.stroke({ width: 2.5, color: 0x7dd3fc, alpha: 0.45, cap: 'round', join: 'round' });
      markers.addChild(chevrons);
      const holder = new Container();
      holder.addChild(markers, mask);
      markers.mask = mask;
      this.currentsLayer.addChild(bg, holder);
      const speed = Math.min(140, strength * 0.12);
      this.scrollingMarkers.push({ container: markers, dx: ux * speed, dy: uy * speed, spacing, group: zone.group, holder, bg });
    } else {
      const { center, radius } = zone;
      const bg = new Graphics()
        .circle(center.x, center.y, radius)
        .fill({ color: 0xa78bfa, alpha: 0.08 })
        .stroke({ width: 1, color: 0xa78bfa, alpha: 0.4 });
      const spiral = new Container();
      spiral.position.set(center.x, center.y);
      const arms = new Graphics();
      for (let arm = 0; arm < 3; arm++) {
        const base = (arm / 3) * Math.PI * 2;
        for (let i = 0; i <= 24; i++) {
          const t = i / 24;
          const a = base + t * Math.PI * 1.4;
          const r = radius * (0.15 + t * 0.8);
          if (i === 0) arms.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else arms.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
      }
      arms.stroke({ width: 2, color: 0xc4b5fd, alpha: 0.45, cap: 'round' });
      spiral.addChild(arms);
      // Tangential force > 0 swirls clockwise on screen
      spiral.scale.x = zone.tangentialStrength >= 0 ? -1 : 1;
      this.vortexViews.push(spiral);
      this.zonesLayer.addChild(bg, spiral);
    }
  }

  private drawFinishFlag(finish: RectShape): void {
    const g = new Graphics();
    const poleX = finish.x + finish.w / 2;
    g.moveTo(poleX, finish.y).lineTo(poleX, finish.y - 70).stroke({ width: 3, color: 0xe2e8f0 });
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        g.rect(poleX + col * 9, finish.y - 70 + row * 9, 9, 9).fill({ color: (row + col) % 2 === 0 ? 0xffffff : 0x111827 });
      }
    }
    this.labelsLayer.addChild(g);
  }

  private drawSections(map: LevelDef, sectionLabel: (id: string, index: number) => string): void {
    const lines = new Graphics();
    map.sections.forEach((section, index) => {
      for (let x = 0; x < C.WORLD_WIDTH; x += 16) {
        lines.moveTo(x, section.bottom).lineTo(x + 8, section.bottom);
      }
      const label = new Text({
        text: sectionLabel(section.id, index),
        style: { fontFamily: FONT_FAMILY, fontSize: 11, fontWeight: '700', fill: 0x7dd3fc, letterSpacing: 1 },
      });
      label.alpha = 0.55;
      label.anchor.set(1, 0);
      label.position.set(C.WORLD_WIDTH - 6, section.bottom + 4);
      this.labelsLayer.addChild(label);
    });
    lines.stroke({ width: 1, color: 0x7dd3fc, alpha: 0.18 });
    this.labelsLayer.addChild(lines);
  }
}
