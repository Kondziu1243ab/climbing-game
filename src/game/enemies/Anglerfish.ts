import { TRENCH_CONSTANTS as T } from '../hazards/trenchConstants';
import { MIN_TELEGRAPH_S } from '../hazards/CycleTimeline';
import type { CircleShape, Collider, Vec2 } from '../../physics/types';

export interface AnglerDef {
  /** Home position (the ambush spot). */
  x: number;
  y: number;
  /** Which way it faces (1 = right, -1 = left); default: toward the channel centre. */
  facing?: 1 | -1;
  /** Dash length (px). */
  dash?: number;
}

export type AnglerState = 'idle' | 'telegraph' | 'dash' | 'recover' | 'return' | 'stunned';

/**
 * Deep-sea anglerfish (`opis-przeciwnikow.md` §3): hangs still with a golden lure, and once the
 * hero comes within its detection range it opens its jaws (telegraph, 0.7 s), then darts along
 * the direction locked at the end of the telegraph (never tracking mid-dash). Ink within the stun
 * radius cuts a telegraph or an ambush short and stuns it. Pure logic.
 */
export class Anglerfish {
  public readonly collider: Collider;
  public readonly shape: CircleShape;
  public state: AnglerState = 'idle';
  /** 0..1 through the current state. */
  public progress = 0;
  /** Locked dash direction (unit); the telegraph arrow shows it. */
  public readonly dir: Vec2 = { x: 1, y: 0 };
  public readonly facing: 1 | -1;
  private timer = 0;
  private from: Vec2 = { x: 0, y: 0 };
  private to: Vec2 = { x: 0, y: 0 };
  private clock = 0;
  private cooldown = 0;
  private readonly k: number;
  private readonly dashLen: number;
  private readonly telegraphS: number;

  /** @param speedMultiplier difficulty hazard speed; shortens recover/return/dash, never below the minimum telegraph. */
  constructor(id: string, public readonly def: AnglerDef, speedMultiplier = 1) {
    this.facing = def.facing ?? (def.x < 225 ? 1 : -1);
    this.dashLen = def.dash ?? T.ANGLER_DASH_LEN;
    this.k = speedMultiplier > 0 ? 1 / speedMultiplier : 1;
    this.telegraphS = Math.max(Math.min(MIN_TELEGRAPH_S, T.ANGLER_TELEGRAPH_S), T.ANGLER_TELEGRAPH_S * this.k);
    this.shape = { kind: 'circle', x: def.x, y: def.y, r: T.ANGLER_HURT_R };
    this.collider = { id, shape: this.shape, surface: 'HAZARD', enabled: true, tag: 'bite' };
    this.reset();
  }

  public get position(): Vec2 {
    return { x: this.shape.x, y: this.shape.y };
  }

  /** Whether the golden lure glows (it goes out while stunned and while it attacks). */
  public get lureOn(): boolean {
    return this.state === 'idle' || this.state === 'return' || this.state === 'recover';
  }

  public reset(): void {
    this.state = 'idle';
    this.progress = 0;
    this.timer = 0;
    this.cooldown = 0;
    this.clock = 0;
    this.shape.x = this.def.x;
    this.shape.y = this.def.y;
    this.collider.enabled = true;
  }

  /** Whether `p` is inside the detection range (wider straight ahead of the mouth). */
  public detects(p: Vec2): boolean {
    const dx = p.x - this.def.x;
    const dy = p.y - this.def.y;
    const d = Math.hypot(dx, dy);
    if (d <= T.ANGLER_DETECT_R) return true;
    return d <= T.ANGLER_DETECT_FRONT_R && dx * this.facing > 0 && Math.abs(dy) < 70;
  }

  /** Ink shot nearby: interrupts everything but a dash already under way. */
  public stun(seconds: number = T.INK_STUN_S): boolean {
    if (this.state === 'dash') return false;
    this.state = 'stunned';
    this.timer = seconds;
    this.progress = 0;
    this.collider.enabled = false;
    this.shape.x = this.def.x;
    this.shape.y = this.def.y;
    return true;
  }

  public update(dt: number, player: Vec2): void {
    this.clock += dt;
    this.cooldown = Math.max(0, this.cooldown - dt);
    switch (this.state) {
      case 'idle': {
        // Gentle fin sway (the body drifts ±6 px).
        this.shape.x = this.def.x;
        this.shape.y = this.def.y + Math.sin(this.clock * 1.6) * 6;
        this.collider.enabled = true;
        if (this.cooldown <= 0 && this.detects(player)) this.enter('telegraph', this.telegraphS);
        break;
      }
      case 'telegraph': {
        this.advance(dt);
        if (this.timer <= 0) {
          // Lock the direction at the end of the warning; no tracking afterwards.
          const dx = player.x - this.shape.x;
          const dy = player.y - this.shape.y;
          const len = Math.hypot(dx, dy) || 1;
          this.dir.x = dx / len;
          this.dir.y = dy / len;
          this.from = { x: this.shape.x, y: this.shape.y };
          this.to = { x: this.shape.x + this.dir.x * this.dashLen, y: this.shape.y + this.dir.y * this.dashLen };
          this.enter('dash', T.ANGLER_DASH_S * this.k);
        } else {
          // Anticipation: the body draws back a little against the dash direction (set once known).
        }
        break;
      }
      case 'dash': {
        this.advance(dt);
        const e = this.progress;
        this.shape.x = this.from.x + (this.to.x - this.from.x) * e;
        this.shape.y = this.from.y + (this.to.y - this.from.y) * e;
        if (this.timer <= 0) this.enter('recover', T.ANGLER_RECOVER_S * this.k);
        break;
      }
      case 'recover': {
        this.collider.enabled = false;
        this.advance(dt);
        if (this.timer <= 0) {
          this.from = { x: this.shape.x, y: this.shape.y };
          this.enter('return', T.ANGLER_RETURN_S * this.k);
        }
        break;
      }
      case 'return': {
        this.advance(dt);
        this.shape.x = this.from.x + (this.def.x - this.from.x) * this.progress;
        this.shape.y = this.from.y + (this.def.y - this.from.y) * this.progress;
        if (this.timer <= 0) {
          this.state = 'idle';
          this.cooldown = 0.4;
          this.collider.enabled = true;
        }
        break;
      }
      case 'stunned': {
        this.timer -= dt;
        this.collider.enabled = false;
        if (this.timer <= 0) {
          this.state = 'idle';
          this.cooldown = 0.8;
          this.collider.enabled = true;
        }
        break;
      }
    }
  }

  private duration = 1;

  private enter(state: AnglerState, seconds: number): void {
    this.state = state;
    this.timer = seconds;
    this.duration = Math.max(1e-6, seconds);
    this.progress = 0;
    // The open mouth and the dash hurt; the recover phase is harmless.
    this.collider.enabled = state === 'telegraph' || state === 'dash';
  }

  private advance(dt: number): void {
    this.timer -= dt;
    this.progress = Math.min(1, 1 - Math.max(0, this.timer) / this.duration);
  }
}
