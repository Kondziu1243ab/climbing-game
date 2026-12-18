import { UI_PALETTE } from '../art/palette';
import gsap from 'gsap';
import { Container, Graphics, Text } from 'pixi.js';
import { UI_FONT } from '../app/fonts';

const FONT_FAMILY = UI_FONT;

export interface PillButtonOptions {
  width: number;
  height?: number;
  fontSize?: number;
}

/**
 * Rounded text button with hover and press feedback.
 * The pivot is the centre, so `position` always refers to the middle of the button.
 */
export class PillButton extends Container {
  private readonly bg = new Graphics();
  private readonly labelText: Text;
  private boxWidth: number;
  private boxHeight: number;
  private active = false;

  constructor(text: string, onTap: () => void, options: PillButtonOptions) {
    super();
    this.boxWidth = options.width;
    this.boxHeight = options.height ?? 40;

    this.labelText = new Text({
      text,
      style: {
        fontFamily: FONT_FAMILY,
        fontSize: options.fontSize ?? 13,
        fontWeight: '700',
        fill: UI_PALETTE.textSoft,
        letterSpacing: 0.8,
      },
    });
    this.labelText.anchor.set(0.5);

    this.addChild(this.bg, this.labelText);
    this.eventMode = 'static';
    this.cursor = 'pointer';

    this.on('pointertap', () => onTap());
    this.on('pointerover', () => {
      gsap.to(this.scale, { x: 1.04, y: 1.04, duration: 0.15, ease: 'power2.out' });
    });
    this.on('pointerout', () => {
      gsap.to(this.scale, { x: 1, y: 1, duration: 0.2, ease: 'power2.out' });
    });
    this.on('pointerdown', () => {
      gsap.to(this.scale, { x: 0.96, y: 0.96, duration: 0.08 });
    });
    this.on('pointerupoutside', () => {
      gsap.to(this.scale, { x: 1, y: 1, duration: 0.15 });
    });

    this.redraw();
  }

  public setLabel(text: string): void {
    this.labelText.text = text;
  }

  public setBox(width: number, height: number): void {
    this.boxWidth = width;
    this.boxHeight = height;
    this.redraw();
  }

  public setActive(active: boolean): void {
    this.active = active;
    this.redraw();
  }

  private redraw(): void {
    this.pivot.set(this.boxWidth / 2, this.boxHeight / 2);

    this.bg
      .clear()
      .roundRect(0, 0, this.boxWidth, this.boxHeight, this.boxHeight / 2)
      .fill({
        color: this.active ? UI_PALETTE.buttonActive : UI_PALETTE.button,
        alpha: this.active ? 0.95 : 0.85,
      })
      .stroke({
        width: this.active ? 2 : 1.2,
        color: this.active ? UI_PALETTE.buttonStrokeActive : UI_PALETTE.buttonStroke,
      });

    this.labelText.position.set(this.boxWidth / 2, this.boxHeight / 2);
    this.labelText.style.fill = this.active ? UI_PALETTE.buttonTextOnActive : UI_PALETTE.textSoft;
  }
}
