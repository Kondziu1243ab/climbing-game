# Etap 3: Rafa Koralowa — Opis Animacji i VFX

> **Dokument animacji i efektów specjalnych (Animation & VFX Spec)**  
> **Dokumenty nadrzędne:** [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [opis-srodowiska-grafiki.md](file:///c:/dev/climbing-game/designs/level3-rafa/opis-srodowiska-grafiki.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level3-rafa/opis-przeciwnikow.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level3-rafa/opis-eventow-mechanik.md)

---

## 1. Animacje Specyficzne dla Bohatera w Etapie 3

Bazowe stany Oktusia (`ATTACHED`, `AIMING`, `SWIMMING`, `HURT_KNOCKBACK`) definiuje [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md). W Rafie Koralowej dochodzą następujące reakcje kontekstowe:

1. **Próg Światła (Wejście na `0 px` / `1000 m`):**
   * Przez pierwsze `1.2 s` oczy Oktusia są szeroko otwarte i lekko unoszą się ku górze (podziw dla pierwszych promieni słońca), a własna turkusowa poświata łagodnie przygasa o `30%`, ustępując dziennemu światłu.
2. **Odbicie od Sprężystego Ukwiału (`BOUNCE_PAD`):**
   * Krótki *squash* na `0.07 s` wzdłuż normalnej ukwiału, po czym dynamiczny *stretch* (`1.25x` długości) przy wyrzucie z radosnym rozpostarciem macek i smugą `4–6` drobnych turkusowych bąbelków.
3. **Odbicie od Śliskiej Muszli (`NON_STICKY`):**
   * Delikatny poślizg z szybkim *squashem* (`0.06 s`) i drobnym perłowym rozbłyskiem w miejscu styku na skorupie muszli (bez przyssania).
4. **Surfowanie w Prądach Morskich (`Current Flow`):**
   * Gdy Oktuś wlatuje w pasmo prądu, jego macki wyciągają się miękko zgodnie z kierunkiem nurtu, a wokół płaszcza pojawiają się szybkie, smukłe linie opływu wody (`speed lines`).
5. **Wirowanie w Wirze Wodnym (`Vortex` — Sekcja 5):**
   * Ciało Oktusia lekko obraca się wokół własnej osi zgodnie z rotacją wiru (`±25°` przechyłu w stronę wektora stycznego), macki falują spiralnie. W momencie wyskoku procy z wiru następuje natychmiastowe wyprostowanie osi lotu.
6. **Oparzenie / Trafienie (Koralowiec, Rozdymka, Małża, Krab):**
   * Przy trafieniu w ognisty koralowiec lub rozdymkę podczas pierwszych `0.18 s` fazy `HURT_KNOCKBACK` wokół korpusu pojawiają się `3–4` drobne szkarłatne iskierki parzydełek (obok bazowego błysku obrażeń).
7. **Wyrzut w Bramie Korony Rafy (Finał Etapu 3):**
   * Na `16,000 px` Oktuś zostaje porwany przez potężny Prąd Wznoszący z mocnym *stretchem* (`1.35x`) w chmurze białej piany, mijając szczyt rafy w stronę jasnej powierzchni.

---

## 2. Animacje Ekosystemu i Tła (Żywy Ocean)

Animacje w Warstwach 0–2 działają płynnie i nigdy nie odciągają uwagi od trasy:

* **Słupy Światła (*God Rays* — Warstwa 0):**
  * `4–6` półprzezroczystych skośnych wiązek światła powoli dryfuje w poziomie (`±18 px` w cyklu `8–12 s`) i delikatnie faluje intensywnością (`opacity ±0.03`), imitując ruch fal wysoko nad głową.
* **Ławice Małych Rybek (Warstwa 1, `parallax 0.40x`):**
  * Płyną w zwartych grupach po łagodnych sinusoidach (`40–65 px/s`).
  * **Reakcja na gracza:** Jeśli Oktuś przeleci w odległości `< 90 px` w przestrzeni ekranu, najbliższa ławica na `0.8 s` przyspiesza i rozprasza się wachlarzem na boki, po czym płynnie wraca do szyku.
* **Dalekie Sylwetki (Manta / Żółw Morski — Warstwa 0):**
  * Wolny, majestatyczny ruch płetw (`cykl 3.2 s`) w poprzek dalekiego tła w Sekcjach 3 i 4.
* **Wodorosty i Gąbki (Warstwa 2):**
  * Kołysanie proceduralne (`±8°` w spokojnej wodzie, `±22°` w pobliżu prądów w Sekcjach 3–5).
* **Kaustyki na Półkach (Warstwa 5):**
  * Animowana tekstura świetlnej siatki na górnych krawędziach skał, przesuwająca się powoli w poziomie (`15 px/s`) i nasilająca powyżej `500 m`.

---

## 3. Animacje Przeszkód, Przeciwników i Zjawisk Siłowych

### 3.1. Sprężysty Ukwiał (`BOUNCE_PAD`)
* **Spoczynek (`IDLE`):** Łagodne „oddychanie” poduszki (`skala 1.0 → 1.04` w cyklu `2.2 s`) oraz niezależne, miękkie falowanie krótkich czułków.
* **Odbicie (`BOUNCE`):** Gwałtowne wgniecenie do `0.72` wysokości w `0.05 s`, po czym sprężyste wybicie do `1.18` i powrót do `1.0` (*elastic ease-out* w `0.28 s`), wyrzucające pierścień turkusowych bąbelków.

### 3.2. Ognisty Koralowiec Parzący (`HAZARD`)
* **Idle:** Subtelne, powolne pulsowanie końcówek parzydełek (`0.6 Hz`, zmiana jasności czubków `#FF9F68 → #FFD1B8`), utrzymujące wyraźną separację od tła.
* **Kontakt (`HIT`):** Krótki rozbłysk szkarłatnego światła w punkcie trafienia i wyrzut `5–6` drobnych parzących drobinek.

### 3.3. Nerwowa Rozdymka (Pufferfish)
* **Spoczynek (`IDLE`, `2.00 s`):** Płetwy boczne poruszają się szybko (`6 Hz`), rybka lekko podryguje w pionie (`±4 px`).
* **Ostrzeżenie (`TELEGRAPH`, `0.75 s`):** Gwałtowne drganie korpusu (`±2 px` w losowych kierunkach), pyszczek układa się w „O”, oczy robią się wielkie, a wokół pojawia się rosnący przerywany okrąg zasięgu (`opacity 0.25 → 0.85`).
* **Nadęcie (`INFLATED`, `1.60 s`):** Błyskawiczne powiększenie w `0.15 s` z wyraźnym *overshootem* (`108% → 100%` docelowej skali); kolce stają sztorc i lekko lśnią szkarłatnym konturem.
* **Opróżnienie (`DEFLATE`, `0.40 s`):** Wydech strumienia `8–10` bąbelków z pyszczka i płynne zmniejszenie do rozmiaru bazowego.

### 3.4. Kłapiąca Małża-Pułapka (Snap Clam)
* **Otwarta (`OPEN`, `2.20 s`):** Skorupy rozchylone stabilnie (`70°`); jeśli wewnątrz jest krewetka, odbija miękki złocisty blask na wnętrzu muszli.
* **Ostrzeżenie (`TELEGRAPH`, `0.80 s`):** Górna skorupa drży i opuszcza się lekko o `15°`, ze szczeliny bucha `5–7` szybkich bąbelków, a ząbkowana krawędź zapala się pomarańczowym ostrzeżeniem.
* **Zatrzaśnięcie (`SNAP`, `0.15 s`):** Gwałtowne klaśnięcie skorup z drobnym pierścieniem wody na zewnątrz i subtelnym `camera micro-shake (2 px)` jeśli małża jest blisko centrum ekranu.
* **Otwarcie (`OPENING`, `0.35 s`):** Płynne rozchylenie (*ease-out*).

### 3.5. Spadające Ławice Krabów (Sekcja 5)
* **Ostrzeżenie (`TELEGRAPH`, `0.85 s`):** Z górnej półki sypie się gęsta strużka jasnego piasku i drobnych bąbelków; u góry toru pulsuje mały pomarańczowy trójkąt ostrzegawczy.
* **Spadanie (`FALLING`):** Kraby lekko kołyszą się na boki (`±12°` jak opadający liść w wodzie), wymachując szybko szczypcami i nogami (`8 Hz`) oraz zostawiając krótką smugę bąbelków.

### 3.6. Prądy Morskie i Wiry Wodne (VFX Stref Sił)
* **Prądy Kierunkowe:** Półprzezroczyste, płynące wstęgi (`3–5` falujących linii w pasmie strefy) + drobne cząsteczki planktonu i bąbelków poruszające się dokładnie z prędkością proporcjonalną do siły prądu (`JET / CURRENT`). W wariancie pulsacyjnym wstęgi gasną w fazie `OFF` i rozjaśniają się w fazie `TELEGRAPH` (`0.7 s`).
* **Wiry Wodne (Sekcja 5):** `3–4` koncentryczne, przerywane łuki wodno-bąbelkowe obracające się wokół wyraźnego jasnego „oka” wiru, jednoznacznie pokazujące kierunek rotacji (CW / CCW) oraz granicę zasięgu strefy.

---

## 4. Animacje Pickupów (Krewetki Rafowe)

* **Idle:** Miękka lewitacja (`±6 px`) i szybkie ruchy odnóży.
* **Zebranie (`PICKUP`):** Rozbłysk ciepłego złoto-turkusowego pierścienia (`16 → 46 px` w `0.22 s`) oraz `5–7` iskierek lecących w stronę korpusu Oktusia (zgodne z [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md)).

---

## 5. Sekwencja Przejścia Wyjściowego (Etap 3 → Etap 4)

W momencie przekroczenia `altitudePx = 16,000 px` (`200 m`):
1. **Zassanie w Bramie Korony (`0.0 – 0.4 s`):** W centralnym prześwicie szczytu rafy zapala się potężny słup białych bąbelków i jasnych promieni słońca.
2. **Wyrzut ku Powierzchni (`0.4 – 1.5 s`):** Kontrola przechodzi na chwilę w skryptowany lot w górę (`EXIT_TRANSITION`, `~320 px` wzlotu), kamera delikatnie oddala się (`zoom: 1.0 → 0.92`), pokazując poniżej barwny dywan całej rafy koralowej znikający pod pianą prądu.
3. **Przejście do Strefy Fal (`1.5 – 2.8 s`):** Woda staje się jasnoniebieska i wzburzona (`#49BBE0 → #6ED4F5`), przez kadr przesuwa się pierwszy wyraźny, ciemny cień kadłuba statku ponad głową — kamera wraca do `zoom: 1.0` i oddaje pełną kontrolę graczowi na początku **Etapu 4 (`200 m`)**.
