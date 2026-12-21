import { Graphics, Rectangle, type Texture } from 'pixi.js';
import { SCIENTIST_PALETTE as S, WINDOW_PALETTE as P } from './labPalette';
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
  /** Moving pieces, drawn from their pivots: valve and main breaker handles, the red button. */
  valveHandle: Texture;
  mainHandle: Texture;
  buttonCap: Texture;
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

/** A steel box with a lit top-left edge. */
function box(g: Graphics, x: number, y: number, w: number, h: number, r = 2): Graphics {
  return g.roundRect(x, y, w, h, r).fill({ color: P.seam }).roundRect(x, y, w - 1.2, h - 1.2, r).fill({ color: P.furnitureLight }).roundRect(x + 1, y + 1, w - 2.4, h - 2.4, r * 0.7).fill({ color: P.furniture });
}

function panel(): Graphics {
  const g = box(new Graphics(), -14, -62, 28, 37).rect(-2, -25, 4, 25).fill({ color: P.seam }).rect(-2, -25, 1.4, 25).fill({ color: P.furnitureLight });
  for (let i = 0; i < 6; i++) g.roundRect(-10 + (i % 2) * 11, -59 + Math.floor(i / 2) * 10, 9, 8, 1.4).fill({ color: P.seam });
  return g.rect(-10, -29.4, 20, 1.6).fill({ color: P.leverYellow, alpha: 0.7 });
}

function panelLights(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 6; i++) g.roundRect(-9 + (i % 2) * 11, -58 + Math.floor(i / 2) * 10, 7, 6, 1).fill({ color: W }).rect(-8 + (i % 2) * 11, -57 + Math.floor(i / 2) * 10, 3, 1.2).fill({ color: W });
  return g;
}

/** Base of the three valve levers; the handles are separate (`valveHandle`). */
function levers(): Graphics {
  const g = box(new Graphics(), -18, -12, 36, 12);
  for (let i = 0; i < 3; i++) g.roundRect(-13 + i * 10, -12.6, 6, 3, 1).fill({ color: P.seam });
  return g.rect(-14, -5, 28, 1.4).fill({ color: P.leverYellow, alpha: 0.7 });
}

function handle(length: number, color: number, knob: number): Graphics {
  return new Graphics().rect(-1.7, -length, 3.4, length).fill({ color: P.frameDark }).rect(-1.7, -length, 1.5, length).fill({ color }).circle(0, -length, knob).fill({ color: P.seam }).circle(-0.4, -length - 0.4, knob - 0.7).fill({ color: knob > 3.6 ? P.leverYellow : P.leverKnob }).circle(-1.2, -length - 1.2, 0.9).fill({ color: W, alpha: 0.7 });
}

/** Switchboard of the main breaker; the handle is separate (`mainHandle`). */
function lever(): Graphics {
  const g = box(new Graphics(), -14, -40, 28, 40);
  g.rect(-2, -37, 4, 20).fill({ color: P.seam });
  for (let i = 0; i < 4; i++) g.poly([-12 + i * 6, -10, -9 + i * 6, -10, -6 + i * 6, -5, -9 + i * 6, -5]).fill({ color: P.leverYellow, alpha: 0.75 });
  return g;
}

/** Pedestal of the red button; the button itself is separate (`buttonCap`). */
function button(): Graphics {
  const g = box(new Graphics(), -13, -25, 26, 25);
  for (let i = 0; i < 4; i++) g.poly([-10 + i * 5, -20, -8 + i * 5, -20, -10.6 + i * 5, -15, -12.6 + i * 5, -15]).fill({ color: P.leverYellow, alpha: 0.8 });
  return box(g, -16, -29, 32, 5).ellipse(0, -29, 8, 2.4).fill({ color: P.seam });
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
    { key: 'window/panel', build: panel, frame: new Rectangle(-15, -63, 30, 63) },
    { key: 'window/panel-lights', build: panelLights, frame: new Rectangle(-10, -59, 20, 28) },
    { key: 'window/levers', build: levers, frame: new Rectangle(-19, -14, 38, 14) },
    { key: 'window/valve-handle', build: () => handle(25, P.lever, 3.6), frame: new Rectangle(-5, -30, 10, 31) },
    { key: 'window/lever', build: lever, frame: new Rectangle(-15, -41, 30, 41) },
    { key: 'window/main-handle', build: () => handle(24, P.leverYellow, 4), frame: new Rectangle(-5, -30, 10, 31) },
    {
      key: 'window/button-cap',
      build: () => new Graphics().roundRect(-6, -5, 12, 5.4, 2).fill({ color: P.panelOn }).ellipse(0, -4.6, 6, 2.4).fill({ color: P.button }).ellipse(-1.6, -5.2, 2.6, 0.8).fill({ color: W, alpha: 0.5 }),
      frame: new Rectangle(-7, -8, 14, 9),
    },
    { key: 'window/button', build: button, frame: new Rectangle(-17, -33, 34, 33) },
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
    valveHandle: get('window/valve-handle'),
    mainHandle: get('window/main-handle'),
    buttonCap: get('window/button-cap'),
    buttonCover: get('window/button-cover'),
    cabinet: get('window/cabinet'),
    breath: get('window/breath'),
    ring: get('window/ring'),
  };
}
