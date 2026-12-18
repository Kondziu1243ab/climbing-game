/**
 * Playtest checklist ("Lista testów" in the Playground). Every time a slice of the game needs a
 * human check, a new entry goes here: where it starts, what to do, what to look at and what to
 * report, in plain words (no tuning jargon). Newest entries first. Written in Polish: the tester
 * plays in Polish.
 */
export interface BugTest {
  id: string;
  /** When it was added (YYYY-MM-DD). */
  added: string;
  title: string;
  /** Where the test starts: a Level 1 section (0 = the very start, with the prologue). */
  startSection: number;
  /** Short name of the start point shown on the list. */
  startLabel: string;
  /** What to do, step by step. */
  steps: readonly string[];
  /** What to look at while doing it. */
  check: readonly string[];
  /** What to write back. */
  report: string;
}

export const BUG_TESTS: readonly BugTest[] = [
  {
    id: 'hero-animations',
    added: '2026-12-18',
    title: 'Ocena animacji Oktusia',
    startSection: 1,
    startLabel: 'Kolumna akwariów',
    steps: [
      'Zagraj spokojnie 2–3 minuty i obserwuj samą ośmiornicę, nie trasę.',
      'Celuj powoli, strzelaj daleko i blisko, odbij się od szyby i od turkusowej, sprężystej membrany, daj się raz trafić.',
    ],
    check: [
      'Naciąganie: czy Oktuś „ściska się” i mruży oczy w stronę celu?',
      'Lot: czy macki falują za głową, a z tyłu zostaje chmurka atramentu?',
      'Przyssanie, uderzenie w szybę, odbicie od membrany, trafienie: czy każda reakcja jest widoczna i ładna?',
    ],
    report: 'Które animacje są w porządku, które sztywne, brzydkie albo niewidoczne? Wystarczy krótko, np. „lot ok, szyba — nic nie widać”.',
  },
  {
    id: 'chase-difficulty',
    added: '2026-12-18',
    title: 'Pościg na łatwym i normalnym + napis porażki',
    startSection: 5,
    startLabel: 'Szyb wentylacyjny',
    steps: [
      'Wybierz poziom trudności NORMALNY i uruchom test. Uciekaj w górę szybu przed grodziami.',
      'Raz celowo daj się złapać (poczekaj w miejscu) i przeczytaj napis, który się pojawi.',
      'Wróć do listy, wybierz ŁATWY i przejdź szyb jeszcze raz.',
    ],
    check: [
      'Grodzie na normalnym i łatwym są teraz trochę szybsze (trudny bez zmian).',
      'Napis po złapaniu zostaje na ekranie także po powrocie do punktu kontrolnego — da się go spokojnie przeczytać.',
    ],
    report: 'Czy normalny i łatwy są teraz w sam raz, za łatwe czy za trudne? Czy napis porażki był czytelny?',
  },
  {
    id: 'chase-visible',
    added: '2026-12-18',
    title: 'Pościg grodzi w szybie',
    startSection: 5,
    startLabel: 'Szyb wentylacyjny',
    steps: [
      'Po starcie wspinaj się w górę szybu. Po kilku skokach za Tobą zaczną się zamykać stalowe grodzie.',
      'Nie zatrzymuj się — uciekaj w górę aż do zaworu na samym szczycie (zawór sam wyrzuci Cię ze stacji).',
      'Spróbuj raz celowo poczekać kilka sekund w jednym miejscu, żeby grodzie Cię dogoniły.',
    ],
    check: [
      'Czy pod sobą widzisz czerwoną poświatę i zamykające się drzwi?',
      'Czy na dole ekranu świeci czerwony pasek z trójkątem ostrzegawczym, mocniejszy gdy grodzie są blisko?',
      'Ostatnia półka tuż pod zaworem: czy zaciskające się ramię ze ściany zdąży Cię złapać, kiedy na niej celujesz?',
      'Czy ostatni skok do zaworu na górze jest jasny (wiesz, gdzie lecieć)?',
    ],
    report: 'Czy w ogóle widziałeś grodzie? Czy czułeś presję? Ile razy Cię złapały i czy było za łatwo / za trudno?',
  },
  {
    id: 'audio-mix',
    added: '2026-12-18',
    title: 'Dźwięk: muzyka w tle, rzadkie efekty',
    startSection: 0,
    startLabel: 'Początek poziomu',
    steps: [
      'Upewnij się, że dźwięk jest włączony (Ustawienia → Dźwięk) i telefon nie jest wyciszony.',
      'Graj normalnie przez około 2 minuty od początku poziomu.',
    ],
    check: [
      'W tle gra spokojna, cicha muzyka.',
      'Przy naciąganiu nie ma już wycia (żadnej „syreny”) i w tle nic nie trzaska.',
      'Efekty słychać tylko w ważnych chwilach: otwarcie zbiornika, obrażenia, porażka, punkt kontrolny, przejście do nowej sekcji.',
    ],
    report: 'Czy muzyka pasuje (za głośno, za cicho, nudna, męcząca)? Czy któryś dźwięk dalej przeszkadza — napisz, kiedy go słychać.',
  },
  {
    id: 'machine-hall',
    added: '2026-12-18',
    title: 'Hala maszyn i czujnik',
    startSection: 3,
    startLabel: 'Śluza przed halą',
    steps: [
      'Wejdź w górę do śluzy: drzwi zamkną się pod Tobą, po chwili otworzą się te u góry.',
      'W hali znajdź czerwony czujnik i wystrzel się tuż obok niego — atrament go oślepi.',
      'Przejdź halę do końca. Jeśli spadniesz, graj dalej od miejsca, w którym się odrodzisz.',
    ],
    check: [
      'Po oślepieniu czujnika maszyny stają, a operator w oknie uderza w konsolę (jeden dźwięk wyłączania).',
      'Czy po upadku musisz powtarzać bardzo długi kawałek?',
    ],
    report: 'Czy zrozumiałeś, co zrobić z czujnikiem? Ile razy spadłeś i czy było to frustrujące?',
  },
  {
    id: 'lockdown',
    added: '2026-12-18',
    title: 'Węzeł blokady: ciemność i alarm',
    startSection: 4,
    startLabel: 'Węzeł blokady',
    steps: [
      'Wspinaj się w górę. W połowie gaśnie światło — świecisz tylko Ty i kilka lamp.',
      'Na górze dojdziesz do bezpiecznej kieszeni: naukowiec wciska czerwony guzik, wyje alarm i otwiera się szyb.',
    ],
    check: [
      'Czy w ciemności widać na tyle, żeby grać?',
      'W ciemności kołysze się kabel z iskrami: czy da się go ominąć, kiedy przyklejony do ściany spokojnie celujesz?',
      'Czy scena z naukowcami w kieszeni jest czytelna (widać, kto co robi)?',
      'Czy któreś miejsce było wyjątkowo trudne?',
    ],
    report: 'Jeśli coś było za trudne, opisz, co było wtedy na ekranie (np. „ruchomy zacisk po lewej”) albo zrób zrzut ekranu.',
  },
  {
    id: 'prologue-look',
    added: '2026-12-18',
    title: 'Prolog i wygląd pierwszych sekcji',
    startSection: 0,
    startLabel: 'Początek poziomu',
    steps: [
      'Obejrzyj prolog: zbiornik, otwierana pokrywa, naukowcy za oknami.',
      'Przejdź pierwsze dwie sekcje (Kwarantanna i Kolumna akwariów).',
    ],
    check: [
      'Czy naukowcy za szybą reagują na Ciebie (pukają, przyglądają się)?',
      'Czy coś wygląda dziwnie: migające elementy, rzeczy w złym miejscu, ucięte obrazki?',
    ],
    report: 'Co Ci się podoba, a co wygląda źle? Najlepiej ze zrzutem ekranu.',
  },
];

/** Ticked tests, kept on the device. */
const STORAGE_KEY = 'ucieczka_z_glebin_bug_tests';

type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStorage(): KeyValueStorage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Ids of the tests marked as done (unknown ids are dropped). */
export function loadDoneTests(storage: KeyValueStorage | null = defaultStorage()): Set<string> {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    const ids: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(ids)) return new Set();
    const known = new Set(BUG_TESTS.map((test) => test.id));
    return new Set(ids.filter((id): id is string => typeof id === 'string' && known.has(id)));
  } catch {
    return new Set();
  }
}

export function saveDoneTests(done: ReadonlySet<string>, storage: KeyValueStorage | null = defaultStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify([...done]));
  } catch {
    // Storage full or blocked: the ticks only live until reload.
  }
}
