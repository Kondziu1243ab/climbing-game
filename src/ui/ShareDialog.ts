import { START_MENU_PALETTE as P, UI_PALETTE } from '../art/palette';
import { onBackClose } from '../app/backButton';
import { UI_FONT } from '../app/fonts';
import { canInstall, install, installPlatform } from '../app/install';
import { t } from '../i18n';
import { css } from './css';

/** The published game, also from a test build: that is the address friends can open. */
const GAME_URL = `${__SITE_URL__}/`;

interface Window {
  card: HTMLElement;
  status: HTMLElement;
  button(label: string, testid: string, main: boolean, action: () => void): HTMLButtonElement;
  close(): void;
}

/** A small HTML window over the menu, like its other ones; `fill` puts the content above "Close". */
function openWindow(title: string, testid: string, fill: (w: Window) => void): Promise<void> {
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', title);
    root.dataset.testid = testid;
    Object.assign(root.style, {
      position: 'fixed', inset: '0', zIndex: '1000', display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '12px', background: 'rgba(2, 10, 20, 0.86)', fontFamily: UI_FONT, touchAction: 'auto',
    } satisfies Partial<CSSStyleDeclaration>);
    const card = document.createElement('div');
    Object.assign(card.style, {
      width: 'min(400px, 100%)', maxHeight: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px 18px 18px',
      borderRadius: '20px', background: css(UI_PALETTE.panel), border: `1.5px solid ${css(P.arrowStroke)}`,
      boxShadow: `0 0 28px ${css(P.titleGlow)}55`, color: css(UI_PALETTE.text), textAlign: 'center',
    } satisfies Partial<CSSStyleDeclaration>);
    const heading = document.createElement('h2');
    heading.textContent = title;
    Object.assign(heading.style, { fontSize: '21px', fontWeight: '800', letterSpacing: '1px' });
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    Object.assign(status.style, { fontSize: '12px', minHeight: '16px', color: css(UI_PALETTE.gold) });

    const close = (): void => {
      if (!root.isConnected) return;
      offBack();
      root.remove();
      resolve();
    };
    const button: Window['button'] = (label, id, main, action) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.dataset.testid = id;
      Object.assign(b.style, {
        padding: '13px', fontSize: '15px', fontWeight: '800', letterSpacing: '1px', fontFamily: UI_FONT, cursor: 'pointer', borderRadius: '999px',
        color: css(main ? P.pillTextOn : P.pillTextOff), background: css(main ? P.pillOn : P.pillOff), border: `1.5px solid ${css(main ? P.pillOnStroke : P.pillOffStroke)}`,
      } satisfies Partial<CSSStyleDeclaration>);
      // Only a press that began here counts: the click after the tap on the menu lands on this window.
      let armed = false;
      b.addEventListener('pointerdown', () => (armed = true));
      b.addEventListener('click', (e) => (armed || e.detail === 0) && action());
      return b;
    };

    card.append(heading);
    fill({ card, status, button, close });
    card.append(status, button(t('window_close'), 'window-close', false, close));
    root.append(card);
    root.addEventListener('pointerdown', (e) => e.target === root && close());
    for (const type of ['keydown', 'keyup', 'keypress'] as const) {
      root.addEventListener(type, (e) => {
        e.stopPropagation();
        if (type === 'keydown' && e.key === 'Escape') close();
      });
    }
    document.body.append(root);
    const offBack = onBackClose(close);
  });
}

function paragraph(text: string): HTMLParagraphElement {
  const p = document.createElement('p');
  p.textContent = text;
  Object.assign(p.style, { fontSize: '14px', lineHeight: '1.45', color: css(UI_PALETTE.textSoft) });
  return p;
}

/** "Share": the game's link to copy, and the phone's own share window where there is one. */
export function openShareDialog(): Promise<void> {
  return openWindow(t('share_title'), 'share-dialog', ({ card, status, button }) => {
    const link = document.createElement('input');
    link.readOnly = true;
    link.value = GAME_URL;
    link.dataset.testid = 'share-link';
    link.setAttribute('aria-label', t('share_title'));
    Object.assign(link.style, {
      width: '100%', boxSizing: 'border-box', padding: '12px', fontSize: '13px', fontWeight: '700', fontFamily: UI_FONT, textAlign: 'center', userSelect: 'text',
      borderRadius: '12px', color: css(P.badgeText), background: css(P.badge), border: `1.5px solid ${css(P.pillOffStroke)}`,
    } satisfies Partial<CSSStyleDeclaration>);
    link.addEventListener('focus', () => link.select());
    const copy = async (): Promise<void> => {
      try {
        await navigator.clipboard.writeText(GAME_URL);
        status.textContent = t('share_copied');
      } catch {
        link.focus();
        status.textContent = t('share_copy_by_hand');
      }
    };
    card.append(paragraph(t('share_hint')), link);
    const canShare = typeof navigator.share === 'function';
    // Closing the phone's window without sending is not an error.
    if (canShare) card.append(button(t('share_send'), 'share-send', true, () => void navigator.share({ title: t('share_name'), text: t('share_message'), url: GAME_URL }).catch(() => {})));
    card.append(button(t('share_copy'), 'share-copy', !canShare, () => void copy()));
  });
}

/** "Install": the browser's window when it offers one, always with the steps to do it by hand. */
export function openInstallDialog(): Promise<void> {
  return openWindow(t('install_title'), 'install-dialog', ({ card, status, button }) => {
    const steps = paragraph(t(`install_steps_${installPlatform()}`));
    steps.style.whiteSpace = 'pre-line';
    if (!canInstall()) return void card.append(paragraph(t('install_hint')), steps);
    steps.hidden = true;
    const go = button(t('install_button'), 'install-go', true, () => {
      void install()
        .catch(() => false)
        .then((done) => {
          go.remove();
          steps.hidden = done;
          if (done) status.textContent = t('install_done');
        });
    });
    card.append(paragraph(t('install_hint')), go, steps);
  });
}
