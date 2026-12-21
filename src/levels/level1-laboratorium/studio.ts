import { Container, Graphics } from 'pixi.js';
import { LEVEL1_TEXTURE_BAKES } from './preload';
import { placardTexture, signTexture, type PlacardIcon } from './art/backdropTextures';
import { tankTextures } from './art/tankTextures';
import { PLATFORM_PALETTE, SECTION_PALETTES, STATION_LIGHT, type SectionId, type SectionPalette } from './art/labPalette';
import { LEVEL1 } from './data/level1Script';
import { AIRLOCK, HALL_GROUP, TANK } from './data/level1Map';
import { LabDoorArt } from './view/LabDoorArt';
import { TankView } from './view/TankView';
import { ChaseArtView } from './view/ChaseArtView';
import { BulkheadChase } from '../../game/hazards/BulkheadChase';
import { InkCloud } from '../../game/hazards/InkCloud';
import type { DoorDef } from '../../game/level/LevelDef';
import { LEVEL1_PARALLAX, signText } from './data/level1Parallax';
import { LEVEL1_BACKDROP } from './data/level1Backdrop';
import { stationPanelText, t } from '../../i18n';
import { FITTING_PALETTE } from './art/labPalette';
import { LabFittingsView } from './view/LabFittingsView';
import { LabParallaxView } from './view/LabParallaxView';
import { createLabHazardArt } from './view/labHazardArt';
import { LabWindowsView } from './view/scientists/LabWindowsView';
import type { TextureFactory } from '../../art/TextureFactory';
import { GameplayRuntime } from '../../game/GameplayRuntime';
import { TimeController } from '../../engine/TimeController';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import type { RectShape, Vec2 } from '../../physics/types';
import { ALL_WORLD } from '../../render/looks/worldBand';
import { WorldVfx } from '../../vfx/WorldVfx';
import { vfxFrames } from '../../vfx/vfxAtlas';
import type { ScientistReaction, ScriptStep } from '../../game/script/LevelScript';
import type { StationStateId } from '../../game/script/StationState';
import type { HazardArt } from '../../render/contracts/hazardArt';
import type { AnimationEntry, AnimationMount, AnimationRun, LevelStudio, StudioPaletteGroup, ViewRect } from '../types';
import { EASES } from '../../anim/gsapSetup';
import { HAZARD_PALETTE, HERO_FX } from '../../art/palette';

const SECTION_NAMES: Record<SectionId, string> = {
  quarantine: 'Kwarantanna',
  aquariums: 'Akwaria',
  filtration: 'Filtracja',
  'machine-hall': 'Hala maszyn',
  lockdown: 'Blokada',
  shaft: 'Szyb',
};

/** Friendly names of the script's scientist scenes (trigger id → label); others show their id. */
const SCENE_NAMES: Record<string, string> = {
  's1-notice': 'Nocna warta zauważa ośmiornicę',
  's2-gallery': 'Galeria: stukanie w szybę i panel',
  's3-technician': 'Technik biegnie do dźwigni',
  'hall-operator': 'Operator hali uderza w konsolę',
  'blackout-on': 'Operator wyłącza prąd (blackout)',
  lockdown: 'Szef i młody badacz (blokada)',
};

/** Who is in the window, in plain words (scientist id → name); others show their id. */
const SCIENTIST_NAMES: Record<string, string> = {
  'night-watch': 'nocny strażnik',
  'gallery-tapper': 'badacz przy szybie',
  'gallery-clicker': 'badacz przy panelu',
  'gallery-young': 'młody badacz',
  technician: 'technik',
  'hall-operator': 'operator hali',
  operator: 'operator',
  chief: 'szef',
  'young-lockdown': 'młody badacz',
};

/** What they do, in plain words (reaction → description). */
const REACTION_NAMES: Partial<Record<ScientistReaction, string>> = {
  notice: 'zauważa ośmiornicę',
  tapGlass: 'stuka w szybę',
  pressPanel: 'klika w panel',
  backAway: 'cofa się od szyby',
  runLevers: 'biegnie do dźwigni',
  slamConsole: 'uderza w konsolę',
  cutPower: 'wyłącza prąd',
  pressButton: 'wciska przycisk',
  restrain: 'powstrzymuje kolegę',
};

const sectionIds = LEVEL1.sections.map((s) => s.id as SectionId);

function bakeAssets(factory: TextureFactory): void {
  for (const bake of LEVEL1_TEXTURE_BAKES) bake(factory);
  vfxFrames(factory);
  const lid = LEVEL1.doors?.find((d) => d.id === 'tank-lid');
  tankTextures(factory, lid?.shape.w ?? 200);
  // Dynamic pieces: one texture per sign text and per placard icon.
  const texts = new Set(LEVEL1_PARALLAX.filter((i) => i.piece === 'sign').map((i) => signText(i)));
  for (const text of texts) signTexture(factory, text);
  for (const icon of ['warning', 'bolt', 'lock'] as PlacardIcon[]) placardTexture(factory, icon);
}

// ---------------------------------------------------------------------------
// Background of a section
// ---------------------------------------------------------------------------

function backdrop(engine: Parameters<LevelStudio['backdrop']>[0], sectionIndex: number, width: number, height: number) {
  const section = LEVEL1.sections[sectionIndex] ?? LEVEL1.sections[0];
  const view = new LabParallaxView(LEVEL1_PARALLAX, LEVEL1.sections, engine.textures, C.WORLD_WIDTH, LEVEL1_BACKDROP);
  const scale = width / C.WORLD_WIDTH;
  const worldH = height / scale;
  const centre = (section.top + section.bottom) / 2;
  const band = { top: centre - worldH / 2, bottom: centre + worldH / 2 };
  const container = new Container({ label: 'studio-backdrop' });
  const fittings = new LabFittingsView(LEVEL1_BACKDROP, engine.textures);
  fittings.setStation(stationPanelText('NOMINAL'), FITTING_PALETTE.ok);
  fittings.setFeedLabel(t('level1_sign_feed'));
  view.container.addChild(fittings.container);
  view.container.scale.set(scale);
  view.container.y = -band.top * scale;
  const clip = new Graphics().rect(0, 0, width, height).fill({ color: 0xffffff });
  container.addChild(view.container, clip);
  container.mask = clip;
  return {
    container,
    update: (dt: number) => view.update(dt, band, 3),
    destroy: () => {
      view.destroy();
      container.destroy({ children: true });
    },
  };
}

// ---------------------------------------------------------------------------
// Animations
// ---------------------------------------------------------------------------

/** A `w` × `h` view centred on `at`. */
function around(at: Vec2, w: number, h: number): ViewRect {
  return { x: at.x - w / 2, y: at.y - h / 2, width: w, height: h };
}

function sectionAt(y: number): number {
  const index = LEVEL1.sections.findIndex((s) => y <= s.bottom && y > s.top);
  return Math.max(0, index);
}

interface Bench {
  runtime: GameplayRuntime;
  vfx: WorldVfx;
  art: HazardArt[];
}

/** The real game logic and the real art views of the hazards, without the player's route. */
function hazardBench(mount: AnimationMount, at: (runtime: GameplayRuntime) => Vec2, size: { w: number; h: number } = { w: 300, h: 360 }): { run: AnimationRun; bench: Bench } {
  const runtime = new GameplayRuntime(
    { ...LEVEL1, script: undefined, chase: undefined },
    { time: new TimeController(), getPull: () => null, getMaxDrag: () => 100, maxHp: 99, inkRestoreMultiplier: 1, hazardSpeedMultiplier: 1 },
  );
  runtime.controlsLocked = true;
  const focusAt = at(runtime);
  const world = mount.container;
  const vfx = new WorldVfx(mount.engine.textures);
  const fans: Vec2[] = [];
  const art = createLabHazardArt({ runtime, textures: mount.engine.textures, clock: mount.clock, vfx, machinesGroup: HALL_GROUP, zones: LEVEL1.zones, fans });
  for (const view of art) world.addChild(view.unlit);
  world.addChild(vfx.container);
  for (const view of art) world.addChild(view.lit);
  let acc = 0;
  const STEP = 1 / 60;
  const bench: Bench = { runtime, vfx, art };
  const run: AnimationRun = {
    view: around(focusAt, size.w, size.h),
    section: sectionAt(focusAt.y),
    update(dt) {
      acc += dt;
      // The studio clock is already slowed: feed the logic with the slowed time.
      while (acc >= STEP) {
        runtime.fixedUpdate(STEP);
        acc -= STEP;
      }
      for (const view of art) view.update(dt, ALL_WORLD, false);
      vfx.update(dt);
    },
    replay() {
      runtime.resetRun();
      for (const view of art) view.reset();
      vfx.clear();
    },
    destroy() {
      mount.clock.clear();
      for (const view of art) view.destroy();
      vfx.destroy();
      mount.container.destroy({ children: true });
    },
  };
  return { run, bench };
}

function hazardEntry(label: string, hint: string, at: (rt: GameplayRuntime) => Vec2, size?: { w: number; h: number }): AnimationEntry {
  return { group: 'Przeszkody', label, hint, mount: (mount) => hazardBench(mount, at, size).run };
}

/** The scientist scenes of the script: every trigger that has a `scientist` step, with its timing. */
function scientistEntries(): AnimationEntry[] {
  const entries: AnimationEntry[] = [];
  for (const trigger of LEVEL1.script ?? []) {
    const steps = trigger.steps.filter((s): s is Extract<ScriptStep, { type: 'scientist' }> => s.type === 'scientist');
    if (steps.length === 0) continue;
    const station = trigger.steps.find((s) => s.type === 'station');
    const stationState: StationStateId | null = station && station.type === 'station' ? station.state : null;
    const names = steps.map((s) => `${SCIENTIST_NAMES[s.id] ?? s.id} ${REACTION_NAMES[s.reaction] ?? s.reaction}`).join(', ');
    entries.push({
      group: 'Sceny z naukowcami',
      label: SCENE_NAMES[trigger.id] ?? trigger.id,
      hint: `${names.charAt(0).toUpperCase()}${names.slice(1)}.`,
      mount: (mount) => scientistScene(mount, steps, stationState),
    });
  }
  return entries;
}

function scientistScene(mount: AnimationMount, steps: Extract<ScriptStep, { type: 'scientist' }>[], station: StationStateId | null): AnimationRun {
  const ids = new Set(steps.map((s) => s.id));
  const windows = LEVEL1_BACKDROP.windows.filter((w) => w.scientists.some((p) => ids.has(p.id))).map((w) => ({ ...w, cables: undefined }));
  // Windows stacked in the preview's own space, scaled to fit.
  const pad = 8;
  let y = pad;
  const widest = Math.max(...windows.map((w) => w.w));
  for (const w of windows) {
    w.x = pad;
    w.y = y;
    y += w.h + pad;
  }
  const view = new LabWindowsView(windows, mount.engine.textures, mount.clock, widest + 2 * pad, () => mount.engine.audio.playSfx('glass_tap'));
  mount.container.addChild(view.container);
  const firstWindow = LEVEL1_BACKDROP.windows.find((w) => w.scientists.some((p) => ids.has(p.id)));

  let time = 0;
  let fired = 0;
  const due = steps.map((s) => s.at ?? 0).sort((a, b) => a - b);
  const ordered = [...steps].sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
  const start = () => {
    time = 0;
    fired = 0;
    view.reset();
    if (station) view.setStation(station, true);
  };
  start();
  return {
    view: { x: 0, y: 0, width: widest + 2 * pad, height: y },
    section: firstWindow ? sectionAt(firstWindow.y) : 0,
    update(dt) {
      time += dt;
      while (fired < ordered.length && time >= due[fired]) {
        const step = ordered[fired++];
        view.react(step.id, step.reaction, false);
      }
      view.update(dt, ALL_WORLD, false);
    },
    replay: start,
    destroy() {
      // Tweens the preview queued on the shared studio clock must not outlive its views.
      mount.clock.clear();
      view.destroy();
      mount.container.destroy({ children: true });
    },
  };
}


// ---------------------------------------------------------------------------
// Doors, machines, the chase and ink
// ---------------------------------------------------------------------------

const DOOR_NAMES: Record<string, string> = {
  'shaft-door': 'Gródź szybu',
  valve: 'Zawór oczyszczania (finał)',
  'valve-hatch': 'Właz zaworu',
};

/** A frame with its own effects pool; `tick` runs every studio frame. */
function stage(mount: AnimationMount, view: ViewRect | (() => ViewRect), tick: (dt: number) => void, build: (world: Container, vfx: WorldVfx) => { reset(): void; destroy(): void; update?: (dt: number) => void }): AnimationRun {
  const world = mount.container;
  const viewOf = typeof view === 'function' ? view : () => view;
  const vfx = new WorldVfx(mount.engine.textures);
  const parts = build(world, vfx);
  world.addChild(vfx.container);
  return {
    get view() {
      return viewOf();
    },
    get section() {
      const v = viewOf();
      return sectionAt(v.y + v.height / 2);
    },
    update(dt) {
      tick(dt);
      parts.update?.(dt);
      vfx.update(dt);
    },
    replay() {
      parts.reset();
      vfx.clear();
    },
    destroy() {
      mount.clock.clear();
      parts.destroy();
      vfx.destroy();
      mount.container.destroy({ children: true });
    },
  };
}

/** Opens and closes a door in a loop (open 1.8 s, closed 1.8 s). */
function doorLoop(art: { setOpen(open: boolean, instant: boolean): void }, period = 1.8): { tick(dt: number): void; restart(): void } {
  let time = 0;
  let open = false;
  return {
    tick(dt) {
      time += dt;
      if (time >= period) {
        time = 0;
        open = !open;
        art.setOpen(open, false);
      }
    },
    restart() {
      time = 0;
      open = false;
      art.setOpen(false, true);
    },
  };
}

function doorEntry(def: DoorDef): AnimationEntry {
  return {
    group: 'Drzwi i maszyny',
    label: DOOR_NAMES[def.id] ?? def.id,
    hint: 'Otwiera się i zamyka na zegarze Studia (jak na rozkaz skryptu).',
    mount(mount) {
      const { x, y, w, h } = def.shape;
      // Room around the door for its leaves, hatch and steam.
      const mx = Math.max(60, w * 0.25);
      const my = Math.max(120, h * 1.5);
      let art!: LabDoorArt;
      let loop!: ReturnType<typeof doorLoop>;
      return stage(mount, { x: x - mx, y: y - my, width: w + 2 * mx, height: h + 2 * my }, (dt) => loop.tick(dt), (world, vfx) => {
        art = new LabDoorArt(def, mount.engine.textures, mount.clock, vfx);
        loop = doorLoop(art);
        world.addChild(art.view);
        loop.restart();
        return { reset: () => loop.restart(), destroy: () => art.destroy() };
      });
    },
  };
}

function machineEntries(): AnimationEntry[] {
  const doors = LEVEL1.doors ?? [];
  const entries: AnimationEntry[] = [];
  entries.push({
    group: 'Drzwi i maszyny',
    label: 'Pokrywa zbiornika (prolog)',
    hint: 'Pokrywa zbiornika odchyla się na zawiasie.',
    mount: (mount) => {
      let tank!: TankView;
      let loop!: ReturnType<typeof doorLoop>;
      // The lid swings up and over to the left on its hinge: keep the whole arc in the picture.
      const view = { x: TANK.left - 80, y: TANK.top - 170, width: TANK.right - TANK.left + 130, height: 170 - TANK.top + 30 };
      return stage(mount, view, (dt) => loop.tick(dt), (world, vfx) => {
        tank = new TankView(TANK, mount.engine.textures, mount.clock, vfx);
        loop = doorLoop(tank);
        world.addChild(tank.back, tank.view, tank.front);
        loop.restart();
        return { reset: () => loop.restart(), destroy: () => tank.destroy(), update: (dt) => tank.update(dt, ALL_WORLD, false) };
      });
    },
  });
  const low = doors.find((d) => d.id === 'airlock-low');
  const high = doors.find((d) => d.id === 'airlock-high');
  if (low && high) {
    entries.push({
      group: 'Drzwi i maszyny',
      label: 'Śluza (dolne i górne drzwi)',
      hint: 'Dolne drzwi zatrzaskują się, pompy pracują (lampka bursztynowa), potem otwierają się górne.',
      mount: (mount) => {
        const view = { x: AIRLOCK.left - 60, y: AIRLOCK.top - 60, width: AIRLOCK.right - AIRLOCK.left + 120, height: AIRLOCK.bottom - AIRLOCK.top + 120 };
        let a!: LabDoorArt;
        let b!: LabDoorArt;
        let time = 0;
        const restart = () => {
          time = 0;
          mount.clock.clear();
          a.setOpen(true, true);
          b.setOpen(false, true);
        };
        return stage(mount, view, (dt) => {
          time += dt;
          // 0 s: low door closes (starts the cycle on the high one); 5 s: high opens; 8 s: restart.
          if (time >= 0.5 && time - dt < 0.5) a.setOpen(false, false);
          if (time >= 5 && time - dt < 5) b.setOpen(true, false);
          if (time >= 8) restart();
        }, (world, vfx) => {
          a = new LabDoorArt(low, mount.engine.textures, mount.clock, vfx);
          b = new LabDoorArt(high, mount.engine.textures, mount.clock, vfx);
          a.onClosed = () => b.cycle([AIRLOCK.left, AIRLOCK.right], AIRLOCK.top, AIRLOCK.bottom);
          world.addChild(a.view, b.view);
          restart();
          return { reset: restart, destroy: () => (a.destroy(), b.destroy()) };
        });
      },
    });
  }
  for (const def of doors) if (def.id !== 'tank-lid' && !def.id.startsWith('airlock')) entries.push(doorEntry(def));
  entries.push({
    group: 'Przeszkody',
    label: 'Pościg grodzi',
    hint: 'Grodzie zamykają się jedna po drugiej i dociskają szyb od dołu.',
    mount(mount) {
      const def = { ...LEVEL1.chase!, requiresArm: false };
      const chase = new BulkheadChase(def, 1);
      const startChase = () => {
        chase.reset();
        chase.arm();
        chase.start(def.triggerY - 200);
      };
      startChase();
      let view!: ChaseArtView;
      // The camera rides with the closing line, like in the game.
      const frameView = () => ({ x: -20, y: chase.lineY - 620, width: C.WORLD_WIDTH + 40, height: 820 });
      const run = stage(mount, frameView, (dt) => {
        // The imaginary climber stays 700 px ahead, so the line is never caught up nor stopped early.
        chase.update(dt, Math.max(chase.lineY - 700, def.stopY + 1));
        if (chase.state !== 'running' || chase.lineY < def.stopY + 900) startChase();
        view.update(dt, { top: chase.lineY - 600, bottom: chase.lineY + 300 }, false);
      }, (world, vfx) => {
        view = new ChaseArtView(chase, mount.engine.textures, vfx, () => {});
        world.addChild(view.world);
        return { reset: startChase, destroy: () => view.destroy() };
      });
      return run;
    },
  });
  entries.push({
    group: 'Przeszkody',
    label: 'Chmura atramentu',
    hint: 'Ośmiornica puszcza atrament: chmura rośnie, zasłania wzrok siatkom i opada.',
    mount(mount) {
      const { run, bench } = hazardBench(mount, (rt) => ({ x: C.WORLD_WIDTH / 2, y: rt.level.sections[1].spawn.y - 60 }), { w: 320, h: 420 });
      const at = { x: C.WORLD_WIDTH / 2, y: LEVEL1.sections[1].spawn.y - 60 };
      let t = 10;
      const base = run.update;
      run.update = (dt) => {
        t += dt;
        if (t > 4) {
          t = 0;
          bench.runtime.inkClouds.push(new InkCloud({ ...at }, { x: 0, y: -1 }));
          bench.vfx.inkSplash(at.x, at.y, 1.2);
        }
        base(dt);
      };
      return run;
    },
  });
  return entries;
}

function animations(): AnimationEntry[] {
  const jets = (rt: GameplayRuntime, pulsed: boolean) => rt.jets.find((j) => j.pulsed === pulsed) ?? rt.jets[0];
  const wire = (rt: GameplayRuntime, kind: string) => rt.wires.find((w) => w.def.kind === kind) ?? rt.wires[0];
  const entries: AnimationEntry[] = [
    ...scientistEntries(),
    hazardEntry('Dysza ciągła', 'Strumień bąbli stale spycha w bok.', (rt) => {
      const j = jets(rt, false);
      return { x: j.def.origin.x, y: j.def.origin.y - 40 };
    }),
    hazardEntry('Dysza pulsacyjna', 'Zapowiedź (drżenie), potem uderzenie strumienia.', (rt) => {
      const j = jets(rt, true);
      return { x: j.def.origin.x, y: j.def.origin.y - 40 };
    }),
    hazardEntry('Siatka laboratorium', 'Ramię wystrzeliwuje siatkę z obudowy; czujnik widzi ośmiornicę.', (rt) => {
      const n = rt.nets[0];
      return { x: C.WORLD_WIDTH / 2, y: n.def.y };
    }, { w: C.WORLD_WIDTH + 40, h: 380 }),
    hazardEntry('Ramię hali maszyn', 'Siatka z obudowy hali, wyłączana grupą czujnika.', (rt) => {
      const n = rt.nets.find((x) => x.def.group === HALL_GROUP) ?? rt.nets[0];
      return { x: C.WORLD_WIDTH / 2, y: n.def.y };
    }, { w: C.WORLD_WIDTH + 40, h: 380 }),
    hazardEntry('Kabel zwisający', 'Pod prądem w rytmie cyklu.', (rt) => {
      const w = wire(rt, 'hanging');
      return { x: w.a.x, y: w.a.y + 60 };
    }, { w: 260, h: 340 }),
    hazardEntry('Kabel — bramka', 'Poziomy kabel w poprzek toru.', (rt) => {
      const w = wire(rt, 'gate');
      return { x: (w.a.x + w.b.x) / 2, y: w.a.y };
    }, { w: C.WORLD_WIDTH + 40, h: 300 }),
    hazardEntry('Kabel — wahadło', 'Kabel na zawiasie huśta się nad torem.', (rt) => {
      const w = wire(rt, 'pendulum');
      return { x: w.a.x, y: w.a.y + 80 };
    }, { w: 340, h: 380 }),
    hazardEntry('Zacisk boczny', 'Dwie szczęki zamykają się z boków.', (rt) => {
      const c = rt.clamps[0];
      return { x: C.WORLD_WIDTH / 2, y: c.def.y + c.def.height / 2 };
    }, { w: C.WORLD_WIDTH + 40, h: 360 }),
    hazardEntry('Platforma wahadłowa', 'Pokład jeździ po torze; przed każdym przejazdem drży, a lampka miga na żółto.', (rt) => {
      const p = rt.platforms.find((x) => x.def.kind === 'shuttle' && !x.def.idle) ?? rt.platforms[0];
      return { x: (p.def.from.x + p.def.to.x) / 2 + p.def.w / 2, y: (p.def.from.y + p.def.to.y) / 2 };
    }, { w: C.WORLD_WIDTH + 40, h: 760 }),
    {
      group: 'Przeszkody',
      label: 'Pękające szkło akwarium',
      hint: 'Każde uderzenie dokłada pęknięć; przy ostatnim tafla pęka i woda wypycha w bok.',
      mount(mount) {
        const { run, bench } = hazardBench(mount, (rt) => {
          const g = rt.breakables[0].shape;
          return { x: g.x + g.w / 2 + 60, y: g.y + g.h / 2 };
        }, { w: 320, h: 360 });
        let t = 0;
        const base = run.update;
        run.update = (dt) => {
          t += dt;
          const glass = bench.runtime.breakables[0];
          if (t > 1.2 && !glass.broken) {
            t = 0;
            glass.registerHit(10_000);
          }
          if (glass.broken && t > 2.5) {
            t = 0;
            run.replay();
          }
          base(dt);
        };
        return run;
      },
    },
    hazardEntry('Taśmociąg', 'Taśma niesie przyczepioną ośmiornicę; szewrony i rolki pokazują kierunek.', (rt) => {
      const belt = [...rt.conveyors.keys()][0];
      const r = belt.shape as RectShape;
      return { x: r.x + r.w / 2, y: r.y };
    }, { w: 320, h: 240 }),
    {
      group: 'Przeszkody',
      label: 'Czujnik grupowy',
      hint: 'Co kilka sekund atrament zwiera czujnik i cała grupa ramion gaśnie.',
      mount(mount) {
        const { run, bench } = hazardBench(mount, (rt) => rt.sensors[0].pos, { w: 320, h: 380 });
        let t = 0;
        let tripped = false;
        const base = run.update;
        run.update = (dt) => {
          t += dt;
          if (!tripped && t > 1.6) {
            tripped = true;
            bench.runtime.tripSensor(bench.runtime.sensors[0]);
          }
          if (t > 7) {
            t = 0;
            tripped = false;
            run.replay();
          }
          base(dt);
        };
        return run;
      },
    },
  ];
  entries.push(...machineEntries(), ...effectEntries(), ...easingEntries());
  return entries;
}

// ---------------------------------------------------------------------------
// Finished items: whole things, with the textures they are assembled from
// ---------------------------------------------------------------------------

/** Texture key prefixes of the parts of every finished item (by animation label). */
const ITEM_PARTS: Record<string, readonly string[]> = {
  'Dysza ciągła': ['hazard/jet/', 'hazard/glow'],
  'Dysza pulsacyjna': ['hazard/jet/', 'hazard/glow', 'hazard/diode'],
  'Siatka laboratorium': ['hazard/net/', 'hazard/diode', 'hazard/lens'],
  'Ramię hali maszyn': ['hazard/arm/', 'hazard/net/', 'hazard/diode'],
  'Kabel zwisający': ['wire/', 'hazard/cable'],
  'Kabel — bramka': ['wire/', 'hazard/cable'],
  'Kabel — wahadło': ['wire/', 'hazard/cable'],
  'Zacisk boczny': ['shaft/clamp/'],
  'Czujnik grupowy': ['sensor/'],
  'Platforma wahadłowa': ['platform/deck', 'platform/stripe', 'platform/rail-dot', 'platform/stop', 'platform/chevron', 'hazard/diode'],
  'Pękające szkło akwarium': ['platform/glass'],
  'Taśmociąg': ['platform/belt', 'platform/roller', 'platform/chevron'],
  'Chmura atramentu': ['hazard/ink-'],
  'Pościg grodzi': ['shaft/bulkhead/', 'shaft/block', 'shaft/glow-band'],
  'Pokrywa zbiornika (prolog)': ['tank/'],
  'Śluza (dolne i górne drzwi)': ['door/'],
  'Gródź szybu': ['door/', 'shaft/'],
  'Zawór oczyszczania (finał)': ['door/', 'finale/'],
  'Właz zaworu': ['door/', 'finale/'],
};

/** Groups of the finished items (animation group → catalog group). */
const ITEM_GROUPS: Record<string, string> = {
  Przeszkody: 'Przeszkody',
  'Drzwi i maszyny': 'Drzwi i maszyny',
  'Sceny z naukowcami': 'Okna z naukowcami',
};

/**
 * The whole things, made from the same real views as the animations: shown assembled, paused, with
 * the list of textures they consist of (so a drawn replacement knows what to cover).
 */
function items(): AnimationEntry[] {
  const out: AnimationEntry[] = [];
  for (const entry of animations()) {
    const group = ITEM_GROUPS[entry.group];
    if (!group) continue;
    const parts = entry.group === 'Sceny z naukowcami' ? ['window/', 'scientist/'] : ITEM_PARTS[entry.label];
    if (!parts) continue;
    out.push({ ...entry, group, parts });
  }
  return out;
}

/** One-off VFX loops: the shared pool of the world effects. */
function effectEntries(): AnimationEntry[] {
  const loop = (label: string, period: number, fire: (vfx: WorldVfx, x: number, y: number) => void): AnimationEntry => ({
    group: 'Efekty',
    label,
    mount(mount) {
      // The effect fires at the origin; bubbles and steam rise, so the view reaches higher up.
      const vfx = new WorldVfx(mount.engine.textures);
      mount.container.addChild(vfx.container);
      let time = period;
      return {
        view: { x: -130, y: -250, width: 260, height: 330 },
        update(dt) {
          time += dt;
          if (time >= period) {
            time = 0;
            fire(vfx, 0, 0);
          }
          vfx.update(dt);
        },
        replay() {
          time = period;
          vfx.clear();
        },
        destroy() {
          vfx.destroy();
          mount.container.destroy({ children: true });
        },
      };
    },
  });
  return [
    loop('Bąbelki', 1.2, (v, x, y) => v.bubbles(x, y, 10, 1, 0, -60)),
    loop('Rozprysk atramentu', 1.6, (v, x, y) => v.inkSplash(x, y, 1.2)),
    loop('Chmura atramentu', 1.8, (v, x, y) => v.ink(x, y, 0, -1, 1)),
    loop('Iskry', 1, (v, x, y) => v.sparks(x, y, 14)),
    loop('Para', 1.4, (v, x, y) => v.puff(x, y, 0, -1, HERO_FX.bubble, 6)),
  ];
}

/** Distance the easing boxes travel (px). */
const EASE_TRACK = 300;

/** The project's easings, as boxes on the studio clock (the old "Ruch" tab). */
function easingEntries(): AnimationEntry[] {
  const row = (name: keyof typeof EASES, animate: (box: Container, track: number, mount: AnimationMount) => void): AnimationEntry => ({
    group: 'Easingi',
    label: String(name),
    mount(mount) {
      const box = new Container();
      box.addChild(new Graphics().roundRect(-14, -10, 28, 20, 4).fill({ color: HAZARD_PALETTE.housing }).stroke({ width: 1.5, color: HAZARD_PALETTE.stripeA }));
      // A dashed track line shows where the box travels.
      const track = new Graphics().moveTo(20, 0).lineTo(20 + EASE_TRACK + 40, 0).stroke({ width: 1, color: HAZARD_PALETTE.stripeA, alpha: 0.35 });
      mount.container.addChild(track, box);
      const play = () => {
        mount.clock.clear();
        box.position.set(40, 0);
        box.rotation = 0;
        animate(box, EASE_TRACK, mount);
      };
      play();
      return {
        view: { x: 0, y: -90, width: EASE_TRACK + 80, height: 140 },
        update() {},
        replay: play,
        destroy() {
          mount.clock.clear();
          mount.container.destroy({ children: true });
        },
      };
    },
  });
  return [
    row('telegraph', (box, _t, m) => m.clock.to(box, { x: '+=8', duration: 0.9, ease: EASES.telegraph, repeat: -1, repeatDelay: 0.6 })),
    row('rattle', (box, _t, m) => m.clock.to(box, { rotation: 0.14, duration: 0.8, ease: EASES.rattle, repeat: -1, repeatDelay: 0.6 })),
    row('limpDrop', (box, _t, m) => m.clock.fromTo(box, { y: box.y - 60 }, { y: box.y, duration: 1.2, ease: EASES.limpDrop, repeat: -1, repeatDelay: 0.6 })),
    row('netShoot', (box, track, m) => m.clock.fromTo(box, { x: 40 }, { x: 40 + track, duration: 0.5, ease: EASES.netShoot, repeat: -1, repeatDelay: 1 })),
  ];
}

// ---------------------------------------------------------------------------

function palette(): StudioPaletteGroup[] {
  return [
    {
      title: 'Sekcje poziomu',
      rows: Object.entries(SECTION_PALETTES).map(([id, p]) => ({
        name: id,
        colors: (Object.keys(p) as (keyof SectionPalette)[]).map((k) => [k, p[k]] as [string, number]),
      })),
    },
    {
      title: 'Światło stacji',
      rows: Object.entries(STATION_LIGHT).map(([id, light]) => ({ name: id, colors: [['kolor', light.color]] as [string, number][] })),
    },
    {
      title: 'Platformy, szkło, taśmy',
      rows: [{ name: 'platform', colors: Object.entries(PLATFORM_PALETTE) as [string, number][] }],
    },
  ];
}

export const LEVEL1_STUDIO: LevelStudio = {
  bakeAssets,
  sections: sectionIds.map((id) => ({ id, label: SECTION_NAMES[id] ?? id })),
  backdrop,
  animations,
  items,
  palette,
};

