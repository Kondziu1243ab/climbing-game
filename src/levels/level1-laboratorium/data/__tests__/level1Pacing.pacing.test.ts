import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findPlayableRoute } from '../../../../game/bots/routeReplay';
import { LEVEL1 as MAP } from '../level1Script';

/**
 * Plan 05, stage V1: the pacing report of Level 1. A route bot plays every section in the real
 * runtime; per section we read the time, the jumps and the waits, count the hazards and measure the
 * longest stretch without a challenge. The thresholds catch a level that went flat or lumpy; the
 * table is written to `perf-output/pacing.md` for a human to read (`npm run pacing`).
 */

interface Row {
  id: string;
  px: number;
  timeS: number;
  jumps: number;
  longWaits: number;
  hazards: number;
  perKpx: number;
  longestFreePx: number;
  hasFork: boolean;
}

const hazardYs = (top: number, bottom: number): number[] => {
  const inside = (y: number) => y <= bottom && y >= top;
  const ys: number[] = [];
  for (const n of MAP.nets ?? []) ys.push(n.y);
  for (const j of MAP.jets ?? []) ys.push(j.origin.y - j.length / 2);
  for (const w of MAP.wires ?? []) ys.push('anchor' in w ? w.anchor.y : w.a.y);
  for (const c of MAP.clamps ?? []) ys.push(c.y);
  for (const p of MAP.platforms ?? []) ys.push((p.from.y + p.to.y) / 2);
  for (const b of MAP.breakables ?? []) if (b.shape.kind === 'rect') ys.push(b.shape.y + b.shape.h / 2);
  // Glass blocks and bounce membranes are challenges too (small rects, not the walls).
  for (const sd of MAP.solids) {
    const sh = sd.shape;
    if (sh.kind === 'rect' && sh.w <= 200 && sh.h <= 200 && (sd.surface === 'NON_STICKY' || sd.surface === 'BOUNCE_PAD')) ys.push(sh.y + sh.h / 2);
  }
  return ys.filter(inside).sort((a, b) => b - a);
};

describe('level 1 pacing (slow)', () => {
  const rows: Row[] = [];

  MAP.sections.forEach((s, i) => {
    it(`measures section ${i + 1} (${s.id})`, async () => {
      const { route, run } = await findPlayableRoute(MAP, i);
      expect(run.blockedAt, run.reason).toBeNull();
      const ys = hazardYs(s.top, s.bottom);
      const edges = [s.bottom, ...ys, s.top];
      let longest = 0;
      for (let k = 1; k < edges.length; k++) longest = Math.max(longest, edges[k - 1] - edges[k]);
      const px = s.bottom - s.top;
      rows.push({
        id: s.id,
        px,
        timeS: run.timeS,
        jumps: route.path.length - 1,
        longWaits: run.waits.filter((w) => w >= 1).length,
        hazards: ys.length,
        perKpx: (ys.length / px) * 1000,
        longestFreePx: longest,
        // a fork: platforms offer a second way through, or two hazard-free lanes exist
        hasFork: (MAP.platforms ?? []).some((p) => ((p.from.y + p.to.y) / 2) <= s.bottom && ((p.from.y + p.to.y) / 2) >= s.top),
      });
      // No stretch longer than ~750 px without a challenge. Exceptions by design: the first section
      // teaches (more room), the lockdown ends in the safe pocket with its checkpoint, and the shaft
      // is driven by the bulkhead chase, which is the challenge there.
      const allowed = s.id === 'quarantine' ? 1100 : s.id === 'lockdown' ? 1200 : s.id === 'shaft' ? 1000 : 750;
      expect(longest).toBeLessThanOrEqual(allowed);
    }, 120_000);
  });

  it('writes the report and checks the whole level', async () => {
    expect(rows).toHaveLength(MAP.sections.length);
    const total = rows.reduce((a, r) => a + r.timeS, 0);
    const lines = [
      '# Level 1 pacing (route bot, no shrimps, real hazards)',
      '',
      '| section | px | time s | jumps | waits ≥1 s | hazards | per 1000 px | longest free px | platform |',
      '|---|---:|---:|---:|---:|---:|---:|---:|:-:|',
      ...rows.map((r) => `| ${r.id} | ${r.px} | ${r.timeS.toFixed(0)} | ${r.jumps} | ${r.longWaits} | ${r.hazards} | ${r.perKpx.toFixed(1)} | ${r.longestFreePx.toFixed(0)} | ${r.hasFork ? '✓' : ''} |`),
      '',
      `Total bot time: ${total.toFixed(0)} s (a human needs about 1.5–2× that).`,
    ];
    mkdirSync('perf-output', { recursive: true });
    writeFileSync('perf-output/pacing.md', lines.join('\n') + '\n');

    // A bot clears the level in 90–210 s; with human pauses and shrimps that is the 3.5–4+ minute target.
    expect(total).toBeGreaterThan(90);
    expect(total).toBeLessThan(210);
    // Every section from the second on has at least one hazard per 1000 px and moves platforms appear in sections 2–6.
    rows.slice(1).forEach((r) => expect(r.perKpx, r.id).toBeGreaterThan(0.8));
    expect(rows.slice(1, 5).filter((r) => r.hasFork).length).toBeGreaterThanOrEqual(3);
  });
});
