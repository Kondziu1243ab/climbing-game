import { MEDAL_PALETTE, START_MENU_PALETTE as P, UI_PALETTE } from '../art/palette';
import { UI_FONT } from '../app/fonts';
import { onBackClose } from '../app/backButton';
import type { DifficultyId } from '../engine/difficulty';
import { getDifficultyLabel, getLevelName, t } from '../i18n';
import { medalFor } from '../levels/medals';
import { SECRET_IDS } from '../levels/secretIds';
import type { LevelId, LevelModule } from '../levels/types';
import { foundSecrets } from '../save/achievements';
import { fetchOwnTimes, type OwnTimes } from '../online/leaderboard';
import { getNickname } from '../save/profile';
import { syncCompletions } from '../online/completionSync';
import { loadGhost, loadGhostShown, saveGhostShown } from '../save/ghosts';
import { loadProgress, unlockedLevels } from '../save/progress';
import { css } from './css';
import { formatTime } from './formatTime';
import { levelTileArt } from './levelTileArt';

export interface LevelSelectOptions {
  /** Every level of the game, in play order (the registry). */
  levels: readonly LevelModule[];
  /** The difficulty picked in the menu: the tiles show its records. */
  difficulty: DifficultyId;
}

/**
 * The level select after "Start": a tile per level. Locked ones are greyed out like an undiscovered
 * character: a dark silhouette, "???" and a padlock. What is open comes from the finished levels:
 * those known on this device at once, the server's list when it answers (`online/completionSync`). An HTML layer like
 * the other menu windows. Resolves with the picked level, or null when closed.
 */
export function openLevelSelect({ levels, difficulty }: LevelSelectOptions): Promise<LevelId | null> {
  return new Promise((resolve) => {
    const list = levels.map((l) => ({ id: l.metadata.id, available: l.available }));
    let closed = false;

    const root = document.createElement('div');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.dataset.testid = 'level-select';
    Object.assign(root.style, {
      position: 'fixed', inset: '0', zIndex: '1000', display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '12px', background: 'rgba(2, 10, 20, 0.86)', fontFamily: UI_FONT, touchAction: 'auto',
    } satisfies Partial<CSSStyleDeclaration>);

    const card = document.createElement('div');
    Object.assign(card.style, {
      width: 'min(760px, 100%)', maxHeight: '100%', display: 'flex', flexDirection: 'column', gap: '10px', padding: '16px 14px 14px',
      borderRadius: '20px', background: css(UI_PALETTE.panel), border: `1.5px solid ${css(P.arrowStroke)}`,
      boxShadow: `0 0 28px ${css(P.titleGlow)}55`, color: css(UI_PALETTE.text),
    } satisfies Partial<CSSStyleDeclaration>);

    const title = document.createElement('h2');
    title.textContent = t('levels_title');
    Object.assign(title.style, { fontSize: '22px', fontWeight: '800', letterSpacing: '1.5px', textAlign: 'center' });

    const grid = document.createElement('div');
    Object.assign(grid.style, {
      display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px',
      overflowY: 'auto', minHeight: '0', touchAction: 'pan-y', padding: '2px',
    } satisfies Partial<CSSStyleDeclaration>);

    const mode = document.createElement('p');
    mode.textContent = `${t('rankings_difficulty')}: ${getDifficultyLabel(difficulty)}`;
    Object.assign(mode.style, { fontSize: '11px', fontWeight: '700', letterSpacing: '1.5px', textAlign: 'center', color: css(P.badgeText) });

    let ghostOn = loadGhostShown();
    const ghost = document.createElement('button');
    ghost.type = 'button';
    ghost.dataset.testid = 'ghost-toggle';
    const paintGhost = (): void => {
      ghost.textContent = `${t('ghost_title')}: ${t(ghostOn ? 'soundOnShort' : 'soundOffShort')}`;
      ghost.setAttribute('aria-pressed', String(ghostOn));
      Object.assign(ghost.style, {
        alignSelf: 'center', padding: '7px 18px', fontSize: '12px', fontWeight: '800', fontFamily: UI_FONT, cursor: 'pointer', borderRadius: '999px',
        color: ghostOn ? css(UI_PALETTE.text) : css(P.pillTextOff), background: ghostOn ? css(P.badge) : css(P.pillOff),
        border: `1.5px solid ${css(ghostOn ? P.pillOnStroke : P.pillOffStroke)}`,
      } satisfies Partial<CSSStyleDeclaration>);
    };
    ghost.addEventListener('click', () => {
      ghostOn = !ghostOn;
      saveGhostShown(ghostOn);
      paintGhost();
      render(unlockedLevels(list, loadProgress()));
    });
    paintGhost();

    const ghostInfo = document.createElement('p');
    ghostInfo.textContent = t('ghost_info');
    Object.assign(ghostInfo.style, { alignSelf: 'center', maxWidth: '440px', fontSize: '11.5px', lineHeight: '1.4', textAlign: 'center', color: css(UI_PALETTE.textMuted) });

    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    Object.assign(status.style, { fontSize: '11px', minHeight: '15px', textAlign: 'center', color: css(UI_PALETTE.textMuted) });

    const done = (id: LevelId | null): void => {
      closed = true;
      offBack();
      root.remove();
      resolve(id);
    };
    // A button answers only a press that began on it: on touch, the click that follows the tap on
    // "Start" lands on whatever this window put there.
    const press = (button: HTMLButtonElement, action: () => void): void => {
      let armed = false;
      button.addEventListener('pointerdown', () => (armed = true));
      button.addEventListener('click', (e) => (armed || e.detail === 0) && action());
    };

    const tile = (level: LevelModule, index: number, open: boolean): HTMLButtonElement => {
      const { id, name, startDepthMeters, endDepthMeters } = level.metadata;
      const b = document.createElement('button');
      b.type = 'button';
      b.disabled = !open;
      b.dataset.testid = `level-tile-${id}`;
      Object.assign(b.style, {
        // Three in a row on wide screens, else two with the last one centred.
        flex: '0 0 max((100% - 21px) / 3, min(50% - 5px, 190px))',
        display: 'flex', flexDirection: 'column', minWidth: '0', padding: '0', overflow: 'hidden', borderRadius: '16px',
        textAlign: 'center', fontFamily: UI_FONT, cursor: open ? 'pointer' : 'default',
        color: open ? css(UI_PALETTE.text) : css(P.hint), background: css(P.badge),
        border: `2px solid ${open ? css(P.pillOnStroke) : css(P.pillOffStroke)}`,
      } satisfies Partial<CSSStyleDeclaration>);

      const picture = document.createElement('span');
      Object.assign(picture.style, { position: 'relative', display: 'block', width: '100%', aspectRatio: '4 / 3' });
      const art = document.createElement('span');
      art.innerHTML = levelTileArt(id, !open);
      Object.assign(art.style, { display: 'block', width: '100%', height: '100%' });
      picture.append(art);
      const badge = document.createElement('span');
      badge.textContent = `${index + 1}`;
      Object.assign(badge.style, {
        position: 'absolute', top: '6px', left: '6px', width: '22px', height: '22px', borderRadius: '50%', fontSize: '12px',
        fontWeight: '800', lineHeight: '22px', background: css(P.shade), color: open ? css(P.badgeText) : css(P.hint),
      } satisfies Partial<CSSStyleDeclaration>);
      picture.append(badge);
      if (!open) {
        const lock = document.createElement('span');
        lock.innerHTML = `<svg viewBox="0 0 40 48" width="34" height="41" aria-hidden="true"><path d="M10 22v-8a10 10 0 0120 0v8" fill="none" stroke="currentColor" stroke-width="5"/><rect x="4" y="21" width="32" height="25" rx="5" fill="currentColor"/><path d="M15 30a5 5 0 1110 0c0 3-3 3-3 6h-4c0-5 3-4 3-6a1 1 0 00-2 0zm3 9h4v4h-4z" fill="${css(P.shade)}"/></svg>`;
        Object.assign(lock.style, { position: 'absolute', inset: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: css(P.pillTextOff), opacity: '0.75' });
        picture.append(lock);
      }

      const text = (value: string, size: string, weight: string, color = 'inherit'): HTMLSpanElement => {
        const line = document.createElement('span');
        line.textContent = value;
        Object.assign(line.style, { display: 'block', fontSize: size, fontWeight: weight, color, lineHeight: '1.3' });
        return line;
      };
      const caption = document.createElement('span');
      Object.assign(caption.style, { display: 'flex', flexDirection: 'column', gap: '2px', padding: '8px 6px 10px', flex: '1' });
      // This device's record or the ranking's (the same name on another phone): the better one.
      const times = open ? [loadProgress().levels[id]?.best?.[difficulty], ranked.get(id)?.[difficulty]].filter((s) => s !== undefined) : [];
      caption.append(
        text(open ? getLevelName(id, name) : '???', '14px', '800'),
        open
          ? text(`${startDepthMeters} → ${endDepthMeters} m`, '11px', '600', css(P.badgeText))
          : text(level.available ? t('levels_locked_hint') : t('levels_soon'), '11px', '600'),
      );
      if (times.length > 0) {
        const best = Math.min(...times);
        const medal = medalFor(id, best);
        const line = text(`${t('levels_best')} ${formatTime(best)}`, '11px', '700', css(UI_PALETTE.gold));
        if (medal) {
          const dot = text('● ', 'inherit', 'inherit', css(MEDAL_PALETTE[medal]));
          dot.style.display = 'inline';
          dot.title = t(`medal_${medal}`);
          line.prepend(dot);
        }
        caption.append(line);
      }
      // Whose ghost waits in the level: records from before the recordings have none.
      if (times.length > 0 && ghostOn) {
        const run = loadGhost(id, difficulty);
        caption.append(text(run ? `${t('ghost_short')} ${formatTime(run.timeS)}` : t('ghost_none'), '10.5px', '600', css(P.badgeText)));
      }
      if (open) {
        const total = SECRET_IDS[id].length;
        const found = foundSecrets(id, loadProgress()).size;
        const stars = text('★'.repeat(found) + '☆'.repeat(total - found), '13px', '700', css(found > 0 ? UI_PALETTE.gold : P.hint));
        stars.setAttribute('aria-label', `${t('complete_secrets')}: ${found}/${total}`);
        caption.append(stars);
        const { shrimps = [], shrimpTotal = 0 } = loadProgress().levels[id] ?? {};
        if (shrimpTotal > 0) caption.append(text(`${t('complete_shrimps')} ${shrimps.length}/${shrimpTotal}`, '10.5px', '600', css(shrimps.length >= shrimpTotal ? UI_PALETTE.gold : UI_PALETTE.textMuted)));
      }
      b.setAttribute('aria-label', open ? getLevelName(id, name) : `${index + 1}. ${t('levels_locked')}`);
      b.append(picture, caption);
      press(b, () => done(id));
      return b;
    };

    let ranked = new Map<LevelId, OwnTimes>();
    const render = (open: Set<LevelId>): void => {
      grid.replaceChildren(...levels.map((level, i) => tile(level, i, open.has(level.metadata.id))));
    };

    const back = document.createElement('button');
    back.type = 'button';
    back.textContent = t('levels_back');
    back.dataset.testid = 'level-back';
    Object.assign(back.style, {
      padding: '12px', fontSize: '15px', fontWeight: '800', letterSpacing: '1.5px', fontFamily: UI_FONT, cursor: 'pointer',
      borderRadius: '999px', color: css(P.pillTextOff), background: css(P.pillOff), border: `1.5px solid ${css(P.pillOffStroke)}`,
    } satisfies Partial<CSSStyleDeclaration>);
    press(back, () => done(null));

    card.append(title, mode, ghost, ghostInfo, grid, status, back);
    root.append(card);
    root.addEventListener('pointerdown', (e) => e.target === root && done(null));
    for (const type of ['keydown', 'keyup', 'keypress'] as const) {
      root.addEventListener(type, (e) => {
        e.stopPropagation();
        if (type === 'keydown' && (e as KeyboardEvent).key === 'Escape') done(null);
      });
    }
    document.body.append(root);
    const offBack = onBackClose(() => done(null));
    render(unlockedLevels(list, loadProgress()));

    // What was finished under this name (the server's list), and the times from the ranking.
    const nick = getNickname();
    if (nick) {
      status.textContent = t('levels_checking');
      Promise.all([fetchOwnTimes(nick, list.filter((l) => l.available).map((l) => l.id)), syncCompletions()]).then(
        ([times]) => {
          if (closed) return;
          status.textContent = '';
          ranked = times;
          const open = unlockedLevels(list, loadProgress());
          render(open);
        },
        () => !closed && (status.textContent = t('levels_offline')),
      );
    }
  });
}
