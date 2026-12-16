# Etap 4: Strefa Fal i Statków — Opis Eventów i Mechanik Szczegółowych

> **Dokument mechanik i zdarzeń poziomu (Level Mechanics & Scripted Events)**  
> **Dokumenty nadrzędne:** [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md), [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md)  
> **Powiązania poziomowe:** [struktura-trasy-pacing-ekonomia.md](file:///c:/dev/climbing-game/designs/level4-statki/struktura-trasy-pacing-ekonomia.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level4-statki/opis-przeciwnikow.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level4-statki/opis-animacji.md)

---

## 1. Zakres Mechaniczny Etapu 4

Zgodnie z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md), uniwersalne stany (`ATTACHED`, `SWIMMING`, `HURT_KNOCKBACK`), sterowanie procą i system atramentu pozostają bazą rozgrywki. Etap 4 wprowadza cztery dedykowane systemy i zdarzenia finałowe:

1. **Globalna Wyporność Przypowierzchniowa (`Buoyancy Force`):** Rosnące wraz z wysokością odciążenie grawitacji wodnej.
2. **Cykliczne Fale Boczne (`Lateral Wave Swell`):** Płynne poziome pola sił znoszące bohatera w locie.
3. **Stan Uwięzienia w Sieci (`TRAPPED_IN_NET`):** Tymczasowe nadpisanie stanu `SWIMMING` wymagające szybkiego tapowania.
4. **Finałowa Sekwencja Zwycięstwa (`SURFACE_FINALE`):** Przebicie tafli `0 m`, *Bullet-Time* oraz lądowanie na wysepce.

---

## 2. Specyfikacja Stref Sił i Obiektów Interaktywnych

### 2.1. Wyporność Przypowierzchniowa (`Buoyancy Force`)
* **Typ z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md):** Globalne kierunkowe pole sił (`Directional Force`) działające w osi `-Y` (w górę) w stanie `SWIMMING`.
* **Zasada działania:**
  * `progress = clamp(altitudePx / LEVEL4_HEIGHT_PX, 0, 1)`
  * `buoyancyAccel = lerp(BUOYANCY_MIN, BUOYANCY_MAX, progress)`
  * Wektor siły: `F_buoyancy = (0, -buoyancyAccel)`.
* **Efekt w grze:**
  * Na wejściu (`200 m`): `BUOYANCY_MIN = 80 px/s²` → efektywne opadanie wynosi `420 - 80 = 340 px/s²` (delikatnie lżej niż w głębinach).
  * Pod samą taflą (`30 m – 0 m`): `BUOYANCY_MAX = 360 px/s²` → efektywne opadanie spada do `60 px/s²`. Oktuś niemal zawisa w toni po wystrzale, co ułatwia unikanie nurkujących mew i sprawia wrażenie naturalnego wypływania ku powierzchni.

### 2.2. Cykliczne Fale Boczne (`Lateral Wave Swell`)
* **Typ:** Globalne / sekcyjne pole kierunkowe działające w osi `X` w stanie `SWIMMING` (przyssanie `ATTACHED` całkowicie unieruchamia postać i chroni przed falą).
* **Cykl fali (Sekcje 3–4):**
  * Fala działa w czytelnym rytmie `7.6 s`: `3.0 s` pchnięcie w prawo (`+1`) → `0.8 s` ciszy (`0`) → `3.0 s` pchnięcie w lewo (`-1`) → `0.8 s` ciszy (`0`), z płynnym narastaniem i wygaszaniem krzywej (`sin`).
* **Natężenie według sekcji:**
  * Sekcja 1 (`0 – 2,750 px`): `0 px/s²` (brak znoszenia na start).
  * Sekcja 2 (`2,750 – 5,750 px`): `WAVE_ACCEL_MED = 65 px/s²` (łagodne kołysanie pod kadłubami).
  * Sekcje 3–4 (`5,750 – 10,000 px`): `WAVE_ACCEL_HIGH = 135 px/s²` (wyraźny dryf boczny wymagający kontry procą).
* **Integracja z Asystą Celowania:** Kropki trajektorii (`Trajectory Dots`) uwzględniają w predykcji aktualną siłę wyporności oraz chwilowy wektor fali bocznej, dzięki czemu celowanie pozostaje w 100% uczciwe i przewidywalne.

### 2.3. Odbijacze Portowe (`BOUNCE_PAD`) i Kadłuby (`NON_STICKY`)
* **Odbijacze (`BOUNCE_PAD`):** Prędkość odbicia `BOUNCE_SPEED = 760 px/s` wzdłuż normalnej (z zachowaniem `30%` składowej stycznej), `bounceCooldown = 0.12 s`. Nie zużywają i nie odnawiają atramentu.
* **Dna Kadłubów (`NON_STICKY`):** Standardowe sprężyste odbicie (`restitution = 0.55`), bez obrażeń.

---

## 3. Maszyna Stanu Uwięzienia w Sieci (`TRAPPED_IN_NET`)

Zgodnie z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md), wejście w strefę dryfującej sieci rybackiej tymczasowo nadpisuje stan `SWIMMING`:

1. **Warunek wejścia:** Kolizja `physicsRadius` z wnętrzem aktywnej sieci przy `netImmunityTimer <= 0`.
2. **Zachowanie w stanie `TRAPPED_IN_NET`:**
   * Prędkość własna Oktusia zeruje się (`v = (0, 0)`), a jego pozycja podąża za powolnym dryfem sieci (`net.vx`).
   * `escapeProgress` startuje od `0.0`; `trapTimer` odlicza w dół od `NET_MAX_TRAP_TIME = 3.5 s`.
   * **Reakcja na dotyk (`pointerdown` w dowolnym miejscu ekranu):** Każde tapnięcie dodaje `+0.25` do `escapeProgress` (`4` tapnięcia uwalniają postać; celowanie procy jest na ten czas zablokowane).
3. **Wyjście przez uwolnienie (`escapeProgress >= 1.0`):**
   * Sieć przechodzi w stan rozerwany (nieaktywna przez `2.5 s`).
   * Oktuś przechodzi w `SWIMMING` z impulsem ucieczki w górę `v = (0, -280 px/s)` oraz `netImmunityTimer = 0.60 s`.
4. **Wyjście przez limit czasu (`trapTimer <= 0`):**
   * Gracz otrzymuje `-1 HP`, aktywuje się `HURT_KNOCKBACK` wypychający Oktusia poza obrys sieci (`v = (±240, -120)`), włącza się `invulnerabilityTimer = 1.2 s` oraz `netImmunityTimer = 0.80 s`.

---

## 4. Skryptowane Eventy Poziomu (Timeline Zdarzeń)

### Event 1: Wejście z Prądu Rafy (`altitudePx = 0`)
* **Przebieg:** Oktuś wpływa od dołu z prędkością wejściową `~320 px/s` w górę, która wygasa w ciągu `0.5 s` dzięki oporowi wody. Licznik głębokości startuje od `200 m`.

### Event 2: Wpłynięcie pod Cień Flotylli (`altitudePx = 2,750 px`)
* **Przebieg:** Aktywacja łagodnej fali bocznej (`65 px/s²`), przyciemnienie górnej warstwy tła przez przepływające kadłuby oraz odblokowanie podwójnych torów kotwic.

### Event 3: Checkpoint Wewnętrzny — Zatoczka Między Bojami (`altitudePx = 5,750 px` | `85 m`)
* **Przebieg:** Zapisanie punktu kontrolnego przed Sekcją 3. W trybie standardowym porażka w Sekcjach 3–4 wznawia podejście w tym miejscu z `3 HP` i `100%` atramentu.

### Event 4: Zapowiedź Powierzchni i Cienie Mew (`altitudePx = 8,200 px` | `36 m`)
* **Przebieg:** W górnej krawędzi kadru pojawia się falująca linia powierzchni (`10,000 px`), a w Warstwie 5 włączają się ciepłe złote promienie słońca. Przelatują pierwsze nieatakujące cienie mew jako zapowiedź Sekcji 4 (`8,500 px`).

### Event 5: Finał Gry — Przebicie Tafli i Epilog (`altitudePx >= 10,000 px` | `0 m`)
* **Aktywacja:** Przekroczenie linii `10,000 px` w dowolnym punkcie szerokości kanału.
* **Przebieg:**
  1. `0.00 s`: Wyłączenie wszystkich aktywnych zagrożeń (mewy zawracają, sieci i kotwice zatrzymują się), wygaszenie HUD (`0.4 s`), ustawienie `worldTimeScale = 0.20` (**Bullet-Time**).
  2. `0.00 – 1.20 s`: Skryptowany lot paraboliczny ponad falującą taflą na tle zachodzącego słońca (`wysokość wyskoku ~180 px` ponad `0 m`).
  3. `1.20 – 2.20 s`: Powrót `worldTimeScale` do `1.0`, płynne oddalenie kamery (`zoom: 1.0 → 0.85`) i naprowadzenie na brzeg bezludnej wysepki.
  4. `2.20 – 3.50 s`: Lądowanie Oktusia na mokrym piasku (`FINALE`), wyciszenie muzyki akcji i przejście w szum fal + widok ekranu końcowego z [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md) (`„Wolność! 0 m”`).

---

## 5. Tabela Parametrów Strojenia Etapu 4 (Level 4 Tuning)

| Parametr | Wartość | Jednostka | Zastosowanie |
| :--- | :---: | :---: | :--- |
| `LEVEL4_HEIGHT_PX` | `10000` | `px` | Całkowita wysokość logiczna etapu (`200 m → 0 m`) |
| `DEPTH_SCALE` | `50` | `px/m` | Przelicznik wysokości na licznik głębokości |
| `BUOYANCY_MIN / MAX` | `80` / `360` | `px/s²` | Wyporność na wejściu (`200 m`) i pod taflą (`0 m`) |
| `WAVE_ACCEL_MED / HIGH` | `65` / `135` | `px/s²` | Maksymalne przyspieszenie fal bocznych (Sekcja 2 / Sekcje 3–4) |
| `WAVE_HALF_PERIOD` | `3.8` | `s` | Czas jednego kierunku fali (`3.0 s` pchnięcia + `0.8 s` ciszy) |
| `BOUNCE_SPEED` | `760` | `px/s` | Prędkość odbicia od odbijacza portowego `BOUNCE_PAD` |
| `ANCHOR_TELEGRAPH / FALL / REST` | `0.85 / 0.55 / 1.60` | `s` | Czasy cyklu spadającej kotwicy |
| `ANCHOR_FALL_SPEED` | `680` | `px/s` | Prędkość opadania kotwicy w fazie `HAZARD` |
| `NET_DRIFT_SPEED` | `28 – 42` | `px/s` | Prędkość poziomego dryfu sieci rybackiej |
| `NET_TAP_PROGRESS` | `0.25` | `ułamek` | Postęp uwolnienia z sieci na `1` tapnięcie (`4` tapnięcia) |
| `NET_MAX_TRAP_TIME` | `3.5` | `s` | Limit czasu w sieci przed utratą `-1 HP` |
| `SEAGULL_TELEGRAPH / DIVE / ASCEND` | `0.85 / 0.45 / 0.60` | `s` | Czasy ataku nurkującej mewy w Sekcji 4 |
| `SEAGULL_DIVE_DEPTH` | `380 – 460` | `px` | Maksymalna głębokość nurkowania mewy pod taflę |
| `CHECKPOINT_ALTITUDE` | `5750` | `px` | Wewnętrzny punkt kontrolny na wejściu do Sekcji 3 (`85 m`) |
| `FINALE_BULLET_TIME_SCALE` | `0.20` | `mnożnik` | Spowolnienie czasu przy przebiciu tafli `0 m` |
