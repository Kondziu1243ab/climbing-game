# Etap 1: Podwodne Laboratorium — Opis Fabuły Poziomu

> **Dokument narracyjny poziomu (Level Narrative Design)**  
> **Dokumenty nadrzędne:** [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md), [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md), [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md)  
> **Zakres głębokości:** `3000 m → 2000 m` (Akt I — *Ucieczka z klatki: Człowiek vs Instynkt*)  
> **Powiązania poziomowe:** [opis-srodowiska-grafiki.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-srodowiska-grafiki.md), [struktura-trasy-pacing-ekonomia.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/struktura-trasy-pacing-ekonomia.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-przeciwnikow.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-animacji.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-eventow-mechanik.md)

---

## 1. Założenie Narracyjne i Kontekst Świata

Na głębokości `3000 m`, w skalnym uskoku rowu oceanicznego, działa odizolowana stacja badawcza **Projekt „ABYSS”** — tajny kompleks zaprojektowany do badania organizmów głębinowych odpornych na miażdżące ciśnienie oraz właściwości ich bioluminescencji i atramentu.

Bohater — młoda, bioluminescencyjna ośmiornica skatalogowana w dokumentacji stacji jako **Obiekt #08** (roboczo *Oktuś*) — od tygodni przebywa w szklanym zbiorniku izolacyjnym w najniższej sekcji wieży badawczej. Nigdy nie widziała otwartego oceanu z bliska ani promieni słońca, ale jej ciało naturalnie reaguje na prądy z przewodów napowietrzających z wyższych poziomów.

Etap 1 opowiada historię **przebudzenia instynktu i zerwania kontroli**. To zderzenie małego, żywego stworzenia ze sterylnym, pozornie nieomylnym światem ludzkiej technologii.

---

## 2. Zasada Opowiadania w Ruchu (Zero Tekstu Blokującego)

Zgodnie z założeniem z [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md), fabuła w trakcie wspinaczki **nigdy nie zatrzymuje gry oknami dialogowymi**. Opowieść płynie równolegle z rozgrywką przez cztery kanały:

1. **Reakcje naukowców za pancernym szkłem:** Ich postawa ewoluuje z wysokości na wysokość — od chłodnej obserwacji, przez panikę i wzywanie ochrony, po bezradne włączenie blokady całkowitej.
2. **Mikro-komunikaty na ekranach i tablicach w tle:** Krótkie, jednoznaczne słowa i ikony na panelach stacji (np. `SPECIMEN #08`, `BREACH`, `VOLTAGE HAZARD`, `LOCKDOWN`), czytelne kątem oka bez odrywania wzroku od trasy.
3. **Stan samego budynku:** Z każdym setnym metrem w górę laboratorium przechodzi ze spokojnej nocnej zmiany w pełny stan awaryjny — pękające rury, iskrzące kable, pulsujące czerwone lampy i opadające grodzie.
4. **Mikro-ekspresje Oktusia:** Ciekawskie rozglądanie się na starcie, determinacja przy mijaniu naukowców, niepokój przy iskrach i gwałtowne parcie w górę w finale.

---

## 3. Rola Antagonistów Narracyjnych: Naukowcy Projektu „ABYSS”

Naukowcy nie są przeciwnikami, z którymi gracz walczy bezpośrednio — znajdują się za grubym, ciśnieniowym szkłem obserwacyjnym w tle. Ich obecność nadaje wspinaczce **ludzki ciężar emocjonalny** (Oktuś nie ucieka tylko z rur, ucieka przed *kimś*, kto chce go zamknąć z powrotem w słoju).

| Głębokość | Scena za Szybą | Zachowanie i Przekaz Fabularny |
| :--- | :--- | :--- |
| **`3000 m – 2850 m`** | **Nocna Warta (1 naukowiec przy konsoli)** | Trzyma kubek/notatnik, patrzy w monitory, po chwili zauważa ruch w szybie kwarantanny. Podchodzi bliżej do szyby, jakby nie wierzył własnym oczom. |
| **`2850 m – 2600 m`** | **Galeria Obserwacyjna (2 naukowców)** | Jedna osoba stuka palcem w szkło, druga gwałtownie klika w panel ścienny — w tym momencie uruchamiają się wysięgniki z siatkami przechwytującymi. Widać wyraźnie, że to ludzie sterują pułapkami. |
| **`2600 m – 2350 m`** | **Kładka Techniczna (Technik przy zaworach)** | W tle za bulajami widać postać biegnącą po schodach równolegle do szybu i szarpiącą dźwignie ciśnieniowe — to próba odcięcia dysz i zablokowania filtrów. |
| **`2350 m – 2270 m`** | **Sterownia Hali Maszyn (Operator hali)** | Za szybą sterowni, na wysokości czujnika grupowego, operator pilnuje ramion z siatkami. Gdy Oktuś oślepi czujnik atramentem i maszyny gasną, operator dwa razy uderza pięścią w konsolę (ekran zapala się na czerwono), cofa się i bezradnie rozkłada ręce. Scenka jest nagrodą dla gracza, który zrobił zwiad: widać, że to on przechytrzył ludzi. |
| **`2270 m – 2180 m`** | **Centrum Kontroli Blokady (Główny Badacz)** | Gdy Oktuś omija strefę wysokiego napięcia, sylwetka w centrum dowodzenia zamyka dłoń na czerwonym przycisku awaryjnym. Na ekranach pojawia się napis `LOCKDOWN` — uruchamia się finałowa sekwencja grodzi. |

---

### 3.1. Wątek Młodego Badacza
Nie wszyscy naukowcy są zimni. W galerii obserwacyjnej (Sekcja 2) **młody badacz** zamiast uruchamiać pułapki odkłada notatki i cofa się od panelu, patrząc na Oktusia z zachwytem i niepokojem. W Sekcji 4, gdy główny badacz uderza w przycisk blokady, młodszy próbuje go powstrzymać i zostaje odsunięty. To jeden ludzki kontrapunkt: ucieczka jest tragedią także dla części ludzi, a nie tylko starciem dobra ze złem.

### 3.2. Blackout i Własne Światło
W Sekcji 4 naukowcy odcinają zasilanie, by spowolnić ucieczkę. Przez chwilę jedynym stałym światłem jest bioluminescencja Oktusia — zapowiedź ciemności Rowu i pierwsza wskazówka, że ten blask jest jego siłą, nie tylko cechą okazu.

## 4. Przebieg Fabularny Etapu (5 Beatów Narracyjnych)

### Beat 0 — Prolog: Przebudzenie w Zbiorniku (`3000 m`)
* **Stan wyjściowy (Ekran startowy):** Oktuś unosi się spokojnie w podświetlonym na chłodny cyjan zbiorniku izolacyjnym z etykietą `08`. Za szybą mija leniwie bąbelek za bąbelkiem.
* **Impuls inicjujący:** Po wciśnięciu **„Uciekaj”** następuje krótkie drgnięcie tektoniczne (mikro-wstrząs dna rowu) lub skok ciśnienia w rurach stacji. Światło na sekundę przygasa, a w momencie powrotu zasilania blokada pokrywy zbiornika puszcza z sykiem pary i bąbelków (tworzy się pęknięcie/uchylony właz u góry).
* **Pierwszy ruch gracza:** Bohater wykonuje pierwszy instynktowny strzał procy z akwarium prosto na ścianę szybu technicznego. Zapala się pierwszy pomarańczowy sygnał awaryjny — ucieczka oficjalnie się zaczyna.

### Beat 1 — Strefa Kwarantanny: Pierwszy Oddech Poza Klatką (`3000 m – 2850 m`)
* **Wydarzenia:** Oktuś wspina się wzdłuż pionowych rur zasilających i otwartych podajników bio-pokarmu (skąd wydostają się pierwsze małe krewetki).
* **Detale fabularne:** Mija puste, uśpione zbiorniki innych próbek (oznaczone numerami `#04`, `#06`, `#07` — niektóre puste, w jednym delikatnie świecą drobne organizmy planktonowe). Bohater jest jedynym okazem, który zdołał się wyrwać.

### Beat 2 — Sekcja Akwariów i Przebudzenie Systemów Obronnych (`2850 m – 2600 m`)
* **Wydarzenia:** Poziom stacji budzi się do życia. Alarm przechodzi w stan aktywnego przechwytywania (`CAPTURE MODE`).
* **Detale fabularne:** Za dużymi szybami widać aparaturę badawczą, wirówki i ekrany z krzywą bioluminescencji Oktusia. Ponieważ gładkie pancerne szkło jest zbyt śliskie dla przyssawek (`NON_STICKY`), bohater uczy się lawirować między bezpieczną stalą a obcymi, nieprzyjaznymi barierami ludzkiej architektury.

### Beat 3 — Wieża Filtracyjna: Awaria Systemów Stacji (`2600 m – 2350 m`)
* **Wydarzenia:** Aby ominąć zamknięte główne windy transportowe, Oktuś wbija się w pionowy pion rur filtracyjnych i pomp głębinowych.
* **Detale fabularne:** Wstrząsy sejsmiczne z prologu lub przeciążenie sieci stacji dają o sobie znać — pęknięte osłony odsłaniają przewody pod napięciem, a rozszczelnione dysze wyrzucają potężne słupy bąbelków. Krewetki zasysane przez system filtracji stają się naturalnym paliwem dla dalszego lotu ośmiornicy.

### Beat 3b — Hala Maszyn: Przechytrzyć Ludzi (`2350 m – 2270 m`)
* **Wydarzenia:** Za śluzą otwiera się ogromna hala produkcyjna pełna robotycznych ramion z siatkami. Maszyny zasysają wodę w dół, a operator w sterowni pilnuje ich pracy.
* **Detale fabularne:** Pierwsze miejsce, w którym Oktuś nie tylko ucieka, ale przechytrza ludzi: atrament na czujniku gasi całą halę, a operator bezradnie uderza w konsolę (zob. tabela w §3).

### Beat 4 — Węzeł Blokady: Wyścig z Decyzją Człowieka (`2270 m – 2180 m`)
* **Wydarzenia:** Oktuś dociera na górne piętra wieży, gdzie oświetlenie jest już zdominowane przez pulsujący alarmowy szkarłat.
* **Detale fabularne:** Za ostatnim oknem obserwacyjnym naukowcy rezygnują z próby złapania okazu żywcem w sieć i decydują się na **protokół odcięcia sekcji** — wolą zablokować cały szyb wentylacyjny, byle obiekt nie wydostał się poza obręb stacji. Na chwilę przed wejściem do głównego szybu zapada krótka cisza: ostrzegawcze żółte światła zmieniają się w ciągłą syrenę.

### Beat 5 — Finał Aktu I i Przejście: Szyb Wentylacyjny i Zawór Odpływowy (`2180 m – 2000 m`)
* **Kulminacja:** Główny pionowy szyb wentylacyjny zaczyna zamykać kolejne ciężkie stalowe grodzie od samego dołu. Z dołu bije głuchy łoskot zatrzaskiwanej stali i narastająca fala ciśnienia. Oktuś nie może się już zawahać — wspina się sprintem od ściany do ściany, wspomagany ciągami bąbelków i membranami, podczas gdy grodzie zamykają przestrzeń tuż pod jego mackami.
* **Wyjście na wolność (`2000 m`):** Na szczycie szybu znajduje się **Awaryjny Zawór Odpływowy (Emergency Purge Valve)** — ostatnia przegroda dzieląca sterylne wnętrze kompleksu od otwartego oceanu. Pod naporem ciśnienia i uderzenia Oktusia zawór otwiera się na oścież, wyrzucając bohatera w chmurze białych bąbelków poza stalowy pancerz wieży.
* **Klamra emocjonalna (Przejście do Aktu II):** Kamera na chwilę odjeżdża lekko za wyrzuconym bohaterem: za plecami maleje jasny, jarzący się cyjanem i czerwienią krążek zaworu stacji „ABYSS”, który po chwili zatrzaskuje się głucho. Przed Oktusiem rozpościera się bezkresna, cicha czerń **Rowu Oceanicznego (`2000 m`)**. Zamiast strachu jest chwila bezruchu — i delikatny błękitny blask własnej bioluminescencji, która od teraz będzie jego jedynym przewodnikiem.

---

## 5. Elementy Narracji Środowiskowej (Lista Kontrolna dla Grafiki i Level Designu)

Aby świat był spójny i żywy, na trasie etapu powinny pojawić się poniższe detale wizualne (szczegóły rysowania w [opis-srodowiska-grafiki.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-srodowiska-grafiki.md)):
* **Etykiety na zbiorniku startowym:** `ABYSS-08`, `3000m`, drobny piktogram ośmiornicy w okręgu.
* **Piktogramy na panelach w tle (ewolucja nastroju):**
  * `3000–2850 m`: zielony/cyjanowy status `NOMINAL` przechodzący w `ANOMALY`.
  * `2850–2600 m`: pomarańczowy `BREACH — SECTOR 1`.
  * `2600–2350 m`: żółty `PRESSURE SURGE / HIGH VOLTAGE`.
  * `2350–2000 m`: czerwony `LOCKDOWN INITIATED`.
* **Zewnętrzne okna (bulaje w sekcjach 3 i 5):** Pokazują na sekundę smolistą ciemność za ścianą stacji — zapowiedź tego, co czeka poza murami laboratorium (foreshadowing Etapu 2).
* **Karmniki z krewetkami:** Szklane tuby z napisem `FEED` w niższych sekcjach wyjaśniają w naturalny sposób obecność małych krewetek wewnątrz kompleksu technicznego.
