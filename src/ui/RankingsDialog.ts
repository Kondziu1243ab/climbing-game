import { START_MENU_PALETTE as P, UI_PALETTE } from '../art/palette';
import { UI_FONT } from '../app/fonts';
import { onBackClose } from '../app/backButton';
import { DIFFICULTY_ORDER, type DifficultyId } from '../engine/difficulty';
import { getDifficultyLabel, t } from '../i18n';
import type { LevelId } from '../levels/types';
import { fetchLeaderboard, type RankingRow } from '../online/leaderboard';
import { getNickname } from '../save/profile';
import { formatTime } from './formatTime';
import { css } from './css';

export interface RankingsDialogOptions {
  /** Levels that have a ranking (the registry's playable ones), in play order. */
  levels: ReadonlyArray<{ id: LevelId; name: string }>;
  difficulty: DifficultyId;
}

const SHOWN_ROWS = 20;
/**
 * The "Rankings" window of the main menu: pick a difficulty and a level, see the best times of that
 * pair (top 20, the player's own row highlighted, and added at the end when further down).
 * An HTML layer like the nickname window. Resolves when closed.
 */
export function openRankingsDialog(options: RankingsDialogOptions): Promise<void> {
  return new Promise((resolve) => {
    let difficulty = options.difficulty;
    let level = options.levels[0]?.id;
    let token = 0;
    const nick = getNickname();

    const root = document.createElement('div');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.dataset.testid = 'rankings-dialog';
    Object.assign(root.style, {
      position: 'fixed', inset: '0', zIndex: '1000', display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '12px', background: 'rgba(2, 10, 20, 0.82)', fontFamily: UI_FONT, touchAction: 'auto',
    } satisfies Partial<CSSStyleDeclaration>);

    const card = document.createElement('div');
    Object.assign(card.style, {
      width: 'min(400px, 100%)', maxHeight: '100%', display: 'flex', flexDirection: 'column', padding: '16px 14px 14px',
      borderRadius: '20px', background: css(UI_PALETTE.panel), border: `1.5px solid ${css(P.arrowStroke)}`,
      boxShadow: `0 0 28px ${css(P.titleGlow)}55`, color: css(UI_PALETTE.text),
    } satisfies Partial<CSSStyleDeclaration>);

    const title = document.createElement('h2');
    title.textContent = t('rankings_title');
    Object.assign(title.style, { fontSize: '22px', fontWeight: '800', letterSpacing: '1px', textAlign: 'center', marginBottom: '10px' });

    const tabs = (label: string): { wrap: HTMLDivElement; row: HTMLDivElement } => {
      const wrap = document.createElement('div');
      Object.assign(wrap.style, { marginBottom: '8px' });
      const cap = document.createElement('div');
      cap.textContent = label.toUpperCase();
      Object.assign(cap.style, { fontSize: '10px', fontWeight: '700', letterSpacing: '2px', color: css(P.badgeText), margin: '0 0 4px 4px' });
      const row = document.createElement('div');
      Object.assign(row.style, { display: 'flex', gap: '6px', flexWrap: 'wrap' });
      wrap.append(cap, row);
      return { wrap, row };
    };
    const tab = (label: string, onTap: () => void): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      Object.assign(b.style, {
        flex: '1 1 0', minWidth: '0', padding: '9px 6px', fontSize: '13px', fontWeight: '800', letterSpacing: '0.8px',
        fontFamily: UI_FONT, cursor: 'pointer', borderRadius: '999px',
      } satisfies Partial<CSSStyleDeclaration>);
      b.addEventListener('click', onTap);
      return b;
    };
    const paint = (b: HTMLButtonElement, on: boolean): void => {
      b.style.color = on ? css(P.pillTextOn) : css(P.pillTextOff);
      b.style.background = on ? css(P.pillOn) : css(P.pillOff);
      b.style.border = `1.5px solid ${on ? css(P.pillOnStroke) : css(P.pillOffStroke)}`;
    };

    const diffTabs = tabs(t('rankings_difficulty'));
    const diffButtons = DIFFICULTY_ORDER.map((id) => {
      const b = tab(getDifficultyLabel(id), () => {
        difficulty = id;
        refresh();
      });
      b.dataset.testid = `rank-diff-${id}`;
      diffTabs.row.append(b);
      return { id, b };
    });
    const levelTabs = tabs(t('rankings_level'));
    const levelButtons = options.levels.map((l) => {
      const b = tab(l.name, () => {
        level = l.id;
        refresh();
      });
      b.dataset.testid = `rank-level-${l.id}`;
      levelTabs.row.append(b);
      return { id: l.id, b };
    });

    const list = document.createElement('div');
    list.dataset.testid = 'rankings-list';
    Object.assign(list.style, {
      flex: '1', minHeight: '200px', overflowY: 'auto', margin: '4px 0 10px', padding: '6px 4px', borderRadius: '12px',
      background: css(P.badge), fontSize: '14px', fontWeight: '700', touchAction: 'pan-y',
    } satisfies Partial<CSSStyleDeclaration>);

    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = t('rankings_close');
    close.dataset.testid = 'rankings-close';
    Object.assign(close.style, {
      padding: '12px', fontSize: '15px', fontWeight: '800', letterSpacing: '1.5px', fontFamily: UI_FONT, cursor: 'pointer',
      borderRadius: '999px', color: css(P.ctaText), background: css(P.cta), border: `1.5px solid ${css(P.ctaStroke)}`,
    } satisfies Partial<CSSStyleDeclaration>);

    card.append(title, diffTabs.wrap, levelTabs.wrap, list, close);
    root.append(card);

    const message = (text: string): void => {
      list.replaceChildren();
      const m = document.createElement('div');
      m.textContent = text;
      Object.assign(m.style, { textAlign: 'center', color: css(UI_PALETTE.textMuted), padding: '40px 10px', fontWeight: '600' });
      list.append(m);
    };
    const render = (rows: RankingRow[]): void => {
      if (rows.length === 0) return message(t('ranking_empty'));
      list.replaceChildren();
      for (const row of rows) {
        const line = document.createElement('div');
        Object.assign(line.style, {
          display: 'flex', gap: '8px', padding: '5px 10px', borderRadius: '8px',
          color: row.isMe ? css(UI_PALETTE.gold) : css(UI_PALETTE.text), background: row.isMe ? `${css(UI_PALETTE.gold)}24` : 'transparent',
        } satisfies Partial<CSSStyleDeclaration>);
        const rank = document.createElement('span');
        rank.textContent = `${row.rank}.`;
        Object.assign(rank.style, { width: '34px', textAlign: 'right', color: row.isMe ? 'inherit' : css(UI_PALETTE.textMuted) });
        const name = document.createElement('span');
        name.textContent = row.nick;
        Object.assign(name.style, { flex: '1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' });
        const time = document.createElement('span');
        time.textContent = formatTime(row.timeS);
        line.append(rank, name, time);
        list.append(line);
      }
    };
    const refresh = (): void => {
      for (const { id, b } of diffButtons) paint(b, id === difficulty);
      for (const { id, b } of levelButtons) paint(b, id === level);
      if (!level) return message(t('ranking_empty'));
      const mine = ++token;
      message(t('ranking_loading'));
      fetchLeaderboard(level, difficulty, nick, SHOWN_ROWS).then(
        (rows) => mine === token && render(rows),
        () => mine === token && message(t('ranking_error')),
      );
    };

    const done = (): void => {
      token++;
      offBack();
      root.remove();
      resolve();
    };
    close.addEventListener('click', done);
    // Close on a press on the backdrop, not on `click`: on touch the click that follows the tap which
    // opened the window lands on this backdrop and would close it at once.
    root.addEventListener('pointerdown', (e) => e.target === root && done());
    for (const type of ['keydown', 'keyup', 'keypress'] as const) {
      root.addEventListener(type, (e) => {
        e.stopPropagation();
        if (type === 'keydown' && (e as KeyboardEvent).key === 'Escape') done();
      });
    }
    document.body.append(root);
    const offBack = onBackClose(done);
    refresh();
  });
}
