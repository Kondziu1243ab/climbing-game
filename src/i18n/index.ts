import type { DifficultyId } from '../engine/difficulty';

export type LanguageId = 'pl' | 'en';

const STORAGE_KEY = 'ucieczka_z_glebin_language';

const TRANSLATIONS = {
  pl: {
    // Start screen
    gameTitle: 'UCIECZKA Z GŁĘBIN',
    gameSubtitle: 'Obiekt #08 czeka na sygnał do ucieczki',
    difficultyHeading: 'POZIOM TRUDNOŚCI',
    startButton: 'START',
    continueButton: 'KONTYNUUJ',
    resetProgress: 'RESETUJ POSTĘP',
    soundOn: 'DŹWIĘK: WŁ',
    soundOff: 'DŹWIĘK: WYŁ',
    testHero: 'TESTING',
    playgroundTitle: 'PLAYGROUND',
    playgroundBack: '← MENU',
    playgroundLevels: 'WYBÓR POZIOMU',
    playgroundSettings: 'USTAWIENIA',
    playgroundLaunch: 'URUCHOM POZIOM',
    playgroundHeroLabel: 'Obiekt #08 • podgląd',
    settingDifficulty: 'Trudność',
    settingSound: 'Dźwięk',
    settingLanguage: 'Język',
    settingGraphics: 'Grafika',
    graphics_art: 'DOCELOWA',
    graphics_basic: 'BASIC',
    soundOnShort: 'WŁ',
    soundOffShort: 'WYŁ',
    setting_music: 'Muzyka',
    setting_sfx: 'Efekty',
    setting_vibration: 'Wibracje',
    setting_quality: 'Jakość',
    quality_auto: 'AUTO',
    quality_high: 'WYSOKA',
    quality_low: 'NISKA',
    controlsHint: 'Przeciągnij i puść w dowolnym miejscu, aby wystrzelić',
    languageLabel: 'JĘZYK',

    // Difficulty
    difficulty_easy_label: 'ŁATWY',
    difficulty_easy_desc: '4 ♥ • Wolniejsze zagrożenia • Więcej atramentu',
    difficulty_normal_label: 'NORMALNY',
    difficulty_normal_desc: '3 ♥ • Zbalansowane tempo • Standardowy atrament',
    difficulty_hard_label: 'TRUDNY',
    difficulty_hard_desc: '2 ♥ • Szybkie zagrożenia • Oszczędny atrament',

    // HUD
    hud_menu: 'MENU',
    hud_restart: 'RESTART',
    hud_depth: 'GŁĘBOKOŚĆ',
    hud_shrimps: 'KREWETKI',
    hud_ink: 'ATRAMENT',
    hud_pause: 'PAUZA',
    hud_resume: 'WZNÓW',
    hud_restartFromStart: 'OD POCZĄTKU (3000 m)',
    hud_mainMenu: 'MENU GŁÓWNE',
    hud_caughtInBulkhead: 'ZŁAPANA W ŚLUZIE!',
    hud_outOfStamina: 'KONIEC SIŁ',
    hud_fromCheckpoint: 'OD PUNKTU KONTROLNEGO (2200 m)',

    // Level 1 & scripted events
    level1_title: 'POZIOM 1: LABORATORIUM',
    level1_subtitle: 'Komora kwarantanny • Uciekaj w górę!',
    level2_title: 'POZIOM 2: RÓW OCEANICZNY',
    level3_title: 'POZIOM 3: RAFA KORALOWA',
    level4_title: 'POZIOM 4: WRZAKOWISKO STATKÓW',

    // End / Game Over / Victory
    gameOver_title: 'ZŁAPANY!',
    gameOver_subtitle: 'Obiekt #08 wrócił do zbiornika.',
    victory_title: 'POZIOM UKOŃCZONY!',
    victory_next: 'NASTĘPNY POZIOM',
    victory_menu: 'WRÓĆ DO MENU',
    tryAgain: 'SPRÓBUJ PONOWNIE',

    // Placeholder overlay
    placeholder_badge: 'WKRÓTCE',
    placeholder_back: 'WRÓĆ DO MENU',
    placeholder_next: 'NASTĘPNY POZIOM',

    // Physics sandbox
    playgroundSandbox: 'PIASKOWNICA FIZYKI',
    settingAimMode: 'Sterowanie',
    aimMode_slingshot: 'PROCA',
    aimMode_direct: 'WSKAZANIE',
    sandbox_tools: 'NARZĘDZIA',
    sandbox_debug: 'DEBUG',
    sandbox_respawn: 'RESPAWN',
    sandbox_infiniteInk: '∞ ATRAMENT',
    sandbox_god: 'NIEŚMIERTELNOŚĆ',
    sandbox_slow: 'ZWOLNIJ ×0.25',
    sandbox_nextSection: 'SEKCJA ▸',
    sandbox_pause: 'PAUZA',
    sandbox_hint_slingshot: 'Przeciągnij w dowolnym miejscu i puść — strzał w przeciwną stronę',
    sandbox_hint_direct: 'Przeciągnij w stronę, w którą chcesz płynąć, i puść',
    sandbox_keys: 'D debug • R respawn • 1–0 sekcje • I atrament • G nieśm. • T zwolnij • P pauza • . klatka • M sterowanie • V greybox • F wydajność • Q jakość',
    sandbox_dead: 'KONIEC SIŁ — powrót do punktu kontrolnego',
    sandbox_finish: 'META!',
    sandbox_noInk: 'BRAK ATRAMENTU',
    sandbox_height: 'GŁĘBOKOŚĆ',
    sandbox_section_start: 'START • podłoga i ściany przyssawne',
    sandbox_section_ledges: 'ZYGZAK PÓŁEK • celowanie ze ściany',
    sandbox_section_glass: 'SZKŁO • odbicia, bez odnawiania atramentu',
    sandbox_section_bounce: 'TRAMPOLINY • odbicia wzdłuż normalnej',
    sandbox_section_shrimps: 'SZYB Z KREWETKAMI • strzały w locie + slow-mo',
    sandbox_section_forces: 'POLA SIŁ • bąbelki, prąd, wir',
    sandbox_section_hazards: 'ZAGROŻENIA • kolce i laser z ostrzeżeniem',
    sandbox_section_enemies: 'PRZECIWNICY • odrzut i nietykalność',
    sandbox_section_tunnel: 'TEST TUNELOWANIA • 1250 px/s w szybę 4 px',
    sandbox_section_finish: 'META',
    // Levels
    level_keys: 'D debug • R restart od punktu • 1–6 sekcje • 7 przed pościgiem • I atrament • G nieśm. • T zwolnij • P pauza • M sterowanie • V greybox • F wydajność • Q jakość',
    level_fail_hp: 'KONIEC SIŁ — powrót do punktu kontrolnego',
    level_checkpoint: 'PUNKT KONTROLNY',
    level_fail_caught: 'DOGONIŁY CIĘ GRODZIE! — powrót do punktu kontrolnego',
    playgroundLabPolygon: 'POLIGON ETAPU 1',
    playgroundArtGallery: 'GALERIA OPRAWY',
    playgroundBugTests: 'LISTA TESTÓW',
    gallery_title: 'GALERIA OPRAWY',
    gallery_tab_palette: 'Paleta',
    gallery_tab_textures: 'Tekstury',
    gallery_tab_motion: 'Ruch',
    gallery_tab_hazards: 'Przeszkody',
    gallery_tab_scientists: 'Naukowcy',
    gallery_tab_vfx: 'Efekty',
    gallery_tab_audio: 'Audio',
    gallery_tab_hero: 'Oktuś',
    gallery_palette_sections: 'SEKCJE: tło, plany daleki / środkowy / bliski, akcenty, konstrukcje',
    gallery_palette_station: 'STANY STACJI: kolor, tint, winieta (obwódka = alarm)',
    gallery_palette_surfaces: 'POWIERZCHNIE: baza, rant, cień, detal, kontakt',
    gallery_palette_hazards: 'ZAGROŻENIA I UI',
    gallery_textures_info: 'Fabryka tekstur: jeden wypiek i jeden atlas z małych kawałków. Różowy krzyżyk to pozycja sprite’a — początek rysunku musi leżeć dokładnie na nim.',
    gallery_textures_pieces: 'kawałków',
    gallery_textures_owned: 'tekstur w fabryce:',
    gallery_motion_note: 'Easingi projektu na zegarze świata galerii. Pauza i ¼× działają jak zatrzymany kadr i slow-mo w grze.',
    gallery_stage: 'Etap',
    gallery_soon_hazards: 'Dysze, siatki, czujnik grupowy, kable, zaciski i grodzie w każdej fazie (suwak fazy, odtwarzanie cyklu).',
    gallery_soon_scientists: 'Reakcje naukowców z osi czasu (z instant i bez), z przewijaniem w GSDevTools.',
    gallery_sci_instant: 'Natychmiast: wył.',
    gallery_sci_instant_on: 'Natychmiast: wł.',
    gallery_sci_reset: 'Od nowa',
    gallery_sci_note: 'Każde okno z poziomu 1 z reakcjami z jego skryptu. „Natychmiast” to restart od checkpointu: poza końcowa bez animacji i bez efektów. Zakładka „Ruch” zatrzymuje i zwalnia zegar.',
    gallery_soon_vfx: 'Bąbelki, atrament, iskry, piana, pierścienie, shake i błyski.',
    gallery_audio_sfx: 'Efekty (syntezowane placeholdery, N2)',
    gallery_audio_loops: 'Pętle i ton celowania',
    gallery_audio_hall: 'Hala: włącz / wyłącz',
    gallery_audio_aim: 'Ton celowania 0–100%',
    gallery_audio_note: 'Dźwięk rusza po pierwszym dotknięciu ekranu (wymóg przeglądarek). W tle gra generowana muzyka; w rozgrywce brzmią tylko sporadyczne efekty (soundMix), tu słychać wszystkie.',
    gallery_hero_ink: 'Atrament na ciele (blask plamek)',
    gallery_hero_flare: 'Zryw blasku',
    gallery_hero_aim: 'Celowanie (siła naciągu; ostatni na bocznej ścianie)',
    gallery_hero_aim_side: 'Bok: 0–100%',
    gallery_hero_flight: 'Strzał i lot (stożek atramentu, macki za głową, opadanie)',
    gallery_hero_shot: 'Strzał w pętli',
    gallery_hero_cruise: 'Lot pełną prędkością',
    gallery_hero_fall: 'Szybkie opadanie',
    gallery_hero_fall_cycle: 'Opadanie 0–900 px/s',
    gallery_hero_contact: 'Kontakt (przyssanie, szkło ze śladem, membrana)',
    gallery_hero_attach: 'Przyssanie',
    gallery_hero_glass: 'Szkło',
    gallery_hero_membrane: 'Membrana',
    gallery_hero_special: 'Stany specjalne (pętle)',
    gallery_hero_jet: 'Dysza',
    gallery_hero_shock: 'Porażenie',
    gallery_hero_hit: 'Trafienie',
    gallery_hero_fail: 'Porażka',
    gallery_hero_beat: 'Beat (zerka w prawo)',
    gallery_hero_startle: 'Pokrywa zbiornika',
    gallery_hero_finale: 'Finał',
    lab_keys: 'D debug • R respawn • 1–9 sekcje • B zaciemnienie • I atrament • G nieśm. • T zwolnij • P pauza • M sterowanie • V greybox • F wydajność • Q jakość',
    lab_blackout: 'ZACIEMNIENIE',
    lab_section_jets: 'DYSZE BĄBELKÓW • stała i pulsująca kolumna',
    lab_section_membranes: 'MEMBRANY • sprężyste odbicia, także skośne',
    lab_section_wires: 'KABLE POD NAPIĘCIEM • wiszący, bramka, wahadło',
    lab_section_nets: 'RAMIONA Z SIECIĄ • oślep czujnik chmurą atramentu',
    lab_section_clamps: 'SZYB WENTYLACYJNY • dysza i zaciski',
    lab_section_blackout: 'ZACIEMNIENIE • krąg światła wokół gracza',
    lab_section_chase: 'MINI-POŚCIG • zamykające się grodzie',
    lab_section_machines: 'HALA MASZYN • czujnik grupowy wyłącza ramiona i zasysanie',
    lab_section_finish: 'META',
    level1_complete: 'ETAP 1 UKOŃCZONY!',
    fail_title_caught: 'DOGONIŁY CIĘ GRODZIE!',
    fail_title_hp: 'KONIEC SIŁ',
    fail_retry: 'SPRÓBUJ PONOWNIE',
    fail_checkpoint: 'punkt kontrolny',
    level1_section_quarantine: 'KWARANTANNA',
    level1_section_aquariums: 'KOLUMNA AKWARIÓW',
    level1_section_filtration: 'WIEŻA FILTRACJI',
    'level1_section_machine-hall': 'HALA MASZYN',
    level1_section_lockdown: 'WĘZEŁ BLOKADY',
    level1_section_shaft: 'SZYB WENTYLACYJNY',
    level_hint_first_shot: 'Przeciągnij i puść, żeby wystrzelić się z procy',
    level_tip_sensor: 'Ten czerwony czujnik steruje wszystkimi ramionami z siatkami w tej części laboratorium. Wystrzel się tuż obok niego — atrament go oślepi i ramiona się wyłączą.',
    tip_continue: 'DOTKNIJ, ABY KONTYNUOWAĆ',
    sensor_tripped: 'CZUJNIK OŚLEPIONY — MASZYNY WYŁĄCZONE',
    view_mode_art: 'Grafika: docelowa',
    view_mode_greybox: 'Grafika: basic',
    complete_time: 'Czas',
    complete_record: 'NOWY REKORD!',
    complete_best: 'Rekord',
    complete_no_record: 'z punktów kontrolnych — bez rekordu',
    complete_jumps: 'Skoki',
    complete_shrimps: 'Krewetki',
    complete_hits: 'Trafienia',
    complete_next: 'DALEJ',
    complete_replay: 'POWTÓRZ',
    level2_placeholder: 'ETAP 2: RÓW OCEANICZNY\nw budowie',
    start_badge: 'PROJEKT ABYSS • 3000 m',
    loading_title: 'WCZYTYWANIE',
    loading_fonts: 'CZCIONKI',
    loading_textures: 'GRAFIKA LABORATORIUM',
    loading_level: 'PRZYGOTOWANIE ETAPU',
  },
  en: {
    // Start screen
    gameTitle: 'ESCAPE FROM THE DEEP',
    gameSubtitle: 'Subject #08 awaits the escape signal',
    difficultyHeading: 'DIFFICULTY',
    startButton: 'START',
    continueButton: 'CONTINUE',
    resetProgress: 'RESET PROGRESS',
    soundOn: 'SOUND: ON',
    soundOff: 'SOUND: OFF',
    testHero: 'TESTING',
    playgroundTitle: 'PLAYGROUND',
    playgroundBack: '← MENU',
    playgroundLevels: 'LEVEL SELECT',
    playgroundSettings: 'SETTINGS',
    playgroundLaunch: 'LAUNCH LEVEL',
    playgroundHeroLabel: 'Subject #08 • preview',
    settingDifficulty: 'Difficulty',
    settingSound: 'Sound',
    settingLanguage: 'Language',
    settingGraphics: 'Graphics',
    graphics_art: 'TARGET',
    graphics_basic: 'BASIC',
    soundOnShort: 'ON',
    soundOffShort: 'OFF',
    setting_music: 'Music',
    setting_sfx: 'Effects',
    setting_vibration: 'Vibration',
    setting_quality: 'Quality',
    quality_auto: 'AUTO',
    quality_high: 'HIGH',
    quality_low: 'LOW',
    controlsHint: 'Drag and release anywhere to launch',
    languageLabel: 'LANGUAGE',

    // Difficulty
    difficulty_easy_label: 'EASY',
    difficulty_easy_desc: '4 ♥ • Slower hazards • More ink',
    difficulty_normal_label: 'NORMAL',
    difficulty_normal_desc: '3 ♥ • Balanced pace • Standard ink',
    difficulty_hard_label: 'HARD',
    difficulty_hard_desc: '2 ♥ • Fast hazards • Scarce ink',

    // HUD
    hud_menu: 'MENU',
    hud_restart: 'RESTART',
    hud_depth: 'DEPTH',
    hud_shrimps: 'SHRIMPS',
    hud_ink: 'INK',
    hud_pause: 'PAUSE',
    hud_resume: 'RESUME',
    hud_restartFromStart: 'FROM START (3000 m)',
    hud_mainMenu: 'MAIN MENU',
    hud_caughtInBulkhead: 'CAUGHT IN AIRLOCK!',
    hud_outOfStamina: 'OUT OF STAMINA',
    hud_fromCheckpoint: 'FROM CHECKPOINT (2200 m)',

    // Level 1 & scripted events
    level1_title: 'LEVEL 1: LABORATORY',
    level1_subtitle: 'Quarantine tank • Escape upward!',
    level2_title: 'LEVEL 2: OCEAN TRENCH',
    level3_title: 'LEVEL 3: CORAL REEF',
    level4_title: 'LEVEL 4: SHIPWRECK GRAVEYARD',

    // End / Game Over / Victory
    gameOver_title: 'CAPTURED!',
    gameOver_subtitle: 'Subject #08 was returned to the tank.',
    victory_title: 'LEVEL COMPLETE!',
    victory_next: 'NEXT LEVEL',
    victory_menu: 'BACK TO MENU',
    tryAgain: 'TRY AGAIN',

    // Placeholder overlay
    placeholder_badge: 'COMING SOON',
    placeholder_back: 'BACK TO MENU',
    placeholder_next: 'NEXT LEVEL',

    // Physics sandbox
    playgroundSandbox: 'PHYSICS SANDBOX',
    settingAimMode: 'Controls',
    aimMode_slingshot: 'SLINGSHOT',
    aimMode_direct: 'POINT',
    sandbox_tools: 'TOOLS',
    sandbox_debug: 'DEBUG',
    sandbox_respawn: 'RESPAWN',
    sandbox_infiniteInk: '∞ INK',
    sandbox_god: 'GOD MODE',
    sandbox_slow: 'SLOW ×0.25',
    sandbox_nextSection: 'SECTION ▸',
    sandbox_pause: 'PAUSE',
    sandbox_hint_slingshot: 'Drag anywhere and release — you shoot the opposite way',
    sandbox_hint_direct: 'Drag toward where you want to swim and release',
    sandbox_keys: 'D debug • R respawn • 1–0 sections • I ink • G god • T slow • P pause • . frame • M controls • V greybox • F perf • Q quality',
    sandbox_dead: 'OUT OF STAMINA — back to checkpoint',
    sandbox_finish: 'FINISH!',
    sandbox_noInk: 'NO INK',
    sandbox_height: 'DEPTH',
    sandbox_section_start: 'START • sticky floor and walls',
    sandbox_section_ledges: 'ZIG-ZAG LEDGES • aiming from walls',
    sandbox_section_glass: 'GLASS • bounces, no ink refill',
    sandbox_section_bounce: 'BOUNCE PADS • launch along the normal',
    sandbox_section_shrimps: 'SHRIMP SHAFT • mid-water shots + slow-mo',
    sandbox_section_forces: 'FORCE ZONES • bubbles, current, vortex',
    sandbox_section_hazards: 'HAZARDS • spikes and a telegraphed laser',
    sandbox_section_enemies: 'ENEMIES • knockback and invulnerability',
    sandbox_section_tunnel: 'TUNNELLING TEST • 1250 px/s into 4 px glass',
    sandbox_section_finish: 'FINISH',
    // Levels
    level_keys: 'D debug • R restart at checkpoint • 1–6 sections • 7 before the chase • I ink • G god • T slow • P pause • M controls • V greybox • F perf • Q quality',
    level_fail_hp: 'OUT OF STAMINA — back to checkpoint',
    level_checkpoint: 'CHECKPOINT',
    level_fail_caught: 'THE BULKHEADS CAUGHT YOU! — back to checkpoint',
    playgroundLabPolygon: 'STAGE 1 TEST RANGE',
    playgroundArtGallery: 'ART GALLERY',
    playgroundBugTests: 'TEST CHECKLIST',
    gallery_title: 'ART GALLERY',
    gallery_tab_palette: 'Palette',
    gallery_tab_textures: 'Textures',
    gallery_tab_motion: 'Motion',
    gallery_tab_hazards: 'Hazards',
    gallery_tab_scientists: 'Scientists',
    gallery_tab_vfx: 'Effects',
    gallery_tab_audio: 'Audio',
    gallery_tab_hero: 'Oktuś',
    gallery_palette_sections: 'SECTIONS: background, far / middle / near layers, accents, structures',
    gallery_palette_station: 'STATION STATES: colour, wash, vignette (ring = alarm)',
    gallery_palette_surfaces: 'SURFACES: base, rim, shadow, detail, contact',
    gallery_palette_hazards: 'HAZARDS AND UI',
    gallery_textures_info: 'Texture factory: one bake and one atlas of small pieces. The pink cross is the sprite position: the drawing origin must sit exactly on it.',
    gallery_textures_pieces: 'pieces',
    gallery_textures_owned: 'textures in the factory:',
    gallery_motion_note: 'The project eases on the gallery world clock. Pause and ¼× work like the freeze frame and slow motion in the game.',
    gallery_stage: 'Stage',
    gallery_soon_hazards: 'Jets, nets, group sensor, wires, clamps and bulkheads in every phase (phase slider, cycle playback).',
    gallery_soon_scientists: 'Scientist reactions from timelines (with and without instant), scrubbed with GSDevTools.',
    gallery_sci_instant: 'Instant: off',
    gallery_sci_instant_on: 'Instant: on',
    gallery_sci_reset: 'Reset',
    gallery_sci_note: 'Every Level 1 window with the reactions from its script. "Instant" is a checkpoint restart: the end pose, no animation, no effects. The Motion tab pauses and slows the clock.',
    gallery_soon_vfx: 'Bubbles, ink, sparks, foam, rings, shake and flashes.',
    gallery_audio_sfx: 'Effects (synthesised placeholders, N2)',
    gallery_audio_loops: 'Loops and the aiming tone',
    gallery_audio_hall: 'Hall: on / off',
    gallery_audio_aim: 'Aiming tone 0–100%',
    gallery_audio_note: 'Sound starts after the first tap on the screen (a browser rule). Generated music plays in the background; in play only sporadic effects sound (soundMix), here you hear them all.',
    gallery_hero_ink: 'Ink on the body (spot glow)',
    gallery_hero_flare: 'Glow flare',
    gallery_hero_aim: 'Aiming (pull strength; last one on a side wall)',
    gallery_hero_aim_side: 'Side: 0–100%',
    gallery_hero_flight: 'Shot and flight (ink cone, tentacles behind the head, falling)',
    gallery_hero_shot: 'Shot on a loop',
    gallery_hero_cruise: 'Flight at full speed',
    gallery_hero_fall: 'Fast fall',
    gallery_hero_fall_cycle: 'Fall 0–900 px/s',
    gallery_hero_contact: 'Contact (suction, glass with marks, membrane)',
    gallery_hero_attach: 'Attach',
    gallery_hero_glass: 'Glass',
    gallery_hero_membrane: 'Membrane',
    gallery_hero_special: 'Special states (loops)',
    gallery_hero_jet: 'Jet',
    gallery_hero_shock: 'Shock',
    gallery_hero_hit: 'Hit',
    gallery_hero_fail: 'Failure',
    gallery_hero_beat: 'Beat (glances right)',
    gallery_hero_startle: 'Tank lid',
    gallery_hero_finale: 'Finale',
    lab_keys: 'D debug • R respawn • 1–9 sections • B blackout • I ink • G god • T slow • P pause • M controls • V greybox • F perf • Q quality',
    lab_blackout: 'BLACKOUT',
    lab_section_jets: 'BUBBLE JETS • constant and pulsing columns',
    lab_section_membranes: 'MEMBRANES • elastic bounces, angled too',
    lab_section_wires: 'LIVE WIRES • hanging, gate, pendulum',
    lab_section_nets: 'NET ARMS • blind the sensor with an ink cloud',
    lab_section_clamps: 'VENT SHAFT • jet and lock clamps',
    lab_section_blackout: 'BLACKOUT • light circle around the player',
    lab_section_chase: 'MINI CHASE • closing bulkheads',
    lab_section_machines: 'MACHINE HALL • a group sensor shuts the arms and suction down',
    lab_section_finish: 'FINISH',
    level1_complete: 'STAGE 1 COMPLETE!',
    fail_title_caught: 'THE BULKHEADS CAUGHT YOU!',
    fail_title_hp: 'OUT OF STRENGTH',
    fail_retry: 'TRY AGAIN',
    fail_checkpoint: 'checkpoint',
    level1_section_quarantine: 'QUARANTINE',
    level1_section_aquariums: 'AQUARIUM COLUMN',
    level1_section_filtration: 'FILTRATION TOWER',
    'level1_section_machine-hall': 'MACHINE HALL',
    level1_section_lockdown: 'LOCKDOWN HUB',
    level1_section_shaft: 'VENTILATION SHAFT',
    level_hint_first_shot: 'Drag and release to fling yourself',
    level_tip_sensor: 'This red sensor controls every net arm in this part of the lab. Shoot right next to it — the ink blinds it and the arms shut down.',
    tip_continue: 'TAP TO CONTINUE',
    sensor_tripped: 'SENSOR BLINDED — MACHINES OFFLINE',
    view_mode_art: 'Graphics: target',
    view_mode_greybox: 'Graphics: basic',
    complete_time: 'Time',
    complete_record: 'NEW RECORD!',
    complete_best: 'Best',
    complete_no_record: 'used checkpoints — no record',
    complete_jumps: 'Jumps',
    complete_shrimps: 'Shrimps',
    complete_hits: 'Hits',
    complete_next: 'NEXT',
    complete_replay: 'REPLAY',
    level2_placeholder: 'STAGE 2: OCEAN TRENCH\nunder construction',
    start_badge: 'PROJECT ABYSS • 3000 m',
    loading_title: 'LOADING',
    loading_fonts: 'FONTS',
    loading_textures: 'LAB GRAPHICS',
    loading_level: 'PREPARING THE STAGE',
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.pl;

type LanguageListener = (lang: LanguageId) => void;
const listeners = new Set<LanguageListener>();

function loadSavedLanguage(): LanguageId {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'pl' || raw === 'en') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'pl';
}

let currentLanguage: LanguageId = loadSavedLanguage();

export function getLanguage(): LanguageId {
  return currentLanguage;
}

export function setLanguage(lang: LanguageId): void {
  if (currentLanguage === lang) return;
  currentLanguage = lang;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage access errors
  }
  for (const listener of listeners) {
    listener(lang);
  }
}

export function toggleLanguage(): LanguageId {
  const next: LanguageId = currentLanguage === 'pl' ? 'en' : 'pl';
  setLanguage(next);
  return next;
}

export function onLanguageChange(listener: LanguageListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Keys defined for a language (tests check that both languages define the same set). */
export function translationKeys(lang: LanguageId): string[] {
  return Object.keys(TRANSLATIONS[lang]);
}

/** Text in a given language without switching the current one. */
export function translate(lang: LanguageId, key: TranslationKey): string {
  return (TRANSLATIONS[lang] as Record<string, string>)[key];
}

export function t(key: TranslationKey): string {
  return TRANSLATIONS[currentLanguage][key];
}

export function getDifficultyLabel(id: DifficultyId): string {
  return t(`difficulty_${id}_label` as TranslationKey);
}

export function getDifficultyDescription(id: DifficultyId): string {
  return t(`difficulty_${id}_desc` as TranslationKey);
}
