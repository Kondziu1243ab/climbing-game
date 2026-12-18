import type { ChaseArt } from '../../../render/contracts/chaseArt';
import { Container, NineSliceSprite, Sprite } from 'pixi.js';
import { HAZARD_PALETTE, SHAFT_PALETTE } from '../../../art/palette';
import { GLOW_BAND_H, shaftTextures, WING_H, WING_SLICE, type ShaftTextures } from '../art/shaftTextures';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { BulkheadChase } from '../../../game/hazards/BulkheadChase';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import type { WorldVfx } from '../../../vfx/WorldVfx';
import { bulkheadDoors } from '../../../render/looks/chaseLook';
import type { WorldBand } from '../../../render/looks/worldBand';

/** Height of the crimson glow above the cut-off line. */
const GLOW_H = 320;
/** How far the sealed zone is drawn below the line (beyond the screen bottom). */
const SEALED_DEPTH = 2000;
/** Wings reach this far past the walls (hidden behind them when open). */
const OVERHANG = 40;
/** At most this many doors on screen at once (pooled sprites). */
const DOOR_POOL = 8;
/** A slam this close to the bottom of the screen shakes the camera. */
const SHAKE_RANGE = 260;

interface DoorParts {
  root: Container;
  left: NineSliceSprite;
  right: NineSliceSprite;
}

/**
 * Art look of the bulkhead chase (plan 03, K6, §3.3): a crimson glow rising from the cut-off line,
 * the sealed shaft below it, and heavy doors whose wings slide in from the walls and slam in the
 * middle as the line reaches them (sparks at the seam, a micro-shake when it happens near the
 * camera). The doors are a reading of `lineY` (`chaseLook`), not separate tweens, so the look can
 * never run ahead of the logic. The screen proximity indicator stays in `ChaseView`.
 */
export class ChaseArtView implements ChaseArt {
  public readonly world = new Container({ label: 'chase-art' });
  /** Everything drawn (the slot owns `world.visible`). */
  private readonly content = new Container();
  private readonly tex: ShaftTextures;
  private readonly sealed: Sprite;
  private readonly glow: Sprite;
  private readonly seam: Sprite;
  private readonly doors: DoorParts[] = [];
  /** Closure of each door (by its Y) in the last frame, to catch the slam. */
  private readonly lastClosure = new Map<number, number>();
  private elapsed = 0;

  constructor(
    private readonly chase: BulkheadChase,
    textures: TextureFactory,
    private readonly vfx: WorldVfx,
    /** A door slammed near the camera (strength 0..1): the scene shakes the camera. */
    private readonly onSlam: (strength: number) => void,
  ) {
    this.tex = shaftTextures(textures);
    const W = C.WORLD_WIDTH;
    this.sealed = new Sprite({ texture: this.tex.block, tint: SHAFT_PALETTE.sealed, x: -OVERHANG, width: W + OVERHANG * 2, height: SEALED_DEPTH });
    this.glow = new Sprite({ texture: this.tex.glowBand, tint: HAZARD_PALETTE.chase, blendMode: 'add', x: -OVERHANG, width: W + OVERHANG * 2 });
    this.glow.scale.y = GLOW_H / GLOW_BAND_H;
    this.seam = new Sprite({ texture: this.tex.block, tint: SHAFT_PALETTE.seam, blendMode: 'add', x: -OVERHANG, width: W + OVERHANG * 2, height: 3 });
    this.world.addChild(this.content);
    this.content.addChild(this.sealed, this.glow);
    const span = W / 2 + OVERHANG;
    for (let i = 0; i < DOOR_POOL; i++) {
      const make = () => new NineSliceSprite({ texture: this.tex.wing, leftWidth: WING_SLICE, rightWidth: WING_SLICE + 2, topHeight: 4, bottomHeight: 4, width: span, height: WING_H });
      const left = make();
      const right = make();
      // The texture has its hazard edge on the right: the right wing is mirrored.
      right.scale.x = -1;
      const root = new Container({ visible: false });
      root.addChild(left, right);
      this.content.addChild(root);
      this.doors.push({ root, left, right });
    }
    this.content.addChild(this.seam);
  }

  public update(dt: number, band: WorldBand, reduced: boolean): void {
    this.elapsed += dt;
    const chase = this.chase;
    const running = chase.state !== 'idle';
    this.content.visible = running;
    if (!running) {
      this.lastClosure.clear();
      return;
    }
    const line = chase.lineY;
    const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(this.elapsed * 6);
    this.sealed.y = line;
    this.glow.y = line - GLOW_H;
    this.glow.alpha = chase.state === 'running' ? 0.35 + 0.25 * pulse : 0.2;
    this.seam.y = line - 1.5;
    this.seam.alpha = 0.5 + 0.5 * pulse;

    const W = C.WORLD_WIDTH;
    const span = W / 2 + OVERHANG;
    const doors = bulkheadDoors(line, band.top, band.bottom);
    const seen = new Set<number>();
    this.doors.forEach((parts, i) => {
      const door = doors[i];
      parts.root.visible = !!door;
      if (!door) return;
      seen.add(door.y);
      const open = (1 - door.closure) * span;
      parts.root.y = door.y;
      parts.left.x = -OVERHANG - open;
      parts.right.x = W + OVERHANG + open;
      const before = this.lastClosure.get(door.y);
      if (before !== undefined && before < 1 && door.closure >= 1 && dt > 0) this.slam(door.y, band);
      this.lastClosure.set(door.y, door.closure);
    });
    for (const y of this.lastClosure.keys()) if (!seen.has(y)) this.lastClosure.delete(y);
  }

  public reset(): void {
    this.lastClosure.clear();
  }

  public destroy(): void {
    // Textures belong to the factory's atlas.
    this.world.destroy({ children: true });
  }

  private slam(y: number, band: WorldBand): void {
    const x = C.WORLD_WIDTH / 2;
    this.vfx.sparks(x, y + WING_H / 2, 12, SHAFT_PALETTE.seam);
    this.vfx.puff(x, y + WING_H, 0, 1, SHAFT_PALETTE.plateLight, 3);
    const fromBottom = band.bottom - y;
    if (fromBottom < SHAKE_RANGE) this.onSlam(1 - Math.max(0, fromBottom) / SHAKE_RANGE);
  }
}
