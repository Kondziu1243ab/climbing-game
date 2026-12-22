import { Container, Sprite } from 'pixi.js';
import { prefersReducedMotion } from '../../../anim/motion';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import type { ScriptAction } from '../../../game/script/LevelScript';
import type { Vec2 } from '../../../physics/types';
import type { CreatureTextures } from '../art/creatureTextures';
import type { LifeTextures } from '../art/lifeTextures';
import { REEF_ART as C } from '../art/reefPalette';
import { WINDOW_Y } from '../data/level3Rocks';
import { MorayRig, SPINE_POINTS } from './MorayRig';

/** The probe falls onto its spot this long after the start, from this high. */
const FALL_S = 1.4;
const FALL_FROM = 420;
/** A moray's lunge: out, hold, back. */
const OUT_S = 0.3;
const HOLD_S = 0.3;
const BACK_S = 0.55;
/** Only the way out draws the camera back this far. */
const WAY_OUT_ZOOM = 0.8;
/** The far red lamp that warns of the gate. */
const LAMP_AT: Vec2 = { x: 300, y: -17120 };

interface Lunge {
  from: Vec2;
  to: Vec2;
  t: number;
}

/**
 * The told moments of Level 3 (plan 14 §4), view only: the probe falls in and the moray's jaws take
 * it, jaws strike the closing crevice, light floods through the window, a red lamp blinks far ahead,
 * the broken collar drops as the moray leaves, and a ship's shadow slides over at the way out.
 * Time is world time: everything stands still with the game.
 */
export class ReefCutscenes {
  public readonly container = new Container({ label: 'reef-cutscenes' });
  private readonly probe: Sprite;
  private readonly rig: MorayRig;
  private readonly light: Sprite;
  private readonly lamp: Sprite;
  private readonly collar: Sprite[];
  private readonly hull: Sprite;
  private readonly spine: Vec2[] = Array.from({ length: SPINE_POINTS }, () => ({ x: 0, y: 0 }));
  private lunge: Lunge | null = null;
  private fallT = Infinity;
  private lightT = Infinity;
  private lampT = Infinity;
  private collarT = Infinity;
  private hullT = Infinity;
  private collarAt: Vec2 = { x: 0, y: 0 };
  private hullY = 0;

  constructor(
    private readonly runtime: GameplayRuntime,
    creatures: CreatureTextures,
    life: LifeTextures,
    private readonly probeAt: Vec2 | null,
  ) {
    this.probe = new Sprite({ texture: life.probe, visible: !!probeAt });
    this.rig = new MorayRig(creatures);
    this.light = new Sprite({ texture: creatures.puff, anchor: 0.5, x: 225, y: WINDOW_Y - 120, blendMode: 'add', visible: false });
    this.lamp = new Sprite({ texture: creatures.puff, anchor: 0.5, x: LAMP_AT.x, y: LAMP_AT.y, tint: C.collar, visible: false });
    this.collar = [0, 1].map(() => new Sprite({ texture: creatures.collar, anchor: 0.5, visible: false }));
    this.hull = new Sprite({ texture: life.hull, tint: 0x06212e, visible: false });
    this.rig.visible = false;
    this.container.addChild(this.probe, this.light, this.lamp, this.rig.body, this.rig.glow, ...this.collar, this.hull);
    this.placeProbe(0);
  }

  /** The start: the probe comes down from above. */
  public dropProbe(): void {
    this.fallT = prefersReducedMotion() ? Infinity : 0;
  }

  /** The jaws close on the probe. */
  public crushProbe(): void {
    this.fallT = Infinity;
    this.placeProbe(0);
    this.probe.rotation = 0.22;
    if (this.probeAt) this.strike({ x: this.probeAt.x - 300, y: this.probeAt.y - 90 }, { x: this.probeAt.x - 26, y: this.probeAt.y - 14 });
  }

  public onScriptAction(action: ScriptAction, instant: boolean): void {
    if (instant) return;
    if (action.type === 'door' && !action.open) {
      const door = this.runtime.level.doors?.find((d) => d.id === action.id);
      // The crevice out of the lair: the jaws are right behind.
      if (door && door.shape.y > -5000) {
        const x = door.shape.x + door.shape.w / 2;
        this.strike({ x: x - 60, y: door.shape.y + 320 }, { x, y: door.shape.y + door.shape.h + 14 });
      }
    } else if (action.type === 'whiteOut') this.lightT = 0;
    else if (action.type === 'sfx' && action.sound === 'power_down') this.lampT = 0;
    else if (action.type === 'morayLeave') {
      const moray = this.runtime.reef?.hunters.find((h) => h.present && h.def.id === action.id);
      if (moray) {
        this.collarAt = { x: moray.head.x, y: moray.head.y };
        this.collarT = 0;
      }
    } else if (action.type === 'zoom' && action.to < WAY_OUT_ZOOM) {
      // The camera draws back at the way out: the ship comes over.
      this.hullY = this.runtime.player.body.position.y;
      this.hullT = 0;
    }
  }

  public update(dt: number): void {
    if (this.fallT < FALL_S) {
      this.fallT += dt;
      this.placeProbe(1 - Math.min(1, this.fallT / FALL_S));
    }
    this.showLunge(dt);
    this.lightT += dt;
    // The light of the window washes outward and fades.
    this.light.visible = this.lightT < 2;
    this.light.scale.set(2 + this.lightT * 9);
    this.light.alpha = Math.max(0, 1 - this.lightT / 2) * 0.8;
    this.lampT += dt;
    this.lamp.visible = this.lampT < 2.6;
    this.lamp.scale.set(1.2);
    this.lamp.alpha = Math.max(0, Math.sin(this.lampT * Math.PI * 1.5)) * 0.85;
    this.collarT += dt;
    this.collar.forEach((half, i) => {
      half.visible = this.collarT < 1.6;
      const side = i ? 1 : -1;
      half.position.set(this.collarAt.x + side * (8 + this.collarT * 60), this.collarAt.y - 70 * this.collarT + 190 * this.collarT * this.collarT);
      half.rotation = side * this.collarT * 5;
      half.scale.set(1, 0.55);
      half.alpha = Math.max(0, 1 - this.collarT / 1.6);
    });
    this.hullT += dt;
    this.hull.visible = Number.isFinite(this.hullT);
    if (this.hull.visible) {
      const k = prefersReducedMotion() ? 1 : Math.min(1, this.hullT / 2.6);
      this.hull.position.set(560 - 340 * k, this.hullY - 560 + 170 * k);
      this.hull.alpha = Math.min(0.85, this.hullT);
    }
  }

  /** A restart: nothing is in the middle of happening. */
  public reset(): void {
    this.lunge = null;
    this.rig.visible = false;
    this.fallT = this.lightT = this.lampT = this.collarT = this.hullT = Infinity;
    this.placeProbe(0);
    this.update(0);
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }

  private placeProbe(up: number): void {
    if (!this.probeAt) return;
    this.probe.position.set(this.probeAt.x + up * 40, this.probeAt.y - up * up * FALL_FROM);
    this.probe.rotation = up * 0.8;
  }

  private strike(from: Vec2, to: Vec2): void {
    if (!prefersReducedMotion()) this.lunge = { from, to, t: 0 };
  }

  private showLunge(dt: number): void {
    const l = this.lunge;
    if (l) l.t += dt;
    if (!l || l.t >= OUT_S + HOLD_S + BACK_S) {
      this.lunge = null;
      this.rig.visible = false;
      return;
    }
    this.rig.visible = true;
    const reach = l.t < OUT_S ? 1 - (1 - l.t / OUT_S) ** 3 : l.t < OUT_S + HOLD_S ? 1 : 1 - ((l.t - OUT_S - HOLD_S) / BACK_S) ** 2;
    const dx = l.to.x - l.from.x;
    const dy = l.to.y - l.from.y;
    const d = Math.hypot(dx, dy) || 1;
    const head = { x: l.from.x + dx * reach, y: l.from.y + dy * reach };
    this.spine.forEach((p, i) => {
      const wave = Math.sin(i * 0.6 - l.t * 16) * 7 * Math.sin((i / (SPINE_POINTS - 1)) * Math.PI);
      p.x = head.x - (dx / d) * i * 16 - (dy / d) * wave;
      p.y = head.y - (dy / d) * i * 16 + (dx / d) * wave;
    });
    this.rig.pose(this.spine, Math.atan2(dy, dx), l.t < OUT_S ? 1 : 0.1);
  }
}
