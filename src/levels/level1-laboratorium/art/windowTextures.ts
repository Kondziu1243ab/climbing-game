import { Graphics, Rectangle, type Texture } from 'pixi.js';
import { SCIENTIST_PALETTE as S, WINDOW_PALETTE as P } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';

/**
 * Observation windows (plan 03, L1–L3), atlas `window`, keys `window/<piece>`. Room machinery
 * is drawn from the floor point under its centre; pieces drawn in white are tinted in the view
 * (screens, panel lights, glass, rings, mist).
 */
export interface WindowTextures {
  /** Chrome frame, nine-sliced around the pane (`WINDOW_FRAME_SLICE`). */
  frame: Texture;
  /** Diagonal reflection streak on the glass (white). */
  reflection: Texture;
  console: Texture;
  /** Monitor bezel on a stand and its screen (white, tinted), both from the screen centre. */
  monitor: Texture;
  screen: Texture;
  panel: Texture;
  /** The panel's six lamps (white, tinted amber → red). */
  panelLights: Texture;
  levers: Texture;
  lever: Texture;
  button: Texture;
  /** Transparent cover over the red button, hinged at its back edge. */
  buttonCover: Texture;
  /** Back-wall cabinet with jars. */
  cabinet: Texture;
  /** Breath mist on the glass (white, soft). */
  breath: Texture;
  /** Ripple ring of a tap on the glass (white). */
  ring: Texture;
}

const W = 0xffffff;
export const WINDOW_FRAME_SLICE = 9;

function frame(): Graphics {
  const g = new Graphics();
  g.roundRect(0, 0, 36, 36, 7).stroke({ width: 6, color: P.frame, alignment: 1 });
  g.roundRect(1.5, 1.5, 33, 33, 6).stroke({ width: 1.5, color: W, alpha: 0.45, alignment: 1 });
  g.roundRect(6, 6, 24, 24, 3).stroke({ width: 1, color: P.frameDark, alignment: 1 });
  // Bolts in the corners.
  for (const [x, y] of [[3.5, 3.5], [32.5, 3.5], [3.5, 32.5], [32.5, 32.5]]) g.circle(x, y, 1.3).fill({ color: P.frameDark });
  return g;
}

function reflection(): Graphics {
  const g = new Graphics();
  g.poly([14, 0, 24, 0, 10, 60, 0, 60]).fill({ color: W, alpha: 0.5 });
  g.poly([25, 0, 28, 0, 14, 60, 11, 60]).fill({ color: W, alpha: 0.3 });
  return g;
}

function consoleDesk(): Graphics {
  const g = new Graphics();
  g.rect(-20, -18, 40, 18).fill({ color: P.desk });
  g.rect(-22, -20, 44, 4).fill({ color: P.deskTop });
  // Keyboard and a few status lamps.
  g.roundRect(-12, -23, 18, 3, 1).fill({ color: P.frameDark });
  for (let i = 0; i < 4; i++) g.circle(-14 + i * 5, -10, 1).fill({ color: P.monitor, alpha: 0.8 });
  return g;
}

function monitor(): Graphics {
  return new Graphics().roundRect(-11, -8, 22, 16, 2).fill({ color: P.frameDark }).rect(-1.5, 8, 3, 6).fill({ color: P.frameDark }).rect(-5, 13, 10, 2).fill({ color: P.frameDark });
}

function screen(): Graphics {
  // A bioluminescence curve on a dim screen.
  const g = new Graphics().rect(-9, -6, 18, 12).fill({ color: W, alpha: 0.35 });
  g.moveTo(-8, 3);
  for (let x = -8; x <= 8; x += 2) g.lineTo(x, 3 - Math.max(0, Math.sin((x + 8) * 0.45)) * 6 - (x > 4 ? (x - 4) * 1.2 : 0));
  g.stroke({ width: 1, color: W, alpha: 0.9 });
  return g;
}

function panel(): Graphics {
  return new Graphics().roundRect(-13, -62, 26, 36, 2).fill({ color: P.desk }).stroke({ width: 1, color: P.frameDark }).rect(-1.5, -26, 3, 26).fill({ color: P.frameDark });
}

function panelLights(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 6; i++) g.roundRect(-9 + (i % 2) * 11, -58 + Math.floor(i / 2) * 10, 7, 6, 1).fill({ color: W });
  return g;
}

function levers(): Graphics {
  const g = new Graphics().rect(-16, -10, 32, 10).fill({ color: P.desk });
  for (let i = 0; i < 3; i++) {
    g.rect(-12 + i * 10, -34, 3, 26).fill({ color: P.lever });
    g.circle(-10.5 + i * 10, -36, 3.5).fill({ color: P.leverKnob });
  }
  return g;
}

function lever(): Graphics {
  return new Graphics().rect(-10, -30, 20, 30).fill({ color: P.desk }).rect(-1.5, -48, 3, 20).fill({ color: P.leverYellow }).circle(0, -49, 3).fill({ color: P.leverYellow });
}

function button(): Graphics {
  return new Graphics().rect(-14, -26, 28, 26).fill({ color: P.desk }).rect(-16, -28, 32, 3).fill({ color: P.deskTop }).ellipse(0, -30, 6, 3.5).fill({ color: P.button });
}

function buttonCover(): Graphics {
  // Drawn from its hinge at the back edge of the pedestal top.
  return new Graphics().roundRect(0, -3, 16, 6, 2).fill({ color: W, alpha: 0.35 }).stroke({ width: 1, color: W, alpha: 0.6 });
}

function cabinet(): Graphics {
  const g = new Graphics().rect(0, 0, 30, 26).fill({ color: P.wallDetail }).rect(0, 12, 30, 1.5).fill({ color: P.frameDark });
  for (const [x, h] of [[4, 8], [12, 6], [20, 9]] as const) g.roundRect(x, 11 - h, 6, h, 1.5).fill({ color: P.glass, alpha: 0.35 });
  g.roundRect(5, 16, 8, 8, 1).fill({ color: S.notes, alpha: 0.4 });
  return g;
}

function breath(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 5; i++) g.ellipse(0, 0, 12 - i * 2, 8 - i * 1.3).fill({ color: W, alpha: 0.12 });
  return g;
}

export function windowTextures(factory: TextureFactory): WindowTextures {
  const t = factory.atlas('window', [
    { key: 'window/frame', build: frame, frame: new Rectangle(0, 0, 36, 36) },
    { key: 'window/reflection', build: reflection, frame: new Rectangle(0, 0, 28, 60) },
    { key: 'window/console', build: consoleDesk, frame: new Rectangle(-23, -24, 46, 24) },
    { key: 'window/monitor', build: monitor, frame: new Rectangle(-12, -9, 24, 25) },
    { key: 'window/screen', build: screen, frame: new Rectangle(-10, -7, 20, 14) },
    { key: 'window/panel', build: panel, frame: new Rectangle(-14, -63, 28, 63) },
    { key: 'window/panel-lights', build: panelLights, frame: new Rectangle(-10, -59, 20, 28) },
    { key: 'window/levers', build: levers, frame: new Rectangle(-17, -40, 34, 40) },
    { key: 'window/lever', build: lever, frame: new Rectangle(-11, -53, 22, 53) },
    { key: 'window/button', build: button, frame: new Rectangle(-17, -34, 34, 34) },
    { key: 'window/button-cover', build: buttonCover, frame: new Rectangle(-1, -4, 18, 8) },
    { key: 'window/cabinet', build: cabinet, frame: new Rectangle(0, 0, 30, 26) },
    { key: 'window/breath', build: breath, frame: new Rectangle(-13, -9, 26, 18) },
    { key: 'window/ring', build: () => new Graphics().circle(0, 0, 8).stroke({ width: 1.5, color: W }), frame: new Rectangle(-10, -10, 20, 20) },
  ]);
  const get = (k: string) => t.get(k)!;
  return {
    frame: get('window/frame'),
    reflection: get('window/reflection'),
    console: get('window/console'),
    monitor: get('window/monitor'),
    screen: get('window/screen'),
    panel: get('window/panel'),
    panelLights: get('window/panel-lights'),
    levers: get('window/levers'),
    lever: get('window/lever'),
    button: get('window/button'),
    buttonCover: get('window/button-cover'),
    cabinet: get('window/cabinet'),
    breath: get('window/breath'),
    ring: get('window/ring'),
  };
}
