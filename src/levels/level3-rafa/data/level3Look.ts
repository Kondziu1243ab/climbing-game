import { Y3 } from './pieces';

/**
 * Looks of Level 3's route (plan 14 §2): which part of the climb is which place of the picture.
 * World Y falls as the hero climbs, so every zone has `bottom` > `top`. Colours: `art/reefPalette`.
 */
export type ReefZoneId = 'lair' | 'rocks' | 'garden' | 'currents' | 'gate';

export interface ReefZone {
  id: ReefZoneId;
  label: string;
  bottom: number;
  top: number;
}

export const REEF_ZONES: readonly ReefZone[] = [
  { id: 'lair', label: 'Legowisko', bottom: Y3.lair + 400, top: Y3.rocks },
  { id: 'rocks', label: 'Skałki', bottom: Y3.rocks, top: Y3.garden },
  { id: 'garden', label: 'Żywy Ogród', bottom: Y3.garden, top: Y3.currents },
  { id: 'currents', label: 'Rzeka', bottom: Y3.currents, top: Y3.gate },
  { id: 'gate', label: 'Brama Rafy', bottom: Y3.gate, top: Y3.top - 600 },
];

/** Height (px) over which two neighbouring zones flow into each other. */
export const ZONE_BLEND = 500;

/** The zone below and above a height, and how far into the upper one it is (0..1). */
export function zoneMixAt(y: number): { from: ReefZone; to: ReefZone; mix: number } {
  let i = REEF_ZONES.findIndex((z) => y > z.top);
  if (i < 0) i = REEF_ZONES.length - 1;
  const zone = REEF_ZONES[i];
  const below = REEF_ZONES[i - 1];
  const above = REEF_ZONES[i + 1];
  const half = ZONE_BLEND / 2;
  if (above && y - zone.top < half) return { from: zone, to: above, mix: 0.5 - (y - zone.top) / ZONE_BLEND };
  if (below && zone.bottom - y < half) return { from: below, to: zone, mix: 0.5 + (zone.bottom - y) / ZONE_BLEND };
  return { from: zone, to: zone, mix: 0 };
}
