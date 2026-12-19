import { Container, NineSliceSprite, Sprite } from 'pixi.js';
import type { TextureFactory } from '../../../../art/TextureFactory';
import type { BreakableGlass } from '../../../../game/hazards/BreakableGlass';
import type { MovingPlatform } from '../../../../game/hazards/MovingPlatform';
import type { Collider, RectShape } from '../../../../physics/types';
import type { HazardArt, HazardKind } from '../../../../render/contracts/hazardArt';
import { inBand, type WorldBand } from '../../../../render/looks/worldBand';
import type { WorldVfx } from '../../../../vfx/WorldVfx';
import { hazardTextures } from '../../art/hazardTextures';
import { PLATFORM_PALETTE as P } from '../../art/labPalette';
import { BELT_SLICE, DECK_SLICE, GLASS_SLICE, STRIPE_W, platformTextures, type PlatformTextures } from '../../art/platformTextures';

const BAND_PAD = 40;
/** Spacing of the dots of a track. */
const RAIL_STEP = 14;
/** Spacing of the chevrons running along a belt. */
const BELT_STEP = 22;

interface PlatformParts {
  platform: MovingPlatform;
  /** Track (rail dots and end stops): fixed in the world. */
  track: Container;
  /** The deck and everything on it: moves with the platform. */
  deck: Container;
  chevrons: Sprite[];
  lamp: Sprite;
  glow: Sprite;
  horizontal: boolean;
  top: number;
  bottom: number;
  wasMoving: boolean;
}

interface GlassParts {
  glass: BreakableGlass;
  pane: NineSliceSprite;
  cracks: Sprite[];
  wasBroken: boolean;
  wasHits: number;
}

interface BeltParts {
  shape: RectShape;
  speed: number;
  root: Container;
  rollers: Sprite[];
  chevrons: Container;
  /** Chevron offset along the belt (wraps every `BELT_STEP`). */
  shift: number;
}

/**
 * Art look of moving platforms, breakable aquarium glass and conveyor belts (plan 05, P): a painted
 * steel deck with safety stripes on a dashed track, a status lamp (cyan ready, yellow before every
 * ride, dark while an idle lift waits for power) and chevrons toward the next stop; glass panes
 * crack in stages and burst in bubbles; belts run their chevrons and turn their rollers.
 * The platform's motion comes from `MovingPlatform`; it trembles in the telegraph like the greybox.
 */
export class PlatformView implements HazardArt {
  public readonly kinds: readonly HazardKind[] = ['platforms', 'glass'];
  public readonly unlit = new Container({ label: 'platforms' });
  public readonly lit = new Container({ label: 'platforms-lit' });
  private readonly tex: PlatformTextures;
  private readonly diodeTex;
  private readonly glowTex;
  private readonly platforms: PlatformParts[] = [];
  private readonly panes: GlassParts[] = [];
  private readonly belts: BeltParts[] = [];
  private time = 0;

  constructor(
    platforms: readonly MovingPlatform[],
    breakables: readonly BreakableGlass[],
    conveyors: ReadonlyMap<Collider, number>,
    textures: TextureFactory,
    private readonly vfx: WorldVfx,
  ) {
    this.tex = platformTextures(textures);
    const hz = hazardTextures(textures);
    this.diodeTex = hz.diode;
    this.glowTex = hz.glow;
    for (const [belt, speed] of conveyors) this.belts.push(this.buildBelt(belt.shape as RectShape, speed));
    for (const glass of breakables) this.panes.push(this.buildGlass(glass));
    for (const platform of platforms) this.platforms.push(this.buildPlatform(platform));
  }

  public update(dt: number, band: WorldBand, reduced: boolean): void {
    this.time += dt;
    for (const p of this.platforms) this.updatePlatform(p, band, reduced);
    for (const g of this.panes) this.updateGlass(g, band);
    for (const b of this.belts) this.updateBelt(b, dt, band, reduced);
  }

  public reset(): void {
    for (const p of this.platforms) p.wasMoving = p.platform.moving;
    for (const g of this.panes) {
      g.wasBroken = g.glass.broken;
      g.wasHits = g.glass.hits;
    }
  }

  public destroy(): void {
    // Textures belong to the factory's atlases.
    this.unlit.destroy({ children: true });
    this.lit.destroy({ children: true });
  }

  // ---------------------------------------------------------------------------
  // Platforms
  // ---------------------------------------------------------------------------

  private buildPlatform(platform: MovingPlatform): PlatformParts {
    const { def } = platform;
    const half = { x: def.w / 2, y: def.h / 2 };
    const a = { x: def.from.x + half.x, y: def.from.y + half.y };
    const b = { x: def.to.x + half.x, y: def.to.y + half.y };
    const track = new Container();
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    for (let d = RAIL_STEP; d < len - RAIL_STEP / 2; d += RAIL_STEP) {
      const k = d / len;
      track.addChild(new Sprite({ texture: this.tex.railDot, anchor: 0.5, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, rotation: angle }));
    }
    for (const p of [a, b]) track.addChild(new Sprite({ texture: this.tex.stop, anchor: 0.5, x: p.x, y: p.y }));
    this.unlit.addChild(track);

    const deck = new Container();
    const slick = platform.collider.surface === 'NON_STICKY';
    deck.addChild(
      new NineSliceSprite({ texture: this.tex.deck, leftWidth: DECK_SLICE, rightWidth: DECK_SLICE, topHeight: DECK_SLICE, bottomHeight: DECK_SLICE, width: def.w, height: def.h, tint: slick ? P.deckSlick : 0xffffff }),
    );
    // Safety stripes along the top edge (the side the player lands on), cut to the deck width.
    if (!slick) {
      for (let x = 2; x < def.w - 2; x += STRIPE_W) {
        const s = new Sprite({ texture: this.tex.stripe, x, y: 0 });
        if (x + STRIPE_W > def.w - 2) s.width = def.w - 2 - x;
        deck.addChild(s);
      }
    }
    const chevrons: Sprite[] = [];
    for (const k of [-1, 0, 1]) {
      const c = new Sprite({ texture: this.tex.chevron, anchor: 0.5, x: half.x + k * 11, y: def.h / 2 + 1, scale: 0.8 });
      chevrons.push(c);
      deck.addChild(c);
    }
    this.unlit.addChild(deck);

    // Status lamp on the deck: lit above the blackout so it reads in the dark.
    const glow = new Sprite({ texture: this.glowTex, anchor: 0.5, blendMode: 'add', scale: 0.45, alpha: 0 });
    const lamp = new Sprite({ texture: this.diodeTex, anchor: 0.5 });
    this.lit.addChild(glow, lamp);

    const top = Math.min(def.from.y, def.to.y);
    const bottom = Math.max(def.from.y, def.to.y) + def.h;
    const horizontal = Math.abs(def.to.x - def.from.x) >= Math.abs(def.to.y - def.from.y);
    return { platform, track, deck, chevrons, lamp, glow, horizontal, top, bottom, wasMoving: platform.moving };
  }

  private updatePlatform(p: PlatformParts, band: WorldBand, reduced: boolean): void {
    const on = inBand(band, p.top - BAND_PAD, p.bottom + BAND_PAD);
    p.track.visible = p.deck.visible = p.lamp.visible = p.glow.visible = on;
    const { platform } = p;
    if (!on) {
      p.wasMoving = platform.moving;
      return;
    }
    const { def, shape } = platform;
    const telegraph = platform.phase === 'telegraph';
    const shake = telegraph && !reduced ? Math.sin(this.time * 60) * (1 + 2 * platform.telegraphProgress) : 0;
    p.deck.x = shape.x + (p.horizontal ? 0 : shake);
    p.deck.y = shape.y + (p.horizontal ? shake : 0);

    // Chevrons toward the next stop.
    const half = { x: def.w / 2, y: def.h / 2 };
    const towardB = platform.u < 0.5 || (def.kind === 'lift' && platform.u < 1);
    const target = towardB ? def.to : def.from;
    const angle = Math.atan2(target.y - shape.y, target.x - shape.x);
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const running = platform.running;
    const arrived = def.kind === 'lift' && platform.u >= 1;
    const chevronTint = telegraph ? P.lampWarn : P.deckLight;
    p.chevrons.forEach((c, i) => {
      const k = i - 1;
      c.x = half.x + ux * k * 10;
      c.y = half.y + 1 + uy * k * 6;
      c.rotation = angle;
      c.tint = chevronTint;
      c.visible = running && !arrived;
      c.alpha = telegraph ? 1 : 0.75;
    });

    // Lamp: dark while waiting for power, yellow (blinking) in the telegraph, cyan otherwise.
    const lampX = p.deck.x + def.w - 7;
    const lampY = p.deck.y + def.h / 2 + 1;
    p.lamp.position.set(lampX, lampY);
    p.glow.position.set(lampX, lampY);
    const blink = reduced ? 1 : 0.5 + 0.5 * Math.sin(this.time * 18);
    if (!running) {
      p.lamp.tint = P.lampOff;
      p.glow.alpha = 0;
    } else if (telegraph) {
      p.lamp.tint = P.lampWarn;
      p.glow.tint = P.lampWarn;
      p.glow.alpha = 0.4 + 0.5 * blink;
    } else {
      p.lamp.tint = P.lampReady;
      p.glow.tint = P.lampReady;
      p.glow.alpha = 0.35;
    }

    // A puff of bubbles from under the deck as a ride starts.
    if (platform.moving && !p.wasMoving) this.vfx.bubbles(shape.x + def.w / 2, shape.y + def.h, 4, 0.8, 0, 30, def.w / 3);
    p.wasMoving = platform.moving;
  }

  // ---------------------------------------------------------------------------
  // Glass
  // ---------------------------------------------------------------------------

  private buildGlass(glass: BreakableGlass): GlassParts {
    const s = glass.shape;
    const pane = new NineSliceSprite({ texture: this.tex.glass, leftWidth: GLASS_SLICE, rightWidth: GLASS_SLICE, topHeight: GLASS_SLICE, bottomHeight: GLASS_SLICE, width: s.w, height: s.h, x: s.x, y: s.y });
    this.unlit.addChild(pane);
    const cracks = this.tex.cracks.map((texture) => {
      const c = new Sprite({ texture, x: s.x, y: s.y, width: s.w, height: s.h, tint: P.crack, visible: false });
      this.unlit.addChild(c);
      return c;
    });
    return { glass, pane, cracks, wasBroken: glass.broken, wasHits: glass.hits };
  }

  private updateGlass(g: GlassParts, band: WorldBand): void {
    const s = g.glass.shape;
    const on = inBand(band, s.y - BAND_PAD, s.y + s.h + BAND_PAD);
    const broken = g.glass.broken;
    g.pane.visible = on && !broken;
    const stages = broken ? 0 : Math.ceil(g.glass.crack * g.cracks.length);
    g.cracks.forEach((c, i) => (c.visible = on && i < stages));
    if (on && g.glass.hits > g.wasHits && !broken) this.vfx.sparks(s.x + s.w / 2, s.y + s.h / 2, 3, P.crack);
    if (on && broken && !g.wasBroken) {
      // The pane bursts: shards and a rush of water toward the open side.
      this.vfx.sparks(s.x + s.w / 2, s.y + s.h / 2, 8, P.crack);
      this.vfx.bubbles(s.x + s.w / 2, s.y + s.h / 2, 14, 1.2, g.glass.surgeDir * 160, 0, s.h / 2);
    }
    if (on && broken && g.glass.surgeLeft > 0 && Math.random() < 0.35) {
      const x = g.glass.surgeDir > 0 ? s.x : s.x + s.w;
      this.vfx.bubbles(x, s.y + Math.random() * s.h, 1, 0.9, g.glass.surgeDir * 220, 0, 4);
    }
    g.wasBroken = broken;
    g.wasHits = g.glass.hits;
  }

  // ---------------------------------------------------------------------------
  // Conveyor belts
  // ---------------------------------------------------------------------------

  private buildBelt(shape: RectShape, speed: number): BeltParts {
    const root = new Container();
    root.addChild(new NineSliceSprite({ texture: this.tex.belt, leftWidth: BELT_SLICE, rightWidth: BELT_SLICE, topHeight: BELT_SLICE, bottomHeight: BELT_SLICE - 1, width: shape.w, height: shape.h, x: shape.x, y: shape.y }));
    const chevrons = new Container();
    const dir = Math.sign(speed) || 1;
    for (let x = 0; x < shape.w - 2 * shape.h; x += BELT_STEP) {
      chevrons.addChild(new Sprite({ texture: this.tex.chevron, anchor: 0.5, y: shape.y + shape.h / 2, tint: P.chevron, scale: { x: dir * 0.9, y: 0.9 } }));
    }
    root.addChild(chevrons);
    const rollers = [shape.x + shape.h / 2, shape.x + shape.w - shape.h / 2].map((x) => {
      const r = new Sprite({ texture: this.tex.roller, anchor: 0.5, x, y: shape.y + shape.h / 2 });
      root.addChild(r);
      return r;
    });
    this.unlit.addChild(root);
    return { shape, speed, root, rollers, chevrons, shift: 0 };
  }

  private updateBelt(b: BeltParts, dt: number, band: WorldBand, reduced: boolean): void {
    const { shape } = b;
    const on = inBand(band, shape.y - BAND_PAD, shape.y + shape.h + BAND_PAD);
    b.root.visible = on;
    if (!on) return;
    const move = reduced ? 0 : dt * b.speed;
    b.shift = (((b.shift + move) % BELT_STEP) + BELT_STEP) % BELT_STEP;
    const start = shape.x + shape.h;
    const end = shape.x + shape.w - shape.h;
    const span = end - start;
    b.chevrons.children.forEach((c, i) => {
      const along = (((i * BELT_STEP + b.shift) % span) + span) % span;
      c.x = start + along;
      // Fade in and out at the rollers.
      const edge = Math.min(along, span - along);
      c.alpha = Math.min(1, edge / 10);
    });
    const spin = move / (shape.h / 2);
    for (const r of b.rollers) r.rotation += spin;
  }
}
