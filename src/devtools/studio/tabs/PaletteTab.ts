import { Container, Graphics } from 'pixi.js';
import { HAZARD_PALETTE, SURFACE_PALETTE, UI_PALETTE } from '../../../art/palette';
import { label, type StudioTab, type TabHost } from '../studioKit';

/** Colour tokens: the game's global palette and the level's own. */
export class PaletteTab implements StudioTab {
  constructor(private readonly host: TabHost) {}

  public update(): void {}
  public destroy(): void {}

  public build(width: number): number {
    const content = this.host.content;
    let y = 0;
    const heading = (text: string) => {
      const h = label(text, 11, UI_PALETTE.accent);
      h.position.set(0, y);
      content.addChild(h);
      y += 18;
    };
    const swatchRow = (name: string, colors: [string, number][]) => {
      const row = new Container();
      row.position.set(0, y);
      row.addChild(label(name, 10, UI_PALETTE.text));
      const size = Math.max(10, Math.min(30, (width - 90) / colors.length - 4));
      colors.forEach(([key, color], i) => {
        const x = 90 + i * (size + 4);
        row.addChild(new Graphics().roundRect(x, 0, size, size, 4).fill({ color }).stroke({ width: 1, color: 0xffffff, alpha: 0.15 }));
        const k = label(key.slice(0, 5), 7, UI_PALETTE.textMuted);
        k.position.set(x, size + 1);
        row.addChild(k);
      });
      content.addChild(row);
      y += size + 16;
    };

    for (const group of this.host.level.studio?.palette() ?? []) {
      heading(group.title);
      for (const row of group.rows) swatchRow(row.name, row.colors);
      y += 6;
    }
    heading('Powierzchnie (wspólne)');
    for (const [id, p] of Object.entries(SURFACE_PALETTE)) swatchRow(id, Object.entries(p));
    y += 6;
    heading('Przeszkody i UI (wspólne)');
    swatchRow('hazards', Object.entries(HAZARD_PALETTE).slice(0, 7));
    swatchRow('', Object.entries(HAZARD_PALETTE).slice(7));
    swatchRow('UI', Object.entries(UI_PALETTE));
    return y;
  }
}
