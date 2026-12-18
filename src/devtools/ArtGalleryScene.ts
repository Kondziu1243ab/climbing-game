import { Container, FederatedPointerEvent, Graphics, Rectangle, Sprite, Text, type Texture } from 'pixi.js';
import { AnimClock } from '../anim/AnimClock';
import { EASES } from '../anim/gsapSetup';
import { HAZARD_PALETTE, SURFACE_PALETTE, UI_PALETTE } from '../art/palette';
import { SECTION_PALETTES, STATION_LIGHT, type SectionPalette } from '../levels/level1-laboratorium/art/labPalette';
import type { AtlasEntry } from '../art/TextureFactory';
import type { Engine } from '../engine/Engine';
import { Scene, type SceneContext } from '../engine/Scene';
import { t, type TranslationKey } from '../i18n';
import { Player } from '../game/entities/Player';
import { HeroFx } from '../render/hero/HeroFx';
import { PlayerView, type AimInput } from '../render/hero/PlayerView';
import { PHYSICS_CONSTANTS as C } from '../physics/constants';
import { SOUND_IDS } from '../audio/types';
import type { Vec2 } from '../physics/types';
import { PillButton } from '../ui/PillButton';
import { ALL_WORLD } from '../render/looks/worldBand';
import type { ScientistReaction } from '../game/script/LevelScript';
import { LEVEL1_BACKDROP } from '../levels/level1-laboratorium/data/level1Backdrop';
import { LEVEL1_SCRIPT } from '../levels/level1-laboratorium/data/level1Script';
import { LabWindowsView } from '../levels/level1-laboratorium/view/scientists/LabWindowsView';
import { UI_FONT } from '../app/fonts';

const FONT_FAMILY = UI_FONT;
const MONO = 'ui-monospace, Menlo, Consolas, monospace';
const MARGIN = 14;
const MAX_WIDTH = 460;
/** Key prefix of the textures the gallery bakes (released when it closes). */
const TEX = 'gallery/';

export type GalleryTab = 'palette' | 'textures' | 'motion' | 'hazards' | 'scientists' | 'vfx' | 'audio' | 'hero';
export const GALLERY_TABS: readonly GalleryTab[] = ['palette', 'textures', 'motion', 'hazards', 'scientists', 'vfx', 'audio', 'hero'];

/** Tabs whose content arrives in a later stage of plan 03, with that stage. */
const COMING: Partial<Record<GalleryTab, { stage: string; key: TranslationKey }>> = {
  hazards: { stage: 'K', key: 'gallery_soon_hazards' },
  vfx: { stage: 'M', key: 'gallery_soon_vfx' },
};

const label = (text: string, size = 11, color: number = UI_PALETTE.textMuted, mono = false) =>
  new Text({ text, style: { fontFamily: mono ? MONO : FONT_FAMILY, fontSize: size, fontWeight: '600', fill: color } });

/**
 * Art gallery (plan 03, H4, §4): every piece of the Level 1 art in isolation, the counterpart of
 * the mechanics polygon for graphics. Opened from the Playground or with `#art-gallery`
 * (`#art-gallery-<tab>` opens a tab directly, e.g. for smoke screenshots).
 *
 * Now: colour tokens, the texture factory (bake + atlas, checked in a real renderer) and the
 * project eases on a world clock with pause and slow motion. The other tabs fill up with their
 * stages (hero I, hazards K, scientists L, VFX M, audio N).
 */
export class ArtGalleryScene extends Scene {
  private readonly bg = new Graphics();
  private readonly header = new Container();
  private readonly title = label('', 16, UI_PALETTE.text);
  private readonly backButton: PillButton;
  private readonly tabButtons = new Map<GalleryTab, PillButton>();
  /** Scrollable content of the current tab. */
  private readonly content = new Container();
  private readonly contentMask = new Graphics();
  private readonly hitRect = new Rectangle(0, 0, 1, 1);
  /** Gallery's own world clock: paused / slowed with the motion tab's buttons. */
  private readonly clock = new AnimClock();
  private clockSpeed = 1;
  private tab: GalleryTab;
  private width = 1;
  private height = 1;
  private contentTop = 0;
  private contentHeight = 0;
  private scroll = 0;
  private drag: { y: number; scroll: number } | null = null;
  /** Hero samples of the hero tab: a real `Player` (pure logic) shown by the game's `PlayerView`. */
  private heroes: HeroSample[] = [];
  private heroTime = 0;
  /** Hero effects of the hero tab (ink cone, bubbles). */
  private heroFx: HeroFx | null = null;
  /** Aiming-tone sweep of the audio tab (per frame while it runs). */
  private audioSweep: (() => void) | null = null;
  /** Observation windows of the scientists tab. */
  private windows: LabWindowsView | null = null;

  constructor(
    private readonly engine: Engine,
    private readonly onBack: () => void,
    initialTab: GalleryTab = 'palette',
  ) {
    super();
    this.tab = initialTab;
    this.backButton = new PillButton(t('playgroundBack'), () => this.onBack(), { width: 84, height: 30, fontSize: 11 });
    for (const tab of GALLERY_TABS) {
      this.tabButtons.set(tab, new PillButton(t(`gallery_tab_${tab}` as TranslationKey), () => this.showTab(tab), { width: 96, height: 28, fontSize: 11 }));
    }
  }

  public get currentTab(): GalleryTab {
    return this.tab;
  }

  /** Textures the factory holds for the gallery (smoke check). */
  public get textureCount(): number {
    return this.engine.textures.has(`${TEX}atlas`) && this.engine.textures.has(`${TEX}panel`) ? 2 : 0;
  }

  public onEnter(ctx: SceneContext): void {
    this.engine.audio.playMusic('menu');
    this.title.text = t('gallery_title');
    this.title.anchor.set(0.5);
    this.header.addChild(this.title, this.backButton, ...this.tabButtons.values());
    this.content.mask = this.contentMask;
    this.container.addChild(this.bg, this.content, this.contentMask, this.header);

    this.container.eventMode = 'static';
    this.container.hitArea = this.hitRect;
    this.container.on('pointerdown', this.handleDown, this);
    this.container.on('globalpointermove', this.handleMove, this);
    this.container.on('pointerup', this.handleUp, this);
    this.container.on('pointerupoutside', this.handleUp, this);
    this.container.on('wheel', this.handleWheel, this);
    this.layout(ctx.width, ctx.height);
    this.showTab(this.tab);
  }

  public onResize(width: number, height: number): void {
    this.layout(width, height);
    this.showTab(this.tab);
  }

  public onUpdate(dt: number): void {
    const worldDt = dt * this.clockSpeed;
    this.clock.advance(worldDt);
    this.heroTime += worldDt;
    for (const hero of this.heroes) {
      hero.pose?.(hero.player, this.heroTime);
      // The view follows the body: keep the body at the sample's place in the gallery.
      if (hero.anchor) {
        hero.player.body.position.x = hero.anchor.x;
        hero.player.body.position.y = hero.anchor.y;
      }
      hero.view.sync(hero.player, worldDt, hero.look?.() ?? null, hero.aim?.() ?? null, hero.jet ?? false);
    }
    this.heroFx?.update(worldDt);
    this.windows?.update(worldDt, ALL_WORLD, false);
    this.audioSweep?.();
  }

  public onExit(): void {
    this.container.removeAllListeners();
    this.clock.clear();
  }

  public override destroy(): void {
    this.clock.destroy();
    this.clearContent();
    super.destroy();
    // The factory owns the textures: free the gallery's once no sprite shows them.
    this.engine.textures.releaseAll(TEX);
  }

  // ---------------------------------------------------------------------------

  private showTab(tab: GalleryTab): void {
    this.tab = tab;
    for (const [id, button] of this.tabButtons) button.setActive(id === tab);
    this.clearContent();
    this.scroll = 0;
    const width = Math.min(this.width - MARGIN * 2, MAX_WIDTH);
    let height: number;
    switch (tab) {
      case 'palette':
        height = this.buildPalette(width);
        break;
      case 'textures':
        height = this.buildTextures(width);
        break;
      case 'motion':
        height = this.buildMotion(width);
        break;
      case 'hero':
        height = this.buildHero(width);
        break;
      case 'audio':
        height = this.buildAudio(width);
        break;
      case 'scientists':
        height = this.buildScientists(width);
        break;
      default:
        height = this.buildComing(tab, width);
    }
    this.contentHeight = height;
    this.applyScroll();
  }

  private clearContent(): void {
    this.clock.clear();
    this.heroes = [];
    this.heroFx = null;
    this.audioSweep = null;
    this.windows?.destroy();
    this.windows = null;
    this.engine.audio.stopAll();
    // Sprites only: the textures belong to the factory, so never `destroy(true)` here.
    for (const child of this.content.removeChildren()) child.destroy({ children: true });
  }

  /** Colour tokens: sections, station states, surfaces, hazards, UI. */
  private buildPalette(width: number): number {
    let y = 0;
    const heading = (text: string) => {
      const h = label(text, 11, UI_PALETTE.accent);
      h.position.set(0, y);
      this.content.addChild(h);
      y += 18;
    };
    const swatchRow = (name: string, colors: [string, number][]) => {
      const row = new Container();
      row.position.set(0, y);
      const name1 = label(name, 10, UI_PALETTE.text);
      row.addChild(name1);
      const size = Math.min(30, (width - 90) / colors.length - 4);
      colors.forEach(([key, color], i) => {
        const x = 90 + i * (size + 4);
        row.addChild(new Graphics().roundRect(x, 0, size, size, 4).fill({ color }).stroke({ width: 1, color: 0xffffff, alpha: 0.15 }));
        const k = label(key.slice(0, 5), 7, UI_PALETTE.textMuted);
        k.position.set(x, size + 1);
        row.addChild(k);
      });
      this.content.addChild(row);
      y += size + 16;
    };

    heading(t('gallery_palette_sections'));
    for (const [id, p] of Object.entries(SECTION_PALETTES)) {
      swatchRow(id, (Object.keys(p) as (keyof SectionPalette)[]).map((k) => [k, p[k]]));
    }
    y += 6;
    heading(t('gallery_palette_station'));
    const states = Object.entries(STATION_LIGHT);
    const perRow = width >= 440 ? 4 : 2;
    const cell = width / perRow;
    states.forEach(([id, light], i) => {
      const x = (i % perRow) * cell;
      const yy = y + Math.floor(i / perRow) * 40;
      const dot = new Graphics().circle(x + 12, yy + 12, 10).fill({ color: light.color, alpha: 0.4 + light.wash * 2 });
      if (light.alarm) dot.circle(x + 12, yy + 12, 13).stroke({ width: 2, color: light.color });
      const name = label(`${id}\nwash ${light.wash}  vig ${light.vignette}`, 8, UI_PALETTE.text, true);
      name.position.set(x + 28, yy + 2);
      this.content.addChild(dot, name);
    });
    y += Math.ceil(states.length / perRow) * 40 + 6;
    heading(t('gallery_palette_surfaces'));
    for (const [id, p] of Object.entries(SURFACE_PALETTE)) swatchRow(id, Object.entries(p));
    y += 6;
    heading(t('gallery_palette_hazards'));
    swatchRow('hazards', Object.entries(HAZARD_PALETTE).slice(0, 7));
    swatchRow('', Object.entries(HAZARD_PALETTE).slice(7));
    swatchRow('UI', Object.entries(UI_PALETTE));
    return y;
  }

  /** Texture factory in a real renderer: one bake and one atlas, with origin markers. */
  private buildTextures(width: number): number {
    const factory = this.engine.textures;
    const panel = factory.bake(`${TEX}panel`, () => samplePanel(), new Rectangle(-4, -4, 168, 72));
    const pieces = factory.atlas(`${TEX}atlas`, sampleAtlasEntries());

    let y = 0;
    const info = label(t('gallery_textures_info'), 10, UI_PALETTE.textMuted);
    info.style.wordWrap = true;
    info.style.wordWrapWidth = width;
    this.content.addChild(info);
    y += info.height + 12;

    const placed = (texture: Texture, x: number, yy: number, name: string) => {
      const sprite = new Sprite(texture);
      sprite.position.set(x, yy);
      // Crosshair on the sprite position: the drawing's origin must sit exactly here.
      const cross = new Graphics().moveTo(x - 5, yy).lineTo(x + 5, yy).moveTo(x, yy - 5).lineTo(x, yy + 5).stroke({ width: 1, color: 0xf0abfc });
      const tag = label(name, 8, UI_PALETTE.textMuted, true);
      tag.position.set(Math.max(0, x - 20), yy + (texture.height > 40 ? texture.height + 6 : 30));
      this.content.addChild(sprite, cross, tag);
    };
    placed(panel, 4, y + 4, 'bake: panel');
    y += 100;
    let x = 30;
    for (const [key, texture] of pieces) {
      if (x > width - 30) {
        x = 30;
        y += 64;
      }
      placed(texture, x, y + 20, key);
      x += 64;
    }
    y += 70;
    const source = [...pieces.values()][0]?.source;
    const stats = label(
      `atlas ${source ? `${source.width}×${source.height} @${source.resolution}` : '-'} • ${pieces.size} ${t('gallery_textures_pieces')} • ${t('gallery_textures_owned')} ${this.engine.textures.count}`,
      9,
      UI_PALETTE.text,
      true,
    );
    stats.position.set(0, y);
    this.content.addChild(stats);
    return y + 24;
  }

  /** The project eases on the gallery's world clock, with pause and slow motion. */
  private buildMotion(width: number): number {
    let y = this.addClockControls(0);
    const rows: [string, (box: Container, track: number) => void][] = [
      ['telegraph', (box) => this.clock.to(box, { x: '+=6', duration: 0.9, ease: EASES.telegraph, repeat: -1, repeatDelay: 0.6 })],
      ['rattle', (box) => this.clock.to(box, { rotation: 0.12, duration: 0.8, ease: EASES.rattle, repeat: -1, repeatDelay: 0.6 })],
      ['limpDrop', (box) => this.clock.fromTo(box, { y: box.y - 40 }, { y: box.y, duration: 1.2, ease: EASES.limpDrop, repeat: -1, repeatDelay: 0.6 })],
      ['netShoot', (box, track) => this.clock.fromTo(box, { x: 110 }, { x: 110 + track, duration: 0.5, ease: EASES.netShoot, repeat: -1, repeatDelay: 1 })],
    ];
    for (const [name, animate] of rows) {
      y += name === 'limpDrop' ? 40 : 0;
      const tag = label(name, 10, UI_PALETTE.text, true);
      tag.position.set(0, y + 6);
      const box = new Container();
      box.addChild(new Graphics().roundRect(-14, -10, 28, 20, 4).fill({ color: HAZARD_PALETTE.housing }).stroke({ width: 1.5, color: HAZARD_PALETTE.stripeA }));
      box.position.set(110, y + 12);
      this.content.addChild(tag, box);
      animate(box, Math.max(60, width - 150));
      y += 44;
    }
    const note = label(t('gallery_motion_note'), 9, UI_PALETTE.textMuted);
    note.style.wordWrap = true;
    note.style.wordWrapWidth = width;
    note.position.set(0, y);
    this.content.addChild(note);
    return y + note.height + 10;
  }

  /** 1× / ¼× / pause for the gallery's world clock (same as the freeze frame and slow motion). */
  private addClockControls(y: number): number {
    const controls: [string, number][] = [['▶ 1×', 1], ['¼×', 0.25], ['❚❚', 0]];
    controls.forEach(([text, speed], i) => {
      const button = new PillButton(text, () => {
        this.clockSpeed = speed;
        this.clock.setPaused(speed === 0);
      }, { width: 64, height: 28, fontSize: 12 });
      button.position.set(40 + i * 72, y + 14);
      this.content.addChild(button);
    });
    return y + 40;
  }

  /** A row heading of the hero tab. */
  private addHeading(key: TranslationKey, y: number): number {
    const heading = label(t(key), 11, UI_PALETTE.text, true);
    heading.position.set(0, y);
    this.content.addChild(heading);
    return y + 22;
  }

  /** One hero sample: the game's `PlayerView` (on the gallery clock) driven by a real `Player`. */
  private addHero(x: number, y: number, caption: string, setup: (player: Player) => void, extra: Partial<HeroSample> = {}): HeroSample {
    const player = new Player();
    player.body.state = 'ATTACHED';
    player.body.surfaceNormal = { x: 0, y: -1 };
    setup(player);
    const view = new PlayerView(this.clock, this.engine.textures);
    view.scale.set(HERO_ZOOM);
    view.position.set(x, y);
    const tag = label(caption, 9, UI_PALETTE.textMuted);
    tag.anchor.set(0.5, 0);
    tag.position.set(x, y + C.PLAYER_PHYSICS_R * 2.2 * HERO_ZOOM);
    this.content.addChild(view, tag);
    const sample: HeroSample = { player, view, ...extra };
    this.heroes.push(sample);
    return sample;
  }

  /** Oktuś in every state (stage I): ink glow, aiming, flight, contact, special states. */
  private buildHero(width: number): number {
    let y = this.addClockControls(0);
    const cell = width / 4;
    // Room for the sample, its caption (2.2 R below the centre) and a gap before the next row.
    const rowH = C.PLAYER_PHYSICS_R * 4.8 * HERO_ZOOM;
    const cx = (i: number) => cell * (i + 0.5);
    // Remember where each sample sits: views are positioned in content space (sync moves them).
    const place = (sample: HeroSample, px: number, py: number) => (sample.anchor = { x: px, y: py });

    y = this.addHeading('gallery_hero_ink', y);
    const inkLevels: [number, string][] = [[1, '100%'], [0.5, '50%'], [0.2, '20%'], [0, '0%']];
    inkLevels.forEach(([ink, caption], i) => {
      const py = y + rowH * 0.45;
      place(this.addHero(cx(i), py, caption, (p) => (p.ink = ink * C.INK_MAX)), cx(i), py);
    });
    y += rowH;
    const flare = this.addHero(cx(0), y + rowH * 0.45, t('gallery_hero_flare'), (p) => (p.ink = 0));
    place(flare, cx(0), y + rowH * 0.45);
    const flareButton = new PillButton(t('gallery_hero_flare'), () => flare.view.playInkFlash(1), { width: 110, height: 28, fontSize: 11 });
    flareButton.position.set(cx(1) + 40, y + rowH * 0.45);
    this.content.addChild(flareButton);
    y += rowH;

    // Aiming: three fixed pull strengths on a floor, then a side wall with the pull building up
    // and releasing. The direction sweeps through the half-plane away from the wall.
    y = this.addHeading('gallery_hero_aim', y);
    const aims: { power: number | null; normal: Vec2; caption: string }[] = [
      { power: 0.35, normal: { x: 0, y: -1 }, caption: '35%' },
      { power: 0.7, normal: { x: 0, y: -1 }, caption: '70%' },
      { power: 1, normal: { x: 0, y: -1 }, caption: '100%' },
      { power: null, normal: { x: 1, y: 0 }, caption: t('gallery_hero_aim_side') },
    ];
    aims.forEach(({ power, normal, caption }, i) => {
      const px = cx(i);
      const py = y + rowH * 0.45;
      const base = Math.atan2(normal.y, normal.x);
      const dir = { x: normal.x, y: normal.y };
      let pull = power ?? 0;
      const sample = this.addHero(px, py, caption, (p) => (p.body.surfaceNormal = { ...normal }), {
        pose: (_p, time) => {
          const angle = base + 0.9 * Math.sin(time * 0.9 + i * 1.3);
          dir.x = Math.cos(angle);
          dir.y = Math.sin(angle);
          if (power === null) pull = 0.5 - 0.5 * Math.cos(time * 1.6);
        },
        aim: () => ({ direction: dir, power: pull }),
        look: () => this.content.toGlobal({ x: px + dir.x * 120, y: py + dir.y * 120 }),
      });
      place(sample, px, py);
    });
    y += rowH;

    // Shot and flight: a shot on a loop (ink cone + bubbles, squash, flight that slows down and
    // lands), cruising at full speed, a worried fast fall and a fall that builds up.
    y = this.addHeading('gallery_hero_flight', y);
    const fx = new HeroFx(this.engine.textures);
    fx.scale.set(HERO_ZOOM);
    this.content.addChildAt(fx, 0);
    this.heroFx = fx;
    const flightY = y + rowH * 0.45;
    const shotDir = { x: 0.6, y: -0.8 };
    let shotAt = -10;
    const shot = this.addHero(cx(0), flightY, t('gallery_hero_shot'), () => {}, {
      pose: (p, time) => {
        if (time - shotAt >= SHOT_LOOP_S) {
          shotAt = time;
          p.body.state = 'SWIMMING';
          shot.view.playLaunch();
          // Effects live in world space: the fx layer is scaled like the samples, so divide.
          fx.shot({ x: cx(0) / HERO_ZOOM, y: flightY / HERO_ZOOM }, shotDir, 0.9);
        }
        const k = (time - shotAt) / 1.1;
        if (k < 1) {
          const speed = C.MAX_SPEED * 0.85 * (1 - k);
          p.body.velocity = { x: shotDir.x * speed, y: shotDir.y * speed };
        } else if (p.body.state !== 'ATTACHED') {
          p.body.state = 'ATTACHED';
          p.body.velocity = { x: 0, y: 0 };
          shot.view.playAttach(500);
        }
      },
    });
    place(shot, cx(0), flightY);
    const cruise = this.addHero(cx(1), flightY, t('gallery_hero_cruise'), (p) => (p.body.state = 'SWIMMING'), {
      pose: (p, time) => {
        const a = -Math.PI / 2 + 0.5 * Math.sin(time * 0.7);
        p.body.velocity = { x: Math.cos(a) * C.MAX_SPEED, y: Math.sin(a) * C.MAX_SPEED };
      },
    });
    place(cruise, cx(1), flightY);
    const fall = this.addHero(cx(2), flightY, t('gallery_hero_fall'), (p) => {
      p.body.state = 'SWIMMING';
      p.body.velocity = { x: 0, y: 900 };
    }, { pose: (p, time) => (p.body.velocity = { x: 140 * Math.sin(time * 1.3), y: 900 }) });
    place(fall, cx(2), flightY);
    const fallCycle = this.addHero(cx(3), flightY, t('gallery_hero_fall_cycle'), (p) => (p.body.state = 'SWIMMING'), {
      pose: (p, time) => (p.body.velocity = { x: 0, y: 450 - 450 * Math.cos(time * 0.8) }),
    });
    place(fallCycle, cx(3), flightY);
    y += rowH;

    // Contact: a looping attach (suction ring), a bump into a glass wall on the left (surprised
    // eyes, suction marks) and a membrane bounce (strong squash, ink flare).
    y = this.addHeading('gallery_hero_contact', y);
    const contactY = y + rowH * 0.45;
    const R = C.PLAYER_PHYSICS_R;
    const contacts: { key: TranslationKey; normal: Vec2; play: (s: HeroSample, at: Vec2) => void }[] = [
      {
        key: 'gallery_hero_attach',
        normal: { x: 0, y: -1 },
        play: (s, at) => {
          s.view.playAttach(600);
          fx.ring(at, { x: 0, y: -1 }, SURFACE_PALETTE.SAFE_STICKY.contact, 0.85);
          fx.bubble(at.x, at.y, 0, -40, 0.5);
        },
      },
      {
        key: 'gallery_hero_glass',
        normal: { x: 1, y: 0 },
        play: (s, at) => {
          s.view.playGlass(700);
          fx.suctionMarks(at, { x: 1, y: 0 }, SURFACE_PALETTE.NON_STICKY.contact);
        },
      },
      {
        key: 'gallery_hero_membrane',
        normal: { x: 0, y: -1 },
        play: (s, at) => {
          s.view.playMembrane(800);
          fx.ring(at, { x: 0, y: -1 }, SURFACE_PALETTE.BOUNCE_PAD.contact, 1.4);
          for (let k = 0; k < 3; k++) fx.bubble(at.x, at.y, 0, -60);
        },
      },
    ];
    contacts.forEach(({ key, normal, play }, i) => {
      const px = cx(i);
      // Contact point on the surface under (or left of) the body, in fx space.
      const at = { x: (px - normal.x * R * HERO_ZOOM) / HERO_ZOOM, y: (contactY - normal.y * R * HERO_ZOOM) / HERO_ZOOM };
      let next = 0.3 + i * 0.4;
      const sample: HeroSample = this.addHero(px, contactY, t(key), (p) => (p.body.surfaceNormal = { ...normal }), {
        pose: (_p, time) => {
          if (time < next) return;
          next = time + CONTACT_LOOP_S;
          play(sample, at);
        },
      });
      place(sample, px, contactY);
      // The surface itself: a short bar under / beside the sample.
      const color = SURFACE_PALETTE[key === 'gallery_hero_glass' ? 'NON_STICKY' : key === 'gallery_hero_membrane' ? 'BOUNCE_PAD' : 'SAFE_STICKY'];
      const bar = new Graphics();
      if (normal.x !== 0) bar.rect(-3, -R * HERO_ZOOM * 1.4, 3, R * HERO_ZOOM * 2.8);
      else bar.rect(-R * HERO_ZOOM * 1.4, 0, R * HERO_ZOOM * 2.8, 4);
      bar.fill({ color: color.base }).stroke({ width: 1, color: color.rim });
      bar.position.set(at.x * HERO_ZOOM, at.y * HERO_ZOOM);
      this.content.addChildAt(bar, 0);
    });
    y += rowH;

    // Special states, each on a loop: jet, shock, hit, failure, beat, tank lid, finale.
    y = this.addHeading('gallery_hero_special', y);
    const special: { key: TranslationKey; period: number; play?: (s: HeroSample, at: Vec2) => void; jet?: boolean }[] = [
      { key: 'gallery_hero_jet', period: 0, jet: true },
      {
        key: 'gallery_hero_shock',
        period: 2,
        play: (s, at) => {
          s.view.playHit('electric');
          fx.shockSparks(at, R * 1.3);
        },
      },
      { key: 'gallery_hero_hit', period: 2, play: (s) => s.view.playHit('normal') },
      {
        key: 'gallery_hero_fail',
        period: 2.4,
        play: (s) => {
          s.view.reset();
          s.view.playFail(1);
        },
      },
      { key: 'gallery_hero_beat', period: 3, play: (s, at) => s.view.playBeat(1.1, { x: at.x + 200, y: at.y - 60 }, at) },
      { key: 'gallery_hero_startle', period: 2.4, play: (s) => s.view.playStartle() },
      {
        key: 'gallery_hero_finale',
        period: 4.5,
        play: (s) => {
          s.view.reset();
          s.view.playFinale();
        },
      },
    ];
    special.forEach(({ key, period, play, jet }, i) => {
      const col = i % 4;
      if (i > 0 && col === 0) y += rowH;
      const px = cx(col);
      const py = y + rowH * 0.45;
      const at = { x: px / HERO_ZOOM, y: py / HERO_ZOOM };
      let next = 0.4 + col * 0.25;
      let playedAt = -10;
      let last = 0;
      const failing = key === 'gallery_hero_fail';
      const sample: HeroSample = this.addHero(px, py, t(key), (p) => {
        if (jet) {
          p.body.state = 'SWIMMING';
          p.body.velocity = { x: 0, y: -380 };
        }
      }, {
        jet,
        pose: (_p, time) => {
          const dt = time - last;
          last = time;
          if (jet) fx.jetSwirl(at, dt);
          if (failing && time - playedAt < 1) fx.sinkBubbles({ x: at.x, y: at.y + (26 * (time - playedAt)) / HERO_ZOOM }, dt);
          if (!play || time < next) return;
          next = time + period;
          playedAt = time;
          play(sample, at);
        },
      });
      place(sample, px, py);
    });
    y += rowH;
    return y + 10;
  }

  /**
   * Sound console (plan 03, N2): every `SoundId` as a button playing its synthesised placeholder,
   * the machine-hall loop and the aiming tone swept from 0 to 100%. Music layers come with N5.
   */
  private buildAudio(width: number): number {
    const audio = this.engine.audio;
    let y = this.addHeading('gallery_audio_sfx', 0);
    const columns = width >= 520 ? 4 : 3;
    const gap = 6;
    const bw = (width - gap * (columns - 1)) / columns;
    SOUND_IDS.forEach((id, i) => {
      const button = new PillButton(id, () => audio.previewSfx(id), { width: bw, height: 26, fontSize: 9 });
      button.position.set((i % columns) * (bw + gap) + bw / 2, y + Math.floor(i / columns) * 32 + 13);
      this.content.addChild(button);
    });
    y += Math.ceil(SOUND_IDS.length / columns) * 32 + 10;

    y = this.addHeading('gallery_audio_loops', y);
    let hall = false;
    const hallButton = new PillButton(t('gallery_audio_hall'), () => {
      hall = !hall;
      if (hall) audio.startLoop('hall_machines', true);
      else audio.stopLoop('hall_machines');
    }, { width: 150, height: 28, fontSize: 10 });
    hallButton.position.set(75, y + 14);
    let sweepAt = -1;
    const aimButton = new PillButton(t('gallery_audio_aim'), () => (sweepAt = this.heroTime), { width: 150, height: 28, fontSize: 10 });
    aimButton.position.set(75 + 160, y + 14);
    this.content.addChild(hallButton, aimButton);
    // The sweep runs on the gallery's clock (`heroTime` advances in onUpdate).
    this.audioSweep = () => {
      if (sweepAt < 0) return;
      const k = (this.heroTime - sweepAt) / AIM_SWEEP_S;
      if (k > 1) {
        audio.setAimTone(null);
        sweepAt = -1;
      } else audio.setAimTone(Math.max(0, k));
    };
    y += 40;
    const note = label(t('gallery_audio_note'), 10, UI_PALETTE.textMuted);
    note.style.wordWrap = true;
    note.style.wordWrapWidth = width;
    note.position.set(0, y);
    this.content.addChild(note);
    return y + note.height + 10;
  }

  /**
   * Scientists (plan 03, L1–L3): every Level 1 window drawn by the game's `LabWindowsView` on the
   * gallery clock, with a button per reaction its script plays (and an instant toggle, as restarts).
   */
  private buildScientists(width: number): number {
    const reactions = new Map<string, ScientistReaction[]>();
    for (const trigger of LEVEL1_SCRIPT) {
      for (const step of trigger.steps) {
        if (step.type === 'scientist') reactions.set(step.id, [...(reactions.get(step.id) ?? []), step.reaction]);
      }
    }
    const widest = Math.max(...LEVEL1_BACKDROP.windows.map((w) => w.w));
    const scale = Math.min(1.5, (width - 10) / (widest + 10));
    const pad = 8;
    let instant = false;
    let y = 0;
    const instantButton = new PillButton(t('gallery_sci_instant'), () => {
      instant = !instant;
      instantButton.setLabel(t(instant ? 'gallery_sci_instant_on' : 'gallery_sci_instant'));
      instantButton.setActive(instant);
    }, { width: 150, height: 28, fontSize: 10 });
    instantButton.position.set(75, y + 14);
    const resetButton = new PillButton(t('gallery_sci_reset'), () => this.windows?.reset(), { width: 110, height: 28, fontSize: 10 });
    resetButton.position.set(160 + 55, y + 14);
    this.content.addChild(instantButton, resetButton);
    y += 40;

    // The windows in gallery space (unscaled units), one under another, each with its buttons.
    const local = LEVEL1_BACKDROP.windows.map((def) => ({ ...def, cables: undefined }));
    const stage = new Container();
    stage.scale.set(scale);
    const buttons: PillButton[] = [];
    let ly = y / scale;
    for (const def of local) {
      def.x = pad;
      def.y = ly + pad;
      ly = def.y + def.h + pad;
      const people = def.scientists.filter((p) => reactions.has(p.id));
      people.forEach((person, i) => {
        const names = reactions.get(person.id)!;
        const button = new PillButton(`${person.id}: ${names.join(', ')}`, () => {
          for (const reaction of names) this.windows?.react(person.id, reaction, instant);
        }, { width: width - 10, height: 24, fontSize: 9 });
        button.position.set((width - 10) / 2, ly * scale + i * 28 + 12);
        buttons.push(button);
      });
      ly += (people.length * 28 + 8) / scale;
    }
    this.windows = new LabWindowsView(local, this.engine.textures, this.clock, 450, () => this.engine.audio.playSfx('glass_tap'));
    stage.addChild(this.windows.container);
    this.content.addChild(stage, ...buttons);
    y = ly * scale;

    const note = label(t('gallery_sci_note'), 10, UI_PALETTE.textMuted);
    note.style.wordWrap = true;
    note.style.wordWrapWidth = width;
    note.position.set(0, y + 4);
    this.content.addChild(note);
    return y + note.height + 14;
  }

  private buildComing(tab: GalleryTab, width: number): number {
    const coming = COMING[tab];
    const text = label(coming ? `${t('gallery_stage')} ${coming.stage}\n\n${t(coming.key)}` : '', 12, UI_PALETTE.textMuted);
    text.style.wordWrap = true;
    text.style.wordWrapWidth = width;
    text.style.lineHeight = 18;
    this.content.addChild(text);
    return text.height;
  }

  // ---------------------------------------------------------------------------

  private layout(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.hitRect.width = width;
    this.hitRect.height = height;
    this.bg.clear().rect(0, 0, width, height).fill({ color: SECTION_PALETTES.quarantine.bgBottom });

    const top = Math.max(12, height * 0.02);
    this.backButton.position.set(MARGIN + 42, top + 15);
    this.title.position.set(width / 2 + 30, top + 15);
    const contentWidth = Math.min(width - MARGIN * 2, MAX_WIDTH);
    const left = (width - contentWidth) / 2;
    const perRow = 4;
    const gap = 6;
    const buttonW = (contentWidth - gap * (perRow - 1)) / perRow;
    GALLERY_TABS.forEach((tab, i) => {
      const button = this.tabButtons.get(tab)!;
      button.setBox(buttonW, 28);
      button.position.set(left + buttonW / 2 + (i % perRow) * (buttonW + gap), top + 52 + Math.floor(i / perRow) * 34);
    });
    this.contentTop = top + 52 + Math.ceil(GALLERY_TABS.length / perRow) * 34 + 4;
    this.content.x = left;
    this.contentMask.clear().rect(0, this.contentTop, width, height - this.contentTop).fill({ color: 0xffffff });
    this.applyScroll();
  }

  private applyScroll(): void {
    const visible = this.height - this.contentTop - 12;
    const min = Math.min(0, visible - this.contentHeight);
    this.scroll = Math.max(min, Math.min(0, this.scroll));
    this.content.y = this.contentTop + 6 + this.scroll;
  }

  private handleDown(e: FederatedPointerEvent): void {
    if (e.global.y < this.contentTop) return;
    this.drag = { y: e.global.y, scroll: this.scroll };
  }

  private handleMove(e: FederatedPointerEvent): void {
    if (!this.drag) return;
    this.scroll = this.drag.scroll + (e.global.y - this.drag.y);
    this.applyScroll();
  }

  private handleUp(): void {
    this.drag = null;
  }

  private handleWheel(e: { deltaY: number }): void {
    this.scroll -= e.deltaY;
    this.applyScroll();
  }
}

// ---------------------------------------------------------------------------
// Sample art for the texture check (the real pieces arrive with stages J and K)
// ---------------------------------------------------------------------------

/** A riveted teal steel plate with a rubber rim (SAFE_STICKY sample). */
function samplePanel(): Container {
  const p = SURFACE_PALETTE.SAFE_STICKY;
  const g = new Graphics().roundRect(0, 0, 160, 64, 8).fill({ color: p.base }).stroke({ width: 3, color: p.rim, alignment: 1 });
  for (let x = 14; x + 12 <= 148; x += 24) g.rect(x, 18, 12, 28).fill({ color: p.detail });
  for (const [x, y] of [[8, 8], [152, 8], [8, 56], [152, 56]]) g.circle(x, y, 2.5).fill({ color: p.dark });
  return g;
}

/** Small pieces drawn around their own origin, each with a frame that encloses it. */
function sampleAtlasEntries(): AtlasEntry[] {
  const centred = (r: number) => new Rectangle(-r, -r, r * 2, r * 2);
  const led = (color: number) => () => new Graphics().circle(0, 0, 9).fill({ color, alpha: 0.35 }).circle(0, 0, 5).fill({ color });
  return [
    { key: 'led-safe', build: led(HAZARD_PALETTE.ledSafe), frame: centred(10) },
    { key: 'led-warn', build: led(HAZARD_PALETTE.ledWarn), frame: centred(10) },
    { key: 'led-danger', build: led(HAZARD_PALETTE.ledDanger), frame: centred(10) },
    { key: 'bubble', build: () => new Graphics().circle(0, 0, 8).stroke({ width: 1.5, color: HAZARD_PALETTE.bubble }).circle(-3, -3, 2).fill({ color: 0xffffff, alpha: 0.8 }), frame: centred(10) },
    {
      key: 'eye',
      build: () => new Graphics().circle(0, 0, 14).fill({ color: 0x0f172a }).stroke({ width: 2, color: HAZARD_PALETTE.net }).circle(0, 0, 6).fill({ color: HAZARD_PALETTE.ledDanger }),
      frame: centred(16),
    },
    {
      key: 'stripes',
      build: () => {
        const g = new Graphics().rect(0, 0, 40, 12).fill({ color: HAZARD_PALETTE.stripeB });
        for (let x = -12; x < 40; x += 12) g.poly([x, 12, x + 6, 12, x + 18, 0, x + 12, 0]).fill({ color: HAZARD_PALETTE.stripeA });
        return g;
      },
      frame: new Rectangle(0, 0, 40, 12),
    },
    { key: 'rivet', build: () => new Graphics().circle(0, 0, 3).fill({ color: 0x94a3b8 }).circle(-1, -1, 1).fill({ color: 0xe2e8f0 }), frame: centred(4) },
  ];
}


/** Zoom of the hero samples (the game's octopus is small on a phone screen). */
const HERO_ZOOM = 2;
/** Period of the looping shot sample (s). */
const SHOT_LOOP_S = 2.2;
/** Period of the looping contact samples (s). */
const CONTACT_LOOP_S = 1.8;
/** Length of the aiming-tone sweep in the sound console (s). */
const AIM_SWEEP_S = 1.6;

interface HeroSample {
  player: Player;
  view: PlayerView;
  /** Where the sample sits in the content (the view follows the body position). */
  anchor?: { x: number; y: number };
  /** Per-frame pose of the fake player (e.g. a sweeping aim). */
  pose?: (player: Player, time: number) => void;
  /** Look target in global coordinates. */
  look?: () => { x: number; y: number } | null;
  /** Slingshot pull (direction and strength), as the scene passes it while aiming. */
  aim?: () => AimInput | null;
  /** Inside a bubble jet. */
  jet?: boolean;
}
