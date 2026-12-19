import type { Collider, DirectionalForceZone, RectShape, Vec2 } from '../../physics/types';

/**
 * Breakable aquarium glass (plan 05, U1): armoured glass (`NON_STICKY`) that cracks at the first
 * hard hit and breaks at the second. Breaking opens the wall: the collider goes away and a short
 * surge of water pushes sideways (toward the channel centre by default). Never required: the
 * route bots treat it as intact glass, and every stretch has a sticky route without it.
 */
export interface BreakableGlassDef {
  /** Script id: breaking it raises the signal `glass:<id>`. */
  id?: string;
  shape: RectShape;
  /** Hard hits needed to break it (default 2). */
  hits?: number;
  /** Surge direction along X: +1 pushes right, -1 left (default: toward the channel centre). */
  surgeDir?: 1 | -1;
}

/** A hit counts only above this speed into the glass (px/s): leaning against it is harmless. */
export const GLASS_MIN_HIT_SPEED = 230;
/** Hits closer together than this count once (one bounce can report several contacts). */
export const GLASS_HIT_COOLDOWN_S = 0.3;
/** How long the surge lasts after the glass breaks (s). */
export const GLASS_SURGE_S = 0.9;
/** Surge acceleration (px/s², gravity in water is 420). */
export const GLASS_SURGE_FORCE = 520;
/** The surge fills a box this wide beside the broken glass (px). */
export const GLASS_SURGE_REACH = 150;

export class BreakableGlass {
  public readonly collider: Collider;
  public readonly zone: DirectionalForceZone;
  public readonly shape: RectShape;
  public hits = 0;
  public broken = false;
  /** Seconds of surge left (0 = quiet). */
  public surgeLeft = 0;
  public readonly hitsToBreak: number;
  public readonly surgeDir: 1 | -1;
  private cooldown = 0;

  constructor(id: string, public readonly def: BreakableGlassDef, worldWidth = 450) {
    this.shape = { ...def.shape };
    this.hitsToBreak = def.hits ?? 2;
    this.surgeDir = def.surgeDir ?? (def.shape.x + def.shape.w / 2 < worldWidth / 2 ? 1 : -1);
    this.collider = { id, shape: this.shape, surface: 'NON_STICKY', enabled: true };
    const box = this.surgeBox();
    this.zone = {
      kind: 'directional',
      id: `${id}-surge`,
      force: { x: this.surgeDir * GLASS_SURGE_FORCE, y: 0 },
      contains: (p: Vec2) => this.surgeLeft > 0 && p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h,
    };
  }

  public get id(): string {
    return this.collider.id;
  }

  /** 0 = intact, 1 = just before breaking (the crack grows with every hit). */
  public get crack(): number {
    return this.broken ? 1 : this.hits / this.hitsToBreak;
  }

  private surgeBox(): RectShape {
    const s = this.def.shape;
    const x = this.surgeDir > 0 ? s.x : s.x + s.w - GLASS_SURGE_REACH;
    return { kind: 'rect', x, y: s.y - 20, w: GLASS_SURGE_REACH, h: s.h + 40 };
  }

  /** Reports a contact; returns true when this hit broke the glass. */
  public registerHit(impactSpeed: number): boolean {
    if (this.broken || this.cooldown > 0 || impactSpeed < GLASS_MIN_HIT_SPEED) return false;
    this.cooldown = GLASS_HIT_COOLDOWN_S;
    this.hits++;
    if (this.hits < this.hitsToBreak) return false;
    this.broken = true;
    this.collider.enabled = false;
    this.surgeLeft = GLASS_SURGE_S;
    return true;
  }

  public update(dt: number): void {
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.surgeLeft = Math.max(0, this.surgeLeft - dt);
  }

  public reset(): void {
    this.hits = 0;
    this.broken = false;
    this.surgeLeft = 0;
    this.cooldown = 0;
    this.collider.enabled = true;
  }
}
