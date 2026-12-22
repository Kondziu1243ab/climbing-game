import { START_MENU_PALETTE as P, UI_PALETTE } from '../art/palette';
import { UI_FONT } from '../app/fonts';
import { onBackClose } from '../app/backButton';
import { t } from '../i18n';
import { isValidNickname, NICK_MAX, sanitizeNickname } from '../save/profile';
import { css } from './css';

export interface NickDialogOptions {
  /** The name shown in the field at the start (the current player when switching). */
  initial?: string | null;
  /** Switching players can be cancelled; the very first name cannot. */
  cancellable: boolean;
}

/**
 * Asks for a nickname in a small window over the game. It is an HTML layer (not PixiJS) because
 * only a real input field brings up the phone keyboard. Resolves with the cleaned name, or null
 * when cancelled. Keys typed in the field never reach the game's shortcuts.
 */
export function askNickname(options: NickDialogOptions): Promise<string | null> {
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.dataset.testid = 'nick-dialog';
    Object.assign(root.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '1000',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
      background: 'rgba(2, 10, 20, 0.78)',
      fontFamily: UI_FONT,
      touchAction: 'auto',
    } satisfies Partial<CSSStyleDeclaration>);

    const card = document.createElement('form');
    card.noValidate = true;
    Object.assign(card.style, {
      width: 'min(380px, 100%)',
      padding: '22px 20px 18px',
      borderRadius: '20px',
      background: css(UI_PALETTE.panel),
      border: `1.5px solid ${css(P.arrowStroke)}`,
      boxShadow: `0 0 28px ${css(P.titleGlow)}55`,
      color: css(UI_PALETTE.text),
      textAlign: 'center',
    } satisfies Partial<CSSStyleDeclaration>);

    const title = document.createElement('h2');
    title.textContent = options.cancellable ? t('nick_dialog_title_change') : t('nick_dialog_title');
    Object.assign(title.style, { fontSize: '22px', fontWeight: '800', letterSpacing: '1px', marginBottom: '8px' });

    const hint = document.createElement('p');
    hint.textContent = t('nick_dialog_hint');
    Object.assign(hint.style, { fontSize: '13px', lineHeight: '1.4', color: css(UI_PALETTE.textMuted), marginBottom: '14px' });

    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = NICK_MAX + 8;
    input.placeholder = t('nick_placeholder');
    input.value = options.initial ?? '';
    input.autocomplete = 'off';
    input.autocapitalize = 'words';
    input.spellcheck = false;
    input.enterKeyHint = 'go';
    input.setAttribute('aria-label', t('nick_placeholder'));
    input.dataset.testid = 'nick-input';
    Object.assign(input.style, {
      width: '100%',
      padding: '12px 14px',
      fontSize: '18px',
      fontWeight: '700',
      fontFamily: UI_FONT,
      textAlign: 'center',
      color: css(UI_PALETTE.text),
      background: css(P.badge),
      border: `1.5px solid ${css(P.buttonStroke)}`,
      borderRadius: '14px',
      outline: 'none',
      userSelect: 'text',
      touchAction: 'auto',
    } satisfies Partial<CSSStyleDeclaration>);
    input.addEventListener('focus', () => (input.style.borderColor = css(P.pillOnStroke)));
    input.addEventListener('blur', () => (input.style.borderColor = css(P.buttonStroke)));

    const error = document.createElement('p');
    error.setAttribute('role', 'alert');
    Object.assign(error.style, { fontSize: '12px', minHeight: '18px', margin: '8px 0 10px', color: css(UI_PALETTE.danger) });

    const row = document.createElement('div');
    Object.assign(row.style, { display: 'flex', gap: '10px', justifyContent: 'center' });
    const button = (label: string, primary: boolean): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = primary ? 'submit' : 'button';
      b.textContent = label;
      Object.assign(b.style, {
        flex: primary ? '1.4' : '1',
        padding: '12px 10px',
        fontSize: '15px',
        fontWeight: '800',
        letterSpacing: '1.5px',
        fontFamily: UI_FONT,
        cursor: 'pointer',
        borderRadius: '999px',
        color: primary ? css(P.ctaText) : css(P.pillTextOff),
        background: primary ? css(P.cta) : css(P.pillOff),
        border: `1.5px solid ${primary ? css(P.ctaStroke) : css(P.pillOffStroke)}`,
      } satisfies Partial<CSSStyleDeclaration>);
      return b;
    };
    const confirm = button(t('nick_confirm'), true);
    confirm.dataset.testid = 'nick-confirm';
    const cancel = button(t('nick_cancel'), false);
    if (options.cancellable) row.append(cancel);
    row.append(confirm);

    card.append(title, hint, input, error, row);
    root.append(card);

    const close = (value: string | null): void => {
      offBack?.();
      root.remove();
      resolve(value);
    };
    card.addEventListener('submit', (e) => {
      e.preventDefault();
      const nick = sanitizeNickname(input.value);
      if (!isValidNickname(nick)) {
        error.textContent = t('nick_error');
        input.focus();
        return;
      }
      close(nick);
    });
    cancel.addEventListener('click', () => close(null));
    input.addEventListener('input', () => (error.textContent = ''));
    // Typing must never trigger the game's keys (F, Q, V, P, digits...), nor Escape-to-pause.
    for (const type of ['keydown', 'keyup', 'keypress'] as const) {
      root.addEventListener(type, (e) => {
        e.stopPropagation();
        if (type === 'keydown' && (e as KeyboardEvent).key === 'Escape' && options.cancellable) close(null);
      });
    }

    document.body.append(root);
    const offBack = options.cancellable ? onBackClose(() => close(null)) : null;
    input.focus();
    input.select();
  });
}
