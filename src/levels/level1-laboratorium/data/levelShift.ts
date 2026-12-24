import type { DoorDef, LevelDef, SolidDef, ZoneDef } from '../../../game/level/LevelDef';
import type { LiveWireDef } from '../../../game/hazards/LiveWire';
import type { PatrolPath } from '../../../game/enemies/PatrolEnemy';
import type { Shape, Vec2 } from '../../../physics/types';

/**
 * Lengthening a level without renumbering it ("gaps"): the map is authored in its original
 * ("raw") coordinates, and a gap says "insert `add` px of height at raw Y `at`". Everything above
 * the gap moves up by `add` (Y grows downward, the climb goes toward negative Y); anything that
 * spans the gap (walls, the net housings' column, force zones) stretches. New content for the
 * inserted stretch is authored afterwards in final coordinates.
 */
export interface Gap {
  /** Raw Y of the insertion point; everything with a smaller raw Y (higher up) shifts. */
  at: number;
  /** Extra height in px (> 0). */
  add: number;
}

export type ShiftFn = (y: number) => number;

/** Builds the raw-Y → final-Y mapping for a list of gaps (any order). */
export function makeShift(gaps: readonly Gap[]): ShiftFn {
  const list = [...gaps];
  return (y: number) => {
    let moved = 0;
    for (const gap of list) if (y < gap.at) moved += gap.add;
    return y - moved;
  };
}

const sy = (p: Vec2, fn: ShiftFn): Vec2 => ({ x: p.x, y: fn(p.y) });

function shiftShape(shape: Shape, fn: ShiftFn): Shape {
  switch (shape.kind) {
    case 'rect': {
      const top = fn(shape.y);
      const bottom = fn(shape.y + shape.h);
      return { ...shape, y: top, h: bottom - top };
    }
    case 'circle':
      return { ...shape, y: fn(shape.y) };
    case 'capsule':
      return { ...shape, ay: fn(shape.ay), by: fn(shape.by) };
  }
}

const shiftSolid = (s: SolidDef, fn: ShiftFn): SolidDef => ({ ...s, shape: shiftShape(s.shape, fn) });

function shiftZone(z: ZoneDef, fn: ShiftFn): ZoneDef {
  if (z.kind === 'directional') return { ...z, rect: shiftShape(z.rect, fn) as typeof z.rect };
  return { ...z, center: sy(z.center, fn) };
}

function shiftWire(w: LiveWireDef, fn: ShiftFn): LiveWireDef {
  if (w.kind === 'gate') return { ...w, a: sy(w.a, fn), b: sy(w.b, fn) };
  return { ...w, anchor: sy(w.anchor, fn) };
}

function shiftPath(p: PatrolPath, fn: ShiftFn): PatrolPath {
  if (p.kind === 'line') return { ...p, from: sy(p.from, fn), to: sy(p.to, fn) };
  return { ...p, center: sy(p.center, fn) };
}

/**
 * Applies a Y mapping to every positioned thing of a level (not its script: the script is written
 * with already-shifted constants, see `level1Script.ts`). Sizes of things that do not span a gap
 * stay as they are; time and distance parameters (jet length, wire length) never change.
 */
export function shiftLevel(def: LevelDef, fn: ShiftFn): LevelDef {
  // Shapes are shifted once each: the finish must stay the very same object as the door or solid
  // it belongs to (the level validation and the runtime compare them by reference).
  const doors = def.doors?.map((d): DoorDef => ({ ...d, shape: shiftShape(d.shape, fn) as DoorDef['shape'] }));
  const solids = def.solids.map((s) => shiftSolid(s, fn));
  let finish = def.finish ? (shiftShape(def.finish, fn) as typeof def.finish) : undefined;
  if (def.finish) {
    const doorIndex = def.doors?.findIndex((d) => d.shape === def.finish) ?? -1;
    const solidIndex = def.solids.findIndex((s) => s.shape === def.finish);
    if (doorIndex >= 0 && doors) finish = doors[doorIndex].shape;
    else if (solidIndex >= 0) finish = solids[solidIndex].shape as typeof def.finish;
  }
  return {
    ...def,
    floorY: fn(def.floorY),
    topY: fn(def.topY),
    finish,
    sections: def.sections.map((s) => ({ ...s, bottom: fn(s.bottom), top: fn(s.top), spawn: sy(s.spawn, fn) })),
    checkpoints: def.checkpoints.map((c) => ({ ...c, spawn: sy(c.spawn, fn), activateY: fn(c.activateY) })),
    depth: def.depth.map((d) => ({ ...d, y: fn(d.y) })),
    solids,
    doors,
    zones: def.zones.map((z) => shiftZone(z, fn)),
    enemies: def.enemies.map((e) => ({ ...e, path: shiftPath(e.path, fn) })),
    pulsing: def.pulsing.map((p) => ({ ...p, shape: shiftShape(p.shape, fn) })),
    shrimps: def.shrimps.map((p) => sy(p, fn)),
    jets: def.jets?.map((j) => ({ ...j, origin: sy(j.origin, fn) })),
    nets: def.nets?.map((n) => ({ ...n, y: fn(n.y) })),
    sensors: def.sensors?.map((s) => ({ ...s, pos: sy(s.pos, fn) })),
    wires: def.wires?.map((w) => shiftWire(w, fn)),
    clamps: def.clamps?.map((c) => ({ ...c, y: fn(c.y) })),
    breakables: def.breakables?.map((b) => ({ ...b, shape: shiftShape(b.shape, fn) as typeof b.shape })),
    platforms: def.platforms?.map((m) => ({ ...m, from: sy(m.from, fn), to: sy(m.to, fn) })),
    chase: def.chase ? { ...def.chase, triggerY: fn(def.chase.triggerY), stopY: fn(def.chase.stopY), ...(def.chase.waitY !== undefined ? { waitY: fn(def.chase.waitY) } : {}) } : undefined,
    noDownwardKnockback: def.noDownwardKnockback?.map((z) => ({ top: fn(z.top), bottom: fn(z.bottom) })),
  };
}
