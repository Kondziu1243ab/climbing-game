import type { GameplayRuntime } from '../../game/GameplayRuntime';
import type { Shape, Vec2 } from '../../physics/types';

/** Rest this long (s) before Oktuś starts to look around, and before the first yawn. */
const LOOK_FROM = 2.5;
const YAWN_FROM = 9;
/** Time between yawns and the length of one (s). */
const YAWN_EVERY = 16;
const YAWN_S = 2.2;
/** How long each glance lasts (s). */
const GLANCE_S = 1.3;
/** Glances in the world's axes; a zero one looks straight ahead. */
const GLANCES: readonly Vec2[] = [{ x: -1, y: 0.1 }, { x: 0, y: 0 }, { x: 1, y: -0.2 }, { x: 0.3, y: -1 }, { x: 0, y: 0 }, { x: -0.8, y: 0.7 }];
/** A danger this close (px) catches the hero's eye. */
export const THREAT_RANGE = 190;

export interface IdleLook {
  /** Where the eyes wander (world axes, unit-ish), or null when they rest ahead. */
  glance: Vec2 | null;
  /** 0..1: how far into a yawn (mouth open, eyes shut, body drawn up). */
  yawn: number;
}

const AWAKE: IdleLook = { glance: null, yawn: 0 };

/** What the hero does after `rest` seconds of being left alone on a hold. */
export function idleLook(rest: number): IdleLook {
  if (rest < LOOK_FROM) return AWAKE;
  if (rest >= YAWN_FROM) {
    const t = (rest - YAWN_FROM) % YAWN_EVERY;
    if (t < YAWN_S) return { glance: null, yawn: Math.sin((t / YAWN_S) * Math.PI) ** 0.7 };
  }
  const glance = GLANCES[Math.floor((rest - LOOK_FROM) / GLANCE_S) % GLANCES.length];
  return { glance: glance.x === 0 && glance.y === 0 ? null : glance, yawn: 0 };
}

export type ThreatSource = Pick<GameplayRuntime, 'player' | 'enemies' | 'pulsing' | 'nets' | 'wires' | 'chase' | 'trench'>;

/** The nearest danger within `THREAT_RANGE`, for the eyes to follow; null when all is quiet. */
export function nearestThreat(r: ThreatSource): Vec2 | null {
  const at = r.player.body.position;
  let best: Vec2 | null = null;
  let near = THREAT_RANGE;
  const consider = (x: number, y: number) => {
    const d = Math.hypot(x - at.x, y - at.y);
    if (d < near) {
      near = d;
      best = { x, y };
    }
  };
  const considerShape = (s: Shape) => {
    if (s.kind === 'circle') consider(s.x, s.y);
    else if (s.kind === 'capsule') consider((s.ax + s.bx) / 2, (s.ay + s.by) / 2);
    else consider(s.x + s.w / 2, s.y + s.h / 2);
  };
  for (const e of r.enemies) consider(e.position.x, e.position.y);
  for (const p of r.pulsing) if (p.phase !== 'off') considerShape(p.collider.shape);
  for (const net of r.nets) if (net.extension > 0.05) considerShape(net.head.shape);
  for (const w of r.wires) consider(w.b.x, w.b.y);
  // The bulkhead closes from below: look back at the nearest point of its edge.
  if (r.chase?.running) consider(at.x, r.chase.lineY);
  if (r.trench) {
    for (const a of r.trench.anglers) consider(a.position.x, a.position.y);
    for (const i of r.trench.isopods) if (i.state !== 'dead' && i.state !== 'curled') consider(i.position.x, i.position.y);
    for (const rock of r.trench.rocks) if (rock.collider.enabled) considerShape(rock.shape);
  }
  return best;
}
