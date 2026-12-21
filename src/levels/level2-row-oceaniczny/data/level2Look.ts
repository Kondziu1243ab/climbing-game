import { ABYSS_START, CHIMNEY, GARDEN_ROCK, KEEL_Y, MAIN_DECK, RIVER } from './level2Map';

/**
 * Looks of Level 2's route (plan 10 §3): which part of the route is which "zone" of the picture.
 * Zones are listed bottom-up (world Y falls as the hero climbs), each with `bottom` > `top`. The
 * colours of a zone live in `art/trenchPalette.ts`; this file only knows where they apply.
 */
export type ZoneId = 'start' | 'garden' | 'shoal' | 'chimney' | 'river' | 'ladder' | 'wreck' | 'deck';

export interface ZoneDef {
  id: ZoneId;
  label: string;
  bottom: number;
  top: number;
}

export const LEVEL2_ZONES: readonly ZoneDef[] = [
  { id: 'start', label: 'Wyjście ze stacji', bottom: ABYSS_START + 400, top: ABYSS_START - 600 },
  { id: 'garden', label: 'Ogród meduz', bottom: ABYSS_START - 600, top: GARDEN_ROCK.y },
  { id: 'shoal', label: 'Ławica ryb', bottom: GARDEN_ROCK.y, top: CHIMNEY.floor + 100 },
  { id: 'chimney', label: 'Komin', bottom: CHIMNEY.floor + 100, top: RIVER.bottom + 80 },
  { id: 'river', label: 'Podwodna rzeka', bottom: RIVER.bottom + 80, top: RIVER.top },
  { id: 'ladder', label: 'Żywa drabina', bottom: RIVER.top, top: KEEL_Y },
  { id: 'wreck', label: 'Wrak', bottom: KEEL_Y, top: MAIN_DECK - 120 },
  { id: 'deck', label: 'Pokład i maszt', bottom: MAIN_DECK - 120, top: MAIN_DECK - 2200 },
];
