import { describe, expect, it } from 'vitest';
import { TimeController } from '../../engine/TimeController';
import { GameplayRuntime } from '../../game/GameplayRuntime';
import type { LevelDef, SecretDef } from '../../game/level/LevelDef';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import { LEVEL1 } from '../level1-laboratorium/data/level1Script';
import { LEVEL2 } from '../level2-row-oceaniczny/data/level2Script';
import { LEVEL3 } from '../level3-rafa/data/level3Script';
import type { LevelId } from '../types';

const LEVELS: Record<LevelId, LevelDef> = { 'level1-laboratorium': LEVEL1, 'level2-row-oceaniczny': LEVEL2, 'level3-rafa': LEVEL3 };
const R = C.PLAYER_PHYSICS_R;

function runtime(level: LevelDef): GameplayRuntime {
  const r = new GameplayRuntime(level, { time: new TimeController(), getPull: () => null, getMaxDrag: () => 200, maxHp: 3, inkRestoreMultiplier: 1, hazardSpeedMultiplier: 1, difficultyRank: 1 });
  r.respawn();
  return r;
}

/** A shot from a nearby ledge that takes the secret and ends on a hold again; null when none does. */
function shotFor(level: LevelDef, secret: SecretDef): string | null {
  // Places to shoot from: tops of ledges and faces of walls around the secret, nearest first.
  const spots = level.solids
    .flatMap(({ shape: s, surface }) => {
      if (surface !== 'SAFE_STICKY' || s.kind !== 'rect') return [];
      const tops = [0.5, 0.15, 0.85, 0.05].map((k) => ({ x: s.x + s.w * k, y: s.y - R - 1 }));
      const faces = s.h > 100 ? [-300, -200, -100, 0, 100, 200, 300].flatMap((dy) => [s.x - R - 1, s.x + s.w + R + 1].map((x) => ({ x, y: Math.min(s.y + s.h, Math.max(s.y, secret.y + dy)) }))) : [];
      return [...tops, ...faces];
    })
    .filter((p) => p.x > 0 && p.x < 450 && p.y > secret.y - 150 && p.y < secret.y + 420)
    .sort((a, b) => Math.hypot(a.x - secret.x, a.y - secret.y) - Math.hypot(b.x - secret.x, b.y - secret.y));
  const r = runtime(level);
  for (const from of spots) {
      for (const power of [1, 0.9, 0.75, 0.6, 0.5, 0.4, 0.3]) {
        for (let a = 0; a < 180; a++) {
          const angle = (a / 180) * Math.PI * 2;
          const drag = C.MIN_DRAG_PX + (200 - C.MIN_DRAG_PX) * power ** (1 / C.POWER_CURVE_EXPONENT);
          r.respawn();
          r.secretsFound.clear();
          Object.assign(r.player.body, { position: { ...from }, velocity: { x: 0, y: 0 }, state: 'SWIMMING', canAttach: true });
          for (let t = 0; t < 1 && r.player.body.state !== 'ATTACHED'; t += C.FIXED_DT) r.fixedUpdate(C.FIXED_DT);
          if (r.player.body.state !== 'ATTACHED' || r.secretsFound.has(secret.id)) continue;
          r.queueRelease({ x: -Math.cos(angle) * drag, y: -Math.sin(angle) * drag });
          r.fixedUpdate(C.FIXED_DT);
          for (let t = 0; t < 3; t += C.FIXED_DT) {
            r.fixedUpdate(C.FIXED_DT);
            if (r.player.body.state === 'ATTACHED') break;
          }
          if (r.secretsFound.has(secret.id) && r.player.body.state === 'ATTACHED') return `from ${Math.round(from.x)},${Math.round(from.y)} angle ${a * 2} power ${power}`;
        }
      }
  }
  return null;
}

/** The secrets added off the routes; the older ones sit behind things this simple shot search cannot work. */
const ADDED = ['tag-quarantine', 'tag-filtration', 'tag-lockdown', 'compass', 'ship-bell', 'pearl-garden'];

describe('added secrets', () => {
  for (const [id, level] of Object.entries(LEVELS) as [LevelId, LevelDef][]) {
    for (const secret of (level.secrets ?? []).filter((s) => ADDED.includes(s.id))) {
      it(`${id}: ${secret.id} can be taken and left`, async () => {
        await new Promise((resolve) => setTimeout(resolve));
        expect(shotFor(level, secret), `${secret.x},${secret.y}`).not.toBeNull();
      }, 120_000);
    }
  }
});
