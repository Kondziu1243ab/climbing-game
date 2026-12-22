import type { GameplayRuntime } from '../../game/GameplayRuntime';
import type { Vec2 } from '../../physics/types';

/** A moray's head this close frightens the hero; full fright at `FEAR_FULL`. */
const FEAR_FROM = 320;
const FEAR_FULL = 130;

/** What the hero's surroundings do to their pose (plan 14 §3.3). All amounts are 0..1. */
export interface HeroMood {
  /** Lit up by fear: a fast pulse of the spots and darting eyes. */
  glow: number;
  /** Curled up in a hiding place. */
  hiding: number;
  /** A moray is close: wide eyes, tentacles tucked. */
  fear: number;
  /** In bubbling water (gravity pulls up): tentacles streaming. */
  bubbles: number;
  /** Carried by a current: stretched out. */
  current: number;
  /** On the back of an animal: relaxed. */
  ride: number;
  /** Sitting in a clam: sunk into it, surprised. */
  clam: number;
  /** The head of the moray the hero keeps an eye on (hiding or frightened). */
  watch: Vec2 | null;
}

export type MoodSource = Pick<GameplayRuntime, 'reef' | 'player' | 'attachedTo' | 'physics'>;

export const CALM_MOOD: HeroMood = { glow: 0, hiding: 0, fear: 0, bubbles: 0, current: 0, ride: 0, clam: 0, watch: null };

export function heroMood(runtime: MoodSource): HeroMood {
  const reef = runtime.reef;
  if (!reef) return CALM_MOOD;
  const body = runtime.player.body;
  const at = body.position;
  const attached = body.state === 'ATTACHED';
  const held = attached ? runtime.attachedTo : null;
  const heads: Vec2[] = [
    ...reef.hunters.filter((h) => h.present).map((h) => h.head),
    ...reef.chases.filter((c) => c.running).map((c) => c.brain.head),
    ...reef.burrows.filter((b) => b.phase === 'telegraph' || b.phase === 'strike' || b.phase === 'hold').map((b) => b.head),
  ];
  let watch: Vec2 | null = null;
  let near = Infinity;
  for (const head of heads) {
    const d = Math.hypot(head.x - at.x, head.y - at.y);
    if (d < near) {
      near = d;
      watch = head;
    }
  }
  const fear = Math.max(0, Math.min(1, (FEAR_FROM - near) / (FEAR_FROM - FEAR_FULL)));
  const hiding = reef.hidden ? 1 : 0;
  return {
    glow: reef.glow.level,
    hiding,
    fear,
    bubbles: reef.inBubbles(at) ? 1 : 0,
    current: !attached && runtime.physics.streamAt(at) !== null ? 1 : 0,
    ride: held !== null && reef.rides.some((r) => r.collider === held) ? 1 : 0,
    clam: held !== null && reef.clams.some((c) => c.collider === held) ? 1 : 0,
    watch: fear > 0 || hiding ? watch : null,
  };
}
