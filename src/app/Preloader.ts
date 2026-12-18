import gsap from 'gsap';
import { START_MENU_PALETTE, UI_PALETTE } from '../art/palette';
import { t, type TranslationKey } from '../i18n';
import { UI_FONT } from './fonts';

/** One loading step: its label, its share of the bar and the work (reporting 0–1 progress). */
export interface PreloadStep {
  label: TranslationKey;
  weight: number;
  run(progress: (fraction: number) => void): Promise<void> | void;
}

const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

/** Lets the browser paint the bar between steps (the steps themselves are synchronous bakes). */
export const nextFrame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()));

/**
 * Loading screen with progress (plan 03, O9): a plain DOM layer shown at once, before Pixi starts,
 * over the canvas. It runs the steps in order (fonts, the level's textures, the level itself),
 * moves the bar by their weights, then fades out over the ready start screen.
 */
export class Preloader {
  private readonly root = document.createElement('div');
  private readonly fill = document.createElement('div');
  private readonly label = document.createElement('div');
  private readonly percent = document.createElement('div');
  private shown = 0;

  constructor(parent: HTMLElement = document.body) {
    this.root.id = 'preloader';
    Object.assign(this.root.style, {
      position: 'fixed',
      inset: '0',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '14px',
      background: css(START_MENU_PALETTE.shade),
      color: css(UI_PALETTE.text),
      fontFamily: UI_FONT,
      zIndex: '10',
      pointerEvents: 'none',
    });
    const title = document.createElement('div');
    title.textContent = t('gameTitle');
    Object.assign(title.style, { fontSize: '22px', fontWeight: '800', letterSpacing: '1px' });
    const bar = document.createElement('div');
    Object.assign(bar.style, {
      width: 'min(260px, 70vw)',
      height: '8px',
      borderRadius: '4px',
      background: css(START_MENU_PALETTE.button),
      border: `1px solid ${css(START_MENU_PALETTE.buttonStroke)}`,
      overflow: 'hidden',
    });
    Object.assign(this.fill.style, {
      width: '0%',
      height: '100%',
      background: css(UI_PALETTE.accent),
      boxShadow: `0 0 8px ${css(UI_PALETTE.ink)}`,
    });
    bar.appendChild(this.fill);
    Object.assign(this.label.style, { fontSize: '12px', fontWeight: '600', letterSpacing: '2px', color: css(UI_PALETTE.textMuted) });
    Object.assign(this.percent.style, { fontSize: '11px', fontWeight: '700', color: css(START_MENU_PALETTE.badgeText) });
    this.label.textContent = t('loading_title');
    this.root.append(title, bar, this.label, this.percent);
    parent.appendChild(this.root);
  }

  /** Progress shown now (0–1), for tests. */
  public get progress(): number {
    return this.shown;
  }

  /** Runs the steps in order; the bar moves by each step's weight. */
  public async run(steps: readonly PreloadStep[]): Promise<void> {
    const total = steps.reduce((sum, step) => sum + step.weight, 0) || 1;
    let done = 0;
    for (const step of steps) {
      this.label.textContent = t(step.label);
      const base = done;
      await step.run((fraction) => this.set((base + step.weight * Math.min(1, Math.max(0, fraction))) / total));
      done += step.weight;
      this.set(done / total);
      await nextFrame();
    }
  }

  /** Fades the loading screen out and removes it. */
  public hide(): Promise<void> {
    return new Promise((resolve) => {
      gsap.to(this.root, {
        opacity: 0,
        duration: 0.45,
        ease: 'power1.out',
        onComplete: () => {
          this.root.remove();
          resolve();
        },
      });
    });
  }

  private set(fraction: number): void {
    this.shown = Math.max(this.shown, fraction);
    this.fill.style.width = `${(this.shown * 100).toFixed(1)}%`;
    this.percent.textContent = `${Math.round(this.shown * 100)}%`;
  }
}
