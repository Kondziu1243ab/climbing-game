import type { Playtest } from '../types';

/**
 * Manual playtests of Level 2 (plan 08: section 1 — the wreck): Playground → "Lista testów" →
 * Poziom 2. New entries go on top of their category. Written in Polish: the tester plays in Polish.
 * `startCheckpoint`: 1 = ładownia, 2 = kajuty, 3 = mostek.
 */
export const LEVEL2_PLAYTESTS: readonly Playtest[] = [
  {
    id: 'wreck-full-run',
    kind: 'stage',
    added: '2026-12-19',
    title: 'Wrak Konwoju ABYSS — cały etap od początku do ucieczki',
    startSection: 0,
    startLabel: 'Wyjście z rury odpływowej stacji (początek poziomu)',
    steps: [
      'Zacznij od początku. Za Tobą zatrzaśnie się zawór stacji — od teraz jesteś we wraku.',
      'Przejdź pięć pomieszczeń: rufa z przebiciem w kadłubie, maszynownia, ładownia z hakami, przechylone kajuty, mostek.',
      'Na mostku wrak zaczyna się zsuwać — u góry ekranu pojawia się odliczanie. Rozbij świetlik w suficie i wyskocz przez niego.',
      'Klawisz L wyłącza i włącza ciemność (do porównania). Klawisz 5 przenosi na mostek.',
    ],
    check: [
      'Czy każde pomieszczenie jest inne w poruszaniu się (koło zaworu, czołganie się pod silnikiem, haki, ukośne pokłady, ucieczka na czas)?',
      'Czy w ciemności zawsze widać, dokąd skoczyć dalej (lampki, poświata, błysk atramentu)?',
      'Czy na końcu wrak odjeżdża w dół w otchłań, a Oktuś zostaje w toni?',
      'Ile mniej więcej trwa cały etap? (cel: ok. półtorej minuty dla wprawnego gracza)',
    ],
    report: 'Które pomieszczenie było najfajniejsze, a które nudne lub niesprawiedliwe? Czy odliczanie na mostku jest za krótkie lub za długie?',
  },
  {
    id: 'wreck-bridge-collapse',
    kind: 'feature',
    added: '2026-12-19',
    title: 'Mostek: zawalenie, odliczanie i świetlik',
    startSection: 0,
    startCheckpoint: 3,
    startLabel: 'Mostek (ostatni punkt kontrolny)',
    steps: [
      'Wejdź wyżej na mostek — statek szarpnie, zawyje syrena i u góry pojawi się odliczanie.',
      'Dostań się pod świetlik w suficie i uderz w szybę dwa razy, mocnym strzałem.',
      'Wyskocz przez dziurę. Za drugim razem celowo poczekaj, aż czas się skończy.',
    ],
    check: [
      'Czy odliczanie jest dobrze widoczne i w ostatnich sekundach robi się czerwone?',
      'Czy spadający złom na mostku ostrzega przed upadkiem i nie trafia w półkę, na której stoisz?',
      'Czy po końcu czasu pokazuje się ekran porażki „Wrak pociągnął cię w otchłań”, a powtórka zaczyna na mostku?',
      'Czy finał (wrak zjeżdża w dół, kamera się oddala) wygląda dobrze?',
    ],
    report: 'Ile sekund zostało Ci przy ucieczce? Czy szyba pęka po dwóch uderzeniach?',
  },
  {
    id: 'wreck-tilted-cabins',
    kind: 'feature',
    added: '2026-12-19',
    title: 'Przechylone kajuty: ukośne pokłady i równonogi na suficie',
    startSection: 0,
    startCheckpoint: 2,
    startLabel: 'Kajuty (punkt kontrolny nad ładownią)',
    steps: [
      'Wspinaj się zygzakiem między ukośnymi pokładami: przejście w górę jest zawsze na jednym końcu pokładu.',
      'Uważaj na równonogi (czerwone nóżki) pełzające po spodzie i po wierzchu pokładów. Wystrzel się obok jednego — zwinie się w kulkę.',
      'Przy dziurze w kadłubie po prawej unosi się meduza.',
    ],
    check: [
      'Czy przyklejanie się do ukośnego pokładu (od góry i od spodu) działa pewnie?',
      'Czy widać, kiedy zwinięty równonóg zaraz się rozwinie (drży)?',
      'Czy zwinięty równonóg nie rani, ale nie da się go złapać?',
    ],
    report: 'Czy zygzak jest czytelny, czy zdarzało się nie wiedzieć, gdzie jest wyjście w górę?',
  },
  {
    id: 'wreck-hold-hooks',
    kind: 'feature',
    added: '2026-12-19',
    title: 'Ładownia: kołyszące się haki dźwigu',
    startSection: 0,
    startCheckpoint: 1,
    startLabel: 'Ładownia (punkt kontrolny nad maszynownią)',
    steps: [
      'Wejdź po regałach po lewej aż do miejsca, gdzie regał się zawalił, a ściany są śliskie.',
      'Złap pierwszy hak, poczekaj, aż wychyli się w stronę następnego, i wtedy się wystrzel. Przejdź po trzech hakach do półki po prawej.',
      'Na górze złap się koła zaworu przy włazie i przytrzymaj, aż właz się otworzy.',
    ],
    check: [
      'Czy hak niesie Oktusia razem z sobą i czy skok w dobrym momencie leci dalej (rozpęd haka)?',
      'Czy linia celowania pokazuje, że rozpęd haka dodaje się do skoku?',
      'Czy spadający złom z szyny dźwigu nie trafia w hak, na którym akurat wisisz, bez ostrzeżenia?',
    ],
    report: 'Czy haki są za szybkie, za wolne albo za daleko od siebie?',
  },
  {
    id: 'wreck-engine-room',
    kind: 'feature',
    added: '2026-12-19',
    title: 'Rufa i maszynownia: koło zaworu, przejście pod silnikiem, równonogi',
    startSection: 0,
    startLabel: 'Początek poziomu (rufa wraku)',
    steps: [
      'Na rufie dojdź do włazu w suficie. Złap się koła zaworu przy prawej ścianie i przytrzymaj chwilę.',
      'W maszynowni silnik jest śliski — przejdź pod nim, po ramie, i wyjdź z boku na górną kratownicę.',
      'Na silniku i na prawej ścianie pełzają równonogi: wystrzel się obok, żeby się zwinęły, albo przeczekaj.',
    ],
    check: [
      'Czy kręcenie kołem jest widoczne (kółko postępu) i czy postęp zostaje, gdy puścisz i złapiesz znowu?',
      'Czy właz otwiera się z dźwiękiem i wstrząsem, a po powtórce wyżej zostaje otwarty?',
      'Czy przejście pod silnikiem da się znaleźć bez podpowiedzi?',
    ],
    report: 'Czy koło trzeba trzymać za długo albo za krótko? Czy równonogi są czytelne w ciemności?',
  },
];
