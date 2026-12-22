import gsap from 'gsap';
import { killTweens } from '../../../../anim/killTweens';
import { Container, Graphics, NineSliceSprite, Sprite, Texture } from 'pixi.js';
import type { AnimClock } from '../../../../anim/AnimClock';
import { hazardTextures } from '../../art/hazardTextures';
import { lightTextures } from '../../../../art/lightTextures';
import { atmosphereTextures, WATER_GLOW_RADIUS } from '../../art/atmosphereTextures';
import { WINDOW_PALETTE as P } from '../../art/labPalette';
import { scientistTextures, type ScientistTextures } from '../../art/scientistTextures';
import type { TextureFactory } from '../../../../art/TextureFactory';
import { windowRoomTextures } from '../../art/windowRoomTextures';
import { WINDOW_FRAME_SLICE, windowTextures, type WindowTextures } from '../../art/windowTextures';
import type { ScientistReaction } from '../../../../game/script/LevelScript';
import type { StationStateId } from '../../../../game/script/StationState';
import type { WorldVfx } from '../../../../vfx/WorldVfx';
import { inBand, type WorldBand } from '../../../../render/looks/worldBand';
import type { ObservationWindow } from '../../data/level1Backdrop';
import { cableRoute, pointAlong, routeLength, type RoutePoint } from './cableRoute';
import { copyPose, restPose, type RigPose } from './rigPose';
import { buildReaction, endReaction, type SceneSpots } from './scientistScenes';
import { ScientistRig, type IdleLoop } from './ScientistRig';

/** Time for the rooms' light to follow a station change (s). */
const MOOD_S = 0.6;

function lerpColor(a: number, b: number, t: number): number {
  const ch = (shift: number) => {
    const x = (a >> shift) & 0xff;
    const y = (b >> shift) & 0xff;
    return Math.round(x + (y - x) * t) << shift;
  };
  return ch(16) | ch(8) | ch(0);
}

/** Reactions after which the machinery of the room stays switched on (red). */
const PRESSES: ReadonlySet<ScientistReaction> = new Set(['pressPanel', 'cutPower', 'pressButton', 'slamConsole']);
const FRAME_PAD = 5;
const BAND_PAD = 20;
/** Cables hug the shaft walls just inside the world edge. */
const CABLE_WALL_INSET = 6;
const CABLE_LIGHT_SPEED = 650;
const CABLE_GAP = 0.12;

interface Person {
  id: string;
  rig: ScientistRig;
  rest: RigPose;
  idle: IdleLoop;
  fog: Sprite;
  /** The item once put down (mug on the desk, notes on the floor). */
  putDown: Sprite | null;
  /** Loose pages that flutter down when the notes are dropped. */
  sheets: Sprite[];
  /** 0 → 1 while the dropped things fall from the hand (x, y) to the floor. */
  fall: { t: number; x: number; y: number };
  room: Room;
}

interface Cable {
  route: RoutePoint[];
  pieces: Sprite[];
  spark: Sprite;
  flash: Sprite;
  top: number;
  bottom: number;
  state: { t: number; flash: number; lit: number };
}

interface Room {
  def: ObservationWindow;
  root: Container;
  interior: Container;
  glass: Container;
  people: Person[];
  /** Screens, panel lamps: flicker and switch to red when the machinery is pressed. */
  lights: { sprite: Sprite; idle: number }[];
  /** Blips running along the monitors' curves. */
  blips: { sprite: Sprite; x: number; y: number }[];
  /** Valve levers, the main breaker or the red button: what the hands really move. */
  handles: Sprite[];
  /** Position of the main breaker / button: 0 rest … 1 thrown. */
  thrown: { t: number };
  /** Tap ripples still spreading on the glass. */
  rings: Sprite[];
  cover: Sprite | null;
  cables: Cable[];
  on: boolean;
  flash: { a: number };
  /** The room's light spilling out into the water around the pane (plan 06), additive. */
  spill: Sprite;
}

/** How far the light of a room spills past its pane, and how bright. */
const SPILL_REACH = 1.5;
const SPILL_ALPHA = 0.5;

/**
 * Observation windows in their art look (plan 03, L1–L3, §3.5): a room behind armoured glass
 * with its machinery and the scientists as `ScientistRig`s. Everything behind the pane goes
 * through the glass filter (dimmed, cooled by the container tint) under a chrome frame, diagonal
 * reflections and the breath mist; a stencil mask keeps the people inside the window.
 *
 * Reactions are GSAP timelines on the world clock (`scientistScenes`); `instant` jumps them to
 * their end pose. The gallery panel sends light along its cables to the net housings.
 * Rooms off screen are hidden and do not run their idle loops.
 */
export class LabWindowsView {
  public readonly container = new Container({ label: 'lab-windows' });
  private readonly cablesLayer = new Container({ label: 'window-cables' });
  private readonly rooms: Room[] = [];
  private readonly people = new Map<string, Person>();
  private readonly tex: WindowTextures;
  private readonly sci: ScientistTextures;
  private readonly cableTexture: Texture;
  private readonly halo: Texture;
  private readonly waterGlow: Texture;
  private readonly point = { x: 0, y: 0 };
  private time = 0;
  private mood: number = P.filter;
  private moodFrom: number = P.filter;
  private moodTarget: number = P.filter;
  private moodT = 1;

  constructor(
    windows: readonly ObservationWindow[],
    textures: TextureFactory,
    private readonly clock: AnimClock,
    private readonly worldWidth: number,
    /** A finger hits the glass (the scene plays the knock). */
    private readonly onTap: () => void = () => {},
    /** Steam and sparks of the rooms' machinery. */
    private readonly vfx: WorldVfx | null = null,
  ) {
    this.tex = windowTextures(textures);
    this.sci = scientistTextures(textures);
    this.cableTexture = hazardTextures(textures).cable;
    this.halo = lightTextures(textures).halo;
    this.waterGlow = atmosphereTextures(textures).waterGlow;
    this.container.addChild(this.cablesLayer);
    const walls = windowRoomTextures(textures, windows);
    windows.forEach((def, i) => this.rooms.push(this.buildRoom(def, walls[i])));
  }

  /** Plays a scientist's reaction; `instant` jumps to its end pose (restarts). */
  public react(id: string, reaction: ScientistReaction, instant: boolean): void {
    const person = this.people.get(id);
    if (!person) return;
    const room = person.room;
    const pose = person.rig.pose;
    gsap.killTweensOf(pose);
    const spots = this.spots(person);
    person.rig.idle = reaction === 'idle' ? person.idle : reaction === 'runLevers' && instant ? 'tug' : 'breathe';
    if (instant) {
      endReaction(reaction, pose, spots);
      if (PRESSES.has(reaction)) this.switchOn(room, true);
      person.fall.t = 1;
      return;
    }
    const tl = this.clock.sequence();
    buildReaction(tl, reaction, pose, spots, {
      tap: () => {
        this.tapRing(person);
        this.onTap();
      },
      press: () => {
        this.switchOn(room, false);
        if (reaction === 'pressPanel') this.runCables(room);
        // The operator's switchboard sparks as the main lever goes down.
        if (reaction === 'cutPower') this.vfx?.sparks(spots.propX, room.def.y + room.def.h - 30, 8, P.spark);
      },
      flash: () => this.flashLights(room),
      pull: () => this.throwHandle(room, 0.15),
      cover: () => this.openCover(room, false),
      grab: () => void (person.rig.idle = 'tug'),
      steam: () => {
        const x = spots.propX;
        const y = room.def.y + room.def.h - 26;
        this.vfx?.puff(x, y, 0.4, -1, P.steam, 4);
      },
    });
  }

  /** Back to the start of the level (before a restart replays the script). */
  public reset(): void {
    for (const room of this.rooms) {
      gsap.killTweensOf(room.flash);
      room.flash.a = 0;
      gsap.killTweensOf(room.thrown);
      room.thrown.t = 0;
      room.on = false;
      for (const ring of room.rings) {
        killTweens([ring, ring.scale]);
        ring.destroy();
      }
      room.rings.length = 0;
      if (room.cover) {
        gsap.killTweensOf(room.cover);
        room.cover.rotation = 0;
      }
      for (const cable of room.cables) {
        gsap.killTweensOf(cable.state);
        cable.state.t = 0;
        cable.state.flash = 0;
        cable.state.lit = 0;
      }
      for (const person of room.people) {
        gsap.killTweensOf(person.rig.pose);
        copyPose(person.rig.pose, person.rest);
        person.rig.idle = person.idle;
        person.fall.t = 0;
      }
    }
  }

  /**
   * The rooms' light follows the station (L5): a cooled filter normally, red emergency light on
   * the faces in alarm / lockdown / chase, nearly dark in the blackout. Eased, never cut.
   */
  public setStation(state: StationStateId, instant = false): void {
    const target = state === 'BLACKOUT' ? P.filterDark : state === 'ALARM' || state === 'LOCKDOWN' || state === 'CHASE' ? P.filterAlarm : P.filter;
    if (target === this.moodTarget && !instant) return;
    this.moodTarget = target;
    this.moodFrom = this.mood;
    this.moodT = instant ? 1 : 0;
    if (instant) this.mood = target;
  }

  /** @param target Oktuś (world): the people's eyes follow him. */
  public update(dt: number, band: WorldBand, reduced: boolean, target: { x: number; y: number } | null = null): void {
    this.time += dt;
    if (this.moodT < 1) {
      this.moodT = Math.min(1, this.moodT + dt / MOOD_S);
      this.mood = lerpColor(this.moodFrom, this.moodTarget, this.moodT);
      for (const room of this.rooms) {
        room.interior.tint = this.mood;
        room.spill.tint = this.mood;
      }
    }
    const flicker = reduced ? 0.9 : 0.85 + Math.sin(this.time * 9) * 0.08;
    for (const room of this.rooms) {
      const { def } = room;
      const shown = inBand(band, def.y - BAND_PAD, def.y + def.h + BAND_PAD);
      room.root.visible = shown;
      for (const cable of room.cables) this.updateCable(cable, band);
      if (!shown) continue;
      const blink = room.flash.a > 0 ? 1 - room.flash.a * 0.6 : 1;
      for (const light of room.lights) {
        light.sprite.tint = room.on ? P.panelOn : light.idle;
        light.sprite.alpha = flicker * blink;
      }
      room.blips.forEach((blip, i) => {
        const u = reduced ? 0.6 : (this.time * 0.45 + i * 0.4) % 1;
        blip.sprite.position.set(blip.x - 8 + u * 16, blip.y + 3 - Math.max(0, Math.sin(u * 7.2)) * 6);
        blip.sprite.alpha = blink;
      });
      this.updateHandles(room);
      for (const person of room.people) {
        const rig = person.rig;
        rig.apply(dt, !reduced, target);
        const fog = rig.pose.fog;
        person.fog.visible = fog > 0.01;
        if (person.fog.visible) {
          rig.face(this.point);
          person.fog.position.set(this.point.x, this.point.y + 4);
          person.fog.alpha = fog * (reduced ? 1 : 0.8 + 0.2 * Math.sin(this.time * 1.9));
        }
        if (person.putDown) {
          const down = !rig.holding;
          if (down && person.sheets.length > 0) this.dropNotes(person, person.putDown, dt);
          person.putDown.visible = down;
          for (const sheet of person.sheets) sheet.visible = down;
        }
      }
    }
  }

  public destroy(): void {
    this.reset();
    this.container.destroy({ children: true });
  }

  // ---------------------------------------------------------------------------

  private spots(person: Person): SceneSpots {
    const def = person.room.def;
    const chief = person.room.people.find((p) => p !== person && p.rig.pose.x > person.rig.pose.x);
    return {
      rest: person.rest,
      propX: def.x + (def.propX ?? def.w - 20),
      glassX: def.x + def.w * 0.45,
      partnerX: chief?.rig.pose.x,
    };
  }

  private buildRoom(def: ObservationWindow, wallTexture: Texture): Room {
    const root = new Container({ label: 'window' });
    const interior = new Container();
    const glass = new Container();
    const floorY = def.y + def.h - 4;
    // The glass filter: everything in the room is dimmed and cooled by the inherited tint.
    interior.tint = this.mood;
    interior.alpha = 0.92;

    interior.addChild(new Sprite({ texture: wallTexture, x: def.x, y: def.y }));
    if (def.prop === 'console' || def.prop === 'panel') interior.addChild(new Sprite({ texture: this.tex.cabinet, x: def.x + 8, y: def.y + 10 }));

    // The room's light spills into the water around the pane: the room's mood colour, added.
    const spill = new Sprite({ texture: this.waterGlow, anchor: 0.5, blendMode: 'add', tint: this.mood, alpha: SPILL_ALPHA });
    spill.position.set(def.x + def.w / 2, def.y + def.h / 2);
    spill.scale.set((def.w * SPILL_REACH) / (2 * WATER_GLOW_RADIUS), (def.h * SPILL_REACH * 1.4) / (2 * WATER_GLOW_RADIUS));
    root.addChild(spill);

    const room: Room = { def, root, interior, glass, people: [], lights: [], blips: [], handles: [], thrown: { t: 0 }, rings: [], cover: null, cables: [], on: false, flash: { a: 0 }, spill };
    const propX = def.x + (def.propX ?? def.w - 20);
    let deskTop = floorY;
    if (def.prop) deskTop = this.buildProp(room, def.prop, propX, floorY);

    for (const placement of def.scientists) {
      const rest = restPose(def.x + placement.x, {
        look: placement.look ?? 0,
        depth: placement.depth ?? 0,
        hold: placement.item ? 1 : 0,
        nod: placement.idle === 'desk' ? 0.22 : 0,
      });
      const idle: IdleLoop = placement.idle ?? 'breathe';
      const variant = placement.kind;
      const rig = new ScientistRig(this.sci, variant, floorY, rest, idle, placement.item ?? null);
      let putDown: Sprite | null = null;
      if (placement.item) {
        putDown = new Sprite(placement.item === 'mug' ? this.sci.mug : this.sci.notes);
        if (placement.item === 'mug') putDown.position.set(propX - 16, deskTop);
        else {
          putDown.position.set(rest.x + 7, floorY);
          putDown.rotation = 1.35;
        }
        putDown.visible = false;
        interior.addChild(putDown);
      }
      const sheets = placement.item === 'notes' ? [0, 1, 2].map(() => new Sprite({ texture: this.sci.sheet, visible: false })) : [];
      if (sheets.length > 0) interior.addChild(...sheets);
      interior.addChild(rig.view);
      const fog = new Sprite({ texture: this.tex.breath, tint: P.breath, visible: false });
      fog.anchor.set(0.5);
      glass.addChild(fog);
      const person: Person = { id: placement.id, rig, rest, idle, fog, putDown, sheets, fall: { t: 0, x: 0, y: 0 }, room };
      room.people.push(person);
      this.people.set(placement.id, person);
    }

    // The pane: a faint tint and diagonal reflections over the room.
    const pane = new Sprite({ texture: Texture.WHITE, tint: P.glass, alpha: 0.07 });
    pane.position.set(def.x, def.y);
    pane.setSize(def.w, def.h);
    glass.addChildAt(pane, 0);
    for (let x = def.x + 14, i = 0; x < def.x + def.w - 20; x += 46, i++) {
      const streak = new Sprite({ texture: this.tex.reflection, tint: P.breath, alpha: i % 2 ? 0.07 : 0.12 });
      streak.position.set(x, def.y);
      streak.height = def.h;
      glass.addChildAt(streak, 1);
    }

    const mask = new Graphics().rect(def.x, def.y, def.w, def.h).fill({ color: 0xffffff });
    const frame = new NineSliceSprite({
      texture: this.tex.frame,
      leftWidth: WINDOW_FRAME_SLICE,
      rightWidth: WINDOW_FRAME_SLICE,
      topHeight: WINDOW_FRAME_SLICE,
      bottomHeight: WINDOW_FRAME_SLICE,
    });
    frame.position.set(def.x - FRAME_PAD, def.y - FRAME_PAD);
    frame.setSize(def.w + FRAME_PAD * 2, def.h + FRAME_PAD * 2);

    // The mask clips the room and the glass, not the frame.
    const clipped = new Container();
    clipped.addChild(interior, glass, mask);
    clipped.mask = mask;
    root.addChild(clipped, frame);
    this.container.addChild(root);

    for (const target of def.cables ?? []) room.cables.push(this.buildCable(def, target));
    return room;
  }

  /** Room machinery; returns the y of the desk top (where a mug stands). */
  private buildProp(room: Room, prop: NonNullable<ObservationWindow['prop']>, x: number, floorY: number): number {
    const add = (texture: Texture, px: number, py: number): Sprite => {
      const s = new Sprite(texture);
      s.position.set(px, py);
      room.interior.addChild(s);
      return s;
    };
    switch (prop) {
      case 'console': {
        add(this.tex.console, x, floorY);
        for (const [dx, dy] of [[-9, -36], [11, -33]] as const) {
          add(this.tex.monitor, x + dx, floorY + dy);
          room.lights.push({ sprite: add(this.tex.screen, x + dx, floorY + dy), idle: P.monitor });
          const blip = add(this.halo, x + dx, floorY + dy);
          blip.anchor.set(0.5);
          blip.scale.set(0.07);
          blip.tint = P.breath;
          room.blips.push({ sprite: blip, x: x + dx, y: floorY + dy });
        }
        return floorY - 20;
      }
      case 'panel': {
        add(this.tex.panel, x, floorY);
        room.lights.push({ sprite: add(this.tex.panelLights, x, floorY), idle: P.panelIdle });
        return floorY;
      }
      case 'levers':
        for (let i = 0; i < 3; i++) room.handles.push(add(this.tex.valveHandle, x - 10 + i * 10, floorY - 9));
        add(this.tex.levers, x, floorY);
        return floorY;
      case 'lever':
        add(this.tex.lever, x, floorY);
        room.handles.push(add(this.tex.mainHandle, x, floorY - 28));
        return floorY;
      case 'button':
        add(this.tex.button, x, floorY);
        room.handles.push(add(this.tex.buttonCap, x, floorY - 28));
        room.cover = add(this.tex.buttonCover, x - 8, floorY - 31);
        return floorY;
    }
  }

  private buildCable(def: ObservationWindow, target: RoutePoint): Cable {
    const wallX = target.x < this.worldWidth / 2 ? CABLE_WALL_INSET : this.worldWidth - CABLE_WALL_INSET;
    const route = cableRoute(def, def.y + def.h * 0.3, target, wallX);
    const pieces: Sprite[] = [];
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1];
      const b = route[i];
      const piece = new Sprite({ texture: this.cableTexture, tint: P.cable });
      piece.anchor.set(0, 0.5);
      piece.position.set(a.x, a.y);
      piece.rotation = Math.atan2(b.y - a.y, b.x - a.x);
      piece.width = Math.hypot(b.x - a.x, b.y - a.y);
      pieces.push(piece);
      this.cablesLayer.addChild(piece);
    }
    const spark = new Sprite({ texture: this.halo, tint: P.cableLight, blendMode: 'add', visible: false });
    spark.anchor.set(0.5);
    spark.scale.set(0.35);
    const flash = new Sprite({ texture: this.halo, tint: P.cableLight, blendMode: 'add', visible: false });
    flash.anchor.set(0.5);
    flash.position.set(target.x, target.y);
    this.cablesLayer.addChild(spark, flash);
    const ys = route.map((p) => p.y);
    return { route, pieces, spark, flash, top: Math.min(...ys), bottom: Math.max(...ys), state: { t: 0, flash: 0, lit: 0 } };
  }

  private updateCable(cable: Cable, band: WorldBand): void {
    const shown = inBand(band, cable.top - BAND_PAD, cable.bottom + BAND_PAD);
    const { t, flash, lit } = cable.state;
    for (const piece of cable.pieces) {
      piece.visible = shown;
      piece.tint = lit > 0.5 ? P.cableLight : P.cable;
      piece.alpha = lit > 0.5 ? 0.3 : 0.9;
    }
    cable.spark.visible = shown && t > 0 && t < 1;
    if (cable.spark.visible) {
      pointAlong(cable.route, t, this.point);
      cable.spark.position.set(this.point.x, this.point.y);
    }
    cable.flash.visible = shown && flash > 0.01;
    cable.flash.alpha = flash;
    cable.flash.scale.set(0.5 + flash * 0.4);
  }

  /** Light runs from the panel along every cable of the room; the housings flash when it arrives. */
  private runCables(room: Room): void {
    room.cables.forEach((cable, i) => {
      const s = cable.state;
      gsap.killTweensOf(s);
      s.t = 0;
      const tl = this.clock.sequence({ delay: i * CABLE_GAP });
      tl.to(s, { t: 1, duration: routeLength(cable.route) / CABLE_LIGHT_SPEED, ease: 'none' })
        .set(s, { lit: 1, flash: 1 })
        .to(s, { flash: 0, duration: 0.5, ease: 'power2.out' });
    });
  }

  /** The room's machinery switches to red; `instant` also lights its cables at once. */
  private switchOn(room: Room, instant: boolean): void {
    room.on = true;
    if (instant || room.cover) this.openCover(room, instant);
    this.throwHandle(room, instant ? 0 : 0.06);
    if (instant) {
      for (const cable of room.cables) {
        gsap.killTweensOf(cable.state);
        cable.state.t = 1;
        cable.state.lit = 1;
        cable.state.flash = 0;
      }
    }
  }

  private openCover(room: Room, instant: boolean): void {
    if (!room.cover) return;
    gsap.killTweensOf(room.cover);
    if (instant) room.cover.rotation = -1.6;
    else this.clock.to(room.cover, { rotation: -1.6, duration: 0.14, ease: 'back.out(2)' });
  }

  private throwHandle(room: Room, duration: number): void {
    gsap.killTweensOf(room.thrown);
    if (duration <= 0) room.thrown.t = 1;
    else this.clock.to(room.thrown, { t: 1, duration, ease: 'power3.in' });
  }

  private updateHandles(room: Room): void {
    const { t } = room.thrown;
    if (room.def.prop === 'lever') room.handles[0].rotation = t * 2;
    else if (room.def.prop === 'button') room.handles[0].y = room.def.y + room.def.h - 32 + t * 3;
    else if (room.def.prop === 'levers') {
      // The nearest valve moves with the technician's hand; the others stay stuck.
      const tug = room.people.reduce((most, p) => Math.max(most, p.rig.tugging), 0);
      room.handles[2].rotation = tug * -0.35;
    }
  }

  /** The clipboard drops, its pages flutter down after it and stay on the floor. */
  private dropNotes(person: Person, notes: Sprite, dt: number): void {
    const { fall, rig } = person;
    const floorY = person.room.def.y + person.room.def.h - 5;
    if (!notes.visible) {
      if (fall.t === 0) rig.handR(this.point);
      else this.point.x = person.rest.x + 7;
      fall.x = this.point.x;
      fall.y = fall.t === 0 ? this.point.y : floorY;
    }
    fall.t = Math.min(1, fall.t + dt / 1.5);
    const quick = Math.min(1, fall.t * 4.5);
    notes.position.set(fall.x, fall.y + (floorY - fall.y) * quick * quick);
    notes.rotation = 1.35 * quick;
    person.sheets.forEach((sheet, i) => {
      const u = Math.min(1, fall.t * (1.35 - i * 0.17));
      const settle = 1 - u;
      const side = i - 1;
      sheet.position.set(fall.x + side * 16 * u + 4 + Math.sin(u * 9 + i * 2) * 6 * settle, fall.y - 12 * Math.sin(Math.min(1, u * 3) * Math.PI) + (floorY - fall.y) * u * u);
      sheet.rotation = Math.sin(u * 8 + i) * settle + side * 0.5;
      // Pages lie flat once down.
      sheet.scale.y = 0.3 + 0.7 * settle;
    });
  }

  private flashLights(room: Room): void {
    gsap.killTweensOf(room.flash);
    this.clock.fromTo(room.flash, { a: 1 }, { a: 0, duration: 0.6, ease: 'steps(6)' });
  }

  /** A ripple ring on the glass where the finger hits it. */
  private tapRing(person: Person): void {
    person.rig.handR(this.point);
    const ring = new Sprite({ texture: this.tex.ring, tint: P.breath, alpha: 0.7 });
    ring.anchor.set(0.5);
    ring.position.set(this.point.x, this.point.y);
    ring.scale.set(0.2);
    const rings = person.room.rings;
    person.room.glass.addChild(ring);
    rings.push(ring);
    this.clock.to(ring, { alpha: 0, duration: 0.5, ease: 'power1.out' });
    this.clock.to(ring.scale, {
      x: 1.1,
      y: 1.1,
      duration: 0.5,
      ease: 'power2.out',
      onComplete: () => {
        rings.splice(rings.indexOf(ring), 1);
        ring.destroy();
      },
    });
  }
}
