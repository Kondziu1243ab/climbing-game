# Plan Implementacji: Etap 1 — Podwodne Laboratorium (`3000 m → 2000 m`)

> **Cel dokumentu:** Kompleksowy plan techniczny wdrożenia grywalnego **Etapu 1: Podwodne Laboratorium** w grze **Ucieczka z Głębin** (TypeScript + Vite + PixiJS v8 + GSAP).  
> **Zakres wertykalny:** `altitudePx = 0 → 15,000 px` (`y = 0 → -15,000`), głębokość `3000 m → 2000 m` (`DEPTH_SCALE = 15 px/m`), szerokość kanału `WORLD_WIDTH = 450 px`.  
> **Motyw przewodni:** *Ucieczka z klatki (Człowiek vs Instynkt)* — płynne przejście z ekranu startowego, nauka rdzenia mechanik, dynamiczne przeszkody z obowiązkowym telegraphingiem `>= 0.70 s`, finałowy pościg grodzi w Sekcji 5 i wyrzut przez Awaryjny Zawór Odpływowy do Etapu 2.

---

## 1. Integracja z Istniejącą Architekturą Kodu

Na podstawie aktualnego stanu repozytorium (`src/`):
- **Silnik i pętla (`src/engine/Engine.ts`, `src/engine/Scene.ts`):** `Engine` zarządza aplikacją PixiJS v8 (`app`), fizyką (`physics: PhysicsWorld`), dźwiękiem (`audio: AudioManager`), kamerą (`camera: Camera`), wejściem (`input: InputManager`), poziomami (`levels: LevelManager`) i poziomem trudności (`difficulty.ts`). Stały krok symulacji to `PHYSICS_CONSTANTS.FIXED_DT = 1 / 60 s`.
- **Bohater (`src/hero/Hero.ts`, `HeroView.ts`, `HeroVfx.ts`, `HeroHitboxDebug.ts`):**
  - Klasa `Hero` realizuje już pełną maszynę stanów fizycznych (`ATTACHED`, `SWIMMING`, `HURT_KNOCKBACK`), sterowanie procą (`beginAim`, `updateAim`, `releaseAim`, `cancelAim`, `getAimState`), przewidywanie trajektorii (`predictTrajectory`), slow-motion w locie (`AIM_TIME_SCALE = 0.28`, limit `1.2 s`), obsługę powierzchni (`handleSurfaceHit`), krewetki (`collectShrimp`), sub-stepping zapobiegający tunelowaniu oraz aktualizację animacji/VFX (`fixedUpdate`, `updateVisuals`).
- **Brakujące punkty styku do uzupełnienia przed/w trakcie implementacji Etapu 1:**
  1. **Przekazanie `Engine` do scen poziomów w `src/levels/LevelManager.ts`:**  
     Obecnie `LevelManager.createLevelScene(id: LevelId)` nie przyjmuje instancji `Engine`. Należy rozszerzyć sygnaturę na `createLevelScene(id: LevelId, engine: Engine, options?: LevelLaunchOptions)` (np. z opcjonalnym `startAltitudePx` do testów lub startem z checkpointu) oraz zaktualizować wywołania w `src/ui/StartScreenScene.ts`, `src/ui/HeroPlaygroundScene.ts` i `src/main.ts`.
  2. **Drobne rozszerzenie `HeroSurfaceHit` w `src/hero/types.ts` i `src/hero/Hero.ts`:**  
     - W `Hero.ts` domyślne `DEFAULT_BOUNCE_PAD_IMPULSE` wynosi `740`, a w Etapie 1 membrany mają `BOUNCE_SPEED = 780 px/s` z zachowaniem `30%` składowej stycznej z `v_in`. W `handleSurfaceHit` dla `'BOUNCE_PAD'` należy przekazywać `bounceImpulse: 780` oraz przeliczać składową styczną do wektora `normal` (obecnie zachowywane jest `0.25 * velocity.x` tylko w osi X, co przy skośnych membranach `45°` wymaga poprawnego rzutowania na wektor styczny `(-ny, nx)`).
     - Warto dodać w `Hero` wsparcie dla jednorazowego **stanu skryptowanego `EXIT_TRANSITION`** (lub wyłączyć sterowanie i używać `animationOverride` + ręcznego lotu kontrolowanego przez scenę w Prologu i Finale).
  3. **Warstwowanie z `HeroPlaygroundScene.ts`:**  
     Wzorce kolizji AABB i renderowania trajektorii istnieją już w `HeroPlaygroundScene.ts` — logikę geometrii kolizji należy wydzielić do współdzielonego modułu, zamiast duplikować ją między scenami.

---

## 2. Docelowa Struktura Plików

> Uwaga z `AGENTS.md`: dodanie nowych folderów/modułów poza `src/levels/level1-laboratorium/` (np. `src/levels/shared/`) warto skonsultować lub opisać w `AGENTS.md` po uzyskaniu zgody użytkownika.

```text
src/
├── audio/
│   ├── types.ts                         # Rozszerzenie SoundId o SFX Etapu 1
│   └── AudioManager.ts                  # Obsługa warstw adaptacyjnych, LPF i duckingu (Web Audio API)
├── levels/
│   ├── LevelManager.ts                  # Przekazywanie Engine i LevelLaunchOptions do scen
│   ├── shared/                          # Wspólne komponenty dla wszystkich etapów (1–4)
│   │   ├── LevelCollision.ts            # Kolizje circle-AABB, circle-OBB (45°), circle-segment (kable)
│   │   ├── LevelHud.ts                  # HUD rozgrywki: głębokość, 3+ HP, pasek atramentu, tutorial hint, pause/game-over
│   │   ├── ProgressStore.ts             # Zapis odblokowanych etapów i rekordów w localStorage
│   │   └── TrajectoryRenderer.ts        # Wspólne rysowanie kropek trajektorii i wektora naciągu
│   └── level1-laboratorium/
│       ├── Level1Laboratorium.ts        # Główna klasa Scene: cykl życia, pętla fizyki, integracja systemów
│       ├── constants.ts                 # Wszystkie stałe strojenia Etapu 1, progi sekcji i palety kolorów
│       ├── types.ts                     # Interfejsy geometrii, przeszkód, stref sił, krewetek i eventów
│       ├── level1Data.ts                # Kompletny layout trasy (0 – 15,000 px), 5 sekcji, 28 krewetek
│       ├── LabBackground.ts             # 6 warstw renderowania + paralaksa + zmiana palety + 4 sceny naukowców
│       ├── LabScriptedEvents.ts         # Prolog (zbiornik), triggery alarmów, pościg grodzi, EXIT_TRANSITION
│       └── entities/
│           ├── BubbleJet.ts             # Dysze ciągłe i pulsacyjne + DirectionalForceZone + VFX bąbelków
│           ├── BounceMembrane.ts        # Elastyczne membrany BOUNCE_PAD (proste i skośne 45°) + GSAP
│           ├── CaptureNet.ts            # Siatka na wysięgniku (maszyna stanów + GSAP overshoot)
│           ├── HighVoltageCable.ts      # Przewód pod napięciem (zwisający/rozpięty/wahadłowy + łuk elektryczny)
│           ├── BulkheadChase.ts         # Fala grodzi odcinających od dołu + 3 boczne zaciski śluzowe
│           └── ShrimpEntity.ts          # Krewetki (+45 ink) + dekoracyjne podajniki FEED
```

---

## 3. Szczegółowy Plan Techniczny wg Domen Projektowych

### 3.1. Układ Współrzędnych, Fizyka i Poziom Trudności

1. **Mapowanie przestrzeni i wysokości (`constants.ts`):**
   - `WORLD_WIDTH = 450` (z `PHYSICS_CONSTANTS.WORLD_WIDTH`).
   - `LEVEL1_HEIGHT_PX = 15000`, `DEPTH_SCALE = 15` (`px/m`).
   - `altitudePx = -hero.body.position.y` (`0` na dole w zbiorniku startowym przy `3000 m`, `-15000` na zaworze wyjściowym przy `2000 m`).
   - Przelicznik głębokości: `depthMeters = 3000 - clamp(altitudePx, 0, 15000) / 15`.
2. **Stany bohatera i sterowanie:**
   - W trakcie normalnej gry aktywna pętla z `Hero.ts`: `ATTACHED`, `SWIMMING`, `HURT_KNOCKBACK`, `AIMING` (spowolnienie `AIM_TIME_SCALE = 0.28` w locie do `1.2 s`, `8–10` kropek z `Hero.predictTrajectory()`).
   - **Touch Anywhere:** `container.eventMode = 'static'`, `hitArea = new Rectangle(0, 0, width, height)`, zdarzenia `pointerdown`, `globalpointermove`, `pointerup`, `pointerupoutside`, `pointercancel`.
   - W `Hero.fixedUpdate(this.engine.physics, dt)` działa sub-stepping (`maxStep = 0.5 * PLAYER_PHYSICS_R`), więc przy dużych prędkościach (`MAX_SPEED = 1250 px/s`) kolizje muszą być sprawdzane spójnie po kroku (lub w callbacku kolizyjnym dla bardzo cienkich ścianek).
3. **Skalowanie pod trudność (`src/engine/difficulty.ts`):**
   - `maxHp = difficultyConfig.maxHp` (`4` łatwy, `3` normalny, `2` trudny).
   - `hazardSpeedMultiplier` (`0.8 / 1.0 / 1.25`) skaluje prędkość pościgu grodzi (`BULKHEAD_BASE_SPEED`, `BULKHEAD_MAX_SPEED`) oraz opcjonalnie skraca/wydłuża fazy cyklów `CaptureNet` i `HighVoltageCable` (z zachowaniem twardego minimum **`TELEGRAPH >= 0.70 s`**, zgodnie z zasadą z `opis-przeciwnikow.md`!).
   - `inkRestoreMultiplier` (`1.25 / 1.0 / 0.8`) skaluje ilość atramentu odnawianą przez krewetkę (`45 * inkRestoreMultiplier`).
4. **Kamera (`src/engine/Camera.ts`):**
   - Bohater utrzymywany na `~68%–72%` wysokości ekranu od góry (`targetScreenYRatio = 0.70`), aby zapewnić maksymalny podgląd trasy powyżej.
   - **Aim Look-Ahead:** Podczas naciągania procy w górę płynne przesunięcie o `40–60 px` w górę (malejące `y`).
   - **Blokada dolnej krawędzi w Sekcji 5:** Po aktywacji pościgu (`altitudePx >= 12450`) kamera nie spada poniżej `bulkheadY + 120` (gdzie `bulkheadY = -bulkheadAltitude`).
   - **Zoom:** Rozszerzyć `Camera` o obsługę `zoom` (domyślnie `1.0`), potrzebną przy responsywności małych ekranów (`scale = min(1, viewportWidth / 450)`) oraz w `EXIT_TRANSITION` (`zoom: 1.0 → 0.90`).

---

### 3.2. Kolizje i Klasy Powierzchni (`LevelCollision.ts`)

Wszystkie powierzchnie i przeszkody korzystają z trzech współśrodkowych okręgów bohatera (**Fair Arcade Hitboxes**):
- `physicsRadius = 16 px` — kolizje ze ścianami, platformami, membranami i ramieniem siatki.
- `hurtboxRadius = 11 px` — detekcja obrażeń (`HAZARD`: głowica siatki, łuk elektryczny kabla, czoło zacisku śluzowego).
- `pickupRadius = 24 px` — zbieranie krewetek.

Wymagane prymitywy kolizyjne:
1. **Okrąg vs AABB (`SAFE_STICKY`, `NON_STICKY`, płaskie `BOUNCE_PAD`):**
   - Wypchnięcie z penetracji wzdłuż wektora normalnego i wywołanie `hero.handleSurfaceHit(...)`.
   - Dla `SAFE_STICKY`: natychmiastowe przyssanie + `100%` atramentu (po `reattachCooldown = 0.14 s`).
   - Dla `NON_STICKY` (pancerne szkło akwariów): odbicie `restitution = 0.55`, bez odnowienia atramentu, ślad przyssawek VFX na szkle.
2. **Okrąg vs OBB / Obrócony Prostokąt (skośne membrany `BOUNCE_PAD` 45° oraz ukośne ściany):**
   - Transformacja punktu `hero.body.position` do lokalnego układu OBB (`rotate(-angle)`), test najbliższego punktu AABB, obrót normalnej z powrotem o `+angle`.
   - Dla `BOUNCE_PAD`: `bounceCooldown = 0.12 s` per obiekt, prędkość wyjściowa:
     `v_out = normal * 780 + tangent * (dot(v_in, tangent) * 0.30)`.
3. **Okrąg vs Odcinek / Kapsuła (`HighVoltageCable` w fazie `ACTIVE`):**
   - Odległość punktu `hero.body.position` od odcinka `(p1, p2)` (lub łamanej dla kabla zwisającego/wahadłowego).
   - Kolizja zachodzi, gdy `dist <= hurtboxRadius + CABLE_HAZARD_RADIUS` (`11 + 26 = 37 px`, podczas gdy wizualna poświata łuku ma promień `34 px` + obrys).
   - Kierunek odrzutu `HURT_KNOCKBACK`: normalna od osi kabla w stronę bohatera (z wymuszeniem, aby odrzut nie spychał w dół w Sekcji 5).

---

### 3.3. Specyfikacja Przeszkód, Stref Sił i Ekosystemu

| System / Byt | Parametry Cyklu i Fizyki | Warianty w Etapie 1 | Zachowanie Kolizyjne i Kontra |
| :--- | :--- | :--- | :--- |
| **`BubbleJet`** (`DirectionalForceZone`) | Szer. `56–70 px`, dł. `260–380 px`; `JET_ACCEL = 1150 px/s²` (netto `~730 px/s²` w górę przy `GRAVITY_WATER = 420`); `lateralCentering = 1.8 /s` | **Ciągła** (Sekcje 1, 3, 5; pionowa lub skośna `30°–45°`) oraz **Pulsacyjna** (Sekcje 3–4: `1.4 s OFF` → `0.70 s TELEGRAPH` → `1.8 s ACTIVE`) | Brak obrażeń (`0 HP`). Wyrzut procy w locie nadpisuje prędkość i pozwala natychmiast wyskoczyć w bok. |
| **`BounceMembrane`** (`BOUNCE_PAD`) | `BOUNCE_SPEED = 780 px/s` + `30%` składowej stycznej; `bounceCooldown = 0.12 s` | Poziome i ukośne (`±45°`) odbijacze pinballowe (Sekcje 3, 4, 5) | Nie przykleja, nie odnawia atramentu, nie zużywa atramentu. |
| **`CaptureNet`** (Siatka na wysięgniku) | `IDLE: 1.8–2.2 s` → `TELEGRAPH: 0.70 s` → `EXTEND: 0.18 s` (`95–120 px`) → `ACTIVE: 0.80 s` → `RETRACT: 0.35 s` | **Standardowa** (Sekcje 2–3, wysięg `95 px`, cykl `~3.8 s`) oraz **Naprzemienna** (Sekcja 4, przesunięcie fazy o `180°`) | Obudowa `SAFE_STICKY`; ramię teleskopu w `ACTIVE` jako `NON_STICKY`; głowica/obręcz w `ACTIVE` jako `HAZARD` (mniejsza o `15–25%` od wizualu, odrzut ukośnie w dół/środek kanału). |
| **`HighVoltageCable`** (Przewód pod napięciem) | `SAFE: 1.60 s` → `TELEGRAPH: 0.85 s` → `ACTIVE: 0.95 s`; `CABLE_HAZARD_RADIUS = 26 px` | **Zwisający** (`80–130 px`), **Rozpięty poziomy/skośny** (`120–180 px`), **Wahadłowy** (`±20°` sinusoidalnie, max `2` szt. w Sekcji 4) | W `SAFE` i `TELEGRAPH` brak kolizji; w `ACTIVE` `HAZARD` (`-1 HP`, `damageKind: 'electric'`). |
| **`BulkheadChase` & `SluiceClamp`** (Sekcja 5) | Pościg: `BASE = 135 px/s`, `MAX = 165 px/s` (dystans `> 700 px`), `MERCY = 105 px/s` (`2.0 s` po trafieniu). Zaciski (`3` szt.): `1.5 s` otwarte → `0.90 s TELEGRAPH` → `0.70 s` przymknięte | Grodzie co `~350 px` wizualnie w szybie + ciągła linia odcięcia z dołu; `3` boczne zaciski śluzowe (min. `130 px` prześwitu w środku!) | Dotyk linii grodzi (`altitudePx <= bulkheadAltitude + 16`) = natychmiastowa porażka. Zacisk: czoło `HAZARD` z odrzutem **wyłącznie w górę/środek** (nigdy w dół!), góra/bok nie blokuje lotu w górę. |
| **`ShrimpEntity`** (Bio-pokarm) | `PLAYER_PICKUP_R = 24 px`; `+45` atramentu (skalowane trudnością) + wyzerowanie opadania (`min vy = -75`) | **28 sztuk** w całym etapie (`4 + 6 + 7 + 5 + 6`) + nieaktywne rurki `FEED` w tle | Zbierane jednorazowo w podejściu (respawn przy restarcie od checkpointu lub etapu). |

---

### 3.4. Struktura Trasy, Pacing, Ekonomia i Zasada Uczciwości (`level1Data.ts`)

Każdy segment należy zakodować w `level1Data.ts` zgodnie z podziałem `0 → 15,000 px`, zachowując twardą regułę level designu: **brak ślepych zaułków** (z każdego miejsca bezpieczna ściana `SAFE_STICKY` w zasięgu `<= 280 px` jednego pełnego skoku, przejście możliwe nawet przy `0` zebranych krewetek):

1. **Sekcja 1: Zbiornik Izolacyjny i Kwarantanna (`0 – 2,250 px` | `3000 m – 2850 m`, szer. `320 px` `x = 65..385`, `4` krewetki):**
   - `0 – 350 px`: Zbiornik startowy pośrodku (`x = 165..285`), pokrywa otwierana w Prologu (prześwit `110 px`), brak zagrożeń, ściany `SAFE_STICKY` po lewej i prawej.
   - `350 – 1,200 px`: Ściany `SAFE_STICKY` z naprzemiennymi półkami filtracyjnymi (występ `55 px`) uczącymi kątów `45°–70°`, `3` krewetki w linii łuku na środku (zachęta do *Mid-Air Dash*).
   - `1,200 – 1,750 px`: Pierwsza bezpieczna pionowa dysza (`x = 205..245`, wyniesienie `~350 px`), `1` krewetka w strefie wyjścia, zero kabli.
   - `1,750 – 2,250 px`: Mała środkowa wyspa (`x = 225`) z jednym zwisającym przewodem pod napięciem i `130 px` wolnego prześwitu z obu stron.
2. **Sekcja 2: Kolumna Akwariów i Lab Badawcze (`2,250 – 6,000 px` | `2850 m – 2600 m`, szer. `340 px` `x = 55..395`, `6` krewetek):**
   - `2,250 – 3,200 px`: Pas `300 px` pancernego szkła `NON_STICKY` na lewej ścianie vs `SAFE_STICKY` po prawej i na małej wyspie pośrodku + `2` krewetki przy szkle.
   - `3,200 – 4,600 px`: Pierwsza siatka na wysięgniku na `3,350 px` (prawa ściana), na `4,000–4,600 px` dwie siatki naprzemienne przesunięte o `180°` + `1` krewetka.
   - `4,600 – 6,000 px`: **Rozwidlenie** przez pionową wyspę środkową:
     - *Tor Lewy (Bezpieczny):* szerszy, przewaga `SAFE_STICKY`, `1` siatka, `1` krewetka.
     - *Tor Prawy (Szybki):* ściany `NON_STICKY` + przewód, `2` krewetki w linii lotu umożliwiające przelot bez przyssania.
3. **Sekcja 3: Strefa Filtracji i Wieża Ciśnień (`6,000 – 9,750 px` | `2600 m – 2350 m`, szer. `300–360 px`, `7` krewetek):**
   - `6,000 – 7,100 px`: Wprowadzenie `BOUNCE_PAD` — dwie ukośne membrany `45°` przerzucające gracza zygzakiem nad parą poziomych kabli + `2` krewetki.
   - `7,100 – 8,500 px`: Pionowe i skośne dysze bąbelkowe; nad jedną dyszą zwisający/rozpięty przewód wymagający korekty w bok przez *Bullet-Time Aim* + `3` krewetki w strumieniach.
   - `8,500 – 9,750 px`: Komora wyrównawcza (`360 px` szerokości) z dwiema naprzemiennymi dyszami pulsacyjnymi i `2` wysięgnikami siatek + `2` krewetki.
4. **Sekcja 4: Węzeł Alarmowy i Korytarz Blokady (`9,750 – 12,300 px` | `2350 m – 2180 m`, szer. `280–320 px`, `5` krewetek):**
   - `9,750 – 11,100 px`: Strefa mieszana (`NON_STICKY` + max `2` kable wahadłowe `±20°` + naprzemienne siatki) z `2` krewetkami w osi środkowej.
   - `11,100 – 12,000 px`: Kaskada odbić (`2` membrany `BOUNCE_PAD` + dysza ciągła wzdłuż czerwonych lamp alarmowych) + `1` krewetka.
   - `12,000 – 12,300 px`: **Bezpieczna Kieszeń / Checkpoint Wewnętrzny (`CHECKPOINT_ALTITUDE = 12000 px`, `2200 m`)** — całkowicie bezpieczna komora z `SAFE_STICKY` po obu stronach, `2` krewetkami i `0` zagrożeń (`1.5–2 s` oddechu przed finałem).
5. **Sekcja 5: Finał Aktu I — Główny Szyb Wentylacyjny (`12,300 – 15,000 px` | `2180 m – 2000 m`, szer. `270–310 px`, `6` krewetek):**
   - Ściany boczne niemal w 100% `SAFE_STICKY` (brak frustrującego ślizgania się podczas ucieczki).
   - Co `450–550 px` dysze ciągłe lub skośne membrany `BOUNCE_PAD` + `6` krewetek na linii sprintu.
   - Po drodze: pojedyncze kable o długim bezpiecznym oknie i `3` boczne zaciski śluzowe (`SluiceClamp`) z minimum `130 px` prześwitu.
   - `12,450 px`: start pościgu grodzi (`bulkheadAltitude = 12,000 px`).
   - `14,850 – 15,000 px`: długi pionowy ciąg bąbelków prowadzący wprost w **Awaryjny Zawór Odpływowy**.

---

### 3.5. Środowisko, 6 Warstw PixiJS v8 i Narracja Środowiskowa (`LabBackground.ts`)

Wszystkie rysowania muszą przestrzegać konwencji **PixiJS v8** (ze skilla `pixijs`):
- **Kształt przed stylem:** `graphics.rect(...).fill(...).stroke(...)` (bez v7 `beginFill` / `lineStyle`).
- **`FillGradient`:** wszystkie color stopy zdefiniowane przed pierwszym rysowaniem; używać `textureSpace: 'global'` dla gradientów tła i zawsze wywoływać `.destroy()` przy przebudowie/teardownie.
- **Optymalizacja `15,000 px` kanału:** Podzielić statyczne elementy ścian, rur i okien obserwacyjnych na pionowe **chunki** (np. po `750–1000 px` wysokości) z `chunk.cullable = true` oraz `cacheAsTexture(true)` dla warstw statycznych, aby uniknąć re-teselacji i niepotrzebnych draw calli poza kamerą! Dynamiczne obiekty (diody, koguty, kable, bąbelki) animować przez transformacje (`x`, `y`, `rotation`, `scale`, `alpha`), bez wywoływania `clear()` co klatkę tam, gdzie geometria się nie zmienia.

**Podział na 6 warstw (`LabBackground.ts`):**
1. **Warstwa 0 — Dalekie Tło Kompleksu (`parallax: 0.15x`):** Gradient wody głębinowej za oknami i zarys kratownicy wieży „ABYSS”.
2. **Warstwa 1 — Korytarze Obserwacyjne i Naukowcy (`parallax: 0.40x`):**
   - Pomieszczenia z monitorami EKG, serwerowniami, stojakami probówek, ukośnymi refleksami na szkle (`alpha: 0.08–0.14`).
   - **4 sceny z sylwetkami naukowców** (pół-sylwetki w kitlach `#DCEAF2` przyciemnionych o `35%`, zero hitboxów):
     - `3000–2850 m` (`altitudePx >= 600`): Naukowiec przy konsoli z notatnikiem zauważa Oktusia i podchodzi do szyby.
     - `2850–2600 m`: 2 naukowców w Galerii Obserwacyjnej — jeden stuka w szybę co `1.4 s`, drugi naciska panel (zsynchronizowane z aktywacją siatek).
     - `2600–2350 m`: Technik biegnący wzdłuż ukośnej kładki i szarpiący czerwony zawór kołowy.
     - `2350–2180 m` (`altitudePx >= 12,150`): Główny badacz zamykający dłoń na czerwonym przycisku `LOCKDOWN`.
3. **Warstwa 2 — Bliska Infrastruktura (`parallax: 0.75x`):** Pionowe i skośne rury (`45°/90°`), manometry, wentylatory w tle, podajniki `FEED`, tablice statusowe ewoluujące z wysokością (`ABYSS-08 / 3000m`, `NOMINAL -> ANOMALY`, `BREACH — SECTOR 1`, `PRESSURE SURGE / HIGH VOLTAGE`, `LOCKDOWN INITIATED`, `PURGE // EXT`) oraz bulaje zewnętrzne w Sekcjach 3 i 5 pokazujące smolistą czerń oceanu (foreshadowing Etapu 2).
4. **Warstwa 3 — Warstwa Kolizyjna (`parallax: 1.0x`):** Zbiornik startowy, ściany `SAFE_STICKY` (grafitowa stal `#26394A` / `#2E6B80`, `3 px` turkusowy rant `#52B7D8` z nitami), `NON_STICKY` (półprzezroczyste szkło `#7ADBF0` ~35% z chromowaną ramą i ukośnym połyskiem), `BOUNCE_PAD` (poduszki `#28E0A8` ze strzałkami kierunkowymi), gniazda przeszkód, krewetki (`#FF9E7D` z obwódką `#FFE2B8`).
5. **Warstwa 4 — Aktorzy i VFX (`parallax: 1.0x`):** `Hero.view`, `Hero.vfx`, aktywne ramiona siatek, wyładowania łuków elektrycznych (`blendMode: 'add'`), strumienie gęstych bąbelków dysz, zamykające się grodzie i zaciski.
6. **Warstwa 5 — Oświetlenie, Alarm i Ramy Ekranowe (`1.0x` / Screen Space):**
   - Płynna interpolacja palety między Sekcjami 1–5 (od `#081826 → #0D263B` do `#14101A → #070B14`).
   - Stożki światła z lamp oraz obrotowe koguty alarmowe co `300 px` w Sekcjach 4–5 (`blendMode: 'add'`).
   - Pulsująca czerwona winieta krawędziowa (`alpha: 0.08–0.22`) niezasłaniająca krawędzi ścian.
   - Na ekranach szerszych niż `450 px`: boczne pancerne filary szybu z nitami i rurami (*Letterbox Pillars*, wzorem `StartScreenScene.ts`).

---

### 3.6. Animacje i VFX z Użyciem GSAP (`gsap-core` & `gsap-timeline`)

Wszystkie animacje sekwencyjne i stanowe należy implementować za pomocą **GSAP (`gsap.to`, `gsap.fromTo`, `gsap.timeline`)** z zachowaniem poniższych reguł wynikających ze skilli `gsap-core` i `gsap-timeline`:
- **Zasada Timeline zamiast `delay`:** Wielokrokowe sekwencje (Prolog, cykl wysięgnika siatki, odbicie od membrany, sceny naukowców, `EXIT_TRANSITION`) budować przez `gsap.timeline({ defaults: { ... } })`, etykiety (`addLabel`) oraz parametr pozycji (`"<"`, `"+=..."`, czasy bezwzględne), nigdy przez ręczne `setTimeout` czy łańcuchowanie `delay`.
- **Bezpieczne zarządzanie cyklem życia (`onExit` / `destroy`):** Każdy obiekt animowany (scena, `CaptureNet`, `BounceMembrane`, `HighVoltageCable`, `ShrimpEntity`) przechowuje referencje do własnych `gsap.core.Tween` / `gsap.core.Timeline` (lub `gsap.context()`) i wywołuje `.kill()` w `destroy()` / `onExit()`, aby uniknąć błędów na zniszczonych obiektach PixiJS.
- **Spójność z `worldTimeScale` i pauzą:** Podczas celowania w locie (`AIM_TIME_SCALE = 0.28`) oraz przy zatrzymaniu gry (ekran pauzy / `hitstop`) należy odpowiednio synchronizować `.timeScale(worldTimeScale)` dla aktywnych timelinów przeszkód światowych (albo napędzać zegar stanów przeszkód z kroku `fixedUpdate` z `dt * worldTimeScale`, a GSAP używać do przejść wizualnych o określonej skali czasu).
- **Dostępność (`prefers-reduced-motion`):** Przy użyciu `gsap.matchMedia()` ograniczyć amplitudę drgań kamery/błysków alarmowych, jeśli użytkownik ma włączone `reduceMotion`.

**Konkretne animacje GSAP do wdrożenia:**
1. **Prolog (`0.00 s` – `0.35 s`):**
   - `tl.addLabel('quake', 0)` → `camera.addShake(4)` + przełączenie oświetlenia awaryjnego.
   - `0.20 s`: `tl.to(tankLid, { rotation: -0.61 /* ~35° */, duration: 0.28, ease: 'back.out(1.6)' }, 0.20)` + zdjęcie kolidera pokrywy + wyrzut kolumny `25–30` bąbelków.
   - `0.15 s` krótkie zdziwienie Oktusia (`setEyeExpressionOverride('surprised')`, drgnięcie macek), a od `0.35 s` odblokowanie sterowania procy i fade-in podpowiedzi `"Przeciągnij i puść"`.
2. **Kontekstowe reakcje bohatera (w `HeroView` / `HeroVfx` / `Level1Laboratorium`):**
   - *Odbicie od szkła `NON_STICKY`:* squash `0.08 s` (`HeroView.playBounceSquash(false)`), wyraz oczu `'surprised'` na chwilę + ślad przyssawek na tafli szkła znikający przez `gsap.to(suckerMark, { alpha: 0, duration: 0.6, ease: 'power1.out', onComplete: () => suckerMark.destroy() })`.
   - *Surfowanie w dyszy (`BubbleJet`):* przekazanie wektora `currentFlow` do `hero.updateVisuals(dt, currentFlow)` — `HeroView` przyspiesza falowanie macek; dodatkowo wirujące bąbelki wokół płaszcza.
   - *Porażenie prądem:* `hero.applyDamage(normal, 'electric')` aktywuje w `HeroVfx.emitHurt(..., 'electric')` niebiesko-białe iskierki wokół sylwetki przez pierwsze `0.18 s`.
   - *Wyrzut finałowy:* stretch `1.35x` długości w gęstej chmurze białej piany.
3. **Naukowcy w Warstwie 1 (4 timeliny GSAP):**
   - *Sekcja 1 (`altitudePx >= 600`):* pętla kiwania głową (`yoyo: true, repeat: -1`) zabijana po triggerze → one-shot timeline obrotu głowy, upuszczenia notatnika i podejścia o `2` kroki do szyby (`power2.out`).
   - *Sekcja 2:* timeline zapętlony (`repeat: -1`) stukania w szybę co `1.4 s` + błysk panelu ściennego.
   - *Sekcja 3:* pętla biegu po skośnej kładce i rotacji czerwonego zaworu kołowego (`rotation: "+=0.6"`, `yoyo: true`).
   - *Sekcja 4 (`altitudePx >= 12,150`):* timeline podniesienia osłony → uderzenia pięścią w przycisk (`0.08 s` `power4.in`) → odpalenie wszystkich czerwonych kogutów (`repeat: -1`).
4. **Przeszkody i Ekosystem:**
   - **Siatka (`CaptureNet`):**
     - `IDLE`: pulsacja diody (`alpha: 0.4 -> 1`, `duration: 1.0`, `repeat: -1, yoyo: true`).
     - `TELEGRAPH (0.70 s)`: miganie `8 Hz`, drganie obudowy (`±1.5 px`), rosnąca przerywana ramka zasięgu (`scaleX: 0 -> 1`, `ease: 'power1.out'`).
     - `EXTEND (0.18 s)`: `gsap.timeline()` wysuwający ramię do `105%` długości w `0.12 s` (`power3.out`), po czym stabilizacja do `100%` w `0.06 s` (`power1.inOut`).
     - `RETRACT (0.35 s)`: płynne wsunięcie (`ease: 'power2.inOut'`).
   - **Przewód (`HighVoltageCable`):**
     - `SAFE`: kołysanie `rotation: ±3°` (`sine.inOut, repeat: -1, yoyo: true`).
     - `TELEGRAPH (0.85 s)`: timeline `2–3` przebiegów świetlnego impulsu wzdłuż kabla + emisja `2–4` żółtych iskier/s na końcówce.
     - `ACTIVE (0.95 s)`: proceduralnie odświeżana co `50 ms` łamana błyskawica (`3–4` segmenty) + błękitna poświata (`blendMode: 'add'`).
   - **Membrana (`BounceMembrane`):**
     - *Idle:* `gsap.to(pad.scale, { x: 1.03, y: 1.03, duration: 1.0, repeat: -1, yoyo: true, ease: 'sine.inOut' })`.
     - *Odbicie:* timeline `0.06 s` wgniecenie do `scaleY: 0.75` → odbicie do `1.15` i powrót do `1.0` (`ease: 'elastic.out(1, 0.45)'`) + rozszerzający się pierścień wody.
   - **Krewetki (`ShrimpEntity`):**
     - Lewitacja sinusoidalna `±6 px`; przy zebraniu pierścień `16 → 44 px` w `0.22 s` (`power2.out`) i `5–7` iskierek lecących do korpusu Oktusia (obsługiwane przez `HeroVfx.emitShrimpPickup`).
   - **Grodzie odcinające (`BulkheadChase`):**
     - Zjazd dwóch skrzydeł do środka na styk z iskrą i `camera.addShake(2.5)` dla grodzi zamykających się tuż pod kamerą.
5. **Sekwencja Przejścia Wyjściowego `EXIT_TRANSITION` (`altitudePx >= 15,000 px`, `~1.8–2.8 s`):**
   - `0.00 – 0.40 s`: Zatrzymanie grodzi, wyciszenie alarmów, rozsuw `4` zapadek Awaryjnego Zaworu Odpływowego na zewnątrz, biała fala ciśnienia i zasłona bąbelków.
   - `0.40 – 1.40 s`: Automatyczny lot Oktusia na `~280 px` ponad zawór (stretch `1.35x`), oddalenie kamery (`zoom: 1.0 → 0.90`).
   - `1.40 – 2.80 s`: Zatrzaśnięcie zaworu za plecami, wygaszenie czerwonej winiety do `0`, płynne przyciemnienie palety do `#03060D` (Etap 2), przekazanie stanu do `Level2RowOceaniczny` (z pełnym `3 HP` i `100%` atramentu oraz zapisem odblokowania Etapu 2).

---

### 3.7. HUD Rozgrywki, Checkpointy i Ekran Porażki (`LabHud.ts`)

1. **Górny pasek HUD (nieinwazyjny na tle neonów i czerwonych alarmów):**
   - Ciemna, półprzezroczysta pigułka (`0x060e18`, `alpha: 0.72`) z licznikiem głębokości (`3000 m → 2000 m` aktualizowanym na zmianę wartości całkowitej, aby nie przebudowywać `Text` w klatkach bez zmiany metra — albo użyć `BitmapText` zgodnie ze skillem `pixijs`).
   - Ikony serduszek/ośmiorniczek reprezentujące `HP / maxHp`.
   - Pasek atramentu w kolorze `#2CE8F5` (zmiana koloru/puls przy `<= 35%` i `0%`).
   - Mały przycisk pauzy / powrotu do menu / wyciszenia.
2. **Elementy kontekstowe:**
   - **Asysta celowania:** `8–10` kropek z jasnym turkusowym rdzeniem (`#67F3FF`) i ciemną obwódką (`1 px`, `0x05101a`), zapewniającą czytelność zarówno na tle szkła, jak i czerwonego alarmu.
   - **Podpowiedź startowa:** Przezroczysty tekst `"Przeciągnij i puść"` przy pierwszym uruchomieniu w sesji, znikający płynnie po pierwszym strzale (`SWIMMING`).
   - **Wskaźnik pościgu (Sekcja 5):** Czerwony trójkącik ostrzegawczy przy dolnej krawędzi ekranu z ikoną grodzi, aktywny gdy `(player.altitudePx - bulkheadAltitude) < 180 px`.
3. **Checkpoint i Ekran Porażki (Game Over):**
   - Po osiągnięciu `CHECKPOINT_ALTITUDE = 12,000 px` (`2200 m`): dyskretny toast/akord zapisu checkpointu bez przerywania gry.
   - Po spadku HP do `0` (*„Koniec sił”*) lub złapaniu przez grodzie (*„Złapana w śluzie!”*):
     - Karta podsumowania na przyciemnionym tle z osiągniętą głębokością i pionowym paskiem postępu `3000 m → 2000 m` (w przyszłości `3000 m → 0 m`).
     - Przyciski: **„Od punktu kontrolnego”** (jeśli osiągnięto `12,000 px` w trybie standardowym — reset z pełnym HP i atramentem w bezpiecznej kieszeni Sekcji 4), **„Od początku etapu”** (`3000 m`) oraz **„Menu główne”**.

---

### 3.8. Audio i Warstwy Adaptacyjne (`AudioManager.ts` & `audio/types.ts`)

1. **Rozszerzenie `SoundId`:**
   - Dodać m.in. `bullet_time_in`, `bullet_time_out`, `bounce_non_sticky`, `bounce_pad`, `jet_loop`, `jet_telegraph`, `net_telegraph`, `net_extend`, `net_retract`, `cable_telegraph`, `cable_arc`, `bulkhead_siren`, `bulkhead_slam`, `valve_purge`, `checkpoint`, `game_over`, `prologue_quake`.
2. **Progresja muzyczna `level1_lab` (`muzyka-i-dzwieki.md`):**
   - `Sekcja 1 (0–2,400 px)`: minimalny puls dark-synth.
   - `Sekcja 2 (2,400–9,800 px)`: wejście hi-hatu i basu.
   - `Sekcja 4 (9,800–12,450 px)`: narastający motyw alarmowy.
   - `Sekcja 5 (>= 12,450 px)`: szybki, agresywny beat pościgu grodzi.
3. **Dynamika pasma i priorytety:**
   - Podwodny `Low-Pass Filter` (`~900–1200 Hz` na `3000 m`, lekko rosnący ku `2000 m`); podczas `AIM_TIME_SCALE = 0.28` zjazd LPF w dół o `~40%`.
   - Ducking muzyki (`-3 do -5 dB` na `0.25 s`) przy sygnałach `TELEGRAPH` i `HURT_KNOCKBACK`.

---

## 4. Plan Rozbudowy Playgroundu i Weryfikacji (`playground-testing`)

Zgodnie ze skillem `playground-testing`, przed pełnym złożeniem etapu każdą nową mechanikę i przeszkodę należy wystawić w izolacji w `src/ui/HeroPlaygroundScene.ts`:
1. **Rozszerzenie komory testowej w `HeroPlaygroundScene.ts`:**
   - Dodać presety / przełączniki w zakładce `FIZYKA` lub nowej sekcji `PRZESZKODY ETAPU 1`:
     - Spawner **Siatki na wysięgniku** (test cyklu `IDLE -> TELEGRAPH -> EXTEND -> ACTIVE -> RETRACT`, porównanie hitboxa `HAZARD` głowicy vs `NON_STICKY` ramienia).
     - Spawner **Przewodu pod napięciem** (test cyklu `SAFE -> TELEGRAPH -> ACTIVE`, sprawdzenie `CABLE_HAZARD_RADIUS = 26 px` z włączonym `HeroHitboxDebug`).
     - Spawner **Dyszy pulsacyjnej** (`1.4 / 0.7 / 1.8 s`) i **Skośnej membrany `BOUNCE_PAD` 45°** (`780 px/s` + 30% stycznej).
2. **Deep-link dla szybkich testów Etapu 1:**
   - W `src/main.ts` i `Level1Laboratorium`: wsparcie opcjonalnego parametru URL `?level=level1-laboratorium&alt=12000` (lub `&section=1..5`), pozwalającego błyskawicznie przeskoczyć np. bezpośrednio do Sekcji 5 i pościgu grodzi w przeglądarce bez ręcznego grania od `3000 m`.
3. **Weryfikacja techniczna i wizualna:**
   - `npm run typecheck` (`tsc --noEmit`) oraz `npm run build` (`tsc --noEmit && vite build`) — zero błędów kompilacji i bundlera.
   - Automatyczny / skryptowy sanity-check danych z `level1Data.ts` (np. czy każda strefa między `0` a `15,000 px` ma powierzchnię `SAFE_STICKY` w zasięgu `<= 280 px`, czy liczba krewetek = `28`, czy żaden czas `TELEGRAPH` nie spada poniżej `0.70 s` nawet na trudnym poziomie).
   - Testy w przeglądarce na układzie desktop (`>= 820 px`, weryfikacja filarów bocznych) oraz mobile portrait (`<= 450 px`, weryfikacja HUD, dotyku *Touch Anywhere* i płynności przy `60 Hz`), a także sprawdzenie czystego wyjścia `← MENU` / restartu bez wycieków tweenów GSAP.

---

## 5. Harmonogram Wdrożenia (Fazy Implementacji)

1. **Faza 1 — Fundamenty i Kontrakty Poziomów:**
   - Aktualizacja `LevelManager.ts` (przekazywanie `Engine` i opcji startowych), doprecyzowanie odbicia stycznego `BOUNCE_PAD` w `Hero.ts`, wydzielenie `LevelCollision.ts` i `TrajectoryRenderer.ts`.
2. **Faza 2 — Encje Przeszkód Etapu 1 i Testy w Playgroundzie:**
   - Implementacja `BubbleJet`, `BounceMembrane`, `CaptureNet`, `HighVoltageCable`, `ShrimpEntity` wraz z animacjami GSAP i wpięciem ich do `HeroPlaygroundScene.ts` do niezależnej weryfikacji fizyki i hitboxów.
3. **Faza 3 — Środowisko, Paralaksa 6 Warstw i Naukowcy:**
   - Implementacja `LabBackground.ts` (chunking z `cullable` / `cacheAsTexture`, gradienty sekcji 1–5, 4 timeliny GSAP naukowców za pancernym szkłem, panele statusowe i oświetlenie alarmowe).
4. **Faza 4 — Dane Trasy (`0 – 15,000 px`) i Finałowy Pościg Grodzi:**
   - Zakodowanie `level1Data.ts` (wszystkie 5 sekcji, rozwidlenie w Sekcji 2, bezpieczna kieszeń `12,000 px`, `28` krewetek), wdrożenie `BulkheadChase.ts` + `SluiceClamp` oraz logiki `LabScriptedEvents.ts` (Prolog, triggery, `EXIT_TRANSITION` do Etapu 2).
5. **Faza 5 — HUD, Ekonomia Restartów i Audio:**
   - Implementacja `LevelHud.ts` (licznik głębokości, HP, atrament, wskaźnik pościgu, tutorial hint, pause & Game Over z checkpointem) oraz podpięcie `AudioManager.ts` (warstwy muzyczne i SFX Etapu 1).
6. **Faza 6 — Testy End-to-End, Balans i Weryfikacja Buildu:**
   - Przejście całego poziomu na 3 poziomach trudności (`easy`, `normal`, `hard`), weryfikacja przejścia ze `StartScreenScene` do `Level1Laboratorium` i wylotu do `Level2RowOceaniczny`, oraz uruchomienie `npm run build`.

---

## 6. Referencje do Dokumentacji Projektowej

> **Ważna wskazówka dla agenta implementującego:** Poniższe dokumenty stanowią nadrzędne źródło prawdy (*source of truth*) dla założeń fabularnych, parametrów liczbowych, animacji i dźwięku. **W razie jakichkolwiek niepewności, brakujących detali lub wątpliwości projektowych podczas implementacji zajrzyj bezpośrednio do odpowiednich plików poniżej:**

### Dokumenty szczegółowe Etapu 1 (`designs/level1-laboratorium/`)
- Fabuła i beaty narracyjne poziomu: [opis-fabuly-poziomu.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-fabuly-poziomu.md)
- Eventy, strefy sił i tabela strojenia: [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-eventow-mechanik.md)
- Kierunek artystyczny, palety, 6 warstw i kodowanie powierzchni: [opis-srodowiska-grafiki.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-srodowiska-grafiki.md)
- Struktura trasy, sekcje, pacing i ekonomia krewetek: [struktura-trasy-pacing-ekonomia.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/struktura-trasy-pacing-ekonomia.md)
- Przeciwnicy, cykle zagrożeń, grodzie i zaciski: [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-przeciwnikow.md)
- Animacje i VFX (implementacja w GSAP): [opis-animacji.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-animacji.md)

### Dokumenty bazowe i systemowe (`designs/`)
- Główna fabuła i łuk emocjonalny gry: [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md)
- Rdzeń fizyki ruchu, hitboxy, proca i zasoby: [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)
- Projekt muzyki, warstw adaptacyjnych i SFX: [muzyka-i-dzwieki.md](file:///c:/dev/climbing-game/designs/muzyka-i-dzwieki.md)
- Wygląd, stany i diegetyczny interfejs bohatera: [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md)
- Kontrakt przejść pomiędzy etapami: [przejscia-pomiedzy etapami.md](file:///c:/dev/climbing-game/designs/przejscia-pomiedzy%20etapami.md)
- Flow ekranu startowego, porażki i końcowego: [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md)
