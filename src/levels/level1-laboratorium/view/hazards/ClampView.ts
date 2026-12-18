import { Container, NineSliceSprite, Sprite } from 'pixi.js';
import { hazardTextures } from '../../../../art/hazardTextures';
import { HAZARD_PALETTE, SHAFT_PALETTE } from '../../../../art/palette';
import { BOLT_SLICE, FACE_REPEAT, RAIL_SLICE, shaftTextures, type ShaftTextures } from '../../../../art/shaftTextures';
import type { TextureFactory } from '../../../../art/TextureFactory';
import { LAB_CONSTANTS as L } from '../../../../entities/hazards/labConstants';
import type { SideClamp } from '../../../../entities/hazards/SideClamp';
import type { HazardArt, HazardKind } from '../../../../ui/gameplay/hazardArt';
import { clampLook } from '../../../../ui/gameplay/hazardVisuals';
import { inBand, type WorldBand } from '../../../../ui/gameplay/worldBand';
import type { WorldVfx } from '../../../../vfx/WorldVfx';

const BAND_PAD = 30;
const RAIL_W = 12;
/** Spacing of the dashes of the closing-path outline. */
const DASH_STEP = 10;

interface BoltParts {
  root: Container;
  body: NineSliceSprite;
  face: Container;
}

interface ClampParts {
  clamp: SideClamp;
  root: Container;
  bolts: [BoltParts, BoltParts];
  lamps: Sprite[];
  lampGlows: Sprite[];
  outline: Container;
  /** Closure in the last frame (sparks fire as the bolts meet the end of their travel). */
  last: number;
}

/**
 * Lock clamps of the shaft in their art look (plan 03, K6, §3.3): bolts in wall rails, hidden
 * at rest; in the telegraph the rail lamps pulse red and a dashed line marks where the faces
 * will stop; then the bolts slide out (machined steel, yellow-black face) and spark as they hit
 * the end of their travel. Geometry comes from `SideClamp`, lamps and outline from `clampLook`.
 */
export class ClampView implements HazardArt {
  public readonly kinds: readonly HazardKind[] = ['clamps'];
  public readonly unlit = new Container({ label: 'clamps' });
  public readonly lit = new Container({ label: 'clamps-lit' });
  private readonly tex: ShaftTextures;
  private readonly glowTex;
  private readonly diodeTex;
  private readonly parts: ClampParts[] = [];
  private time = 0;

  constructor(
    clamps: readonly SideClamp[],
    textures: TextureFactory,
    private readonly vfx: WorldVfx,
  ) {
    this.tex = shaftTextures(textures);
    const hz = hazardTextures(textures);
    this.glowTex = hz.glow;
    this.diodeTex = hz.diode;
    for (const clamp of clamps) this.parts.push(this.build(clamp));
  }

  public update(dt: number, band: WorldBand, reduced: boolean): void {
    this.time += dt;
    for (const p of this.parts) {
      const { y, height } = p.clamp.def;
      const on = inBand(band, y - BAND_PAD, y + height + BAND_PAD);
      p.root.visible = on;
      for (const s of p.lamps) s.visible = on;
      for (const s of p.lampGlows) s.visible = on;
      if (!on) {
        p.last = p.clamp.closure;
        continue;
      }
      const tl = p.clamp.timeline;
      const look = clampLook(tl.phase, tl.progress, reduced ? 0 : this.time);
      const out = p.clamp.boltOut;
      const [left, right] = p.bolts;
      left.root.visible = right.root.visible = out > 1;
      left.body.width = right.body.width = Math.max(BOLT_SLICE * 2 + 1, out);
      left.root.x = p.clamp.leftX + out;
      right.root.x = p.clamp.rightX - out;
      p.outline.alpha = look.outline;
      p.outline.visible = look.outline > 0.01;
      for (const s of p.lamps) {
        s.tint = look.rail > 0.05 ? HAZARD_PALETTE.ledDanger : HAZARD_PALETTE.offline;
        s.alpha = 0.4 + 0.6 * look.rail;
      }
      for (const s of p.lampGlows) s.alpha = 0.7 * look.rail;
      if (dt > 0 && p.last < 0.98 && p.clamp.closure >= 0.98) this.spark(p);
      p.last = p.clamp.closure;
    }
  }

  public reset(): void {
    for (const p of this.parts) p.last = p.clamp.closure;
  }

  public destroy(): void {
    // Textures belong to the factory's atlases.
    this.unlit.destroy({ children: true });
    this.lit.destroy({ children: true });
  }

  private spark(p: ClampParts): void {
    const { y, height } = p.clamp.def;
    const out = p.clamp.boltOut;
    for (const x of [p.clamp.leftX + out, p.clamp.rightX - out]) {
      this.vfx.sparks(x, y + height / 2, 5, HAZARD_PALETTE.stripeA);
    }
  }

  /** One bolt: the body grows out of the wall (9-slice), the striped face is its leading edge. */
  private bolt(height: number, mirrored: boolean): BoltParts {
    const root = new Container();
    const body = new NineSliceSprite({ texture: this.tex.bolt, leftWidth: BOLT_SLICE, rightWidth: BOLT_SLICE, topHeight: BOLT_SLICE, bottomHeight: BOLT_SLICE, height });
    // Built facing right with its face at x = 0: the body extends to the left (into the wall).
    body.x = 0;
    body.scale.x = -1;
    const face = new Container({ x: -L.CLAMP_FACE_W });
    for (let yy = 0; yy < height; yy += FACE_REPEAT) {
      const stripe = new Sprite({ texture: this.tex.face, y: yy });
      if (yy + FACE_REPEAT > height) stripe.height = height - yy;
      face.addChild(stripe);
    }
    root.addChild(body, face);
    if (mirrored) root.scale.x = -1;
    return { root, body, face };
  }

  private build(clamp: SideClamp): ClampParts {
    const { y, height } = clamp.def;
    const root = new Container();
    // Wall rails (above and below the bolt slot) with lamp housings.
    for (const [x, flip] of [
      [clamp.leftX, false],
      [clamp.rightX, true],
    ] as const) {
      const rail = new NineSliceSprite({ texture: this.tex.rail, leftWidth: 2, rightWidth: 4, topHeight: RAIL_SLICE, bottomHeight: RAIL_SLICE, width: RAIL_W, height: height + 20 });
      rail.y = y - 10;
      rail.x = flip ? x : x;
      rail.scale.x = flip ? -1 : 1;
      root.addChild(rail);
    }
    const leftBolt = this.bolt(height, false);
    const rightBolt = this.bolt(height, true);
    leftBolt.root.y = rightBolt.root.y = y;
    root.addChild(leftBolt.root, rightBolt.root);

    // Dashed outline at the closed face positions (telegraph).
    const outline = new Container({ visible: false });
    for (const x of [clamp.leftX + clamp.boltLength, clamp.rightX - clamp.boltLength]) {
      for (let yy = y - 4; yy < y + height + 4; yy += DASH_STEP) outline.addChild(new Sprite({ texture: this.tex.dash, x: x - 1.5, y: yy, tint: HAZARD_PALETTE.ledDanger }));
    }
    root.addChild(outline);
    this.unlit.addChild(root);

    // Lamps above each rail: lit above the blackout so the warning reads in the dark too.
    const lamps: Sprite[] = [];
    const lampGlows: Sprite[] = [];
    for (const x of [clamp.leftX + 6, clamp.rightX - 6]) {
      const glow = new Sprite({ texture: this.glowTex, anchor: 0.5, x, y: y - 14, blendMode: 'add', tint: HAZARD_PALETTE.ledDanger, scale: 0.6, alpha: 0 });
      const lamp = new Sprite({ texture: this.diodeTex, anchor: 0.5, x, y: y - 14, tint: SHAFT_PALETTE.plateDark });
      lampGlows.push(glow);
      lamps.push(lamp);
      this.lit.addChild(glow, lamp);
    }
    return { clamp, root, bolts: [leftBolt, rightBolt], lamps, lampGlows, outline, last: clamp.closure };
  }
}
