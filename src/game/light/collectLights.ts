import type { GameplayRuntime } from '../GameplayRuntime';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import { TRENCH_CONSTANTS as T } from '../hazards/trenchConstants';
import { auraRadius, blinkLevel, type LightSource } from './LightField';

/** The darkness view draws at most this many lights (the nearest ones win). */
export const MAX_LIGHTS = 28;

/**
 * Every light of the Ocean Trench right now, as the darkness view draws it: the hero's own aura,
 * ink flashes, jellyfish, lamps, vents, shrimps, sponges, anglers' lures, the wreck's valves, hooks
 * and isopods, and the moray's glow.
 * Lights outside the screen's vertical band (`top`..`bottom`, world Y) are skipped.
 */
export function collectLights(runtime: GameplayRuntime, top: number, bottom: number, out: LightSource[]): LightSource[] {
  out.length = 0;
  const trench = runtime.trench;
  if (!trench) return out;
  const player = runtime.player;
  const pos = player.body.position;
  const visible = (y: number, r: number) => y + r >= top && y - r <= bottom;

  // The hero's own light "breathes" a little while attached (±6 px, 2.2 s).
  const breath = player.state === 'ATTACHED' ? Math.sin(trench.time * ((Math.PI * 2) / 2.2)) * 6 : 0;
  out.push({ x: pos.x, y: pos.y, r: auraRadius(player.ink / C.INK_MAX) * trench.auraScale + breath, a: 1 });
  trench.flashLights(out);
  for (const j of trench.jellyfish) if (visible(j.shape.y, T.JELLY_LIGHT_R)) out.push({ x: j.shape.x, y: j.shape.y, r: T.JELLY_LIGHT_R, a: 0.85 });
  (runtime.level.lights ?? []).forEach((l, i) => {
    if (!visible(l.y, l.r)) return;
    out.push({ x: l.x, y: l.y, r: l.r, a: (l.strength ?? 1) * (l.blink ? blinkLevel(trench.time, i) : 1) });
  });
  for (const jet of runtime.jets) {
    const z = jet.zone;
    const y = z.origin.y + z.axis.y * z.length * 0.35;
    if (!visible(y, 120)) continue;
    const phase = jet.timeline?.phase;
    const on = !jet.timeline || phase === 'active';
    out.push({ x: z.origin.x + z.axis.x * z.length * 0.35, y, r: on ? 120 : phase === 'telegraph' ? 70 : 45, a: on ? 0.85 : 0.5 });
  }
  for (const s of runtime.shrimps) if (!s.collected && visible(s.position.y, 40)) out.push({ x: s.position.x, y: s.position.y, r: 40, a: 0.7 });
  for (const pad of runtime.padColliders) {
    const sh = pad.shape;
    if (sh.kind !== 'rect' || !visible(sh.y, 60)) continue;
    out.push({ x: sh.x + sh.w / 2, y: sh.y + sh.h / 2, r: 55, a: 0.6 });
  }
  for (const a of trench.anglers) {
    if (a.lureOn && visible(a.shape.y, T.ANGLER_LURE_R)) out.push({ x: a.shape.x + a.facing * 24, y: a.shape.y - 14, r: T.ANGLER_LURE_R, a: 0.9 });
  }
  // The wreck: valve wheels carry a small work lamp, hooks catch a dim glint, isopods glow faintly.
  for (const v of runtime.valves) if (visible(v.shape.y, 70)) out.push({ x: v.shape.x, y: v.shape.y, r: 70, a: v.opened ? 0.4 : 0.75 });
  for (const h of runtime.hooks) if (visible(h.shape.y, 50)) out.push({ x: h.shape.x, y: h.shape.y, r: 50, a: 0.5 });
  for (const iso of trench.isopods) if (visible(iso.shape.y, 45)) out.push({ x: iso.shape.x, y: iso.shape.y, r: 45, a: 0.45 });
  const chase = runtime.chase;
  if (chase && chase.state === 'running' && chase.def.look === 'moray') {
    const y = chase.killY + 60;
    if (visible(y, 220)) out.push({ x: C.WORLD_WIDTH / 2, y, r: 220, a: 0.65 });
  }

  if (out.length > MAX_LIGHTS) {
    // Keep the aura and the flashes (the first entries); drop the farthest of the rest.
    const head = out.slice(0, 1 + trench.flashes.length);
    const rest = out.slice(head.length).sort((p, q) => Math.abs(p.y - pos.y) - Math.abs(q.y - pos.y));
    out.length = 0;
    out.push(...head, ...rest.slice(0, MAX_LIGHTS - head.length));
  }
  return out;
}
