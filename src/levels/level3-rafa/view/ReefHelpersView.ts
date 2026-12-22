import { Container, Sprite, TilingSprite } from 'pixi.js';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import type { ClamCatapult } from '../../../game/reef/ClamCatapult';
import { REEF as R } from '../../../game/reef/reefConstants';
import type { RideAnimal } from '../../../game/reef/RideAnimal';
import { PHYSICS_CONSTANTS as P } from '../../../physics/constants';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import type { CreatureTextures } from '../art/creatureTextures';
import type { LifeTextures } from '../art/lifeTextures';
import { REEF_ART as C, reefLookAt } from '../art/reefPalette';
import { CAP, type ReefSurfaceTextures } from '../art/surfaceTextures';
import { WINDOW_Y } from '../data/level3Rocks';

/** How far the lid of an open clam is folded back (rad). */
const LID_OPEN = 1.95;
/** Dots of a clam's flight. */
const DOTS = 12;

interface Clam {
  root: Container;
  bowl: Container;
  lid: Container;
  arrow: Sprite;
  dots: Sprite[];
}

interface Turtle {
  root: Container;
  body: Container;
  head: Sprite;
  front: Sprite;
  rear: Sprite;
  call: Sprite;
}

interface Pearl {
  id: string;
  root: Container;
  glow: Sprite;
  y: number;
}

/**
 * The reef's helpers besides the pufferfish (plan 14 §3.2): clams that breathe, shake and snap, the
 * turtle that paddles and looks round for its rider, the hidden pearls, and the ring of the hero's
 * own glow that warns of standing still too long. Every back that holds wears the mark of a hold.
 */
export class ReefHelpersView {
  public readonly container = new Container({ label: 'reef-helpers' });
  private readonly clams = new Map<ClamCatapult, Clam>();
  private readonly turtles = new Map<RideAnimal, Turtle>();
  private readonly pearls: Pearl[] = [];
  private readonly track = new Container();
  private readonly ring: Sprite;
  private readonly halo: Sprite;
  /** In bright water a soft dark patch keeps the coral hero apart from the background. */
  private readonly shade: Sprite;
  private time = 0;

  constructor(
    private readonly runtime: GameplayRuntime,
    private readonly tex: CreatureTextures,
    private readonly life: LifeTextures,
    private readonly surfaces: ReefSurfaceTextures,
  ) {
    this.halo = new Sprite({ texture: tex.puff, anchor: 0.5, visible: false });
    this.shade = new Sprite({ texture: tex.puff, anchor: 0.5, visible: false, tint: 0x04202c, alpha: 0.45 });
    this.shade.scale.set((P.PLAYER_PHYSICS_R + 20) / 30);
    this.ring = new Sprite({ texture: tex.ring, anchor: 0.5, visible: false });
    this.container.addChild(this.track, this.shade, this.halo, this.ring);
    for (const s of runtime.level.secrets ?? []) {
      const root = new Container({ x: s.x, y: s.y });
      const glow = new Sprite({ texture: tex.puff, anchor: 0.5, tint: C.pearlRim, alpha: 0.5 });
      root.addChild(glow, new Sprite({ texture: life.pearl }));
      this.container.addChild(root);
      this.pearls.push({ id: s.id, root, glow, y: s.y });
    }
  }

  public update(dt: number, band: WorldBand): void {
    const hero = this.runtime.player.body.position;
    this.shade.visible = hero.y < WINDOW_Y;
    this.shade.position.set(hero.x, hero.y);
    this.time += dt;
    const reef = this.runtime.reef;
    if (!reef) return;
    for (const r of reef.rides) this.showTurtle(r, this.turtles.get(r) ?? this.buildTurtle(r), band);
    for (const c of reef.clams) this.showClam(c, this.clams.get(c) ?? this.buildClam(c), band);
    for (const p of this.pearls) {
      p.root.visible = !this.runtime.secretsFound.has(p.id) && inBand(band, p.y - 30, p.y + 30);
      p.glow.scale.set(0.55 + 0.15 * Math.sin(this.time * 3));
    }
    this.showGlow(reef.glow.level);
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }

  /** The hold mark, `w` wide, centred on x 0 with its top at y 0. */
  private cap(w: number, y: number): TilingSprite {
    const cap = new TilingSprite({ texture: this.surfaces.cap, width: w, height: CAP.h });
    cap.position.set(-w / 2, -CAP.above);
    cap.tint = reefLookAt(y).crust;
    return cap;
  }

  private buildClam(c: ClamCatapult): Clam {
    const root = new Container();
    const bowl = new Container();
    bowl.addChild(new Sprite({ texture: this.life.clamBowl }), this.cap(R.CLAM_W, c.def.y));
    const lid = new Container();
    lid.addChild(new Sprite({ texture: this.life.clamLid }));
    const arrow = new Sprite({ texture: this.life.arrow, anchor: 0.5, tint: C.clamRib });
    const from = { x: c.def.x, y: c.def.y - P.PLAYER_PHYSICS_R };
    arrow.position.set(from.x + c.dir.x * 60, from.y + c.dir.y * 60);
    arrow.rotation = Math.atan2(c.dir.y, c.dir.x);
    const dots = this.runtime.physics.predict(from, c.launch, P.PLAYER_PHYSICS_R, 0.9, DOTS).map((p) => {
      const dot = new Sprite({ texture: this.tex.puff, anchor: 0.5, x: p.x, y: p.y, tint: C.clamRib });
      dot.scale.set(0.16);
      return dot;
    });
    root.addChild(lid, bowl, ...dots, arrow);
    this.container.addChild(root);
    const view = { root, bowl, lid, arrow, dots };
    this.clams.set(c, view);
    return view;
  }

  private showClam(c: ClamCatapult, v: Clam, band: WorldBand): void {
    const { x, y, w } = c.shape;
    v.root.visible = inBand(band, y - 400, y + 40);
    if (!v.root.visible) return;
    const shake = c.state === 'charging' ? Math.sin(this.time * 55) * 3 * c.progress : 0;
    const mid = x + w / 2 + shake;
    const shut = c.state === 'shut';
    const back = c.dir.x > 0 ? -1 : 1;
    v.bowl.position.set(mid, y);
    v.lid.position.set(mid + (back * w) / 2, y - 1);
    // The lid lies toward +X from its hinge; mirrored when the hinge is on the right.
    v.lid.scale.x = -back;
    const breathe = c.state === 'open' ? Math.sin(this.time * 2 + x) * 0.06 : c.state === 'charging' ? -0.5 * c.progress : 0;
    v.lid.rotation = shut ? 0 : back * (LID_OPEN + breathe);
    // Shut, it closes over the hero.
    v.root.setChildIndex(v.lid, shut ? v.root.children.length - 1 : 0);
    v.arrow.visible = !shut;
    v.arrow.alpha = 0.4 + 0.6 * c.progress;
    for (const dot of v.dots) {
      dot.visible = !shut;
      dot.alpha = 0.35 + 0.6 * c.progress;
    }
  }

  private buildTurtle(r: RideAnimal): Turtle {
    const pts = r.track.points;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      for (let d = 0; d < len; d += 26) {
        const dot = new Sprite({ texture: this.tex.puff, anchor: 0.5, x: a.x + ((b.x - a.x) * d) / len, y: a.y + ((b.y - a.y) * d) / len, alpha: 0.35 });
        dot.scale.set(0.12);
        this.track.addChild(dot);
      }
    }
    const root = new Container();
    const body = new Container();
    const flipper = (x: number, y: number): Sprite => new Sprite({ texture: this.life.flipper, x, y });
    const rear = flipper(-26, 24);
    const front = flipper(20, 25);
    const head = new Sprite({ texture: this.life.turtleHead, x: R.TURTLE.w / 2 - 2, y: 17 });
    body.addChild(rear, head, new Sprite({ texture: this.life.turtleShell }), front);
    const call = new Sprite({ texture: this.tex.puff, anchor: 0.5, y: -40, tint: C.foam });
    root.addChild(body, this.cap(r.shape.w, r.back.y), call);
    this.container.addChild(root);
    const view = { root, body, head, front, rear, call };
    this.turtles.set(r, view);
    return view;
  }

  private showTurtle(r: RideAnimal, v: Turtle, band: WorldBand): void {
    const { x, y } = r.back;
    v.root.visible = inBand(band, y - 60, y + 80);
    if (!v.root.visible) return;
    v.root.position.set(x, y);
    const f = r.facing;
    v.body.scale.x = f;
    const moving = r.state !== 'waiting';
    const stroke = Math.sin(this.time * (moving ? 6 : 2));
    v.front.rotation = stroke * (moving ? 0.55 : 0.2);
    v.rear.rotation = -stroke * (moving ? 0.35 : 0.15);
    // Waiting for someone who is not on board, it turns its head back to look.
    const hero = this.runtime.player.body.position;
    const looks = !moving && (hero.x - x) * f < -30;
    v.head.scale.x = looks ? -1 : 1;
    v.head.x = looks ? -R.TURTLE.w / 2 + 2 : R.TURTLE.w / 2 - 2;
    v.call.visible = r.state === 'waiting' && r.along > 1;
    v.call.scale.set(0.25 + 0.08 * Math.sin(this.time * 6));
  }

  /** The ring closes in on the hero and turns red: at the end of it the moray attacks. */
  private showGlow(level: number): void {
    const on = level > 0 && !this.runtime.isFailing;
    this.ring.visible = on;
    this.halo.visible = on;
    if (!on) return;
    const { x, y } = this.runtime.player.body.position;
    const full = level >= 1;
    const color = full ? C.glowFull : C.glow;
    this.halo.position.set(x, y);
    this.halo.tint = color;
    this.halo.alpha = 0.2 + 0.45 * level;
    this.halo.scale.set((P.PLAYER_PHYSICS_R + 8 + 16 * level) / 30);
    this.ring.position.set(x, y);
    this.ring.tint = color;
    this.ring.alpha = full ? 0.6 + 0.4 * Math.sin(this.time * 30) : 0.45 + 0.55 * level;
    this.ring.scale.set((P.PLAYER_PHYSICS_R + 6 + 58 * (1 - level)) / 50);
  }
}
