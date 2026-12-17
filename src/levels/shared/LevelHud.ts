import gsap from 'gsap';
import { Container, Graphics, Text } from 'pixi.js';
import type { GameOverReason } from '../level1-laboratorium/types';
import { t } from '../../i18n';
import { drawShrimpGraphic } from './shrimpVisuals';

export interface HudCallbacks {
  onTogglePause: () => void;
  onToggleMute: () => void;
  onRestartCheckpoint: () => void;
  onRestartLevel: () => void;
  onReturnMenu: () => void;
}

/**
 * Shared gameplay HUD:
 *  - Top dark pill (depth m, HP hearts, #2CE8F5 ink bar, pause & mute buttons)
 *  - Tutorial hint ("Przeciągnij i puść") fading after first shot
 *  - Bulkhead proximity warning indicator at bottom edge
 *  - Checkpoint toast
 *  - Pause & Game Over overlays with vertical progress bar
 */
export class LevelHud extends Container {
  private readonly callbacks: HudCallbacks;

  private readonly topBar = new Container();
  private readonly topBg = new Graphics();
  private readonly depthText: Text;
  private readonly heartsGfx = new Graphics();
  private readonly inkBg = new Graphics();
  private readonly inkFill = new Graphics();
  private readonly pauseBtn = new Container();
  private readonly muteBtn = new Container();
  private readonly muteLabel: Text;

  private readonly shrimpPill = new Container();
  private readonly shrimpBg = new Graphics();
  private readonly shrimpIcon: Graphics;
  private readonly shrimpText: Text;

  private readonly tutorialHint = new Container();
  private readonly chaseWarning = new Container();
  private readonly checkpointToast = new Container();
  private readonly modalOverlay = new Container();
  private readonly modalBackdrop = new Graphics();
  private readonly modalCard = new Container();

  private lastRenderedDepth = -1;
  private lastHp = -1;
  private lastMaxHp = -1;
  private lastInkRatio = -1;
  private lastShrimps = -1;
  private lastTotalShrimps = -1;
  private shrimpPopTween: gsap.core.Tween | null = null;
  private readonly tweens: gsap.core.Tween[] = [];

  constructor(callbacks: HudCallbacks) {
    super();
    this.callbacks = callbacks;

    this.depthText = new Text({
      text: '3000 m',
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 16,
        fontWeight: '800',
        fill: 0xe0f2fe,
      },
    });
    this.depthText.anchor.set(0, 0.5);

    this.muteLabel = new Text({
      text: '🔊',
      style: { fontFamily: 'system-ui, sans-serif', fontSize: 14, fill: 0xe0f2fe },
    });
    this.muteLabel.anchor.set(0.5);

    this.shrimpIcon = drawShrimpGraphic(new Graphics(), { withAura: false, scale: 0.72 });
    this.shrimpIcon.position.set(18, 13);

    this.shrimpText = new Text({
      text: '0 / 0',
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 12.5,
        fontWeight: '800',
        fill: 0xffe2b8,
      },
    });
    this.shrimpText.anchor.set(0, 0.5);
    this.shrimpText.position.set(34, 13);

    this.buildTopBar();
    this.buildShrimpPill();
    this.buildTutorialHint();
    this.buildChaseWarning();
    this.buildCheckpointToast();
    this.buildModalBase();

    this.addChild(
      this.topBar,
      this.shrimpPill,
      this.tutorialHint,
      this.chaseWarning,
      this.checkpointToast,
      this.modalOverlay,
    );
  }

  public layout(width: number, height: number, stageX: number, stageWidth: number): void {
    const barW = Math.min(410, stageWidth - 24);
    const barX = stageX + (stageWidth - barW) * 0.5;
    this.topBar.position.set(barX, 14);

    this.topBg.clear();
    this.topBg
      .roundRect(0, 0, barW, 44, 22)
      .fill({ color: 0x060e18, alpha: 0.72 })
      .stroke({ width: 1.5, color: 0x38bdf8, alpha: 0.35 });

    this.depthText.position.set(16, 22);
    this.heartsGfx.position.set(92, 22);
    this.inkBg.position.set(Math.max(166, barW - 178), 16);
    this.inkFill.position.set(Math.max(166, barW - 178), 16);

    this.muteBtn.position.set(barW - 56, 22);
    this.pauseBtn.position.set(barW - 24, 22);

    this.shrimpPill.position.set(barX, 64);

    this.tutorialHint.position.set(width * 0.5, height * 0.54);
    this.chaseWarning.position.set(width * 0.5, height - 26);
    this.checkpointToast.position.set(width * 0.5, 104);

    this.modalBackdrop.clear();
    this.modalBackdrop
      .rect(0, 0, width, height)
      .fill({ color: 0x02060d, alpha: 0.78 });
    this.modalCard.position.set(width * 0.5, height * 0.5);
  }

  public updateStats(
    depthMeters: number,
    hp: number,
    maxHp: number,
    inkRatio: number,
    isMuted: boolean,
    shrimpsCollected = 0,
    totalShrimps = 0,
  ): void {
    const intDepth = Math.round(depthMeters);
    if (intDepth !== this.lastRenderedDepth) {
      this.lastRenderedDepth = intDepth;
      this.depthText.text = `${intDepth} m`;
    }

    if (hp !== this.lastHp || maxHp !== this.lastMaxHp) {
      this.lastHp = hp;
      this.lastMaxHp = maxHp;
      this.redrawHearts(hp, maxHp);
    }

    const clampedInk = Math.max(0, Math.min(1, inkRatio));
    if (Math.abs(clampedInk - this.lastInkRatio) > 0.005) {
      this.lastInkRatio = clampedInk;
      this.redrawInkBar(clampedInk);
    }

    this.muteLabel.text = isMuted ? '🔇' : '🔊';

    if (shrimpsCollected !== this.lastShrimps || totalShrimps !== this.lastTotalShrimps) {
      const increased = this.lastShrimps !== -1 && shrimpsCollected > this.lastShrimps;
      this.lastShrimps = shrimpsCollected;
      this.lastTotalShrimps = totalShrimps;
      this.shrimpText.text =
        totalShrimps > 0 ? `${shrimpsCollected} / ${totalShrimps}` : `${shrimpsCollected}`;
      this.redrawShrimpPillBg();

      if (increased) {
        this.shrimpPopTween?.kill();
        this.shrimpPopTween = gsap.fromTo(
          this.shrimpIcon.scale,
          { x: 1.08, y: 1.08 },
          { x: 0.72, y: 0.72, duration: 0.28, ease: 'back.out(2.2)' },
        );
      }
    }
  }

  public setTutorialVisible(visible: boolean): void {
    if (!visible && this.tutorialHint.visible) {
      this.tweens.push(
        gsap.to(this.tutorialHint, {
          alpha: 0,
          duration: 0.25,
          onComplete: () => {
            this.tutorialHint.visible = false;
          },
        }),
      );
    } else if (visible) {
      this.tutorialHint.visible = true;
      this.tutorialHint.alpha = 1;
    }
  }

  public setChaseWarning(visible: boolean, elapsed: number): void {
    this.chaseWarning.visible = visible;
    if (visible) {
      this.chaseWarning.alpha = 0.65 + 0.35 * Math.sin(elapsed * 12);
    }
  }

  public showCheckpointToast(): void {
    this.checkpointToast.visible = true;
    this.checkpointToast.alpha = 0;
    this.checkpointToast.y = 96;
    this.tweens.push(
      gsap.to(this.checkpointToast, {
        alpha: 1,
        y: 104,
        duration: 0.3,
        ease: 'power2.out',
        onComplete: () => {
          this.tweens.push(
            gsap.to(this.checkpointToast, {
              alpha: 0,
              duration: 0.4,
              delay: 1.5,
              onComplete: () => {
                this.checkpointToast.visible = false;
              },
            }),
          );
        },
      }),
    );
  }

  public showPauseModal(): void {
    this.clearModalCard();
    this.modalOverlay.visible = true;

    const cardBg = new Graphics()
      .roundRect(-150, -120, 300, 240, 14)
      .fill(0x0b1624)
      .stroke({ width: 2, color: 0x38bdf8, alpha: 0.6 });

    const title = new Text({
      text: t('hud_pause'),
      style: { fontFamily: 'system-ui, sans-serif', fontSize: 22, fontWeight: '800', fill: 0xf0f9ff },
    });
    title.anchor.set(0.5);
    title.position.set(0, -78);

    const resumeBtn = this.createModalButton(t('hud_resume'), 0, -20, 0x0ea5e9, () => {
      this.hideModal();
      this.callbacks.onTogglePause();
    });
    const restartBtn = this.createModalButton(t('hud_restartFromStart'), 0, 34, 0x1e293b, () => {
      this.hideModal();
      this.callbacks.onRestartLevel();
    });
    const menuBtn = this.createModalButton(t('hud_mainMenu'), 0, 88, 0x1e293b, () => {
      this.hideModal();
      this.callbacks.onReturnMenu();
    });

    this.modalCard.addChild(cardBg, title, resumeBtn, restartBtn, menuBtn);
  }

  public showGameOverModal(
    reason: GameOverReason,
    depthMeters: number,
    hasCheckpoint: boolean,
  ): void {
    this.clearModalCard();
    this.modalOverlay.visible = true;

    const cardBg = new Graphics()
      .roundRect(-165, -175, 330, 350, 16)
      .fill(0x0b1624)
      .stroke({ width: 2, color: 0xff3b30, alpha: 0.75 });

    const titleText =
      reason === 'bulkhead_caught' ? t('hud_caughtInBulkhead') : t('hud_outOfStamina');
    const title = new Text({
      text: titleText,
      style: { fontFamily: 'system-ui, sans-serif', fontSize: 22, fontWeight: '800', fill: 0xfca5a5 },
    });
    title.anchor.set(0.5);
    title.position.set(0, -135);

    const reachedText = new Text({
      text: `Osiągnięta głębokość: ${Math.round(depthMeters)} m`,
      style: { fontFamily: 'system-ui, sans-serif', fontSize: 14, fontWeight: '600', fill: 0xbae6fd },
    });
    reachedText.anchor.set(0.5);
    reachedText.position.set(0, -100);

    // Vertical progress bar (3000 m -> 2000 m)
    const progRatio = Math.max(0, Math.min(1, (3000 - depthMeters) / 1000));
    const barGfx = new Graphics()
      .roundRect(-115, -72, 230, 10, 5)
      .fill(0x1e293b)
      .roundRect(-115, -72, Math.max(8, 230 * progRatio), 10, 5)
      .fill(0x38bdf8);

    this.modalCard.addChild(cardBg, title, reachedText, barGfx);

    let btnY = -22;
    if (hasCheckpoint) {
      const cpBtn = this.createModalButton(t('hud_fromCheckpoint'), 0, btnY, 0x0ea5e9, () => {
        this.hideModal();
        this.callbacks.onRestartCheckpoint();
      });
      this.modalCard.addChild(cpBtn);
      btnY += 54;
    }

    const restartBtn = this.createModalButton(
      t('hud_restartFromStart'),
      0,
      btnY,
      hasCheckpoint ? 0x1e293b : 0x0ea5e9,
      () => {
        this.hideModal();
        this.callbacks.onRestartLevel();
      },
    );
    const menuBtn = this.createModalButton(t('hud_mainMenu'), 0, btnY + 54, 0x1e293b, () => {
      this.hideModal();
      this.callbacks.onReturnMenu();
    });

    this.modalCard.addChild(restartBtn, menuBtn);
  }

  public hideModal(): void {
    this.modalOverlay.visible = false;
  }

  private clearModalCard(): void {
    const removed = this.modalCard.removeChildren();
    for (const child of removed) {
      child.destroy({ children: true });
    }
  }

  private createModalButton(
    label: string,
    x: number,
    y: number,
    fillColor: number,
    onTap: () => void,
  ): Container {
    const btn = new Container();
    btn.position.set(x, y);
    btn.eventMode = 'static';
    btn.cursor = 'pointer';

    const bg = new Graphics()
      .roundRect(-130, -20, 260, 40, 10)
      .fill(fillColor)
      .stroke({ width: 1.5, color: 0x38bdf8, alpha: 0.65 });

    const txt = new Text({
      text: label,
      style: { fontFamily: 'system-ui, sans-serif', fontSize: 13, fontWeight: '700', fill: 0xf0f9ff },
    });
    txt.anchor.set(0.5);

    btn.addChild(bg, txt);
    btn.on('pointertap', (e) => {
      e.stopPropagation();
      onTap();
    });
    return btn;
  }

  private buildTopBar(): void {
    this.inkBg
      .roundRect(0, 0, 92, 12, 6)
      .fill(0x0f172a)
      .stroke({ width: 1, color: 0x334155 });

    this.muteBtn.eventMode = 'static';
    this.muteBtn.cursor = 'pointer';
    this.muteBtn.addChild(
      new Graphics().circle(0, 0, 14).fill({ color: 0x0f172a, alpha: 0.8 }),
      this.muteLabel,
    );
    this.muteBtn.on('pointertap', (e) => {
      e.stopPropagation();
      this.callbacks.onToggleMute();
    });

    this.pauseBtn.eventMode = 'static';
    this.pauseBtn.cursor = 'pointer';
    const pauseIcon = new Graphics()
      .circle(0, 0, 14)
      .fill({ color: 0x0f172a, alpha: 0.8 })
      .rect(-4, -5, 3, 10)
      .fill(0xe0f2fe)
      .rect(1, -5, 3, 10)
      .fill(0xe0f2fe);
    this.pauseBtn.addChild(pauseIcon);
    this.pauseBtn.on('pointertap', (e) => {
      e.stopPropagation();
      this.callbacks.onTogglePause();
    });

    this.topBar.addChild(
      this.topBg,
      this.depthText,
      this.heartsGfx,
      this.inkBg,
      this.inkFill,
      this.muteBtn,
      this.pauseBtn,
    );
  }

  private redrawHearts(hp: number, maxHp: number): void {
    this.heartsGfx.clear();
    for (let i = 0; i < maxHp; i++) {
      const filled = i < hp;
      const x = i * 17;
      // Cute mini-heart / glowing life icon
      this.heartsGfx
        .circle(x - 2.6, -1.5, 3.2)
        .circle(x + 2.6, -1.5, 3.2)
        .poly([x - 5.5, -0.5, x + 5.5, -0.5, x, 5.5])
        .fill(filled ? 0xf43f5e : 0x1e293b)
        .stroke({ width: 1.2, color: filled ? 0xfda4af : 0x475569 });
      if (filled) {
        this.heartsGfx.circle(x - 2.5, -2.5, 1.1).fill({ color: 0xffe4e6, alpha: 0.85 });
      }
    }
  }

  private redrawInkBar(ratio: number): void {
    this.inkFill.clear();
    if (ratio <= 0.005) return;
    const w = Math.max(6, 90 * ratio);
    const color = ratio <= 0.35 ? 0xfbbf24 : 0x2ce8f5;
    this.inkFill.roundRect(1, 1, w, 10, 5).fill(color);
  }

  private buildShrimpPill(): void {
    this.shrimpPill.addChild(this.shrimpBg, this.shrimpIcon, this.shrimpText);
    this.redrawShrimpPillBg();
  }

  private redrawShrimpPillBg(): void {
    const pillW = Math.max(74, 34 + this.shrimpText.width + 12);
    this.shrimpBg.clear();
    this.shrimpBg
      .roundRect(0, 0, pillW, 26, 13)
      .fill({ color: 0x060e18, alpha: 0.72 })
      .stroke({ width: 1.5, color: 0xff9e7d, alpha: 0.45 });
  }

  private buildTutorialHint(): void {
    const bg = new Graphics()
      .roundRect(-105, -20, 210, 40, 20)
      .fill({ color: 0x060e18, alpha: 0.78 })
      .stroke({ width: 1.5, color: 0x38bdf8, alpha: 0.6 });
    const txt = new Text({
      text: 'Przeciągnij i puść',
      style: { fontFamily: 'system-ui, sans-serif', fontSize: 14, fontWeight: '700', fill: 0xe0f2fe },
    });
    txt.anchor.set(0.5);
    this.tutorialHint.addChild(bg, txt);
  }

  private buildChaseWarning(): void {
    const bg = new Graphics()
      .roundRect(-96, -14, 192, 28, 14)
      .fill({ color: 0x7f1d1d, alpha: 0.9 })
      .stroke({ width: 1.5, color: 0xff3b30 })
      // Discreet warning triangle + bulkhead icon
      .poly([-78, 5, -72, -6, -66, 5])
      .fill(0xffd13b)
      .rect(68, -5, 10, 10)
      .stroke({ width: 1.5, color: 0xfecaca });
    const txt = new Text({
      text: 'GRODZIE TUŻ POD TOBĄ',
      style: { fontFamily: 'system-ui, sans-serif', fontSize: 10.5, fontWeight: '800', fill: 0xfecaca },
    });
    txt.anchor.set(0.5);
    this.chaseWarning.addChild(bg, txt);
    this.chaseWarning.visible = false;
  }

  private buildCheckpointToast(): void {
    const bg = new Graphics()
      .roundRect(-115, -16, 230, 32, 16)
      .fill({ color: 0x064e3b, alpha: 0.9 })
      .stroke({ width: 1.5, color: 0x34d399 });
    const txt = new Text({
      text: '✓ PUNKT KONTROLNY (2200 m)',
      style: { fontFamily: 'system-ui, sans-serif', fontSize: 12, fontWeight: '700', fill: 0xd1fae5 },
    });
    txt.anchor.set(0.5);
    this.checkpointToast.addChild(bg, txt);
    this.checkpointToast.visible = false;
  }

  private buildModalBase(): void {
    this.modalOverlay.eventMode = 'static';
    this.modalOverlay.visible = false;
    this.modalOverlay.addChild(this.modalBackdrop, this.modalCard);
  }

  public override destroy(options?: Parameters<Container['destroy']>[0]): void {
    this.shrimpPopTween?.kill();
    for (const t of this.tweens) t.kill();
    this.tweens.length = 0;
    super.destroy(options);
  }
}
