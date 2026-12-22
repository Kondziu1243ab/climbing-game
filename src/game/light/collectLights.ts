import type { GameplayRuntime } from '../GameplayRuntime';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import { TRENCH_CONSTANTS as T } from '../hazards/trenchConstants';
import { auraRadius, blinkLevel, type LightSource } from './LightField';

/** The darkness view draws at most this many lights (the nearest ones win). */
const MAX_LIGHTS = 34;

/**
 * Every light of the Ocean Trench right now, as the darkness view draws it: the hero's own aura,
 * ink flashes, jellyfish, lamps, vents, shrimps, sponges, anglers' lures, the wreck's valves and hooks, and the moray's glow.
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
  out.push({ x: pos.x, y: pos.y, r: auraRadius(player.ink / C.INK_MAX) * trench.auraScale * (runtime.reef?.auraScale ?? 1) + breath, a: 1 });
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
  for (const s of runtime.shrimps) if (!s.collected && visible(s.position.y, 25)) out.push({ x: s.position.x, y: s.position.y, r: 25, a: 0.6 });
  for (const pad of runtime.padColliders) {
    const sh = pad.shape;
    if (sh.kind !== 'rect' || !visible(sh.y, 60)) continue;
    out.push({ x: sh.x + sh.w / 2, y: sh.y + sh.h / 2, r: 55, a: 0.6 });
  }
  for (const a of trench.anglers) {
    if (a.lureOn && visible(a.shape.y, T.ANGLER_LURE_R)) out.push({ x: a.shape.x + a.facing * 24, y: a.shape.y - 14, r: T.ANGLER_LURE_R, a: 0.9 });
  }
  // The wreck (plan 09 §1): a valve wheel carries a small red work lamp (a goal), hooks only catch
  // a glint; isopods give no light at all — they show only in the aura and in flashes.
  for (const v of runtime.valves) if (!v.opened && visible(v.shape.y, 40)) out.push({ x: v.shape.x, y: v.shape.y, r: 40, a: 0.7 });
  for (const h of runtime.hooks) if (visible(h.shape.y, 20)) out.push({ x: h.shape.x, y: h.shape.y, r: 20, a: 0.4 });
  // The Abyss: lanternfish schools, giant jellyfish (their bells glow), the living ladder.
  for (const s of trench.schools) if (s.darkFor <= 0 && visible(s.y, s.r)) out.push({ x: s.x, y: s.y, r: s.r, a: 0.8 });
  for (const j of runtime.giantJellies) {
    const top = j.top;
    const side = j.def.side ? 1 : 0;
    if (visible(top.y, 110)) out.push({ x: top.x + 10 * side, y: top.y + 10 * (1 - side), r: 110, a: 0.75 });
  }
  for (const s of runtime.siphonophores) {
    s.nodes.forEach((n, i) => {
      const c = n.shape;
      if (c.kind !== 'circle' || !visible(c.y, 60)) return;
      // The light wave running up from the touched node.
      const wave = s.waveAge >= 0 ? Math.max(0, 1 - Math.abs(s.waveAge * 6 - (i - s.waveFrom))) : 0;
      out.push({ x: c.x, y: c.y, r: 34 + 50 * wave, a: 0.45 + 0.5 * wave });
    });
  }
  // Lure-fish shoals (plan 10): each fish's forehead lure is a tiny light (out after a flash).
  for (const shoal of runtime.shoals) {
    for (const f of shoal.fish) {
      if (f.darkFor > 0 || !visible(f.shape.y, 30)) continue;
      out.push({ x: f.shape.x + f.heading.x * 10, y: f.shape.y + f.heading.y * 10 - 4, r: 30, a: 0.85 });
    }
  }
  const chase = runtime.chase;
  if (chase && chase.state === 'running' && chase.def.look === 'moray') {
    const y = chase.killY + 60;
    if (visible(y, 220)) out.push({ x: C.WORLD_WIDTH / 2, y, r: 220, a: 0.65 });
  }

  // Level 3: sunlight falling through the broken cracks fills its whole shaft.
  for (const sun of runtime.reef?.roof?.suns() ?? []) {
    const r = sun.w * 0.9;
    for (let y = sun.y + sun.w / 2; y < sun.y + sun.h; y += sun.w * 0.7) if (visible(y, r)) out.push({ x: sun.x + sun.w / 2, y, r, a: 1 });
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
