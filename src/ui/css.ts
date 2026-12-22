/** Palette colour as CSS, for the HTML layers over the game (loading screen, dialogs). */
export const css = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;
