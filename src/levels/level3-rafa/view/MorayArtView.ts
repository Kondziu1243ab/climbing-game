import { Container, Sprite } from 'pixi.js';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import type { MorayBurrows } from '../../../game/moray/MorayBurrows';
import { MORAY as M } from '../../../game/moray/morayConstants';
import type { Vec2 } from '../../../physics/types';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import type { CreatureTextures } from '../art/creatureTextures';
import { REEF_ART } from '../art/reefPalette';
import { MorayRig, SPINE_POINTS } from './MorayRig';

const DASHES = 14;

interface Wall {
  holes: Sprite[];
  /** The hole that shows up where the rock is about to burst. */
  breakout: Sprite;
  rig: MorayRig;
  eyes: [Sprite, Sprite];
  dashes: Sprite[];
  ring: Sprite;
}

/**
 * Art look of the moray in its burrows (plan 14 §3.1) and of the niches beside them: eyes open in the
 * dark, the warning line runs to the light it saw, the head shoots out jaws wide and slides back.
 * Above the darkness: all of it is warning. The chase and the arena keep the greybox for now.
 */
export class MorayArtView {
  public readonly container = new Container({ label: 'moray-art' });
  private readonly static = new Container();
  private readonly walls = new Map<MorayBurrows, Wall>();
  private readonly spine: Vec2[] = Array.from({ length: SPINE_POINTS }, () => ({ x: 0, y: 0 }));
  private time = 0;

  constructor(
    private readonly runtime: GameplayRuntime,
    private readonly tex: CreatureTextures,
  ) {
    this.container.addChild(this.static);
    for (const hide of runtime.level.hides ?? []) {
      if (hide.kind !== 'niche' || hide.shape.kind !== 'rect') continue;
      const s = hide.shape;
      this.static.addChild(new Sprite({ texture: tex.niche(s.w, s.h), x: s.x, y: s.y }));
    }
  }

  public update(dt: number, band: WorldBand): void {
    this.time += dt;
    for (const b of this.runtime.reef?.burrows ?? []) this.show(b, this.walls.get(b) ?? this.build(b), band);
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }

  private build(b: MorayBurrows): Wall {
    const hole = (x: number, y: number): Sprite => new Sprite({ texture: this.tex.burrow, x, y });
    const holes = b.def.burrows.map((h) => hole(h.x, h.y));
    const breakout = hole(0, 0);
    const rig = new MorayRig(this.tex);
    const eye = (): Sprite => new Sprite({ texture: this.tex.morayEye });
    const eyes: [Sprite, Sprite] = [eye(), eye()];
    const dashes = Array.from({ length: DASHES }, () => new Sprite({ texture: this.tex.dash, anchor: 0.5, tint: REEF_ART.warning }));
    const ring = new Sprite({ texture: this.tex.ring, anchor: 0.5, tint: REEF_ART.warning });
    this.static.addChild(...holes, breakout);
    this.container.addChild(...dashes, ring, rig.body, rig.glow, ...eyes);
    const wall = { holes, breakout, rig, eyes, dashes, ring };
    this.walls.set(b, wall);
    return wall;
  }

  private show(b: MorayBurrows, wall: Wall, band: WorldBand): void {
    b.def.burrows.forEach((h, i) => (wall.holes[i].visible = inBand(band, h.y - 40, h.y + 40)));
    const { from, target, head } = b;
    wall.breakout.visible = b.active < 0 && b.phase !== 'prowl' && inBand(band, from.y - 40, from.y + 40);
    wall.breakout.position.set(from.x, from.y);

    const near = inBand(band, Math.min(from.y, target.y) - 60, Math.max(from.y, target.y) + 60);
    const aiming = near && b.phase === 'telegraph';
    const out = near && (b.phase === 'strike' || b.phase === 'hold' || b.phase === 'retreat');
    const side = from.x < (b.def.left + b.def.right) / 2 ? 1 : -1;

    const open = Math.min(1, b.progress * 3);
    wall.eyes.forEach((eye, i) => {
      eye.visible = aiming;
      eye.position.set(from.x + side * 7, from.y + (i ? 8 : -8));
      eye.scale.set(1.25, 1.25 * open);
      eye.alpha = 0.75 + 0.25 * Math.sin(this.time * 22);
    });
    const length = Math.hypot(target.x - from.x, target.y - from.y) || 1;
    wall.dashes.forEach((dash, i) => {
      const t = (i + (this.time * 2) % 1) / DASHES;
      dash.visible = aiming && t * length > 14;
      dash.position.set(from.x + (target.x - from.x) * t, from.y + (target.y - from.y) * t);
      dash.rotation = Math.atan2(target.y - from.y, target.x - from.x);
      dash.alpha = 0.3 + 0.7 * b.progress;
    });
    wall.ring.visible = aiming;
    wall.ring.position.set(target.x, target.y);
    wall.ring.scale.set((M.HEAD_R / 50) * (1.7 - 0.7 * b.progress));
    wall.ring.alpha = 0.3 + 0.7 * b.progress;

    wall.rig.visible = out;
    if (!out) return;
    const angle = Math.atan2(target.y - from.y, target.x - from.x);
    const dx = from.x - head.x;
    const dy = from.y - head.y;
    const d = Math.hypot(dx, dy) || 1;
    this.spine.forEach((p, i) => {
      const t = i / (SPINE_POINTS - 1);
      // A wave that dies at both ends: the head leads and the tail stays in the rock.
      const wave = Math.sin(t * 9 - this.time * 14) * 7 * Math.sin(t * Math.PI) * Math.min(1, d / 160);
      p.x = head.x + dx * t - (dy / d) * wave;
      p.y = head.y + dy * t + (dx / d) * wave;
    });
    wall.rig.pose(this.spine, angle, b.phase === 'strike' ? 1 : b.phase === 'hold' ? 0.25 : 0.1, b.phase === 'retreat');
  }
}
