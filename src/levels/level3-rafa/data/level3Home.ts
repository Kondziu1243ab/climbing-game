import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';

/**
 * The end of the game (plan 15): the great stream lifts the hero over the crown of the reef, onto a
 * ledge among other octopuses. The rock is only a picture; the script flies the hero there.
 */
export const HOME_TOP = -20640;
/** Where the hero settles: the middle of its body, standing on the crown. */
export const HOME = { x: 175, y: HOME_TOP - C.PLAYER_PHYSICS_R };
/** The flight bends round this point: up through the gap in the crown, then down onto the ledge. */
export const HOME_OVER = { x: 370, y: -20960 };
/** How long the flight takes (s of world time). */
export const HOME_FLIGHT_S = 2.8;
/** Gap in the crown the stream comes out of. */
export const HOME_GAP = { left: 235, right: 350 };
