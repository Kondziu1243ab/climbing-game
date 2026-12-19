import type { Playtest } from '../types';

/**
 * Manual playtests of Level 2 (plan 09: section 1 — the Abyss, section 2 — the wreck): Playground →
 * "Lista testów" → Poziom 2. New entries go on top of their category. Written in Polish: the tester
 * plays in Polish. `startCheckpoint`: 0 = start, 1 = przycumowany kontener (Otchłań), 2 = zęzy
 * wraku, 3 = rozwidlenie, 4 = pokład załogi, 5 = klatka schodowa, 6 = mostek, 7 = pokład główny.
 */
export const LEVEL2_PLAYTESTS: readonly Playtest[] = [
  {
    id: 'level2-full-run',
    kind: 'stage',
    added: '2026-12-19',
    title: 'Otchłań i Wrak — cały poziom od rury stacji do ucieczki z masztu',
    startSection: 0,
    startLabel: 'Wyjście z rury odpływowej stacji (początek poziomu)',
    steps: [
      'Zacznij od początku. Pod Tobą zatrzaśnie się zawór stacji i zrobi się naprawdę ciemno.',
      'Otchłań: wspinaj się po pływających kontenerach, wielkich meduzach i świecącej „żywej drabinie”. Ścian nie ma.',
      'Wrak: od zęz w górę, przez maszynownię, do rozwidlenia z trzema drogami. Drzwi po lewej są zamknięte — trzeba je otworzyć kołem na dole ładowni (dziura po prawej).',
      'Za drzwiami pojawi się murena i zacznie walić w kadłub. Uciekaj w górę przez mesę, klatkę schodową, korytarz z grodziami, kajuty i mostek aż na pokład.',
      'Na pokładzie jedyna droga to maszt. Klawisz L wyłącza i włącza ciemność (do porównania). Klawisz 5 przenosi na pokład główny.',
    ],
    check: [
      'Czy w ciemności da się zaplanować skok (poświata Oktusia, błysk atramentu, obrysy krawędzi po błysku)?',
      'Czy Otchłań i Wrak są wyraźnie różne w poruszaniu się?',
      'Czy wrak wygląda jak statek (napisy pokładów, wręgi, bulaje, rury)?',
      'Czy sam zorientowałeś się, że maszt się przewraca i trzeba z niego skoczyć na półkę w skale?',
      'Ile mniej więcej trwa cały poziom?',
    ],
    report: 'Które miejsce było najfajniejsze, a które nudne lub niesprawiedliwe? Czy było za ciemno albo wciąż za jasno?',
  },
  {
    id: 'level2-mast-finale',
    kind: 'feature',
    added: '2026-12-19',
    title: 'Pokład główny: maszt się przewraca',
    startSection: 0,
    startCheckpoint: 7,
    startLabel: 'Pokład główny (ostatni punkt kontrolny)',
    steps: [
      'Wspinaj się po maszcie (drąg i poprzeczki). Mniej więcej w połowie murena owinie się wokół jego podstawy.',
      'Maszt zacznie się przechylać w lewo, w stronę skały, uderzy w nią, a cały wrak zsunie się w dół.',
      'Spróbuj przeskoczyć z masztu na półkę w skale po lewej. Za drugim razem celowo zostań na maszcie.',
    ],
    check: [
      'Czy bez żadnego napisu było jasne, że trzeba uciekać?',
      'Czy półka w skale jest nieosiągalna, póki maszt stoi prosto, a osiągalna, gdy się pochyli?',
      'Czy gdy zostaniesz na maszcie, od razu pokazuje się porażka „Maszt pociągnął cię w otchłań”, a powtórka zaczyna na pokładzie?',
      'Czy po skoku na półkę wrak odjeżdża w dół, a murena odwraca się w Twoją stronę?',
    ],
    report: 'Czy maszt przewraca się za szybko, za wolno? Czy skok na półkę jest za trudny?',
  },
  {
    id: 'level2-collapse',
    kind: 'feature',
    added: '2026-12-19',
    title: 'Murena i walący się wrak: mesa, schody, grodzie, kajuty, okna mostka',
    startSection: 0,
    startCheckpoint: 4,
    startLabel: 'Pokład załogi, tuż za drzwiami grodzi',
    steps: [
      'Wejdź trochę wyżej — kamera pokaże bulaje po prawej, za którymi przesuwa się oko mureny.',
      'Od teraz co kilka sekund wrak się trzęsie: najpierw z sufitu sypie się pył (ostrzeżenie), potem uderzenie.',
      'Mesa: stoły zsuwają się przy uderzeniu. Klatka schodowa: schody zawalą się przy pierwszym uderzeniu — obejście jest przez okienko w ścianie i kajutę obok.',
      'Korytarz: trzy grodzie zamykają się po kolei — przejdź w rytmie albo boczną kolumną za ścianką. Kajuty: deski nad dziurami pękają, gdy na nich stoisz.',
      'Na mostku rozbij okna w suficie dwoma mocnymi uderzeniami i wyjdź na pokład.',
    ],
    check: [
      'Czy pył przed uderzeniem wystarcza jako ostrzeżenie?',
      'Czy po zawaleniu schodów da się znaleźć obejście bez podpowiedzi?',
      'Czy pękające deski wracają po chwili (żeby nie dało się utknąć)?',
      'Czy spadający złom zawsze ostrzega przed upadkiem?',
    ],
    report: 'Czy uderzenia są za częste albo za rzadkie? Które pomieszczenie jest za trudne?',
  },
  {
    id: 'level2-junction-bay',
    kind: 'feature',
    added: '2026-12-19',
    title: 'Rozwidlenie: zamknięte drzwi, kajuta kapitana i dolna ładownia',
    startSection: 0,
    startCheckpoint: 3,
    startLabel: 'Rozwidlenie na pokładzie B',
    steps: [
      'Po lewej drabinka prowadzi do zamkniętych drzwi grodzi. Na środku, przez mały bulaj w podłodze kajuty, wejdziesz do kajuty kapitana (ślepa uliczka). Po prawej jest dziura w podłodze.',
      'W kajucie kapitana znajdź dziennik (świecąca książka).',
      'Zejdź przez dziurę po prawej do ładowni: haki, pękający pomost, skrzynia z równonogiem, meduzy na dnie. Koło zaworu jest na dole przy lewej ścianie.',
      'Przytrzymaj koło. Drzwi na górze otworzą się z hukiem, a z dołu przyjedzie winda dźwigu — wjedź nią z powrotem do rozwidlenia.',
      'Spróbuj celowo spaść daleko w dół ładowni.',
    ],
    check: [
      'Czy rura biegnąca od drzwi w dół do koła podpowiada, gdzie szukać?',
      'Czy po znalezieniu dziennika pokazuje się „Sekret: dziennik kapitana”, a na ekranie końca poziomu gwiazdka?',
      'Czy po dalekim upadku wracasz na ostatni chwyt (na Łatwym bez utraty serca, na innych z utratą jednego)?',
      'Czy po restarcie z punktu kontrolnego wyżej drzwi zostają otwarte?',
    ],
    report: 'Czy ładownia jest wymagająca, ale uczciwa? Czy kajuta kapitana jest łatwa do znalezienia, czy za łatwa?',
  },
  {
    id: 'level2-abyss',
    kind: 'feature',
    added: '2026-12-19',
    title: 'Otchłań: kontenery, wielkie meduzy, ławice, żywa drabina',
    startSection: 0,
    startLabel: 'Początek poziomu (rura odpływowa stacji)',
    steps: [
      'Wystrzel się na pierwszy kontener — gdy na nim siedzisz, powoli tonie.',
      'Wielkie meduzy: kapelusz trzyma i uzupełnia atrament, czułki pod spodem parzą. Meduzy kołyszą się w górę i w dół.',
      'Świecące ławice rybek gasną, gdy błyśniesz obok atramentem. Złote światełka to przynęty żabnic — omijaj je.',
      'Na górze złap się żywej drabiny (świecące węzły) — po dotyku w górę przebiega fala światła. Wyżej na chwilę gasną wszystkie światła, a w oddali coś błyska.',
      'Spróbuj celowo spaść daleko w dół.',
    ],
    check: [
      'Czy kontenery i meduzy niosą Oktusia pewnie (bez zsuwania się)?',
      'Czy po spadnięciu wracasz na ostatni chwyt i tracisz jedno serce (na Łatwym nie)?',
      'Czy bez ścian nie da się „oszukać” drogi, idąc bokiem?',
    ],
    report: 'Czy odległości między meduzami są dobre? Czy fala światła na drabinie pokazuje drogę?',
  },
  {
    id: 'level2-dark-isopod',
    kind: 'feature',
    added: '2026-12-19',
    title: 'Ciemność, obrysy po błysku i nadepnięcie równonoga',
    startSection: 0,
    startCheckpoint: 2,
    startLabel: 'Zęzy wraku (pierwszy punkt kontrolny we wraku)',
    steps: [
      'Strzel się gdziekolwiek: błysk atramentu na chwilę rozświetla okolicę, a potem krawędzie półek świecą jeszcze przez kilka sekund.',
      'W maszynowni na silniku pełza równonóg. Skocz na niego z góry — zwinie się, a Ty odbijesz się wyżej.',
      'Spróbuj też dotknąć go z boku (rani) i błysnąć obok (ucieka szybciej w drugą stronę).',
    ],
    check: [
      'Czy jest naprawdę ciemno, ale da się grać?',
      'Czy obrysy po błysku pomagają zaplanować następny skok?',
      'Czy nadepnięcie z góry działa pewnie i nie rani?',
    ],
    report: 'Czy ciemność jest w sam raz? Czy obrysy po błysku są za słabe, za mocne albo znikają za szybko?',
  },
];
