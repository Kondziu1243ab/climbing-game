import { Container, NineSliceSprite, Sprite, Text } from 'pixi.js';
import { UI_FONT } from '../../../app/fonts';
import type { TextureFactory } from '../../../art/TextureFactory';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { fittingTextures, SCREEN_SLICE } from '../art/fittingTextures';
import { FITTING_PALETTE } from '../art/labPalette';
import type { LabBackdropDef } from '../data/level1Backdrop';

const SCREEN_H = 26;
const SCREEN_MIN_W = 92;

/**
 * Tanks of the other specimens, feeding tubes, status screens and outer portholes in the art look
 * (plan 12, H–I). The greybox twins live in `LabBackdropView`; the station's state and the
 * translated texts come from the scene.
 */
export class LabFittingsView {
  public readonly container = new Container({ label: 'lab-fittings' });
  private readonly parts: { view: Container; y: number }[] = [];
  private readonly screens: { box: NineSliceSprite; text: Text }[] = [];
  private readonly feedLabels: Text[] = [];

  constructor(def: LabBackdropDef, textures: TextureFactory) {
    const tex = fittingTextures(textures);
    for (const tank of def.tanks) {
      const group = this.group(tank.x, tank.y);
      const label = this.text(tank.label, 8, FITTING_PALETTE.label);
      label.position.set(10, -4.8);
      group.addChild(new Sprite({ texture: tex.tanks[tank.plankton ? 'plankton' : (tank.look ?? 'empty')] }), label);
    }
    for (const feeder of def.feeders) {
      const label = this.text('', 8, FITTING_PALETTE.feedLight);
      label.position.set(0, -76);
      this.feedLabels.push(label);
      this.group(feeder.x, feeder.y).addChild(new Sprite({ texture: tex.feeder }), label);
    }
    for (const p of def.portholes) this.group(p.x, p.y).addChild(new Sprite({ texture: tex.porthole }));
    for (const panel of def.panels) {
      const box = new NineSliceSprite({
        texture: tex.screen,
        leftWidth: SCREEN_SLICE.x,
        rightWidth: SCREEN_SLICE.x,
        topHeight: SCREEN_SLICE.y,
        bottomHeight: SCREEN_SLICE.y,
        width: SCREEN_MIN_W,
        height: SCREEN_H,
        anchor: 0.5,
      });
      const text = this.text('', 8, FITTING_PALETTE.ok);
      this.group(panel.x, panel.y).addChild(box, text);
      this.screens.push({ box, text });
    }
  }

  public setStation(text: string, color: number): void {
    for (const s of this.screens) {
      s.text.text = text;
      s.text.style.fill = color;
      s.box.width = Math.max(SCREEN_MIN_W, Math.ceil(s.text.width) + 28);
    }
  }

  public setFeedLabel(text: string): void {
    for (const label of this.feedLabels) label.text = text;
  }

  public update(band: WorldBand): void {
    for (const p of this.parts) p.view.visible = inBand(band, p.y - 100, p.y + 40);
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }

  private group(x: number, y: number): Container {
    const view = new Container({ x, y });
    this.container.addChild(view);
    this.parts.push({ view, y });
    return view;
  }

  private text(text: string, size: number, fill: number): Text {
    return new Text({ text, anchor: 0.5, style: { fontFamily: UI_FONT, fontSize: size, fontWeight: '800', fill, letterSpacing: 1 } });
  }
}
