# Etap 1: Podwodne Laboratorium — Opis Eventów i Mechanik Szczegółowych

> **Dokument mechanik i zdarzeń poziomu (Level Mechanics & Scripted Events)**  
> **Dokument nadrzędny:** [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [struktura-trasy-pacing-ekonomia.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/struktura-trasy-pacing-ekonomia.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-przeciwnikow.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-animacji.md)

---

## 1. Zakres Mechaniczny Etapu 1

Zgodnie z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md), rdzeń fizyki (`ATTACHED`, `SWIMMING`, `HURT_KNOCKBACK`, proca i atrament) pozostaje niezmienny. Etap 1 wprowadza i konfiguruje następujące systemy specyficzne dla Podwodnego Laboratorium:
1. Pełne wykorzystanie klas powierzchni (`SAFE_STICKY`, `NON_STICKY`, `BOUNCE_PAD`, `HAZARD`).
2. Kierunkowe strefy sił dla **Dysz z bąbelkami** (`Directional Force Zones`).
3. Maszyny stanów czasowych dla **Siatek na wysięgnikach** oraz **Przewodów pod napięciem**.
4. Skryptowane zdarzenia narracyjno-rozgrywkowe (**Prolog w Zbiorniku**, **Pościg Grodzi w Sekcji 5**, **Wyrzut przez Zawór Odpływowy**).

---

## 2. Specyfikacja Stref Sił i Obiektów Interaktywnych

### 2.1. Strefy Sił: Dysze Wentylacyjne z Bąbelkami (`Bubble Jet Force Zone`)
* **Typ z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md):** Kierunkowe pole sił (`Directional Force`).
* **Obszar działania:** Prostokąt `width = 56..70 px`, `length = 260..380 px` zorientowany wzdłuż wektora dyszy `dir` (`(0, -1)` dla dyszy pionowej lub obrócony o `±30°..45°` dla dyszy skośnych).
* **Działanie fizyczne w stanie `SWIMMING`:**
  * Przykłada przyspieszenie `F_jet = dir * JET_ACCEL`, gdzie `JET_ACCEL = 1150 px/s²` (po odjęciu `GRAVITY_WATER = 420 px/s²` daje to netto `~730 px/s²` przyspieszenia w górę).
  * Dodatkowe tłumienie boczne wewnątrz strumienia (`lateralCentering = 1.8 /s` przyciągające łagodnie do osi strumienia, aby gracz nie wyślizgnął się przypadkowo na samym starcie, ale mógł bez problemu wyskoczyć strzałem z procy).
  * **Priorytet strzału gracza:** Jeśli gracz wykona strzał procy w locie będąc w strumieniu, jego `launchVelocity` nadpisuje prędkość zgodnie z zasadą z `physics-main-mechanics.md`, pozwalając natychmiast opuścić strumień w bok.

### 2.2. Elastyczne Membrany Ciśnieniowe (`BOUNCE_PAD`)
* **Klasa powierzchni:** `BOUNCE_PAD`.
* **Działanie przy kolizji:**
  * Nie przechodzi w `ATTACHED` i nie zużywa atramentu gracza.
  * Nadaje natychmiastową prędkość odbicia wzdłuż normalnej membrany: `v_out = normal * BOUNCE_SPEED` (`BOUNCE_SPEED = 780 px/s`, z lekkim zachowaniem `30%` składowej stycznej z `v_in`).
  * W Etapie 1 membrany **nie odnawiają atramentu** (odnowienie następuje tylko na `SAFE_STICKY` i przez krewetki), co zachowuje znaczenie planowania lądowań.
  * `bounceCooldown = 0.12 s` zapobiega podwójnemu odbiciu w tej samej kolizji.

### 2.3. Pancerne Szkło Akwariów (`NON_STICKY`)
* **Klasa powierzchni:** `NON_STICKY`.
* **Działanie:** Sprężyste odbicie `restitution = 0.55` od wektora normalnego ściany, bez odnowienia atramentu i bez obrażeń.

---

## 3. Skryptowane Eventy Poziomu (Timeline Zdarzeń)

### Event 1: Prolog — Przebudzenie i Wyjście ze Zbiornika (`altitudePx = 0`)
* **Warunek startowy:** Kliknięcie przycisku **„Uciekaj”** na ekranie startowym.
* **Przebieg:**
  1. `0.00 s`: `cameraShake(4 px, 0.25 s)` (mikro-wstrząs), przełączenie oświetlenia awaryjnego.
  2. `0.20 s`: Otwarcie pokrywy zbiornika (`lidAngle = 35°`), usunięcie górnego kolidera z pokrywy, emisja chmury bąbelków.
  3. `0.35 s`: Aktywacja sterowania gracza wewnątrz zbiornika. Jeśli to pierwsze podejście w sesji, wyświetla się podpowiedź **„Przeciągnij i puść”**, która znika natychmiast po pierwszym strzale (`SWIMMING`).

### Event 2: Triggery Reakcji Naukowców (Tło Narracyjne)
* **`altitudePx >= 600 px`:** Naukowiec w Sekcji 1 zauważa Oktusia (animacja podejścia do szyby).
* **`altitudePx >= 2,400 px`:** Zmiana stanu oświetlenia stacji na *Stan Ostrzegawczy* (bursztynowe pulsowanie lamp), aktywacja pierwszych siatek w Sekcji 2.
* **`altitudePx >= 9,800 px`:** Przejście na *Stan Alarmowy* (czerwone koguty).
* **`altitudePx >= 12,150 px`:** Główny badacz za ostatnią szybą wciska przycisk blokady — `1.0 s` napięcia (syrena + zmiana świateł na ciągły szkarłat), po czym otwiera się wejście do Głównego Szybu Wentylacyjnego.

### Event 3: Sekwencja Pościgowa — Zamykanie Grodzi (`altitudePx = 12,450 → 15,000 px`)
* **Aktywacja:** Gdy gracz przekroczy `12,450 px` (minie bezpieczną kieszeń Sekcji 4 i wejdzie w głąb szybu).
* **Zasady systemowe:**
  1. **Spawning Pościgu:** Linia zamykających się grodzi (`bulkheadAltitude`) startuje na `12,000 px` (czyli `450 px` poniżej gracza — poza dolną krawędzią, z bezpiecznym zapasem).
  2. **Blokada Dolnej Krawędzi Kamery:** Kamera nie cofa się już poniżej `bulkheadAltitude - 120 px` (w układzie `Y`-w-dół: `bulkheadY + 120 px`). Gdy dystans `(player.altitudePx - bulkheadAltitude)` spadnie poniżej `180 px`, na dole ekranu pojawia się ostrzegawczy wskaźnik bliskości grodzi.
  3. **Prędkość i Rubber-Banding:**
     * `BULKHEAD_BASE_SPEED = 135 px/s`
     * Jeśli dystans `> 700 px`: prędkość rośnie płynnie do `BULKHEAD_MAX_SPEED = 165 px/s` (aby pościg nie zniknął zupełnie z rytmu).
     * Jeśli gracz otrzymał obrażenie (`HURT_KNOCKBACK`) w trakcie pościgu: prędkość pościgu spada na `2.0 s` do `BULKHEAD_MERCY_SPEED = 105 px/s`.
  4. **Kolizja z linią grodzi:** Jeśli `player.altitudePx <= bulkheadAltitude + 16 px` → natychmiastowy stan porażki etapu (*„Złapana w śluzie!”*).

### Event 4: Finał Etapu — Awaryjny Zawór Odpływowy (`altitudePx >= 15,000 px`)
* **Aktywacja:** Przekroczenie `15,000 px`.
* **Przebieg:**
  1. Natychmiastowe zatrzymanie pościgu grodzi (`bulkheadActive = false`) i wyciszenie czerwonych alarmów.
  2. Chwilowe przejęcie kontroli na `~1.8 s` (stan skryptowany `EXIT_TRANSITION`): wyrzut Oktusia na `~280 px` ponad zawór, delikatne oddalenie kamery (`1.0 → 0.90`), zatrzaśnięcie zaworu za plecami i płynne przejście palety w ciemność **Etapu 2: Rów Oceaniczny (`2000 m`)**.
  3. Zapisanie ukończenia Etapu 1 / odblokowanie Etapu 2 w wyborze etapów i oddanie kontroli graczowi na starcie kolejnej strefy.

---

## 4. Tabela Parametrów Strojenia Etapu 1 (Level 1 Tuning)

| Parametr | Wartość | Jednostka | Zastosowanie |
| :--- | :---: | :---: | :--- |
| `LEVEL1_HEIGHT_PX` | `15000` | `px` | Całkowita wysokość logiczna etapu (`3000 m → 2000 m`) |
| `DEPTH_SCALE` | `15` | `px/m` | Przelicznik wysokości na licznik głębokości |
| `JET_ACCEL` | `1150` | `px/s²` | Siła wyrzutu dyszy z bąbelkami |
| `BOUNCE_SPEED` | `780` | `px/s` | Prędkość odbicia od membrany `BOUNCE_PAD` |
| `NET_CYCLE_IDLE / TELEGRAPH / ACTIVE` | `2.0 / 0.70 / 0.80` | `s` | Standardowy rytm siatki na wysięgniku |
| `CABLE_CYCLE_SAFE / TELEGRAPH / ACTIVE` | `1.60 / 0.85 / 0.95` | `s` | Standardowy cykl przewodu pod napięciem |
| `CABLE_HAZARD_RADIUS` | `26` | `px` | Sprawiedliwy promień rażenia wokół linii kabla |
| `BULKHEAD_BASE_SPEED` | `135` | `px/s` | Bazowa prędkość pościgu grodzi w Sekcji 5 |
| `BULKHEAD_MAX_SPEED` | `165` | `px/s` | Maksymalna prędkość pościgu (rubber-band) |
| `BULKHEAD_MERCY_SPEED` | `105` | `px/s` | Spowolnienie po otrzymaniu obrażeń przez gracza |
| `CHECKPOINT_ALTITUDE` | `12000` | `px` | Wewnętrzny punkt kontrolny przed Sekcją 5 (`2200 m`) |
