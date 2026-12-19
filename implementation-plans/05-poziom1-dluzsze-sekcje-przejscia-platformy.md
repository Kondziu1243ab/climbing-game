# Plan implementacji 05 — Etap 1: dłuższe sekcje, przejścia, urozmaicenia i ruchome platformy

> **Poprzednie plany:** [`02`](02-poziom1-laboratorium.md) (rozgrywka), [`03`](03-poziom1-oprawa-graficzna-animacje-audio.md) (oprawa), [`04`](04-refaktor-struktura-studio-narzedzia.md) (struktura i narzędzia).
> **Cel:** Etap 1 ma trwać dłużej i mieć więcej różnorodności, **bez dodawania nowych sekcji**. Wydłużamy istniejące sekcje (więcej skoków, półek i odcinków), dokładamy fizyczne przejścia między sekcjami, kilka urozmaiceń i jedną nową rodzinę mechanik: **ruchome platformy**.
> **Poza zakresem (decyzja użytkownika):** nowe sekcje, nowe etapy, nowe scenki z naukowcami, mechaniki ciemności (latarki, mapa światła) i nowe mechaniki oparte na strzelaniu atramentem (zawory przełączane atramentem, chowanie się w atramencie). Istniejące czujniki i blackout zostają bez zmian.
> **Zasady bez zmian:** jedna sekcja uczy jednej rzeczy, brak ślepych zaułków, cały etap przechodzi bez krewetek, każde zagrożenie ma telegraph, po trudnym odcinku przychodzi luźniejszy. Greybox zawsze grywalny, każdy nowy widok ma wersję `greybox` i `art` (`ViewSlots`).

---

## 0. Długość: dziś → docelowo

| Sekcja | Dziś (px) | Docelowo (px) | Przyrost | Czym wypełniamy |
| :-- | --: | --: | --: | :-- |
| 1. Kwarantanna | 1 800 | 3 000 | +1 200 | dłuższy zygzak, odnoga z krewetką za kablem, **pierwsza ruchoma platforma** (bezpieczna) |
| 2. Kolumna akwariów | 3 000 | 4 600 | +1 600 | dłuższy slalom szkło/stal, **pękające akwaria**, drugie rozwidlenie |
| 3. Wieża filtracji | 3 000 | 4 600 | +1 600 | więcej fliperów i dysz, **pływaki** (platformy w górę i w dół w zbiorniku) |
| 3b. Śluza + Hala Maszyn | 2 400 | 3 400 | +1 000 | **taśmociąg**, **suwnica** jadąca w poprzek, więcej ramion nad prądem |
| 4. Węzeł blokady | 2 200 | 3 400 | +1 200 | **cykliczne grodzie przesuwne**, dłuższy slalom siatek, kaskada membran |
| 5. Szyb (pościg) | 4 000 | 5 200 | +1 200 | **rozwidlenie** (krótko przy zaciskach albo dłużej i bezpiecznie), **klatka windy serwisowej** |
| **Razem** | **16 400** | **24 200** | **+7 800 (+48 %)** | czysty bieg ~3,5–4 min (dziś ~2–2,5 min) |

Głębokości sekcji (3000 → 2000 m) się nie zmieniają; zmienia się tylko liczba px na metr w `depth`. Liczby są punktem startowym: stroimy je po playteście.

---

## 1. Etap R — Szczeliny zamiast ręcznego przeliczania mapy (zrobione)

Dziś `level1Map.ts` i `level1Script.ts` używają bezwzględnych Y (np. `-12920`, `SHAFT_DOOR_Y = -12600`, triggery `-10200`). Przepisanie wszystkiego na współrzędne względne zmieniłoby setki liczb i groziło błędami, więc zrobiliśmy to prościej: **szczeliny** (`data/levelShift.ts`).

- Mapa zostaje zapisana w pierwotnych („surowych”) współrzędnych. `LEVEL1_GAPS` to lista wstawek `{ at, add }`: „w surowym Y = `at` wstaw `add` px wysokości”.
- `shiftLevel` przesuwa w górę wszystko nad szczeliną (bryły, krewetki, dysze, kable, siatki, zaciski, czujniki, drzwi, checkpointy, sekcje, głębokości, pościg), a ściany i strefy sił, które ją obejmują, **rozciąga**. Długości dysz i kabli się nie zmieniają. Meta zostaje tym samym obiektem co drzwi zaworu.
- Eksportowane stałe (`TANK`, `AIRLOCK`, `HALL`, `SHAFT_DOOR_Y`, `CHASE_TRIGGER_Y`, `LEVEL1_BLACKOUT_ZONE`, czujniki) są już przeliczone. Literały w skrypcie owijamy w `Y(...)`.
- Nową zawartość wstawionego odcinka dopisujemy w końcowych współrzędnych (przez `Y`).
- Zasada przy wybieraniu miejsca szczeliny: nie w środku półki ani przeszkody (rozciągnęłaby ją); najlepiej w pustej przestrzeni między dwiema półkami.

- [x] **R1–R3** Szczeliny, przeliczone stałe, skrypt przez `Y`.
- [x] **R4** Test „nic się nie zmieniło”: bez szczelin mapa jest taka sama jak przed refaktorem (327 testów, 9 wolnych testów przejezdności); testy `levelShift` pilnują przesuwania, rozciągania ścian i tożsamości mety.

**Tła:** `level1Backdrop` i `level1Parallax` przechodzą przez te same szczeliny (tło przesuwa się, rury i szyny rozciągają się nad szczeliną), więc nie wymagają ręcznych poprawek. Nowy odcinek dostaje jednak własne dekoracje dopiero w kroku W8.

**Boty a przesunięcie:** wyszło, że trasa znaleziona przez bota bywa krucha (zależnie od drobnych różnic liczb po przesunięciu o inną liczbę px pierwsza znaleziona trasa czasem nie przechodzi powtórki). Dlatego testy przejezdności używają `findPlayableRoute` (`game/bots/routeReplay.ts`): próbuje kilku ustawień wyszukiwania i wystarcza, że któraś trasa da się odegrać z włączonymi przeszkodami. Siatka scalania węzłów bota liczona jest od startu sekcji. Wolne testy trwają teraz ok. 75 s (wcześniej ok. 40 s), bo sprawdzają dłuższy poziom.

---

## 2. Etap P — Ruchome platformy (nowa mechanika)

**Stan:** logika, runtime, walidacja, szczeliny, widok greybox, poligon i wpis na liście testów są zrobione. Zostają: taśmociąg, boty przejezdności dla platform wymaganych, widoki docelowe i animacje w Studio.

### 2.1. Logika (`game/hazards/MovingPlatform.ts`, bez PixiJS)
- [x] Kinematyczna bryła prostokątna (`SAFE_STICKY` albo `NON_STICKY`) na prostym torze `from → to`. Dwa rodzaje:
  - `shuttle` — jeździ tam i z powrotem: postój w A → jazda → postój w B → jazda;
  - `lift` — czeka w A, jedzie raz po `startPlatform(id)` (akcja skryptu, Etap T) i zostaje w B.
- [x] Łagodny ruch (`easeInOutSine`), przesunięcie startu (`offset`), mnożnik trudności skraca postoje i jazdy, ale postój nie spada poniżej 0,8 s, a jazda poniżej 1 s.
- [x] Telegraph: 0,45 s drgania przed każdą jazdą (`phase = 'telegraph'`).
- [x] Przyssany gracz jedzie z platformą (runtime pamięta bryłę, do której gracz się przyssał, i przesuwa go o ruch platformy przed krokiem fizyki). Zeskok ma tylko własną prędkość gracza, więc tor kropek zostaje przewidywalny.
- [x] Platforma najeżdżająca na przyssanego gracza odpycha go (`resolveAttachedOverlap`), nie zgniata.
- [x] Restart (`respawn`) ustawia platformy w pozycji początkowej.
- [x] Walidacja: unikalne id, winda ma id, postój ≥ 0,8 s, tor ma długość, a prostokąt przesunięty wzdłuż toru nigdzie nie wchodzi w ścianę ani półkę.
- [x] Szczeliny (`shiftLevel`) przesuwają platformy razem z resztą poziomu.
- [x] **Taśmociąg** (`SolidDef.conveyor`, px/s wzdłuż powierzchni): przyssany gracz jedzie wzdłuż bryły, za końcem odpada z prędkością taśmy. W Hali spycha w stronę przepaści pod suwnicą.

### 2.2. Widoki
- [x] Greybox (`HazardsGreyboxView`): płyta w kolorze powierzchni, przerywana szyna z ogranicznikami, strzałki kierunku, drżenie w poprzek kierunku jazdy przed ruszeniem. W trybie Docelowa na razie też rysuje je greybox (rodzaj `platforms` w kontrakcie `HazardArt` jest gotowy do podmiany).
- [x] Docelowa: `art/platformTextures.ts` (atlas `platforms`, klucze `platform/*`: pokład 9-slice z pasami, szyna, ograniczniki, strzałki, szyba z 4 stopniami pęknięć, taśma, rolki), kolory `PLATFORM_PALETTE` w `labPalette`, grupa w `GROUP_LABELS`, widok `view/hazards/PlatformView.ts` (rodzaje `platforms` i `glass`, z taśmociągami). Lampka: niebieska gotowa, żółta miga przed jazdą, ciemna, gdy winda czeka na zasilanie.
- [x] Studio: „Platforma wahadłowa”, „Pękające szkło akwarium”, „Taśmociąg” w animacjach i gotowych elementach, paleta platform.

### 2.3. Boty przejezdności
- Na razie bot (`reachability`) **ignoruje platformy** (to logika tylko dla stałych brył), więc każda sekcja musi być przejezdna bez nich; platformy są wygodnym skrótem i dodatkowym wyzwaniem. Gdy pojawi się odcinek, którego bez platformy nie da się przejść (np. winda), bot dostanie: trasę liczoną przy platformie stojącej w każdym z postojów (A i B) oraz `routeReplay` czekający na postój.
- [x] Testy jednostkowe `MovingPlatform` (cykl, telegraph, przesunięcia, winda, offset, trudność), runtime (przewożenie, restart, nieznane id) i walidacja.
- [x] `npm test` 340/340, `npm run test:slow` 9/9, `npm run smoke:devtools` i `smoke:level` bez błędów.

### 2.4. Poligon i testy ręczne
- [x] Poligon mechanik: nowa sekcja „RUCHOME PLATFORMY” (wózek poziomy w poprzek kanału, wózek pionowy przy końcu, półki do zeskoku), meta przesunięta wyżej.
- [x] Wpis `feature` w `playtests.ts`: „Ruchome platformy: wózek poziomy i pionowy” (start, kroki, na co patrzeć, co zgłosić).

---

## 3. Etap U — Urozmaicenia (bez ciemności i bez nowych mechanik atramentu)

- [x] **U1 Pękające akwaria** (Sekcja 2): szyba `NON_STICKY` z licznikiem uderzeń (`hitsToBreak: 2`). Po pierwszym uderzeniu rysa (telegraph), po drugim szyba pęka: bryła znika, przez 0,6 s działa strefa kierunkowa (fala wody spychająca w bok). Za szybą krótszy przelot lub krewetka. Zawsze jest droga bez rozbijania. — gotowe (klasa `BreakableGlass`, 2 uderzenia, prąd wody po rozbiciu).
- [x] **U2 Cykliczne grodzie przesuwne** (Sekcja 4): drzwi `slide` otwierające się i zamykające w rytmie (`DoorDef` + `CycleTimeline`), z lampką ostrzegawczą. Drzwi nie zadają obrażeń, tylko blokują; zamykające się drzwi wypychają gracza (bez miażdżenia).
- [x] **U3 Odnoga ryzyka** (Sekcja 1): krótka boczna odnoga z krewetką pilnowaną przez kabel — pierwsza „nagroda za ryzyko”.
- [ ] **U4 Drugie rozwidlenie** (Sekcja 2) i **rozwidlenie w szybie** (Sekcja 5): krótsza droga przy zaciskach albo dłuższa bez zagrożeń. Bot sprawdza obie. — rozwidlenie w Akwariach jest (tory z pływakiem); szybka winda w szybie została wypróbowana i wycofana: każdy wariant psuł strojenie pościgu (bot „ostrożny” nie zdążał przed grodziami).

---

## 4. Etap T — Przejścia między sekcjami

Karty sekcji (`SectionCard`) już są. Dokładamy przejścia „w świecie”, z krótką chwilą oddechu.

| Przejście | Co się dzieje | Z czego zbudowane |
| :-- | :-- | :-- |
| 1 → 2 **Właz serwisowy** | Oktuś przeciska się przez okrągły właz; właz zatrzaskuje się za nim (bez blokady sterowania), karta sekcji | drzwi `lid`, akcje `door`, `sfx`, `bubbles` |
| 2 → 3 **Winda towarowa** (CP1) | 3–4 s jazdy w górę bez sterowania; za szybą przesuwają się piętra stacji (bez nowych scenek z naukowcami); winda staje, drzwi się otwierają | platforma `lift` + nowa akcja skryptu `ride` (blokada sterowania, przyssanie do podłogi windy, kamera za windą) |
| 3 → 3b **Śluza** | bez zmian (jest), przedłużona o krótkie pompowanie | istniejące |
| 3b → 4 **Suwnica** | na szczycie hali Oktuś łapie się haka suwnicy, która przewozi go nad halą do wejścia Węzła; można zeskoczyć wcześniej | platforma `shuttle`, sterowanie działa |
| 4 → 5 **Blokada** | bez zmian (jest: szef, przycisk, `LOCKDOWN`) | istniejące |
| 5 (środek) **Klatka windy serwisowej** | w połowie szybu klatka rusza w górę; jazda na niej jest szybsza od grodzi, ale klatka staje przy zaciskach | platforma `lift` uruchamiana triggerem, opcjonalna (bot przechodzi bez niej) |

- [x] **T1** Akcja skryptu `ride` (`LevelScript`): `{ type: 'ride'; platform: string }` — przypina gracza do platformy, odpala jej przejazd, odblokowuje sterowanie na końcu. Restart od checkpointu ustawia windę w położeniu końcowym.
- [x] **T2** Właz 1 → 2 (zatrzaskuje się pod graczem), winda towarowa 2 → 3 (konieczna, szyb ze śliskimi ścianami), suwnica po skosie 3 → 4 (konieczna).
- [~] **T3** Oprawa: pokłady platform, szyny i lampki w trybie Docelowa; dźwięki `platform_start`, `glass_crack`, `glass_break` (przejazdy wahadłowe celowo ciche, jak inne cykle przeszkód). Kabina windy z mijanymi piętrami odłożona do rysowanych assetów.

---

## 5. Etap W — Wydłużenie sekcji (dane)

Robimy sekcja po sekcji, każda od razu grywalna i sprawdzona botem:

- [x] **W1** Kwarantanna +1 200 px (3 000 px). Szczelina `GAP_QUARANTINE` w `data/level1Gaps.ts`, nowa zawartość w `data/level1Extensions.ts` (7 półek w zygzaku, 3 krewetki, pierwszy wózek `quarantine-shuttle` w otwartej wodzie, daleko od przeszkód). Półki tworzą całą trasę, wózek to skrót i dodatkowe krewetki. U3 zmieniono: zamiast kabla dla krewetek jest krewetka nad końcem szyny wózka (nagroda za skorzystanie z platformy), bo kabel na trasie psułby powtórki botów. Test ręczny: `quarantine-longer`.
- [x] **W2** Akwaria +1 600 (U1 pękające szkło, drugie rozwidlenie „tory” z pływakiem-wózkiem) — gotowe, boty 9/9.
- [x] **W3** Wieża +1 600 (pływak pionowy i poziomy, dysze, siatka) — gotowe, boty 9/9.
- [x] **W4** Hala +1 000 (dodatkowe ramiona i suwnica-wózek; taśmociąg odłożony do V4, jeśli test ręczny pokaże potrzebę) — boty 9/9.
- [x] **W5** Węzeł +1 200 (drugi odcinek mieszany z siatką i wahadłem + spokojny odcinek w kieszeni; blackout przesunięty, nie wydłużany). Grodzie cykliczne (U2) odłożone do V4.
- [x] **W6** Szyb +1 200 (po +600 w obu odcinkach, wąskie półki; pościg bez zmian, boty „ostrożny” i „sprawny” przechodzą). Rozwidlenie i klatka windy odłożone do V4.
- [x] **W7** Checkpointy: przy wydłużeniu dodajemy CP tak, żeby odcinek między CP nie przekraczał ~45 s gry (prawdopodobnie +1 CP w Akwariach i +1 w Wieży). — gotowe: `cp-aquariums-mid` i `cp-filtration-mid` (szczeliny mają `checkpoints` w rozszerzeniu).
- [ ] **W8** Krewetki i ekonomia atramentu przeliczone dla dłuższych odcinków; tła i paralaksa (`level1Backdrop`, `level1Parallax`) rozciągnięte na nowe długości.

Każdy krok: `validateLevel`, `npm run test:slow`, `npm run smoke:level`.

---

## 6. Etap Z — Weryfikacja i testy ręczne

- [x] **Z1** Wpisy `stage` w `playtests.ts` dla każdej wydłużonej sekcji (oba tryby grafiki) i `feature` dla platform, taśmy, pękającego szkła, grodzi i windy. Opisy prostym językiem: gdzie zacząć, co zrobić, na co patrzeć, co zgłosić (np. „czy jazda windą nie dłuży się”, „czy wiesz, kiedy wózek ruszy”). — wpisy dla każdej wydłużonej sekcji + `breakable-glass`, `moving-platforms` oraz „Cały Etap 1”.
- [x] **Z2** Smoke: `npm run smoke` (przejście etapu + Studio z nowymi assetami i animacjami). — przechodzi (smoke:level + smoke:devtools).
- [ ] **Z3** `npm run perf` na nowym, dłuższym poziomie (więcej obiektów w kadrze w hali i szybie).
- [ ] **Z4** Aktualizacja designów Etapu 1 (`struktura-trasy-pacing-ekonomia.md`, `opis-eventow-mechanik.md`) i tabeli §0.2 planu 03.

---

## 7. Kolejność i ryzyka

**Kolejność:** R → P (logika + greybox + boty) → T1 → W1…W6 razem z U i T2 sekcja po sekcji → oprawa (P widoki docelowe, T3) → Z → **V (ostatni punkt: czy rozgrywka jest ciekawa i wymagająca)**.

| Ryzyko | Co robimy |
| :-- | :-- |
| Przyssanie do ruchomej bryły psuje fizykę (drgania, przenikanie) | przesuwanie gracza o deltę platformy przed krokiem fizyki; testy jednostkowe na skrajne przypadki (najazd, koniec taśmy, restart) |
| Boty nie rozumieją ruchomych platform | zachowawczo: trasa musi być przejezdna przy platformie w każdym postoju; replay czeka na postój |
| Dłuższy poziom = nuda | każde wydłużenie ma nowy element (U/T/P) albo nowy układ znanych przeszkód; po każdym trudnym odcinku luźniejszy; sprawdzamy to w Etapie V |
| Dłuższy szyb osłabia pościg | strojenie tempa grodzi i rubber-bandingu, klatka windy jako zastrzyk tempa |
| Wydajność (więcej obiektów) | kulling istnieje; sprawdzamy `npm run perf` w Z3 |

---

## 8. Etap V — Ostatni punkt: czy rozgrywka jest ciekawa i wymagająca

Na koniec sprawdzamy nie tylko, że poziom **da się** przejść, ale że **warto** go przechodzić. Dwie części: automatyczny raport tempa i ręczny playtest z konkretnymi pytaniami. Wynik obu prowadzi do strojenia.

### V1. Raport tempa (automatyczny, `npm run pacing`)
Skrypt puszcza bota trasy (`reachability` + `routeReplay`) na każdej trudności i wypisuje tabelę per sekcja:

| Miara | Po co | Próg (start do strojenia) |
| :-- | :-- | :-- |
| Szacowany czas przejścia | czy sekcja nie jest za krótka ani za długa | zgodny z §0 (±20 %) |
| Liczba skoków na trasie bota | „pare skoków więcej” faktycznie jest | rośnie razem z długością |
| Liczba skoków wymagających wyczekania (siatka, kabel, platforma, gródź) | ile jest decyzji „kiedy”, nie tylko „gdzie” | ≥ 30 % skoków od Sekcji 2 |
| Najdłuższy odcinek bez wyzwania (same bezpieczne półki) | wykrywa nudne fragmenty | ≤ 600 px (poza kieszeniami oddechu) |
| Gęstość przeszkód na 1000 px | krzywa trudności rośnie w etapie | rośnie od Sekcji 1 do 5, z dołkami po trudnych odcinkach |
| Odstęp czasowy między checkpointami | kara za błąd nie jest frustrująca | ≤ ~45 s gry |
| Liczba dróg (rozwidlenia) | wybór i ponowna gra | ≥ 1 w Sekcjach 2, 4, 5 |

Raport trafia do `perf-output/pacing.md`; test (`*.slow.test.ts`) pilnuje progów, żeby późniejsze zmiany ich nie zepsuły.

### V2. Statystyki przejścia w trybie testowym
- W `stage` z listy testów (i w buildzie dev) gra liczy per sekcja: **czas**, **liczbę porażek**, **miejsce porażek**, **liczbę strzałów** i **czas stania w miejscu**.
- Ekran ukończenia w trybie testowym pokazuje tę tabelkę, żeby można ją było przepisać lub zrobić zrzut.

### V3. Ręczny playtest „ciekawie i wymagająco”
Wpis `stage` „Cały Etap 1 — czy jest ciekawie i wymagająco” na górze `playtests.ts`. Prostym językiem:
- przejdź cały etap na trudności normalnej, potem jeszcze raz;
- po każdej sekcji oceń w skali 1–5: **ciekawość** (czy działo się coś nowego) i **trudność** (czy trzeba było się skupić);
- zgłoś: gdzie się nudziłeś, gdzie zginąłeś najwięcej razy i czy było to „moja wina” czy „niesprawiedliwe”, czy jazda windą lub suwnicą się dłużyła, czy przy drugim przejściu wybrałeś inną drogę;
- dołącz tabelkę statystyk z ekranu ukończenia (V2).

### V4. Strojenie
- Sekcja z ciekawością ≤ 2 albo z długim odcinkiem bez wyzwania → przebudowa odcinka (inny układ, platforma, rozwidlenie).
- Trudność ≤ 2 → krótsze postoje platform, ciaśniejsze okna siatek i grodzi, mniej krewetek.
- „Niesprawiedliwe” porażki → dłuższy telegraph albo więcej miejsca, nie mniej przeszkód.
- Po strojeniu znowu V1 (progi) i `npm run test:slow`.


## Status wykonania (2026-12-18)

Zrobione: R (szczeliny), P (ruchome platformy), U1 (pękające szkło), W1–W7 (wydłużenie do ok. 24 200 px, boty 9/9), T1 (akcja `platform`), V1 (`npm run pacing` → `perf-output/pacing.md`, progi w `level1Pacing.pacing.test.ts`), V3 (wpis `whole-stage-interesting`), Z1, Z2.

Świadomie odłożone do następnej iteracji (po teście ręcznym gracza, V4): taśmociąg (`conveyor`), cykliczne grodzie (U2), odnoga ryzyka w Kwarantannie (U3), rozwidlenie w szybie i klatka windy, przejścia fabularne T2/T3 (właz, winda, suwnica), oprawa docelowa platform i szkła (tekstury `lab/platform/*`, Studio, dźwięki), statystyki sekcji na ekranie końcowym (V2), rozciągnięte dekoracje tła dla nowych odcinków (tło jest rozciągane automatycznie przez `Y`).

## Status wykonania (2026-12-19) — platformy z sensem

Platformy przestały być ozdobą; każda ma zadanie:
- **Konieczne** (test `level1Map.route.slow.test.ts`: bez nich bot nie znajduje trasy): winda towarowa (Akwaria → Wieża), pływak w Wieży, suwnica w Hali (osłona między ramionami, z taśmociągiem spychającym w przepaść), suwnica po skosie (wyjazd z Hali), winda w kieszeni Węzła.
- **Wzywana atramentem**: winda w kieszeni Węzła stoi bez zasilania, dopóki gracz nie trafi czujnika (`idle` + sygnał `sensor:<grupa>`).
- Boty jeżdżą na platformach (krawędzie przejazdu w `reachability`, czekanie na wózek w `routeReplay`).
- Zrobione też: U2 (cykliczna gródź w Węźle), U3 (krewetka pod kablem w Kwarantannie), taśmociąg, przejścia T2, oprawa i dźwięki (T3 częściowo), Studio.
- Odłożone: rozwidlenie / szybka winda w szybie (psuje pościg), kabina windy z piętrami (rysowane assety), V2, Z3, Z4.
