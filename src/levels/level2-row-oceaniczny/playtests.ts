import type { Playtest } from '../types';

/**
 * Manual playtests of Level 2 (plan 07): Playground → "Lista testów" → Poziom 2. New entries go on
 * top of their category. Written in Polish: the tester plays in Polish.
 */
export const LEVEL2_PLAYTESTS: readonly Playtest[] = [
  {
    id: 'trench-full-run',
    kind: 'stage',
    added: '2026-12-19',
    title: 'Cały Rów Oceaniczny od początku do końca',
    startSection: 0,
    startLabel: 'Próg Otchłani (początek poziomu)',
    steps: [
      'Zacznij od początku i wspinaj się do końca poziomu: Próg Otchłani, Cmentarzysko Wraków, Strefa Świateł Złudnych, Kominy, Kanion Mureny.',
      'W ciemności strzelaj atramentem, żeby na chwilę rozświetlić okolicę i zobaczyć półki.',
      'Klawisz L wyłącza i włącza ciemność (do porównania).',
    ],
    check: [
      'Czy w ciemności widać Oktusia, jego poświatę i to, co świeci samo (meduzy, lampki, żabnice)?',
      'Czy ostrzeżenia (czerwone pasy spadających kamieni, strzałka żabnicy) są widoczne mimo ciemności?',
      'Czy każdy odcinek da się przejść bez pecha i bez „ślepych” miejsc, w których nie wiadomo, gdzie skoczyć?',
      'Czy murena w Kanionie goni sprawiedliwie (po krótkiej przerwie od hałasu, z możliwością oddechu)?',
    ],
    report: 'Które miejsce było najtrudniejsze lub niesprawiedliwe? Czy ciemność pomaga, czy przeszkadza? Czy poziom jest za długi lub za krótki?',
  },
  {
    id: 'trench-grotto-chase',
    kind: 'feature',
    added: '2026-12-19',
    title: 'Murena: pościg w Kanionie',
    startSection: 3,
    startLabel: 'Kominy (klawisz 5 w grze: ostatni punkt kontrolny w grocie)',
    steps: [
      'Wejdź do groty na szczycie Kominów (punkt kontrolny) i wspinaj się dalej w górę, do Kanionu.',
      'Gdy zadrży ściana, wspinaj się szybko; murena goni od dołu.',
      'Zginąć możesz też celowo, żeby zobaczyć ekran porażki.',
    ],
    check: [
      'Czy po zawaleniu groty od dołu jest chwila na reakcję, zanim murena ruszy?',
      'Czy zęby mureny zapowiadają się błyskiem przed kłapnięciem?',
      'Czy po trafieniu dostajesz moment oddechu, a nie serię trafień?',
    ],
    report: 'Czy murena jest za szybka lub za wolna? Czy kłapnięcie jest czytelne?',
  },
];
