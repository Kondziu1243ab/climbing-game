# Etap 2: Rów Oceaniczny — Opis Eventów i Mechanik Szczegółowych

> **Aktualne głębokości (2026-12-22):** Otchłań `2000 → 1500 m`, Wrak `1500 → 1350 m`, potem lot na sondzie `1350 → 150 m`. Gra ma trzy etapy i kończy się na rafie. Liczby niżej pochodzą z pierwszej wersji.

> **Dokument mechanik i zdarzeń poziomu (Level Mechanics & Scripted Events)**  
> **Dokument nadrzędny:** [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [struktura-trasy-pacing-ekonomia.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/struktura-trasy-pacing-ekonomia.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-przeciwnikow.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-animacji.md)

---

## 1. Zakres Mechaniczny Etapu 2

Zgodnie z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md), rdzeń fizyki (`ATTACHED`, `SWIMMING`, `HURT_KNOCKBACK`, proca i atrament) pozostaje niezmienny. Etap 2 konfiguruje i rozszerza następujące systemy specyficzne dla Rowu Oceanicznego:

1. **System Ograniczonej Widoczności (Lightmap) i Rozbłysku Atramentu (`Ink Flash & Stun`):** Dodatkowy efekt środowiskowy przy strzale z procy (zgodnie z sekcją 6.1 dokumentu nadrzędnego).
2. **Strefy Sił Kominów Hydrotermalnych (`Hydrothermal Vent Force Zone`):** Kierunkowe pola sił w wariancie ciągłym i pulsacyjnym.
3. **Klasy Powierzchni Głębinowych (`SAFE_STICKY`, `NON_STICKY`, `BOUNCE_PAD`, `HAZARD`):** Bazalt, śliskie blachy wraków/obsydian oraz gąbki/boje odbijające.
4. **Skryptowane Zdarzenia Poziomu:** Adaptacja do ciemności po wyjściu z „ABYSS”, progresja światła/wraków, pościg **Gigantycznej Mureny** w Sekcji 5 oraz wyjście ku Rafie Koralowej.

---

## 2. Specyfikacja Stref Sił, Światła i Obiektów Interaktywnych

### 2.1. Rozbłysk i Ogłuszenie Atramentem (`Ink Flash & Stun`)
Zgodnie z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md), każdy wystrzał z procy zużywa atrament i nadaje prędkość `launchVelocity`. W Etapie 2 chmura atramentu w miejscu wystrzału dodatkowo:
* **Rozświetla mrok (`Ink Flash`):** Tworzy tymczasowe źródło światła w warstwie ciemności o promieniu `INK_FLASH_RADIUS = 140 px` (rozszerza się w `0.15 s` i wygasa przez `INK_FLASH_DURATION = 2.0 s`).
* **Ogłusza drapieżniki (`Ink Stun`):**
  * **Żabnica Głębinowa** w promieniu `INK_STUN_RADIUS = 110 px` natychmiast przerywa fazę `IDLE` lub `TELEGRAPH` i przechodzi w stan `STUNNED` na `1.5 s`.
  * **Świecąca Meduza** w promieniu `110 px` zwalnia swój ruch i cykl skurczów o `50%` na `1.5 s` (nie traci swojej aureoli światła).
* **Własna aura Oktusia:** Promień światła wokół bohatera wynosi bazowo `~170 px` (przy wysokim zapasie atramentu) i kurczy się proporcjonalnie przy niskim poziomie (`< 35%`, do `~95 px` przy `0%`).

### 2.2. Strefy Sił: Kominy Hydrotermalne (`Hydrothermal Vent Force Zone`)
* **Typ z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md):** Kierunkowe pole sił (`Directional Force`).
* **Obszar działania:** Prostokąt `width = 60..72 px`, `length = 300..360 px` skierowany pionowo w górę (`dir = (0, -1)`).
* **Działanie fizyczne w stanie `SWIMMING`:**
  * Przykłada przyspieszenie `F_vent = dir * VENT_ACCEL`, gdzie `VENT_ACCEL = 1100 px/s²` (po odjęciu `GRAVITY_WATER = 420 px/s²` daje netto `~680 px/s²` w górę).
  * Łagodne tłumienie boczne (`lateralCentering = 1.5 /s`) stabilizuje lot w kolumnie gazu, a wykonanie strzału z procy (`launchVelocity`) natychmiast nadpisuje prędkość, pozwalając wyskoczyć w bok przed spadającymi kamieniami.
* **Wariant Pulsacyjny (Sekcja 4):** `1.50 s` wyłączony (`OFF`) → `0.70 s` ostrzeżenia (`TELEGRAPH`: żar w kraterze + duże bąbelki) → `1.80 s` aktywny (`ACTIVE`).

### 2.3. Gąbki i Boje Wrakowe (`BOUNCE_PAD`) oraz Blachy/Obsydian (`NON_STICKY`)
* **Odbijacze (`BOUNCE_PAD`):** Nie przechodzą w `ATTACHED` i nie zużywają ani nie odnawiają atramentu. Prędkość odbicia wzdłuż normalnej: `BOUNCE_SPEED = 780 px/s` (z zachowaniem `30%` składowej stycznej z `v_in`), `bounceCooldown = 0.12 s`.
* **Śliskie blachy wraków i obsydian (`NON_STICKY`):** Standardowe sprężyste odbicie (`restitution = 0.55`), bez utraty HP i bez odnowienia atramentu.
* **Parzące spowolnienie meduzy (`speedMultiplier`):** Kontakt z hitboxem meduzy zadaje `-1 HP`, wyzwala `HURT_KNOCKBACK` i nakłada tymczasowy modyfikator `speedMultiplier = 0.65` na `1.0 s` (zgodnie z sekcją 4 [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)).

---

## 3. Skryptowane Eventy Poziomu (Timeline Zdarzeń)

### Event 1: Wejście i Adaptacja do Ciemności (`altitudePx = 0`)
* **Warunek startowy:** Przejście z finału Etapu 1 (lub bezpośredni wybór Etapu 2 w menu).
* **Przebieg:**
  1. Oktuś ląduje na pierwszej bazaltowej półce `SAFE_STICKY` nad zamkniętym zaworem stacji „ABYSS” (`x = 225, altitudePx = 40 px`).
  2. Przez `0.40 s` światło awaryjne zaworu za plecami wygasa, a bioluminescencja Oktusia płynnie rozjarza się do pełnego promienia (`~170 px`).
  3. Oddanie pełnej kontroli graczowi z `100%` atramentu i `3 HP`.

### Event 2: Progresja Środowiska i Checkpoint (`altitudePx = 2,250 → 12,300 px`)
* **`altitudePx >= 2,250 px` (`1850 m`):** Wejście w Cmentarzysko Wraków — pojawiają się stare reflektory batyskafów i cykliczne osuwiska (`TELEGRAPH 0.80 s` widoczne ponad warstwą ciemności).
* **`altitudePx >= 6,000 px` (`1600 m`):** Strefa Świateł Złudnych — maksymalne przyciemnienie Lightmapy i aktywacja żabnic głębinowych.
* **`altitudePx >= 9,750 px` (`1350 m`):** Aktywacja kominów hydrotermalnych w Sekcji 4.
* **`altitudePx >= 12,000 px` (`1200 m`):** Wejście do **Groty Przedkanionowej** — zapis wewnętrznego punktu kontrolnego (`CHECKPOINT_ALTITUDE`).

### Event 3: Sekwencja Pościgowa — Gigantyczna Murena (`altitudePx = 12,450 → 15,000 px`)
* **Aktywacja:** Przekroczenie `12,450 px` w Kanionie Mureny.
* **Zasady systemowe:**
  1. **Spawning Pościgu:** Murena wynurza się z dolnej rozpadliny na `morayAltitude = 12,000 px` (`450 px` poniżej gracza).
  2. **Blokada Dolnej Krawędzi Kamery:** Kamera nie cofa się poniżej `morayAltitude - 120 px`. Gdy dystans `(player.altitudePx - morayAltitude) < 180 px`, na dole ekranu pulsuje ostrzeżenie bliskości paszczy.
  3. **Prędkość i *Rubber-Banding*:**
     * `MORAY_BASE_SPEED = 145 px/s`
     * Jeśli dystans `> 680 px`: prędkość rośnie płynnie do `MORAY_MAX_SPEED = 175 px/s`.
     * Jeśli gracz straci HP (`HURT_KNOCKBACK`) lub spadnie poniżej `180 px` nad paszczą: prędkość spada na `2.0 s` do `MORAY_MERCY_SPEED = 110 px/s`.
  4. **Wypad Kłapnięcia (`Lunge Bite`):** Co `~4.5 s` (gdy dystans mieści się w `180–260 px`) murena wykonuje `0.80 s` `TELEGRAPH` + `0.30 s` skok głową o `~110 px` w górę, po czym wraca do bazowego tempa.
  5. **Kolizja z paszczą:** Jeśli `player.altitudePx <= morayAltitude + 16 px` → natychmiastowa porażka etapu (*„Złapana przez murenę!”*).

### Event 4: Finał Etapu — Krawędź Kanionu i Wyjście do Etapu 3 (`altitudePx >= 15,000 px`)
* **Aktywacja:** Przekroczenie `15,000 px` (`1000 m`).
* **Przebieg (`EXIT_TRANSITION`, `~3.0 s`):**
  1. `0.00 – 0.50 s`: Natychmiastowe zatrzymanie pościgu (`morayActive = false`), wybicie Oktusia ponad próg kanionu z ostatniego komina/gąbki oraz płynne wygaszenie warstwy ciemności (`Lightmap opacity: 0.80 → 0.0`).
  2. `0.50 – 1.80 s`: Oddalenie kamery (`zoom: 1.0 → 0.92`). Murena dociera do progu światła, mruży ślepia i z sykiem cofa się w mrok rowu.
  3. `1.80 – 3.00 s`: Powrót kamery na Oktusia, rozjaśnienie palety w błękit **Etapu 3: Rafa Koralowa (`1000 m`)**, zapisanie ukończenia Etapu 2 i oddanie kontroli graczowi.

---

## 4. Tabela Parametrów Strojenia Etapu 2 (Level 2 Tuning)

| Parametr | Wartość | Jednostka | Zastosowanie |
| :--- | :---: | :---: | :--- |
| `LEVEL2_HEIGHT_PX` | `15000` | `px` | Całkowita wysokość logiczna etapu (`2000 m → 1000 m`) |
| `DEPTH_SCALE` | `15` | `px/m` | Przelicznik wysokości na licznik głębokości |
| `INK_FLASH_RADIUS` | `140` | `px` | Promień rozbłysku atramentu w warstwie ciemności |
| `INK_FLASH_DURATION` | `2.0` | `s` | Czas utrzymywania się światła z chmury atramentu |
| `INK_STUN_RADIUS` | `110` | `px` | Zasięg ogłuszenia żabnicy / spowolnienia meduzy |
| `INK_STUN_DURATION` | `1.5` | `s` | Czas ogłuszenia żabnicy po rozbłysku atramentu |
| `VENT_ACCEL` | `1100` | `px/s²` | Siła wyrzutu komina hydrotermalnego |
| `BOUNCE_SPEED` | `780` | `px/s` | Prędkość odbicia od gąbki/boi `BOUNCE_PAD` |
| `JELLYFISH_SLOW_MULT` | `0.65` | `mnożnik` | Tymczasowe spowolnienie ruchu po oparzeniu (`1.0 s`) |
| `ROCK_TELEGRAPH / SPEED` | `0.80 / 480–580` | `s / px/s` | Ostrzeżenie i prędkość spadających kamieni/złomu |
| `ANGLER_TELEGRAPH / DASH` | `0.70 / 0.35` | `s` | Czasy ataku żabnicy głębinowej |
| `MORAY_BASE / MAX / MERCY` | `145 / 175 / 110` | `px/s` | Prędkości pościgu gigantycznej mureny |
| `CHECKPOINT_ALTITUDE` | `12000` | `px` | Wewnętrzny punkt kontrolny w Grocie Przedkanionowej (`1200 m`) |
