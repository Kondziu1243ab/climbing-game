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
    testHero: 'TEST HERO',
    playgroundTitle: 'PLAYGROUND',
    playgroundBack: '← MENU',
    playgroundLevels: 'WYBÓR POZIOMU',
    playgroundSettings: 'USTAWIENIA',
    playgroundLaunch: 'URUCHOM POZIOM',
    playgroundHeroLabel: 'Obiekt #08 • podgląd',
    settingDifficulty: 'Trudność',
    settingSound: 'Dźwięk',
    settingLanguage: 'Język',
    soundOnShort: 'WŁ',
    soundOffShort: 'WYŁ',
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
    testHero: 'TEST HERO',
    playgroundTitle: 'PLAYGROUND',
    playgroundBack: '← MENU',
    playgroundLevels: 'LEVEL SELECT',
    playgroundSettings: 'SETTINGS',
    playgroundLaunch: 'LAUNCH LEVEL',
    playgroundHeroLabel: 'Subject #08 • preview',
    settingDifficulty: 'Difficulty',
    settingSound: 'Sound',
    settingLanguage: 'Language',
    soundOnShort: 'ON',
    soundOffShort: 'OFF',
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

export function t(key: TranslationKey): string {
  return TRANSLATIONS[currentLanguage][key];
}

export function getDifficultyLabel(id: DifficultyId): string {
  return t(`difficulty_${id}_label` as TranslationKey);
}

export function getDifficultyDescription(id: DifficultyId): string {
  return t(`difficulty_${id}_desc` as TranslationKey);
}
