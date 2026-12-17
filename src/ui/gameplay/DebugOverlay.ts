import { Container, Graphics, Text } from 'pixi.js';
import type { Player } from '../../entities/Player';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';

/**
 * Debug view: the three concentric hitboxes (§7.1), velocity vector and surface normal
 * in world space, plus a text panel with state and timers in screen space.
 */
export class DebugOverlay {
  public readonly world = new Container();
  public readonly screen = new Container();
  private readonly hitboxes = new Graphics();
  private readonly vectors = new Graphics();
  private readonly panelBg = new Graphics();
  private readonly text = new Text({
    text: '',
    style: { fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 11, fill: 0xd1fae5, lineHeight: 14 },
  });
  private textTimer = 0;
  private fps = 60;

  constructor() {
    // Hitboxes drawn once around (0, 0) and moved with the player.
    this.hitboxes
      .circle(0, 0, C.PLAYER_PICKUP_R)
      .stroke({ width: 1, color: 0xfacc15, alpha: 0.8 })
      .circle(0, 0, C.PLAYER_PHYSICS_R)
      .stroke({ width: 1.5, color: 0x22d3ee })
      .circle(0, 0, C.PLAYER_HURTBOX_R)
      .stroke({ width: 1.5, color: 0xf43f5e });
    this.world.addChild(this.hitboxes, this.vectors);

    this.screen.addChild(this.panelBg, this.text);
    this.text.position.set(8, 6);
    this.setVisible(false);
  }

  public get visible(): boolean {
    return this.world.visible;
  }

  public setVisible(visible: boolean): void {
    this.world.visible = visible;
    this.screen.visible = visible;
  }

  public update(player: Player, realDt: number, timeScale: number, extra: string): void {
    if (!this.visible) return;
    const body = player.body;
    this.hitboxes.position.set(body.position.x, body.position.y);

    const scale = 0.12;
    this.vectors
      .clear()
      .moveTo(body.position.x, body.position.y)
      .lineTo(body.position.x + body.velocity.x * scale, body.position.y + body.velocity.y * scale)
      .stroke({ width: 2, color: 0x4ade80 });
    if (body.state === 'ATTACHED') {
      this.vectors
        .moveTo(body.position.x, body.position.y)
        .lineTo(body.position.x + body.surfaceNormal.x * 30, body.position.y + body.surfaceNormal.y * 30)
        .stroke({ width: 2, color: 0xe879f9 });
    }

    if (realDt > 0) this.fps += (1 / realDt - this.fps) * 0.1;
    this.textTimer -= realDt;
    if (this.textTimer > 0) return;
    this.textTimer = 0.1;

    const speed = Math.hypot(body.velocity.x, body.velocity.y);
    this.text.text = [
      `state     ${body.state}`,
      `pos       ${body.position.x.toFixed(1)}, ${body.position.y.toFixed(1)}`,
      `vel       ${body.velocity.x.toFixed(0)}, ${body.velocity.y.toFixed(0)}  |v| ${speed.toFixed(0)}`,
      `ink       ${player.ink.toFixed(1)}${player.infiniteInk ? ' (∞)' : ''}`,
      `hp        ${player.hp}/${player.maxHp}${player.godMode ? ' (god)' : ''}`,
      `reattach  ${player.reattachCooldown.toFixed(2)} s`,
      `slow-mo   ${player.slowmoBudget.toFixed(2)} s   time×${timeScale.toFixed(2)}`,
      `invuln    ${player.invulnerabilityTimer.toFixed(2)} s  hitstun ${player.hitstunTimer.toFixed(2)} s`,
      `jumps ${player.stats.jumps}  shrimps ${player.stats.shrimps}  hits ${player.stats.hits}`,
      `fps       ${this.fps.toFixed(0)}`,
      extra,
    ].join('\n');
    this.panelBg
      .clear()
      .roundRect(0, 0, this.text.width + 16, this.text.height + 12, 8)
      .fill({ color: 0x020617, alpha: 0.75 });
  }

  public destroy(): void {
    this.world.destroy({ children: true });
    this.screen.destroy({ children: true });
  }
}
