/**
 * Playtest checklist ("Lista testów" in the Playground). Every time something needs a human
 * check, a new entry goes here: where it starts, what to do, what to look at and what to report,
 * in plain words (no tuning jargon). Newest entries first in each category. Written in Polish: the
 * tester plays in Polish.
 *
 * Two categories:
 * - `feature`: one bug or one small mechanic, played only in the Basic graphics (greybox), so the
 *   check is about the mechanic and nothing else;
 * - `stage`: a real slice of a stage as in the game, playable in both graphic modes (Basic and
 *   Docelowa), picked before the start.
 */
export type BugTestKind = 'feature' | 'stage';

export interface BugTest {
  id: string;
  kind: BugTestKind;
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

export const BUG_TEST_KINDS: readonly { kind: BugTestKind; title: string; note: string }[] = [
  { kind: 'feature', title: 'TESTY FUNKCJI', note: 'Pojedyncze błędy i małe kawałki mechaniki. Zawsze w grafice Basic.' },
  { kind: 'stage', title: 'PEŁNE TESTY ETAPÓW', note: 'Prawdziwe kawałki etapu jak w grze. Grafikę (Basic albo Docelowa) wybierasz przed startem.' },
];

export const BUG_TESTS: readonly BugTest[] = [
  // --- Feature tests (Basic graphics only) ---------------------------------------------------
  {
    id: 'adaptive-music',
    kind: 'feature',
    added: '2026-12-18',
    title: 'Muzyka zmienia się z alarmem stacji',
    startSection: 0,
    startLabel: 'Kwarantanna',
    steps: [
      'Włącz dźwięk i przejdź cały etap od początku (możesz z punktami kontrolnymi).',
      'Słuchaj muzyki w tle przy przejściu do kolejnych sekcji, w hali maszyn, w blackoucie, przy blokadzie i w pościgu.',
      'W pewnym momencie daj się trafić i zwróć uwagę na muzykę w tej chwili.',
    ],
    check: [
      'Na początku cicho „pinguje” sonar. Dalej dochodzą arpeggio i bas, w hali miękki rytm maszyn (milknie po wyłączeniu hali), a przy alarmie dwudźwiękowe wołanie.',
      'W blackoucie prawie cisza, tylko bicie serca i pojedyncze nuty. W pościgu szybki puls.',
      'Zmiany są płynne i przychodzą na początku taktu, bez urwanych dźwięków.',
      'Przy trafieniu muzyka na chwilę przycicha. W zwolnionym czasie jest przytłumiona i ma echo.',
      'Muzyka wciąż jest w tle i nie męczy.',
    ],
    report: 'Czy muzyka gdzieś była za głośna, męcząca albo za bardzo „zajęta”? Czy zmiany było w ogóle słychać?',
  },
  {
    id: 'chase-difficulty',
    kind: 'feature',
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
      'Po złapaniu pojawia się ekran porażki: gra czeka, aż dotkniesz „Spróbuj ponownie”, więc wszystko da się spokojnie przeczytać.',
    ],
    report: 'Czy normalny i łatwy są teraz w sam raz, za łatwe czy za trudne? Czy napis porażki był czytelny?',
  },

  // --- Full stage tests (both graphic modes) -----------------------------------------------
  {
    id: 'start-screen',
    kind: 'stage',
    added: '2026-12-18',
    title: 'Wczytywanie, czcionka, ekran startowy i wejście do gry',
    startSection: 0,
    startLabel: 'Start etapu (prolog)',
    steps: [
      'Otwórz grę od zera (odśwież stronę albo uruchom ją ponownie na telefonie).',
      'Na ekranie startowym strzałkami obok Oktusia zmień skórkę, wybierz poziom trudności, zmień język tam i z powrotem i wycisz dźwięk przyciskiem głośnika.',
      'Naciśnij START.',
      'W grze otwórz pauzę i wybierz „Menu główne”. Wejdź też z ekranu startowego w TESTING i wróć.',
    ],
    check: [
      'Na samym początku na chwilę pojawia się ekran wczytywania z tytułem i paskiem, który dochodzi do 100 %, a potem płynnie znika.',
      'Wszystkie napisy w grze mają nową, techniczną czcionkę, a polskie litery (ą, ę, ł, ż) wyglądają tak samo jak reszta.',
      'Za menu widać prawdziwy zbiornik z Oktusiem w laboratorium (nie osobny rysunek), przybliżony.',
      'Zmienioną skórkę od razu widać na Oktusiu w zbiorniku i zostaje po starcie.',
      'Po START menu zjeżdża, kamera płynnie odjeżdża do zwykłego widoku, mruga światło i otwiera się pokrywa. Nigdzie nie ma czarnego ekranu.',
      'Dotknięcie ekranu, gdy menu jest widoczne, nie wystrzeliwuje Oktusia.',
      '„Menu główne” i powrót z TESTING wracają na ten sam ekran startowy.',
    ],
    report: 'Ile mniej więcej trwało wczytywanie na telefonie? Czy przejście z menu do gry było płynne? Czy coś w menu zasłaniało zbiornik albo było nieczytelne?',
  },
  {
    id: 'effects-look',
    kind: 'stage',
    added: '2026-12-18',
    title: 'Efekty: kurz w świetle, iskry, para, błysk trafienia',
    startSection: 3,
    startLabel: 'Hala maszyn',
    steps: [
      'Zagraj w grafice docelowej. Przejdź przez halę maszyn i dalej do węzła blokady.',
      'Celowo daj się raz trafić siatką lub dyszą, a raz kablem pod prądem.',
      'Jeśli możesz, włącz w systemie telefonu „ogranicz ruch” i powtórz trafienie kablem.',
    ],
    check: [
      'W snopach światła lamp powoli opadają drobinki kurzu.',
      'Z kratek w ścianach hali co chwilę bucha jasna para. Po wyłączeniu hali czujnikiem para przestaje lecieć.',
      'Od alarmu lampy co jakiś czas krótko przygasają i sypią iskrami.',
      'Przy trafieniu krawędzie ekranu na chwilę świecą na czerwono, a przy prądzie na niebiesko-biało.',
      'Z ograniczonym ruchem nic nie miga szybko, a wstrząsy są wyraźnie słabsze.',
    ],
    report: 'Czy któryś efekt przeszkadzał w grze albo był ledwo widoczny?',
  },
  {
    id: 'finale-and-restarts',
    kind: 'stage',
    added: '2026-12-18',
    title: 'Finał etapu i restarty z punktów kontrolnych',
    startSection: 5,
    startLabel: 'Szyb wentylacyjny',
    steps: [
      'Ucieknij w górę szybu i wpłyń do zaworu na samej górze.',
      'Obejrzyj przerywnik do końca, aż pojawi się podsumowanie etapu.',
      'Zagraj jeszcze raz od początku etapu. Po drodze daj się kilka razy trafić lub złapać, żeby wrócić do różnych punktów kontrolnych (śluza, za halą, kieszeń przed pościgiem).',
    ],
    check: [
      'Grafika docelowa: biały błysk, chmura bąbli, potem w ciemności kopuła z napisem ABYSS oddala się w dół. Na jej szczycie błyska zatrzaśnięcie zaworu, czerwone światła gasną, a na końcu zostaje tylko świecący Oktuś.',
      'Grafika Basic: ekran po prostu ściemnia się do czerni i pojawia się podsumowanie.',
      'Po każdym powrocie do punktu kontrolnego światło, drzwi i naukowcy w oknach od razu wyglądają tak, jak powinni w tym miejscu. Nic nie odgrywa się drugi raz, nie ma błysków ani wstrząsów.',
    ],
    report: 'Czy finał był czytelny i nie za długi? Czy po którymś restarcie coś wyglądało inaczej niż przy normalnym przejściu (np. zły kolor światła, zamknięte drzwi)?',
  },
  {
    id: 'backgrounds-look',
    kind: 'stage',
    added: '2026-12-18',
    title: 'Tła sekcji 3–6 i boki ekranu',
    startSection: 2,
    startLabel: 'Wieża filtracji',
    steps: [
      'Wybierz grafikę DOCELOWA i uruchom test. Wspinaj się aż do zaworu na szczycie.',
      'Jeśli możesz, zagraj ten kawałek też na komputerze w szerokim oknie przeglądarki.',
    ],
    check: [
      'Każda sekcja ma swoje tło: filtracja (para, zbiorniki z drżącymi wskazówkami, skośne rury, czarne bulaje), hala (suwnice z hakami, taśmociągi, ramiona w tle), blokada (żebra, szyny), szyb (żebra, bulaje, chłodna poświata na górze).',
      'Tło nie myli się z półkami — od razu widać, czego można się złapać, a co jest tylko dekoracją.',
      'W hali (kamera się oddala) i w szerokim oknie boki ekranu wypełnia stalowa ściana zamiast czarnych pasów.',
      'Żółte tabliczki z ikonami (wykrzyknik, piorun, kłódka) stoją przy groźnych miejscach.',
    ],
    report: 'Czy któreś tło było za jasne albo myliło się z trasą? Która sekcja wygląda najlepiej, a która najsłabiej?',
  },
  {
    id: 'hazards-art',
    kind: 'stage',
    added: '2026-12-18',
    title: 'Przeszkody w nowej grafice: kable, czujniki, drzwi, krewetki',
    startSection: 1,
    startLabel: 'Kolumna akwariów',
    steps: [
      'Wybierz grafikę DOCELOWA i uruchom test. Graj normalnie w górę aż do szczytu poziomu.',
      'Przy czerwonym czujniku (na lewej ścianie) wystrzel się tuż obok niego, żeby go zalać atramentem. To samo zrób z czujnikiem w Hali Maszyn.',
      'Po drodze zbieraj krewetki.',
      'Na koniec możesz przełączyć grafikę na BASIC (w Playground → Ustawienia) i przejść ten sam kawałek dla porównania.',
    ],
    check: [
      'Kable pod napięciem: kołyszą się, przed wyładowaniem biegnie po nich niebieskie światełko, a potem strzela łuk. Czy da się wyczuć, kiedy można przelecieć?',
      'Czujnik: omiata szyb czerwoną wiązką. Po trafieniu atramentem soczewka robi się czarna, a niebieska iskra biegnie przewodami do ramion, które gasną jedno po drugim.',
      'Hala Maszyn: strzałki prądu płyną w dół do dwóch wentylatorów. Po zalaniu czujnika prąd powoli zwalnia i znika, a wentylatory stają.',
      'Drzwi: śluza drga i ciężko się przesuwa, gródź w szybie chowa się w ścianę, zawór na szczycie rozsuwa się z bąbelkami.',
      'Krewetki: są dobrze widoczne (także w ciemności), a po zjedzeniu „pękają” z bąbelkami.',
    ],
    report: 'Co wyglądało dobrze, a co nieczytelnie albo dziwnie? Czy w którymś miejscu grafika przeszkadzała w ocenie, czy coś jest groźne?',
  },
  {
    id: 'stage1-full',
    kind: 'stage',
    added: '2026-12-18',
    title: 'Etap 1 — cały poziom',
    startSection: 0,
    startLabel: 'Początek poziomu (z prologiem)',
    steps: [
      'Przejdź cały poziom od prologu do zaworu na szczycie, tak jak w normalnej grze.',
      'Nie musisz się spieszyć — graj tak, jak grałbyś dla przyjemności.',
    ],
    check: [
      'Czy na którymś odcinku się nudziłeś albo byłeś sfrustrowany?',
      'Czy po drodze coś wyglądało lub zachowywało się dziwnie?',
    ],
    report: 'Ile mniej więcej trwało przejście (licznik na ekranie podsumowania)? Które miejsce było najlepsze, a które najsłabsze?',
  },
  {
    id: 'prologue-look',
    kind: 'stage',
    added: '2026-12-18',
    title: 'Etap 1 — prolog i Kwarantanna',
    startSection: 0,
    startLabel: 'Początek poziomu (z prologiem)',
    steps: [
      'Obejrzyj prolog: zbiornik, otwierana pokrywa, naukowcy za oknami.',
      'Przejdź Kwarantannę do następnej sekcji.',
    ],
    check: [
      'Czy naukowcy za szybą reagują na Ciebie (pukają, przyglądają się)?',
      'Czy coś wygląda dziwnie: migające elementy, rzeczy w złym miejscu, ucięte obrazki?',
    ],
    report: 'Co Ci się podoba, a co wygląda źle? Najlepiej ze zrzutem ekranu.',
  },
  {
    id: 'hero-animations',
    kind: 'stage',
    added: '2026-12-18',
    title: 'Etap 1 — Kolumna akwariów i animacje Oktusia',
    startSection: 1,
    startLabel: 'Kolumna akwariów',
    steps: [
      'Zagraj spokojnie 2–3 minuty (najlepiej w grafice Docelowej) i obserwuj samą ośmiornicę, nie trasę.',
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
    id: 'stage1-filtration',
    kind: 'stage',
    added: '2026-12-18',
    title: 'Etap 1 — Wieża filtracji',
    startSection: 2,
    startLabel: 'Wieża filtracji',
    steps: ['Przejdź Wieżę filtracji aż do śluzy hali maszyn.'],
    check: [
      'Czy wiesz, gdzie lecieć dalej, czy musiałeś szukać drogi?',
      'W grafice Docelowej ta sekcja ma jeszcze uproszczone tło — zwróć uwagę, czy to bardzo przeszkadza.',
    ],
    report: 'Za łatwa / w sam raz / za trudna? Czy któreś miejsce było niejasne?',
  },
  {
    id: 'machine-hall',
    kind: 'stage',
    added: '2026-12-18',
    title: 'Etap 1 — Hala maszyn i czujnik',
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
    kind: 'stage',
    added: '2026-12-18',
    title: 'Etap 1 — Węzeł blokady: ciemność i alarm',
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
    ],
    report: 'Jeśli coś było za trudne, opisz, co było wtedy na ekranie (np. „ruchomy zacisk po lewej”) albo zrób zrzut ekranu.',
  },
  {
    id: 'chase-visible',
    kind: 'stage',
    added: '2026-12-18',
    title: 'Etap 1 — Szyb, pościg grodzi i finał',
    startSection: 5,
    startLabel: 'Szyb wentylacyjny',
    steps: [
      'Wspinaj się w górę szybu. Po kilku skokach za Tobą zaczną się zamykać stalowe grodzie.',
      'Uciekaj aż do zaworu na samym szczycie — zawór sam wyrzuci Cię ze stacji.',
    ],
    check: [
      'Czy pod sobą widzisz czerwoną poświatę i zamykające się drzwi, a na dole ekranu czerwony pasek z trójkątem?',
      'Ostatnia półka tuż pod zaworem: czy zaciskające się ramię ze ściany zdąży Cię złapać, kiedy na niej celujesz?',
      'Czy ostatni skok do zaworu jest jasny (wiesz, gdzie lecieć)?',
    ],
    report: 'Czy czułeś presję? Ile razy Cię złapały? Jak wygląda finał z zaworem?',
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
