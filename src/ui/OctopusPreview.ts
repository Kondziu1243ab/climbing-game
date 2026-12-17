import { Container } from 'pixi.js';
import { HeroView } from '../hero/HeroView';

/**
 * Tank preview wrapper around the canonical HeroView ("Oktuś" / Obiekt #08)
 * for the Start Screen containment cylinder.
 */
export class OctopusPreview extends Container {
  public readonly heroView = new HeroView();

  constructor() {
    super();
    this.heroView.setAnimationState('IDLE_TANK');
    this.heroView.setAmbientDarkness(0.35);
    this.heroView.scale.set(1.48);
    this.addChild(this.heroView);
  }

  public lookAt(globalX: number, globalY: number): void {
    this.heroView.lookAtGlobal(globalX, globalY);
  }

  public setSquashStretch(scaleX: number, scaleY: number): void {
    this.heroView.scale.set(1.48 * scaleX, 1.48 * scaleY);
  }

  public update(dt: number): void {
    this.heroView.update(dt);
  }

  public override destroy(options?: Parameters<Container['destroy']>[0]): void {
    const resolvedOptions =
      typeof options === 'boolean' ? options : { children: true, ...options };
    super.destroy(resolvedOptions);
  }
}
