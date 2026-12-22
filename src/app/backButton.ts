import { START_MENU_PALETTE as P, UI_PALETTE } from '../art/palette';
import { t } from '../i18n';
import { css } from '../ui/css';
import { UI_FONT } from './fonts';

/**
 * The phone's (browser's) "back" inside the game. The page keeps one extra history entry, so "back"
 * closes a window, pauses the level or returns from a screen instead of leaving. With nothing to go
 * back from (the main menu) it warns first; a second press leaves.
 */

const EXIT_HINT_MS = 2000;
/** Open windows over the game, the newest last: "back" closes that one. */
const windows: Array<() => void> = [];

/** A window registers how "back" closes it; the returned call unregisters it (on any close). */
export function onBackClose(close: () => void): () => void {
  windows.push(close);
  return () => {
    const i = windows.lastIndexOf(close);
    if (i >= 0) windows.splice(i, 1);
  };
}

/** One "back" press: the top window, else the scene. False = nothing handled it. */
export function dispatchBack(scene: () => boolean): boolean {
  const close = windows.at(-1);
  if (close) {
    close();
    return true;
  }
  return scene();
}

export function installBackButton(scene: () => boolean): void {
  let armed = false;
  let leavingUntil = 0;
  const arm = (): void => {
    if (armed || performance.now() < leavingUntil) return;
    history.pushState({ game: true }, '');
    armed = true;
  };
  // Browsers ignore entries added before the player touched the page.
  for (const type of ['pointerup', 'keydown'] as const) window.addEventListener(type, arm, { capture: true });
  window.addEventListener('popstate', () => {
    armed = false;
    if (dispatchBack(scene)) return arm();
    leavingUntil = performance.now() + EXIT_HINT_MS;
    showExitHint();
  });
}

function showExitHint(): void {
  const hint = document.createElement('div');
  hint.setAttribute('role', 'status');
  hint.dataset.testid = 'exit-hint';
  hint.textContent = t('back_again_to_exit');
  Object.assign(hint.style, {
    position: 'fixed', left: '50%', bottom: '14%', transform: 'translateX(-50%)', zIndex: '1100', whiteSpace: 'nowrap',
    padding: '10px 18px', borderRadius: '999px', fontFamily: UI_FONT, fontSize: '13px', fontWeight: '700',
    color: css(UI_PALETTE.text), background: css(UI_PALETTE.panel), border: `1.5px solid ${css(P.arrowStroke)}`, pointerEvents: 'none',
  } satisfies Partial<CSSStyleDeclaration>);
  document.body.append(hint);
  window.setTimeout(() => hint.remove(), EXIT_HINT_MS);
}
