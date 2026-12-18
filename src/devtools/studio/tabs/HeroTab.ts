import { Graphics } from 'pixi.js';
import { UI_PALETTE, SURFACE_PALETTE } from '../../../art/palette';
import { Player } from '../../../game/entities/Player';
import { HeroFx } from '../../../render/hero/HeroFx';
import { PlayerView, type AimInput } from '../../../render/hero/PlayerView';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import type { Vec2 } from '../../../physics/types';
import { PillButton } from '../../../ui/PillButton';
import { CLOCK_SPEEDS, label, type StudioTab, type TabHost } from '../studioKit';

const HEADINGS = {
  ink: 'Atrament (poświata)',
  aim: 'Celowanie',
  flight: 'Strzał i lot',
  contact: 'Kontakt z powierzchnią',
  special: 'Stany specjalne',
};
const CAPTIONS = {
  flare: 'Błysk atramentu',
  aim_side: 'Przy ścianie',
  shot: 'Strzał',
  cruise: 'Lot',
  fall: 'Spadanie',
  fall_cycle: 'Narastające spadanie',
};
const CAPTION_BY_KEY: Record<string, string> = {
  attach: 'Przyssanie',
  glass: 'Szyba',
  membrane: 'Odbicie od membrany',
  jet: 'W strumieniu',
  shock: 'Prąd',
  hit: 'Trafienie',
  fail: 'Porażka',
  beat: 'Zwolnienie',
  startle: 'Spłoszenie',
  finale: 'Finał',
};
const caption = (key: string): string => CAPTION_BY_KEY[key] ?? key;

/** Oktuś in every state: ink glow, aiming, flight, contact, special states (the game's PlayerView on the studio clock). */
export class HeroTab implements StudioTab {
  private heroes: HeroSample[] = [];
  private heroTime = 0;
  private heroFx: HeroFx | null = null;

  constructor(private readonly host: TabHost) {}

  public update(dt: number): void {
    this.heroTime += dt;
    for (const hero of this.heroes) {
      hero.pose?.(hero.player, this.heroTime);
      // The view follows the body: keep the body at the sample's place.
      if (hero.anchor) {
        hero.player.body.position.x = hero.anchor.x;
        hero.player.body.position.y = hero.anchor.y;
      }
      hero.view.sync(hero.player, dt, hero.look?.() ?? null, hero.aim?.() ?? null, hero.jet ?? false);
    }
    this.heroFx?.update(dt);
  }

  public destroy(): void {
    this.heroes = [];
    this.heroFx = null;
  }

  /** 1× / ¼× / pause for the studio clock. */
  private addClockControls(y: number): number {
    CLOCK_SPEEDS.forEach(([text, speed], i) => {
      const button = new PillButton(text, () => this.host.setSpeed(speed), { width: 64, height: 28, fontSize: 12 });
      button.position.set(40 + i * 72, y + 14);
      this.host.content.addChild(button);
    });
    return y + 40;
  }

  /** A row heading of the hero tab. */
  private addHeading(text: string, y: number): number {
    const heading = label(text, 11, UI_PALETTE.text, true);
    heading.position.set(0, y);
    this.host.content.addChild(heading);
    return y + 22;
  }

  /** One hero sample: the game's `PlayerView` (on the gallery clock) driven by a real `Player`. */
  private addHero(x: number, y: number, caption: string, setup: (player: Player) => void, extra: Partial<HeroSample> = {}): HeroSample {
    const player = new Player();
    player.body.state = 'ATTACHED';
    player.body.surfaceNormal = { x: 0, y: -1 };
    setup(player);
    const view = new PlayerView(this.host.clock, this.host.engine.textures);
    view.scale.set(HERO_ZOOM);
    view.position.set(x, y);
    const tag = label(caption, 9, UI_PALETTE.textMuted);
    tag.anchor.set(0.5, 0);
    tag.position.set(x, y + C.PLAYER_PHYSICS_R * 2.2 * HERO_ZOOM);
    this.host.content.addChild(view, tag);
    const sample: HeroSample = { player, view, ...extra };
    this.heroes.push(sample);
    return sample;
  }

  /** Oktuś in every state (stage I): ink glow, aiming, flight, contact, special states. */
  public build(width: number): number {
    let y = this.addClockControls(0);
    const cell = width / 4;
    // Room for the sample, its caption (2.2 R below the centre) and a gap before the next row.
    const rowH = C.PLAYER_PHYSICS_R * 4.8 * HERO_ZOOM;
    const cx = (i: number) => cell * (i + 0.5);
    // Remember where each sample sits: views are positioned in content space (sync moves them).
    const place = (sample: HeroSample, px: number, py: number) => (sample.anchor = { x: px, y: py });

    y = this.addHeading(HEADINGS.ink, y);
    const inkLevels: [number, string][] = [[1, '100%'], [0.5, '50%'], [0.2, '20%'], [0, '0%']];
    inkLevels.forEach(([ink, caption], i) => {
      const py = y + rowH * 0.45;
      place(this.addHero(cx(i), py, caption, (p) => (p.ink = ink * C.INK_MAX)), cx(i), py);
    });
    y += rowH;
    const flare = this.addHero(cx(0), y + rowH * 0.45, CAPTIONS.flare, (p) => (p.ink = 0));
    place(flare, cx(0), y + rowH * 0.45);
    const flareButton = new PillButton(CAPTIONS.flare, () => flare.view.playInkFlash(1), { width: 110, height: 28, fontSize: 11 });
    flareButton.position.set(cx(1) + 40, y + rowH * 0.45);
    this.host.content.addChild(flareButton);
    y += rowH;

    // Aiming: three fixed pull strengths on a floor, then a side wall with the pull building up
    // and releasing. The direction sweeps through the half-plane away from the wall.
    y = this.addHeading(HEADINGS.aim, y);
    const aims: { power: number | null; normal: Vec2; caption: string }[] = [
      { power: 0.35, normal: { x: 0, y: -1 }, caption: '35%' },
      { power: 0.7, normal: { x: 0, y: -1 }, caption: '70%' },
      { power: 1, normal: { x: 0, y: -1 }, caption: '100%' },
      { power: null, normal: { x: 1, y: 0 }, caption: CAPTIONS.aim_side },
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
        look: () => this.host.content.toGlobal({ x: px + dir.x * 120, y: py + dir.y * 120 }),
      });
      place(sample, px, py);
    });
    y += rowH;

    // Shot and flight: a shot on a loop (ink cone + bubbles, squash, flight that slows down and
    // lands), cruising at full speed, a worried fast fall and a fall that builds up.
    y = this.addHeading(HEADINGS.flight, y);
    const fx = new HeroFx(this.host.engine.textures);
    fx.scale.set(HERO_ZOOM);
    this.host.content.addChildAt(fx, 0);
    this.heroFx = fx;
    const flightY = y + rowH * 0.45;
    const shotDir = { x: 0.6, y: -0.8 };
    let shotAt = -10;
    const shot = this.addHero(cx(0), flightY, CAPTIONS.shot, () => {}, {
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
    const cruise = this.addHero(cx(1), flightY, CAPTIONS.cruise, (p) => (p.body.state = 'SWIMMING'), {
      pose: (p, time) => {
        const a = -Math.PI / 2 + 0.5 * Math.sin(time * 0.7);
        p.body.velocity = { x: Math.cos(a) * C.MAX_SPEED, y: Math.sin(a) * C.MAX_SPEED };
      },
    });
    place(cruise, cx(1), flightY);
    const fall = this.addHero(cx(2), flightY, CAPTIONS.fall, (p) => {
      p.body.state = 'SWIMMING';
      p.body.velocity = { x: 0, y: 900 };
    }, { pose: (p, time) => (p.body.velocity = { x: 140 * Math.sin(time * 1.3), y: 900 }) });
    place(fall, cx(2), flightY);
    const fallCycle = this.addHero(cx(3), flightY, CAPTIONS.fall_cycle, (p) => (p.body.state = 'SWIMMING'), {
      pose: (p, time) => (p.body.velocity = { x: 0, y: 450 - 450 * Math.cos(time * 0.8) }),
    });
    place(fallCycle, cx(3), flightY);
    y += rowH;

    // Contact: a looping attach (suction ring), a bump into a glass wall on the left (surprised
    // eyes, suction marks) and a membrane bounce (strong squash, ink flare).
    y = this.addHeading(HEADINGS.contact, y);
    const contactY = y + rowH * 0.45;
    const R = C.PLAYER_PHYSICS_R;
    const contacts: { key: string; normal: Vec2; play: (s: HeroSample, at: Vec2) => void }[] = [
      {
        key: 'attach',
        normal: { x: 0, y: -1 },
        play: (s, at) => {
          s.view.playAttach(600);
          fx.ring(at, { x: 0, y: -1 }, SURFACE_PALETTE.SAFE_STICKY.contact, 0.85);
          fx.bubble(at.x, at.y, 0, -40, 0.5);
        },
      },
      {
        key: 'glass',
        normal: { x: 1, y: 0 },
        play: (s, at) => {
          s.view.playGlass(700);
          fx.suctionMarks(at, { x: 1, y: 0 }, SURFACE_PALETTE.NON_STICKY.contact);
        },
      },
      {
        key: 'membrane',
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
      const sample: HeroSample = this.addHero(px, contactY, caption(key), (p) => (p.body.surfaceNormal = { ...normal }), {
        pose: (_p, time) => {
          if (time < next) return;
          next = time + CONTACT_LOOP_S;
          play(sample, at);
        },
      });
      place(sample, px, contactY);
      // The surface itself: a short bar under / beside the sample.
      const color = SURFACE_PALETTE[key === 'glass' ? 'NON_STICKY' : key === 'membrane' ? 'BOUNCE_PAD' : 'SAFE_STICKY'];
      const bar = new Graphics();
      if (normal.x !== 0) bar.rect(-3, -R * HERO_ZOOM * 1.4, 3, R * HERO_ZOOM * 2.8);
      else bar.rect(-R * HERO_ZOOM * 1.4, 0, R * HERO_ZOOM * 2.8, 4);
      bar.fill({ color: color.base }).stroke({ width: 1, color: color.rim });
      bar.position.set(at.x * HERO_ZOOM, at.y * HERO_ZOOM);
      this.host.content.addChildAt(bar, 0);
    });
    y += rowH;

    // Special states, each on a loop: jet, shock, hit, failure, beat, tank lid, finale.
    y = this.addHeading(HEADINGS.special, y);
    const special: { key: string; period: number; play?: (s: HeroSample, at: Vec2) => void; jet?: boolean }[] = [
      { key: 'jet', period: 0, jet: true },
      {
        key: 'shock',
        period: 2,
        play: (s, at) => {
          s.view.playHit('electric');
          fx.shockSparks(at, R * 1.3);
        },
      },
      { key: 'hit', period: 2, play: (s) => s.view.playHit('normal') },
      {
        key: 'fail',
        period: 2.4,
        play: (s) => {
          s.view.reset();
          s.view.playFail(1);
        },
      },
      { key: 'beat', period: 3, play: (s, at) => s.view.playBeat(1.1, { x: at.x + 200, y: at.y - 60 }, at) },
      { key: 'startle', period: 2.4, play: (s) => s.view.playStartle() },
      {
        key: 'finale',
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
      const failing = key === 'fail';
      const sample: HeroSample = this.addHero(px, py, caption(key), (p) => {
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
}


/** Zoom of the hero samples (the game's octopus is small on a phone screen). */
const HERO_ZOOM = 2;
/** Period of the looping shot sample (s). */
const SHOT_LOOP_S = 2.2;
/** Period of the looping contact samples (s). */
const CONTACT_LOOP_S = 1.8;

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
