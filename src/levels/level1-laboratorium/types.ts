import type { SurfaceType, Vec2 } from '../../physics/types';

export interface SurfaceRectDef {
  id: string;
  /** Left X in world coordinates (0..450) */
  x: number;
  /** Altitude of the bottom edge (altitudePx = -y) */
  altBottom: number;
  w: number;
  h: number;
  type: Extract<SurfaceType, 'SAFE_STICKY' | 'NON_STICKY'>;
  label?: string;
}

export interface BubbleJetDef {
  id: string;
  /** Center X of the jet nozzle */
  x: number;
  /** Altitude of the nozzle origin */
  alt: number;
  width: number;
  length: number;
  /** Angle in degrees from straight up (-90 deg in screen space). 0 = straight up, +35 = tilted right */
  angleDeg: number;
  mode: 'continuous' | 'pulsing';
  phaseOffsetS?: number;
}

export interface BounceMembraneDef {
  id: string;
  cx: number;
  alt: number;
  w: number;
  h: number;
  /** Angle in degrees (0 = horizontal facing up, +45 / -45 = angled pinball pad) */
  angleDeg: number;
}

export interface CaptureNetDef {
  id: string;
  /** Wall side where the housing is mounted */
  side: 'left' | 'right';
  /** X coordinate of the wall edge where the housing sits */
  wallX: number;
  alt: number;
  reach: number;
  idleDurationS?: number;
  phaseOffsetS?: number;
}

export interface HighVoltageCableDef {
  id: string;
  variant: 'hanging' | 'spanned' | 'pendulum';
  /** Anchor start point in world coords (x, alt) */
  x1: number;
  alt1: number;
  /** End point in world coords (x, alt) for hanging/spanned, or length for pendulum */
  x2: number;
  alt2: number;
  safeDurationS?: number;
  phaseOffsetS?: number;
}

export interface SluiceClampDef {
  id: string;
  alt: number;
  leftWallX: number;
  rightWallX: number;
  phaseOffsetS?: number;
}

export interface ShrimpDef {
  id: string;
  x: number;
  alt: number;
  section: 1 | 2 | 3 | 4 | 5;
}

export interface FeedPipeDef {
  id: string;
  x: number;
  alt: number;
  side: 'left' | 'right';
}

export interface Level1Data {
  surfaces: SurfaceRectDef[];
  jets: BubbleJetDef[];
  membranes: BounceMembraneDef[];
  nets: CaptureNetDef[];
  cables: HighVoltageCableDef[];
  clamps: SluiceClampDef[];
  shrimps: ShrimpDef[];
  feedPipes: FeedPipeDef[];
}

export function altToY(alt: number): number {
  return -alt;
}

export function yToAlt(y: number): number {
  return -y;
}

export type GameStateMode =
  | 'PROLOGUE'
  | 'PLAYING'
  | 'PAUSED'
  | 'GAME_OVER'
  | 'EXIT_TRANSITION';

export type GameOverReason = 'hp_zero' | 'bulkhead_caught';

export interface SuckerMark {
  gfx: import('pixi.js').Graphics;
  x: number;
  y: number;
}

export type LevelCollisionSurface = {
  id: string;
  type: SurfaceType;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Optional bounce pad impulse */
  bounceImpulse?: number;
  /** Optional callback/tag */
  tag?: string;
};

export type HazardContactResult = {
  hit: boolean;
  normal: Vec2;
  damageKind: 'electric' | 'generic';
};
