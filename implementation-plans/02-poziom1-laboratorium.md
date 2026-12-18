# Plan implementacji 02 — Etap 1: Podwodne Laboratorium (`3000 m → 2000 m`)

> **Źródła:** [`glowny-opis-fabuly.md`](../designs/glowny-opis-fabuly.md), [`physics-main-mechanics.md`](../designs/physics-main-mechanics.md), komplet [`designs/level1-laboratorium/`](../designs/level1-laboratorium/) (fabuła, trasa/pacing/ekonomia, przeciwnicy, eventy, animacje, grafika), [`przejscia-pomiedzy etapami.md`](../designs/przejscia-pomiedzy%20etapami.md) §2.1.
> **Poprzedni plan:** [`01-rdzen-fizyki-i-piaskownica.md`](01-rdzen-fizyki-i-piaskownica.md). Rdzeń fizyki, proca, stany gracza, kolizje (prostokąt i okrąg), pola sił, krewetki, HUD i piaskownica już działają.
> **Cel:** Grywalny od początku do końca Etap 1. Pięć sekcji, wszystkie mechaniki i przeszkody z designu, eventy skryptowane (prolog, reakcje stacji, blackout, blokada, pościg grodzi, wyrzut przez zawór), punkty kontrolne, porażka, restart i zapis ukończenia.
> **Priorytet:** **rozgrywka i przebieg akcji.** Grafika to greybox: proste kształty `Graphics` z kodowaniem typu powierzchni oraz placeholdery naukowców i paneli. Animacje są tylko tak rozbudowane, jak wymaga tego czytelność (telegraphing). Docelowa oprawa wizualna i dźwiękowa to osobny plan: [`03-poziom1-oprawa-graficzna-animacje-audio.md`](03-poziom1-oprawa-graficzna-animacje-audio.md).
> **Stan aktualny (po etapie G i playteście):** poziom ma 6 sekcji (z Halą Maszyn), 16 400 px, start i 4 checkpointy, a membrany odnawiają atrament. Tabela w §0 i specyfikacja w §3 to pierwotny plan; zmiany opisuje §9, a aktualny przebieg poziomu — plan 03 §0.2.

---

## 0. Przebieg poziomu w skrócie (scenariusz akcji)

| # | Sekcja / beat | Głębokość | Co robi gracz | Nowa rzecz | Stan stacji / event |
| :-- | :-- | :-- | :-- | :-- | :-- |
| P | **Prolog: zbiornik** | `3000 m` | Czeka na otwarcie pokrywy, potem oddaje pierwszy strzał na stalową ścianę | Proca, podpowiedź „Przeciągnij i puść” | Mikro-wstrząs, przygaśnięcie światła, pokrywa odskakuje. `NOMINAL` |
| 1 | **Kwarantanna** | `3000–2850` | Zygzak między dwiema przyczepnymi ścianami, krewetki na torze lotu | Przyssanie, krewetki, **pierwsza dysza** (bezpieczna), **pierwszy przewód** (na środkowej wyspie, dużo miejsca) | Naukowiec przy konsoli zauważa Oktusia. `NOMINAL → ANOMALY` |
| 2 | **Kolumna akwariów** | `2850–2600` | Lawiruje między szkłem a stalą, uczy się rytmu siatek, może oślepić czujnik | **Szkło** (`NON_STICKY`), **siatka** (pojedyncza, potem para naprzemienna), **czujnik + atrament**, **rozwidlenie** (tor bezpieczny / szybki) | Stan ostrzegawczy (bursztyn). Galeria: jeden naukowiec stuka w szybę, drugi klika panel, młody badacz się cofa. `BREACH — SECTOR 1` |
| — | **Checkpoint 1** | `~2600` | — | — | Akord zapisu |
| 3 | **Wieża filtracji** | `2600–2350` | Flow w pionie: membrany „flipery” nad kablami, dysze z kablem nad strumieniem, komora wyrównawcza | **Membrany** (`BOUNCE_PAD`), **dysze pulsacyjne**, kabel-„bramka” | Technik biegnie po kładce i szarpie zawory. `PRESSURE SURGE / HIGH VOLTAGE` |
| 4 | **Węzeł blokady** | `2350–2180` | Strefa mieszana (szkło + wahadło + siatka), kaskada odbić, przelot w półmroku | **Kabel wahadłowy**, **slalom siatek**, **blackout** | Alarm (czerwone koguty), blackout w połowie sekcji, powrót zasilania na czerwono |
| — | **Bezpieczna kieszeń + Checkpoint 2** | `~2180` | Oddech: przyczepne ściany, krewetki | — | Główny badacz wciska przycisk, młody próbuje go powstrzymać. Syrena, `LOCKDOWN`, otwiera się wejście do szybu |
| 5 | **Szyb wentylacyjny (pościg)** | `2180–2000` | Sprint w górę bez zatrzymywania; dysze, membrany, zaciski z prześwitem | **Grodzie** (pościg), **zaciski boczne**, wskaźnik bliskości | Pościg trwa. Kontakt z grodzią = „Złapana w śluzie!” → restart od CP2 |
| F | **Zawór odpływowy** | `2000 m` | Wpada w ostatni strumień i w zawór, dalej sekwencja bez sterowania | — | Pościg staje, alarmy cichną, wyrzut, zoom-out, zatrzaśnięcie zaworu, fade do czerni Rowu. Zapis ukończenia i odblokowanie Etapu 2 |

**Zasady przekrojowe** (sprawdzamy w każdej sekcji):
- jedna sekcja uczy jednej rzeczy, nowy element zawsze najpierw pojawia się w bezpiecznym układzie;
- **brak ślepych zaułków:** zawsze dwie drogi ominięcia albo bezpieczna ściana w zasięgu jednego pełnego skoku;
- **cały etap da się przejść bez krewetek;**
- każde zagrożenie ma telegraph wizualny (kształt lub ruch, nie tylko kolor) i hook na dźwięk;
- po intensywnym odcinku przychodzi odcinek luźniejszy.

---

## 1. Stan obecny i luki

| Obszar | Jest | Brakuje dla Etapu 1 |
| :-- | :-- | :-- |
| Scena gry | `PhysicsSandboxScene` (686 linii) ze wszystkim naraz: fizyka, gracz, input, kamera, HUD, debug | Wspólnego **runtime’u rozgrywki**. `Level1Laboratorium` jest dziś pustym `Scene` |
| Dane mapy | `SandboxMapDef` (solids, zones, enemies, pulsing, shrimps, sections) | Checkpointów, triggerów i eventów, mapowania px → metry per sekcja, nowych typów obiektów |
| Kolizje | Prostokąt (AABB) i okrąg | **Odcinka z promieniem (kapsuły)** dla kabli skośnych i wahadłowych (tylko jako `HAZARD`) |
| Pola sił | Kierunkowe (stała siła w prostokącie), radialne i wirowe | **Dyszy:** siła wzdłuż osi + centrowanie + wariant pulsacyjny z włączaniem i wyłączaniem |
| `BOUNCE_PAD` | Odbicie wzdłuż normalnej | **Kierunku odbicia** niezależnego od normalnej prostokąta (skośne „flipery”), **blokady ponownego odbicia** |
| Zagrożenia | `PulsingHazard` (`warning → active → off`), `PatrolEnemy` | Fazy z ruchem (wysunięcie, powrót), **siatki z trzonem `NON_STICKY`**, **czujnika**, **kabla**, **zacisków**, **kierunku odrzutu** per zagrożenie |
| Atrament | Paliwo strzału | **Chmury atramentu** w świecie (oślepianie czujników) |
| Czas | `TimeController` (slow-mo, hitstop) | Kanału **czasu rzeczywistego** dla pościgu (odpornego na bullet-time) |
| Kamera | Śledzenie, `maxY`, shake | Blokady dołu względem grodzi, zoomu (finał) i sekwencji skryptowanych |
| Przepływ gry | Start → „Uciekaj” → `createLevelScene('level1-laboratorium')`; Playground → przycisk poziomu | Porażki, restartu od checkpointu, ekranu ukończenia, zapisu postępu |

---

## 2. Architektura docelowa

```
src/
  game/                                 NOWY: wspólny runtime rozgrywki (wydzielony z PhysicsSandboxScene)
    GameplayRuntime.ts                  fizyka + Player + input/proca + slow-mo + kontakty + krewetki + HP/śmierć
    GameplayView.ts                     świat (Container), PlayerView, TrajectoryDots, HUD, kamera, shake
    LevelDef.ts                         typy danych poziomu (rozszerzenie SandboxMapDef)
    LevelBuilder.ts                     LevelDef → kolidery, strefy, encje
    checkpoints.ts                      czysta logika checkpointów i restartu
    depthMapping.ts                     px → metry (odcinkami, per sekcja)
    script/
      LevelScript.ts                    triggery (wysokość, wejście do strefy, czas) → akcje; czysta logika
      StationState.ts                   NOMINAL → ANOMALY → WARNING → ALARM → BLACKOUT → LOCKDOWN → CHASE → PURGE
      Cutscene.ts                       blokada sterowania + sekwencja kroków (prolog, finał)
  physics/
    collision.ts                        + capsule (odcinek z promieniem) vs okrąg
    types.ts                            + CapsuleShape, JetZone, bounceDirection, knockbackRule
    PhysicsWorld.ts                     + jet zones (oś + centrowanie, enabled), kierunek odbicia pada
  entities/
    hazards/                            NOWY (zagrożenia Etapu 1, czysta logika + testy)
      CycleTimeline.ts                  uniwersalny cykl faz: rest → telegraph → active → recover (+ offset, mnożnik trudności)
      NetArm.ts                         siatka na wysięgniku: głowica HAZARD + trzon NON_STICKY, wysuwanie
      Sensor.ts                         czujnik siatki: wykrycie gracza, oślepienie atramentem (timer)
      LiveWire.ts                       kabel: zwisający / bramka / wahadło (kapsuła)
      SideClamp.ts                      zacisk śluzowy w szybie
      BulkheadChase.ts                  pościg grodzi: tempo, rubber-banding, czas rzeczywisty
      InkCloud.ts                       chmura atramentu po strzale (pozycja, promień, czas życia)
    Membrane.ts                         BOUNCE_PAD + cooldown + opcjonalny kierunek
    BubbleJet.ts                        dysza ciągła / pulsacyjna (telegraph przed włączeniem)
  levels/
    level1-laboratorium/
      Level1Laboratorium.ts             Scene: GameplayRuntime + LevelScript + widoki lab
      level1Map.ts                      DANE: 5 sekcji, checkpointy, triggery (greybox)
      level1Script.ts                   DANE: kamienie milowe → zdarzenia stacji i naukowców
      view/                             greybox: LabWorldView, ScientistsLayer, StatusPanels, AlarmLighting
    sandbox/
      labMechanicsMap.ts                NOWY: poligon mechanik Etapu 1 (jedna sekcja na mechanikę)
  ui/
    PhysicsSandboxScene.ts              przepięta na GameplayRuntime (zachowuje debug)
    LevelCompleteOverlay.ts             „Etap ukończony”: czas, skoki, krewetki, trafienia; dalej / powtórz
    LevelFailOverlay.ts                 „Złapana w śluzie!” / brak HP → restart od checkpointu
  save/progress.ts                      localStorage: ukończone etapy, rekord czasu
```

**Zasady (kontynuacja planu 01):**
- Logika (`physics/`, `entities/` bez `View`, `game/script/`, `game/checkpoints`, `depthMapping`) **nie importuje PixiJS**: deterministyczna i testowalna w Vitest.
- Poziom to **dane**. Mapa i skrypt to tablice obiektów, więc strojenie nie wymaga ruszania logiki.
- GSAP tylko do warstwy wizualnej i UI, nigdy do pozycji fizycznych. Ruch siatek, zacisków i grodzi liczy się w fixed-step.
- Ewentualne zmiany w `CLAUDE.md` (nowe katalogi `game/`, `save/`, `entities/hazards/`) tylko po zgodzie użytkownika.

---

## 3. Specyfikacja mechanik (design → kod)

### 3.1. Dysza z bąbelkami (`BubbleJet` + `JetZone`)
- Strefa: prostokąt zorientowany wzdłuż osi (pion albo skos). `contains` w lokalnym układzie dyszy.
- Siła = `axis * jetStrength` (wyraźnie > `GRAVITY_WATER`) + **centrowanie** `-lateralOffset * centeringK` (łagodne).
- **Strzał z procy zawsze ma priorytet:** strzał nadpisuje prędkość, a centrowanie jest słabe, więc gracz wylatuje bez walki.
- Wariant **pulsacyjny**: `CycleTimeline` (`rest → telegraph → active`). W `telegraph` pojedyncze duże bąbelki, w greyboksie drgająca kratka i ikonka.
- Debug: rysowanie strefy i „zasięgu pędu” (symulacja `predict` z wlotu), żeby ustawiać zagrożenia nad dyszami.

### 3.2. Membrana (`BOUNCE_PAD`)
- Opcjonalny `bounceDirection` (wektor jednostkowy). Domyślnie normalna. Pozwala zrobić skośne „flipery” przy kolizjach osiowych (AABB).
- `bounceCooldown` per kolider (ok. 0,1 s), żeby nie było podwójnego odbicia.
- W Etapie 1 **nie odnawia atramentu** (tak jest już w rdzeniu, potwierdzamy testem). _Zmienione po pierwszym playteście: każde odbicie odnawia atrament w pełni (§9)._

### 3.3. Cykl zagrożeń (`CycleTimeline`)
- Fazy: `rest → telegraph → active → recover`, każda z czasem, `offset` i `phaseProgress` (0..1).
- Mnożnik tempa z trudności (`hazardSpeedMultiplier`) skraca czasy. **Telegraph nigdy nie schodzi poniżej minimum czytelności.**
- Emituje zdarzenia zmiany fazy (`onPhase`) dla widoku i audio (`AudioManager`, gdy będą dźwięki).
- `PulsingHazard` przechodzi na `CycleTimeline` (wsteczna zgodność z mapą piaskownicy).

### 3.4. Siatka przechwytująca (`NetArm`) + czujnik (`Sensor`) + chmura atramentu (`InkCloud`)
- Obudowa w ścianie (`SAFE_STICKY` albo `NON_STICKY` wg mapy). **Ramię wysuwa się** w fixed-step: `extension = ease(phaseProgress)` z lekkim overshootem liczonym deterministycznie.
- **Głowica = `HAZARD`** (prostokąt). **Trzon = `NON_STICKY`** (prostokąt rosnący z `extension`, kolider ruchomy).
- Odrzut z głowicy: **w stronę środka kanału** (`knockbackRule: 'toward-center'`), bez więzienia gracza.
- Rytm: jeden standardowy preset dla całego etapu. Pary naprzemienne = ten sam preset z `offset = cycle/2`.
- **Czujnik:** soczewka na obudowie. Domyślnie siatka chodzi w stałym cyklu (przewidywalność). Czujnik nie zmienia rytmu, za to **po oślepieniu siatka zostaje schowana** przez `SENSOR_BLIND_S`.
- **Oślepianie:** każdy strzał zostawia `InkCloud` w punkcie startu, przesunięty przeciwnie do kierunku lotu. Promień ok. 40–60 px, czas życia ok. 1 s. Czujnik w promieniu chmury → `blinded`. Jeśli siatka jest akurat wysunięta, chowa się (`recover`).
- Widok greybox: dioda (zielona → migająca żółta → czerwona), przerywany obrys zasięgu w telegraph, soczewka ciemna po oślepieniu, w tle panel „NO SIGNAL”.

### 3.5. Przewód pod napięciem (`LiveWire`)
- Kształt: **kapsuła** (odcinek A–B z promieniem). Nowy `CapsuleShape` w `collision.ts`, obsługiwany tylko dla `HAZARD` (niefizyczny, więc wystarczy test okrąg↔odcinek).
- Cykl: `rest` (całkowicie bezpieczny) → `telegraph` (iskry, impuls wzdłuż kabla) → `active` (łuk = `HAZARD`).
- Warianty:
  - **zwisający:** pionowa kapsuła od sufitu lub półki;
  - **bramka:** pozioma albo skośna między ścianami;
  - **wahadłowy:** punkt zaczepienia + kąt `θ(t) = θmax·sin(ωt)`, pozycja B liczona w fixed-step; rzadki (kilka sztuk).
- Odrzut wzdłuż normalnej od odcinka. Widok: łamana linia błyskawicy i niebieskie iskry na graczu (inny kolor niż zwykłe trafienie).

### 3.6. Zaciski śluzowe (`SideClamp`, Sekcja 5)
- Para rygli z boków. Cykl: `open → telegraph` (czerwona przerywana linia) `→ closed`. Rygle wsuwają się w fixed-step.
- **Czoło rygla = `HAZARD`**, góra i bok nie blokują drogi (rygiel jako `NON_STICKY` albo tylko czoło jako kolider).
- **Zawsze zostaje prześwit pośrodku**: walidacja w teście danych (`gap >= 2.5 * PLAYER_PHYSICS_R`).
- Odrzut: `knockbackRule: 'up-inward'`.

### 3.7. Reguła odrzutu (`knockbackRule`)
- Pole na koliderze `HAZARD`: `'normal'` (domyślnie), `'toward-center'`, `'up-inward'` albo stały wektor.
- Nadpisanie na poziomie strefy: w Sekcji 5 każdy odrzut ma `y ≤ −0.35` (normalizacja). **Nigdy w dół, w stronę pościgu.**
- Implementacja w `Player.takeHit` (przyjmuje już kierunek): runtime wylicza kierunek z reguły przed wywołaniem.

### 3.8. Pościg grodzi (`BulkheadChase`)
- Stan: `lineY` (krawędź odcięcia), `active`, `speed`.
- **Czas rzeczywisty:** aktualizacja realnym `dt` z fixed-step, nie skalowanym przez `TimeController`. Bullet-time nie daje przewagi.
- Tempo bazowe `CHASE_SPEED` < średnie tempo sprawnego gracza (strojone; startowo ok. 75–85% tempa „płynnego” przejścia testowego).
- **Rubber-banding:**
  - `gap > FAR_GAP` → przyspieszenie (płynne, z limitem);
  - po trafieniu gracza → `CHASE_HIT_SLOWDOWN` przez ok. 1,5 s.
- Start: linia poza dolną krawędzią ekranu z zapasem (`START_GAP`).
- **Kamera:** `camera.maxY = lineY + margines`, więc dolna krawędź kadru nie schodzi poniżej grodzi.
- **HUD:** wskaźnik bliskości (trójkąt z ikoną grodzi), widoczny gdy `gap < NEAR_GAP`; intensywność rośnie z bliskością.
- **Kontakt:** środek gracza poniżej `lineY - R` → porażka „Złapana w śluzie!”.
- Grodzie wizualnie zamykają się co N px pod linią (greybox: poziome belki + czerwona poświata). Przy zamknięciu blisko kamery mikro-shake.
- Testy: tempo, rubber-banding, odporność na `timeScale`, warunek porażki.

### 3.9. Checkpointy, porażka, restart
- `CheckpointDef { id, triggerY, spawn, spawnNormal }`: przekroczenie `triggerY` zapisuje checkpoint (tylko w górę).
- Porażka: `hp = 0` **lub** kontakt z grodzią → overlay porażki z krótkim opóźnieniem → szybki restart (bez menu).
- Restart: pełne HP i atrament, reset zagrożeń (timeline’y do stanu początkowego z offsetami), reset krewetek **od checkpointu w górę**, reset `LevelScript` do stanu checkpointu (np. CP2 = `LOCKDOWN`, pościg uzbrojony).
- Tryb „pełny bieg / rekord” bez checkpointów: flaga w `LevelDef` (zrobiony tylko szkielet, UI później).

### 3.10. Mapowanie głębokości (`depthMapping`)
- Każda sekcja ma `depthTop` i `depthBottom` z designu (3000/2850/2600/2350/2180/2000) oraz zakres px. Licznik interpoluje **odcinkami**, więc długość sekcji w px jest stroiona niezależnie od metrów, a licznik zawsze trafia w kamienie milowe fabuły.
- Docelowa całkowita wysokość ok. **15 000 px** (zgodnie z `przejscia-pomiedzy etapami.md`). Greybox może być krótszy; skalujemy po pierwszych testach czasu przejścia (cel: 1,5–2 min dla biegłego gracza).

### 3.11. Skrypt poziomu i stan stacji (`LevelScript`, `StationState`)
- Trigger: `{ when: { playerAboveY } | { enterRect } | { afterTrigger, delay }, once: true, actions: [...] }`.
- Akcje: `setStationState`, `scientistReaction(id, reaction)`, `showPanel(text)`, `startBlackout(duration)`, `armChase`, `startChase`, `lockControls`/`unlockControls`, `cameraZoom`, `playSfx(id)` (hook), `checkpoint(id)`.
- `StationState` steruje: kolorem i tintem tła (greybox: kolor tła i winieta), tekstem paneli, alarmem (koguty: obracające się prostokąty), muzyką (hook `musicIntensity` dla Sekcji 1/2/4/5).
- Logika czysta. Widok subskrybuje zmiany stanu.

### 3.12. Sekwencje skryptowane (`Cutscene`)
- **Prolog:** lock → mikro-shake + przygaszenie tła (0,6 s) → pokrywa zbiornika odskakuje, kolumna bąbelków → unlock → podpowiedź „Przeciągnij i puść” (tylko pierwsze podejście w sesji, znika po pierwszym strzale). Zbiornik to kolider-kontener (`SAFE_STICKY` dno i boki), w którym gracz startuje przyssany do dna.
- **Lockdown w kieszeni:** wejście do kieszeni → syrena, `LOCKDOWN` na panelach, scena z naukowcami (placeholder), po ok. 1,5 s otwiera się gródź wejściowa szybu (kolider `NON_STICKY` znika). Pościg uzbraja się po przejściu gracza ponad `chaseStartY`.
- **Finał:** wejście w strefę zaworu → pościg stop, alarm stop → lock → zawór otwiera się (placeholder: dwa skrzydła rozsuwają się) → auto-lot w górę ok. 280 px (`body.velocity` ustawiana przez skrypt) → kamera zoom 1.0 → 0.9 → zawór się zatrzaskuje → fade tła do czerni → zapis ukończenia → `LevelCompleteOverlay`.

### 3.13. Blackout (Sekcja 4)
- Overlay przyciemniający tło (`alpha` ok. 0,8) z „dziurą” światła wokół gracza (greybox: radialny gradient, maska albo `Graphics` z wycięciem), a zagrożenia i krawędzie ścian rysowane **ponad** overlayem (własne światło).
- Fazy: migotanie (0,8 s) → ciemność (ok. 4–6 s, długość odcinka trasy) → powrót na czerwono.
- **Uczciwość:** w czasie blackoutu brak nowych typów zagrożeń, odcinek trasy zaprojektowany pod półmrok. Test danych sprawdza, że w strefie blackoutu nie ma zagrożeń o typie, który nie wystąpił wcześniej.
- Tryb ograniczonych błysków: migotanie zastąpione płynnym ściemnieniem.

### 3.14. Naukowcy i panele (narracja w tle, greybox)
- Warstwa tła z paralaksą. Prostokątne „okna” z sylwetkami (kapsuła i koło). Reakcje to **proste tweeny GSAP** (obrót, przesunięcie, krok do szyby, uderzenie w przycisk).
- Panele statusu: `Text` z 1–2 słowami + kolorem: `NOMINAL`, `ANOMALY`, `BREACH — SECTOR 1`, `PRESSURE SURGE`, `HIGH VOLTAGE`, `LOCKDOWN`, `NO SIGNAL`.
- Synchronizacja: reakcja galerii odpala się razem z pierwszą aktywacją siatek (trigger w skrypcie).
- Puste zbiorniki `#04 #06 #07` i podajniki `FEED` jako statyczne prostokąty z etykietą (narracja środowiskowa, zero logiki).

---

## 4. Wykorzystanie Playground i piaskownicy

1. **Poligon mechanik Etapu 1** (`labMechanicsMap.ts`): druga mapa w `PhysicsSandboxScene` (przełącznik mapy w Narzędziach albo osobny przycisk w Playground „POLIGON ETAPU 1”, wejście też przez `#lab-sandbox`). Jedna sekcja na mechanikę: dysze → membrany → kable (3 warianty) → siatka + czujnik → zaciski → mini-pościg grodzi → blackout. **Każdą mechanikę najpierw stroimy tu**, dopiero potem trafia do poziomu.
2. **Poziom 1 z Playground:** przycisk „1” + „Uruchom” (już istnieje) otwiera `Level1Laboratorium`. Dodajemy w poziomie te same narzędzia debug co w piaskownicy: `D` overlay, `R` restart od checkpointu, `1–5` teleport do sekcji (`6` = kieszeń przed pościgiem), `G` god mode, `I` nieskończony atrament, `T` spowolnienie, `C` toggle pościgu.
3. **Hash do szybkiego wejścia:** `#level1`, `#level1-s3` (start od sekcji).

---

## 5. TODO — podział scope’u na zadania

Każde zadanie kończy się działającym stanem i commitem. `[L]` = czysta logika + testy Vitest, `[V]` = widok greybox, `[P]` = sprawdzane w poligonie/piaskownicy.

### Etap A — Fundament (runtime, dane, przepływ)
- [x] **A1** Wydzielić `GameplayRuntime` + `GameplayView` z `PhysicsSandboxScene`. Piaskownica działa identycznie (regresja: ręczny przelot + istniejące testy).
- [x] **A2** `LevelDef` + `LevelBuilder` (rozszerzenie `SandboxMapDef`: sekcje z głębokościami, checkpointy, triggery, nowe typy obiektów). Mapa piaskownicy przechodzi na nowy format. `[L]`
- [x] **A3** `depthMapping` (odcinkami per sekcja) + licznik głębokości w HUD z poziomu. `[L]`
- [x] **A4** `checkpoints` + porażka (HP 0) + restart od checkpointu z resetem encji. `LevelFailOverlay` (greybox). `[L][V]`
- [x] **A5** `Level1Laboratorium` ładuje `level1Map` (na start pusty szyb + 1 checkpoint) i działa z Playground, `#level1` i „Uciekaj” na ekranie startowym. Narzędzia debug z §4.2.

### Etap B — Mechaniki Etapu 1 (każda: logika → test → widok → poligon)
- [x] **B1** Poligon mechanik: `labMechanicsMap` + wejście z Playground / `#lab-sandbox`. `[P]`
- [x] **B2** `CycleTimeline` (fazy, offset, mnożnik trudności, minimum telegraphu, zdarzenia faz). `PulsingHazard` na nim. `[L]`
- [x] **B3** Dysze: `JetZone` (oś, centrowanie, skos) + `BubbleJet` ciągła i pulsacyjna + debug „zasięgu pędu”. `[L][V][P]`
- [x] **B4** Membrany: `bounceDirection`, `bounceCooldown`, test „brak odnowienia atramentu”. `[L][V][P]`
- [x] **B5** Kolizja kapsuły (`CapsuleShape` vs okrąg) + `LiveWire`: zwisający, bramka, wahadło. Iskry gracza przy porażeniu. `[L][V][P]`
- [x] **B6** `knockbackRule` (`normal` / `toward-center` / `up-inward` / wektor) + nadpisanie strefowe „nigdy w dół”. `[L]`
- [x] **B7** `NetArm` (ruchoma głowica `HAZARD` + trzon `NON_STICKY`, overshoot, para naprzemienna). `[L][V][P]`
- [x] **B8** `InkCloud` (po strzale) + `Sensor` (oślepienie → siatka schowana, panel „NO SIGNAL”). `[L][V][P]`
- [x] **B9** `SideClamp` + walidacja prześwitu. `[L][V][P]`
- [x] **B10** `BulkheadChase` (czas rzeczywisty, rubber-banding, slowdown po trafieniu, porażka) + blokada dołu kamery + wskaźnik bliskości w HUD. Mini-pościg w poligonie. `[L][V][P]`
- [x] **B11** Blackout overlay (ciemność + światło Oktusia + zagrożenia ponad overlayem, wariant ograniczonych błysków). `[V][P]`

### Etap C — Budowa trasy (greybox, sekcja po sekcji, od razu grywalna)
- [x] **C1** Prolog + Sekcja 1: zbiornik, zygzak przyczepnych ścian, krewetki na torze lotu, pierwsza dysza (bezpieczny wylot), pierwszy kabel na środkowej wyspie.
- [x] **C2** Sekcja 2: ściana szklana vs stal, pojedyncza siatka → para naprzemienna, siatka z czujnikiem (bezpieczna lekcja), **rozwidlenie** (tor bezpieczny / tor szybki: szkło + kabel + łańcuch krewetek). Checkpoint 1 na szczycie.
- [x] **C3** Sekcja 3: membrany-flipery nad poziomymi kablami, dysze z kablem nad strumieniem (strzał w bok w bullet-time), komora wyrównawcza (dysze pulsacyjne + siatki).
- [x] **C4** Sekcja 4: strefa mieszana (szkło, wahadło, siatka, krewetka w środku), slalom siatek, kaskada odbić (2 membrany + dysza), odcinek blackoutu, **bezpieczna kieszeń** + Checkpoint 2.
- [x] **C5** Sekcja 5: szyb z niemal w pełni przyczepnymi ścianami, rytm dysz i membran, kable o długim oknie, zaciski, linia startu grodzi, finałowy długi strumień do zaworu.
- [x] **C6** Test danych poziomu `[L]`: spawny i checkpointy na `SAFE_STICKY`, prześwit zacisków, brak nowych typów zagrożeń w strefie blackoutu, zagrożenia nad dyszami poza „zasięgiem pędu” w Sekcji 1, monotoniczność sekcji i głębokości.
- [ ] **C7** _(automatyczna część zrobiona, zostaje ręczne granie i strojenie długości)_ Przejście testowe „bez krewetek” i „z rozwidleniem w obu wariantach” (ręcznie + checklista w PR). Pomiar czasu przejścia, korekta długości w kierunku ok. 15 000 px.

### Etap D — Eventy, narracja i finał
- [x] **D1** `LevelScript` + `StationState` (triggery wysokości i stref, akcje, reset do stanu checkpointu). `[L]`
- [x] **D2** Prolog jako `Cutscene` (lock, wstrząs, pokrywa, podpowiedź pierwszego strzału tylko raz w sesji).
- [x] **D3** Warstwa tła greybox: okna z naukowcami (5 scen z §3.14), panele statusu, puste zbiorniki `#04/#06/#07`, podajniki `FEED`, koguty alarmowe, tint stanu stacji.
- [x] **D4** Podpięcie reakcji naukowców i stanów pod kamienie milowe `level1Script` (konsola S1, galeria S2 zsynchronizowana z siatkami, technik S3, blackout S4, lockdown w kieszeni).
- [x] **D5** Lockdown → otwarcie szybu → uzbrojenie i start pościgu.
- [x] **D6** Finał: zawór, `Cutscene` wyrzutu (auto-lot, zoom 0.9, zatrzaśnięcie, fade do czerni), `save/progress` (ukończenie, odblokowanie Etapu 2, rekord czasu), `LevelCompleteOverlay` (czas, skoki, krewetki, trafienia; „Dalej” → Etap 2 placeholder / „Powtórz”).

### Etap E — Integracja i warstwa systemowa
- [x] **E1** Mnożniki trudności (`hazardSpeedMultiplier` → `CycleTimeline` i tempo pościgu, `maxHp`, `inkRestoreMultiplier`).
- [x] **E2** Teksty i18n PL/EN: podpowiedź, komunikaty porażki, overlay ukończenia, panele (panele zostają po angielsku jako „diegetyczne”).
- [x] **E3** Hooki audio: nowe `SoundId` (dysza, siatka ×3 fazy, kabel, gródź, syrena, zawór, checkpoint) wołane z faz `CycleTimeline` / skryptu. Bez plików dźwiękowych na tym etapie.
- [~] **E4** _(pominięte — decyzja użytkownika: niepotrzebne)_ Ustawienie „ograniczenie błysków” (alarm, blackout, łuki, shake).

### Etap F — Weryfikacja i strojenie
- [x] **F1** `npm run typecheck`, `npm test`, `npm run build`.
- [x] **F2** Smoke-test Playwright: wejście `#level1`, kilka zasymulowanych strzałów, zrzuty ekranu każdej sekcji (teleport), porażka i restart w pościgu, finał.
- [~] **F3** (automatycznie: tempo pościgu; reszta po ręcznym graniu) Sesja strojenia: siła dysz, odbicia membran, rytmy siatek i kabli, tempo pościgu i rubber-banding. Wyniki jako stałe `LAB_CONSTANTS` z komentarzem „strojone w poligonie”, krótki raport w tym pliku (§9).

**Kolejność:** A → B1–B2 → (B3…B11 równolegle z C1–C5: mechanika trafia do trasy zaraz po przejściu poligonu) → D → E → F. Pierwszy kamień milowy z grywalnym efektem: **A + B3 + B4 + C1** (Prolog i Sekcja 1 do przejścia).

---

## 6. Ryzyka i decyzje

- **Geometria skośna.** Kolizje stałe zostają osiowe (AABB + okrąg). Skos uzyskujemy przez `bounceDirection` membran, zorientowane strefy dysz i kapsuły dla zagrożeń. Pełne obrócone prostokąty (OBB) jako bryły stałe dopiero, jeśli trasa ich naprawdę wymaga.
- **Ruchome kolidery** (trzon siatki, rygle zacisków): kolider przesuwany przed krokiem gracza. Przy wysuwaniu na gracza wypychamy go wzdłuż kierunku ruchu (bez zgniatania). Test na przypadek „siatka wysuwa się na przyssanego gracza”: gracz zostaje odczepiony i odrzucony (głowica = trafienie).
- **Pościg vs slow-mo:** grodzie w czasie rzeczywistym, a budżet slow-mo i tak ograniczony (1,2 s na lot). Jeśli w testach pościg będzie za trudny przez bullet-time, w Sekcji 5 zmniejszamy budżet slow-mo flagą strefy.
- **Rozmiar `PhysicsSandboxScene`:** refaktor A1 to największe ryzyko regresji. Robimy go jako pierwszy, osobnym commitem, i od razu weryfikujemy piaskownicę.
- **Długość poziomu:** 15 000 px to cel z dokumentu przejść. Greybox budujemy krótszy, potem skalujemy pod czas przejścia 1,5–2 min.

---

## 7. Pytania do akceptacji

> **Decyzje (po akceptacji):** pytania 1–4 zaakceptowane zgodnie z propozycjami (chmura atramentu w miejscu startu strzału; siatka w stałym rytmie, czujnik ją wyłącza; po finale overlay i powrót / pusty Etap 2; tryb bez checkpointów jako flaga). Pytanie 5 (forma poligonu) otwarte do etapu B1.

1. **Interpretacja oślepiania czujnika:** chmura atramentu zostaje w miejscu startu każdego strzału (także ze ściany), więc trzeba wystrzelić się *obok* czujnika. Czy wolisz osobny gest lub przycisk „wyrzut atramentu”?
2. **Czujnik a rytm siatki:** siatka chodzi stale w swoim rytmie (przewidywalność), a czujnik służy tylko do jej wyłączenia atramentem. Alternatywa: siatka wysuwa się dopiero, gdy czujnik „zobaczy” gracza w zasięgu.
3. **Po finale:** overlay „Etap ukończony”, a „Dalej” prowadzi do (pustego jeszcze) Etapu 2. Czy na razie wracamy do Playground / menu?
4. **Tryb bez checkpointów (rekord czasu):** teraz tylko flaga w danych, UI później. OK?
5. **Poligon mechanik:** osobna mapa w istniejącej piaskownicy (przełącznik) czy osobny przycisk w Playground?

---

## 8. Poza zakresem tego planu

Docelowe grafiki i sprite’y, animacje bohatera specyficzne dla etapu (poza czytelnością), muzyka i pliki SFX, pełne przejście 1 → 2 z Lightmapą Etapu 2, ekran końcowy całej gry, menu wyboru etapu. Oprawę Etapu 1 (grafika, animacje, VFX, audio, UI, wydajność) prowadzi plan [03](03-poziom1-oprawa-graficzna-animacje-audio.md).

## 9. Uwagi z implementacji

### Etap A (zrobione)
- **Podział kodu:** logika rozgrywki w `src/game/` (`GameplayRuntime`, `LevelDef`, `checkpoints`, `depthMapping`, `levelValidation`) — bez PixiJS, z testami. Prezentacja w `src/ui/gameplay/` (`GameplayScene` — bazowa scena dla poziomów i piaskownicy, `GreyboxWorldView` i `DebugOverlay` przeniesione z `ui/sandbox/`). Odchylenie od §2: widoki trafiły do `ui/gameplay/` zamiast `game/`, by `game/` zostało czystą logiką.
- `PhysicsSandboxScene` jest podklasą `GameplayScene` (zostały w niej tylko panel narzędzi i reguła „każda sekcja = checkpoint”).
- Checkpoint aktywuje się dopiero, gdy gracz jest przyssany powyżej linii aktywacji (bezpieczny moment). Teleport debug do sekcji ustawia tymczasowy punkt respawnu.
- Restart (porażka, `R`) przywraca pełne HP i atrament oraz resetuje przeciwników, zagrożenia pulsujące i krewetki. W poziomach krewetki nie odradzają się same (`shrimpRespawnS: null`), w piaskownicy po 6 s jak dotąd. Po restarcie kamera przeskakuje do gracza.
- `level1Map`: 5 sekcji (1800 / 3000 / 3000 / 2200 / 2400 px = 12 400 px), licznik głębokości trafia w 2850 / 2600 / 2350 / 2180 / 2000 m. Przeszkody to tymczasowy zygzak półek — do zastąpienia w etapie C. CP1 na starcie Sekcji 3, CP2 na starcie Sekcji 5 (miejsce kieszeni).
- Wejścia: „Uciekaj” na ekranie startowym, Playground → poziom 1 → Uruchom, `#level1`, `#level1-s1`…`#level1-s5`. Klawisze: `1–5` sekcje, `6` checkpoint przed pościgiem, reszta jak w piaskownicy.

### Etap B (zrobione)
- **Kod:** czysta logika zagrożeń w `src/entities/hazards/` (`CycleTimeline`, `BubbleJet`, `InkCloud`, `NetArm`, `LiveWire`, `SideClamp`, `BulkheadChase`, `labConstants` — wszystkie liczby strojenia w jednym miejscu), reguły odrzutu w `src/game/knockback.ts`. Fizyka dostała `CapsuleShape`, strefę `jet`, `bounceDirection` + cooldown ponownego odbicia membrany oraz wypychanie przyssanego gracza przez ruchome bryły (`resolveAttachedOverlap`).
- **Widoki:** `src/ui/gameplay/LabHazardsView` (warstwy `unlit` pod zaciemnieniem i `lit` nad nim), `BlackoutOverlay` (krąg światła wokół gracza; przy `prefers-reduced-motion` płynne wygaszenie zamiast migotania), `ChaseView` (łuna i grodzie w świecie + trójkąt bliskości na ekranie). `GreyboxWorldView.lit` trzyma krewetki, przeciwników i zagrożenia pulsujące nad zaciemnieniem. Porażenie prądem = niebiesko-biały migoczący błysk Oktusia.
- **Chmura atramentu** zostaje 14 px za punktem wystrzału (promień 52 px, 1,1 s); oślepia czujnik, którego soczewka jest w zasięgu ok. 60 px od środka chmury — trzeba odbić się blisko czujnika. Oślepiona siatka chowa się i czeka do następnej fazy spoczynku (4 s). Panel „NO SIGNAL” jest na razie tylko zmianą wyglądu soczewki.
- **Pościg** liczy się w czasie rzeczywistym (slow-mo celowania go nie spowalnia). Gdy trwa, kamera nie pokazuje więcej niż 80 px poniżej linii grodzi. Złapanie → komunikat „Złapana w śluzie!” i restart od checkpointu.
- **Poligon:** `src/levels/sandbox/labMechanicsMap.ts`, osobny przycisk „POLIGON ETAPU 1” w Playground i `#lab-sandbox`. 8 sekcji (dysze, membrany, kable, siatki z czujnikami, szyb z zaciskami, zaciemnienie, mini-pościg, meta), każda jest checkpointem. Klawisze `1–8` sekcje, `B` (lub narzędzie) ręczne zaciemnienie; w sekcji 6 włącza się samo. Test mapy sprawdza prześwit zacisków (≥ 2,5 R) i to, że żadne zagrożenie w żadnej fazie cyklu nie sięga spawnu sekcji.

### Etap C (zrobione C1–C6, C7 w części automatycznej)
- **Trasa:** `level1Map.ts` ma pełny greybox pięciu sekcji wg `struktura-trasy-pacing-ekonomia.md`: zbiornik prologu i zygzak półek, pierwsza dysza i pierwszy kabel pod wyspą (S1); szkło z akwariami, pojedyncza siatka, para naprzemienna, siatka z czujnikiem tuż nad półką, rozwidlenie: tor bezpieczny (stal, jedna siatka) / tor szybki (szkło, bramka kablowa, krewetki) (S2); flipery nad poziomymi kablami, dwie dysze z kablem nad prawą, komora wyrównawcza z pulsującymi dyszami i siatkami (S3); strefa mieszana z wahadłem, slalom siatek, kaskada odbić w strefie blackoutu, bezpieczna kieszeń (S4); węższy szyb 90–360 px z dyszami, membranami ściennymi, kablami o długim oknie, zaciskami i finałową dyszą prosto w zawór (S5). Długość bez zmian: 12 400 px.
- **Zmiany w mechanikach:** zaciski przyjmują ściany kanału (`left`/`right`), czujnik siatki może stać osobno (`sensor: {x, y}`, rysowany z kablem do obudowy) — dzięki temu lekcja czujnika jest bezpieczna: gracz stoi na półce pod siatką, a soczewka jest w zasięgu chmury.
- **Strefa blackoutu:** `LEVEL1_BLACKOUT_ZONE` (y −9560…−9020) — eksport dla skryptu z etapu D.
- **Bot trasy** (`src/game/reachability.ts`): szuka drogi wyłącznie strzałami z przyczepnych powierzchni (bez krewetek i strzałów w wodzie), prawdziwą fizyką, tylko strzałami odpornymi na drobny błąd celowania. **Odtworzenie** (`src/game/routeReplay.ts`): gra tę trasę w prawdziwym `GameplayRuntime` z działającymi zagrożeniami i pościgiem, przed każdym strzałem celuje od nowa z faktycznej pozycji i czeka na bezpieczny moment. Test poziomu wymaga, żeby każda sekcja tak przeszła (najdłuższe czekanie: 1,3 s).
- **Testy danych (C6):** walidacja struktury, spawny i checkpointy nigdy w zasięgu zagrożeń (10 s symulacji), prześwit zacisków, zwężanie kanału, w blackoucie tylko znane typy zagrożeń, wylot pierwszej dyszy bez kabla w zasięgu pędu, pościg uzbrojony w szybie i zatrzymany przed zaworem, krewetki poza bryłami.
- **Czas przejścia (bot, bez czasu celowania):** S1 9,6 s · S2 24,2 s · S3 22,8 s · S4 15,3 s · S5 8,1 s ≈ 80 s. Z celowaniem (ok. 0,5–1 s na każdy z ~48 strzałów) wychodzi ok. 2 min, czyli górna granica celu — długości nie zmieniam przed ręcznym graniem.
- **Do ręcznego sprawdzenia (C7):** tor szybki rozwidlenia (bot go nie używa, bo wymaga krewetek), flipery w S3 (bot woli drabinkę półek), strzał w bok nad prawą dyszą w S3, odczucie tempa pościgu.

### Etap D (zrobione)
- **Skrypt poziomu:** `src/game/script/LevelScript.ts` (czysta logika) — triggery `start` / `above` / `enter` / `after` / `signal`, każdy raz, z krokami opóźnionymi `at`. Osobnej klasy `Cutscene` nie ma: przerywnik to trigger, którego kroki blokują sterowanie (`controls`), robią swoje w czasie i oddają sterowanie. Skrypt liczy się w czasie rzeczywistym (slow-mo celowania go nie spowalnia), a zegar przejścia nie biegnie, gdy sterowanie jest zablokowane.
- **Restart od checkpointu:** `resetTo(spawnY)` uznaje za odpalone wszystkie triggery minięte w drodze do tego punktu i natychmiast odtwarza ich trwałe skutki (stan stacji, drzwi, zaciemnienie, końcowe pozy naukowców, uzbrojenie pościgu); efekty chwilowe (wstrząs, bąbelki, podpowiedź, finał) pomija. CP2 = `LOCKDOWN`, szyb otwarty, pościg uzbrojony.
- **Stan stacji:** `src/game/script/StationState.ts` — `NOMINAL → ANOMALY → WARNING (BREACH / PRESSURE SURGE / HIGH VOLTAGE) → ALARM → BLACKOUT → ALARM (EMERGENCY POWER) → LOCKDOWN → CHASE → PURGE`; każdy stan ma tekst paneli, kolor, siłę podbarwienia i koguty.
- **Drzwi:** nowe pole `LevelDef.doors` (pokrywa zbiornika, gródź nad kieszenią, zawór = meta, właz w suficie). Kolidery dodaje runtime, skrypt je otwiera i zamyka, `DoorsView` animuje (pokrywa odskakuje, gródź chowa się w ścianę, zawór rozsuwa skrzydła). Bot trasy widzi drzwi zamknięte w chwili startu danej sekcji.
- **Pościg** ma flagę `requiresArm`: rusza dopiero po uzbrojeniu przez lockdown (walidacja pilnuje, że skrypt go uzbraja).
- **Dane:** `level1Script.ts` (`LEVEL1` = mapa + skrypt; tego używają scena i testy), `level1Backdrop.ts` (rozmieszczenie tła). Widok: `view/LabBackdropView.ts` — 5 okien z naukowcami (nocna warta, galeria ×3, technik na kładce, operator zasilania, główny badacz + młody badacz), 13 paneli statusu, zbiorniki `#04 #06 #07`, tuby `FEED`, bulaje, 8 kogutów (warstwa `worldDecor` nad ścianami, pod zaciemnieniem). Podbarwienie ekranu stanem stacji pulsuje w alarmie (łagodniej przy `prefers-reduced-motion`).
- **Prolog:** blokada → przygaśnięcie świateł i wstrząs → pokrywa odskakuje z bąbelkami (0,85 s) → sterowanie (1,25 s) → podpowiedź „Przeciągnij i puść” tylko raz w sesji. Bez prologu przy restartach i starcie z `#level1-sN`.
- **Lockdown:** wejście do kieszeni (y −9640) → `LOCKDOWN`, przycisk, młody badacz próbuje powstrzymać szefa, po 1,8 s gródź się otwiera i pościg zostaje uzbrojony; startuje po minięciu y −10260.
- **Finał:** przyssanie do zaworu → stop pościgu, `PURGE`, blokada sterowania, zawór i właz się otwierają, wyrzut w górę (1000 px/s, prowadzony do środka zaworu, bez przyssania), zoom 0,9, zatrzaśnięcie, wygaszenie do czerni, `complete`. Zapis w `src/save/progress.ts` (localStorage: ukończone, odblokowane, rekord czasu; rekord tylko z przejścia bez restartów i teleportów) i `LevelCompleteOverlay` (czas, skoki, krewetki, trafienia, rekord; „Powtórz” / „Dalej” → zaślepka Etapu 2 z powrotem do menu).
- **Inne:** woda kanału (`GreyboxWorldView.channel`) leży teraz pod warstwą `worldBack`, inaczej tło było niewidoczne. W trybie dev silnik jest dostępny jako `window.__engine` (smoke testy w przeglądarce).
- **Testy:** `LevelScript` + `StationState` (8), skrypt poziomu w runtime (9: prolog, blokada strzału, pokrywa, nastrój stacji, zaciemnienie, lockdown, gródź blokuje drogę, odtworzenie CP2, finał do `complete`), zapis postępu (4). Smoke test Playwright: prolog, sekcje, zaciemnienie, lockdown, CP2, finał i ekran ukończenia bez błędów w konsoli.

### Etap E (zrobione E1–E3, E4 pominięte)
- **E1 Trudność:** mnożnik tempa zagrożeń działa teraz na wszystko, co ma rytm: dysze, siatki, kable (także wahadło), zaciski, zagrożenia pulsujące piaskownicy i pościg. Pościg dostaje tylko połowę mnożnika (`CHASE_DIFFICULTY_SHARE = 0,5`: łatwy ×0,9, trudny ×1,125), bo jego tempo jest blisko tempa sprawnego gracza. Telegraph nigdy nie schodzi poniżej 0,5 s (bez zmian). HP i odnawianie atramentu działały już wcześniej. Bot przechodzi wszystkie sekcje na ×0,8 i ×1,25; test na stałe sprawdza szyb z pościgiem na trudnym.
- **E2 Teksty:** wszystkie teksty poziomu dla gracza są w i18n PL/EN. Panele stacji, `FEED`, numery zbiorników i `ABYSS-08` celowo zostają po angielsku (napisy ze świata gry). Test pilnuje, że oba języki mają ten sam zestaw kluczy i żaden tekst nie jest pusty.
- **E3 Audio:** nowe `SoundId` (dysza ×2, siatka ×3, czujnik, kabel ×2, zacisk ×2, pokrywa, zanik zasilania, syrena, gródź, zawór ×2, checkpoint) — tylko hooki, bez plików. Zagrożenia: `src/game/hazardSounds.ts` zamienia zmiany faz `CycleTimeline` na dźwięki, tylko dla zagrożeń w zasięgu ok. ekranu od gracza (`HEARING_RANGE` 520 px). Skrypt ma akcję `sfx` (pokrywa, zanik zasilania, syrena, gródź, zawór); start pościgu i checkpoint grają z hooków sceny.
- **E4:** pominięte. Istniejące zachowanie zostaje: przy systemowym `prefers-reduced-motion` zaciemnienie zapada płynnie zamiast migać, a pulsowanie alarmu i wstrząsy są słabsze.

### Etap F (zrobione F1–F2, F3 w części automatycznej)
- **F1:** typecheck, 147 testów (21 plików) i build przechodzą.
- **F2:** `npm run smoke` (`scripts/smoke-level1.mjs`) uruchamia własny serwer Vite i Playwright, a potem sprawdza:
  - prolog;
  - prawdziwe strzały myszą;
  - stany stacji w sekcjach 1–5;
  - pościg, złapanie i restart na CP2;
  - finał, podsumowanie, zapis postępu i „Zagraj ponownie”;
  - brak błędów w konsoli.
  
  Zrzuty ekranu trafiają do `smoke-output/` (w .gitignore). Smoke wykrył przycięty komunikat porażki na wąskim ekranie; poprawione zawijaniem tekstu (`wordWrap`).
- **F3 (automatycznie):** `routeReplay` mierzy teraz `minChaseGap` (najmniejszy dystans do grodzi) i przyjmuje `aimDelayS` (czas celowania przed każdym strzałem, jak u człowieka). Przy `CHASE_BASE_SPEED` 170 pościg był za łagodny: bot bez celowania miał ~480 px zapasu, więc wskaźnik bliskości (300 px) nigdy się nie pojawiał. Po zmianie na **200** najmniejszy dystans w S5 (px; X = złapany):

  | Trudność | 0 s celowania | 0,4 s | 0,6 s | 0,8 s |
  | :-- | --: | --: | --: | --: |
  | ×0,8 | 482 | 380 | 351 | 293 |
  | ×1 | 421 | 348 | 284 | 153 |
  | ×1,25 | 394 | 228 | 185 | X |

  Test `the chase presses a fluent climber without catching a careful one` pilnuje tych granic.
- **Czasy sekcji** (bot bez celowania): S1 ≈ 9,6 s, S2 ≈ 26 s, S3 ≈ 23 s, S4 ≈ 15 s, S5 ≈ 8 s. Razem ≈ 80 s; z ludzkim celowaniem ≈ 2 min.
- **Do ręcznego strojenia** (C7/F3): siła dysz, odbicia membran, rytmy siatek i kabli. To wymaga grania „na czucie”.

### Poprawki po pierwszym playtescie
- **Utknięcie bez atramentu:** membrany odnawiają atrament przy każdym odbiciu; po 1 s bezruchu bez atramentu (np. na szkle) pojawia się rezerwa na jeden strzał (`STRANDED_*` w `PHYSICS_CONSTANTS`, pulsowanie paska); w HUD jest przycisk ↻ (restart od checkpointu) dla telefonów.
- **Blackout:** strefa wydłużona z ~540 do ~1120 px (obejmuje slalom siatek i kaskadę membran).
- **Szyb z pościgiem:** +1600 px (łącznie 4000 px) — lustrzana kopia pierwszego odcinka (dysze, bramki, membrany, zaciski, krewetki) wstawiona przed finałowym ciągiem; `CHASE_START_GAP` 520 → 400. Bot przechodzi szyb na wszystkich trudnościach.

### Etap G — Rozszerzenie: czujnik grupowy, śluza i Hala Maszyn (zrobione)
- [x] **G1** Czujnik grupowy (`entities/hazards/GroupSensor`, `LevelDef.sensors`, `NetArmDef.group`, `ZoneDef.group`). Chmura atramentu przy czujniku wyłącza całą grupę: ramiona (`NetArm.shutDown`) i prądy kierunkowe, do restartu. Widok: soczewka na płycie, kable do ramion. Walidacja: każdy czujnik coś steruje, każda grupa ma czujnik.
- [x] **G2** Sekcja 2: czujnik przeniesiony spod łapy siatki na półkę przed parą siatek. Steruje trzema ramionami (`LAB_GROUP`). Podpowiedź w zatrzymanym kadrze wskazuje nowy czujnik.
- [x] **G3** Sekcja 3b „Hala Maszyn” (`machine-hall`, 2350–2270 m, 2400 px), wstawiona między Sekcje 3 i 4 (Sekcje 4–5 przesunięte o 2400 px):
  - śluza z dolnymi i górnymi drzwiami, a w jej trakcie krótka blokada sterowania;
  - kamera oddala się trwale (`zoom` nie jest już akcją przejściową) i wraca na szczycie hali;
  - 10 ramion w śliskich obudowach i prąd zasysający w dół (260);
  - czujnik grupowy na ~2/3 wysokości;
  - checkpointy w śluzie i na początku Sekcji 4.
- [x] **G4** Bot trasy: drzwi liczone w stanie, w jakim gracz je zastaje (`closedDoorsAt`); prądy kierunkowe w świecie bota; replay ignoruje czujniki (dowodzi przejezdności przy działających maszynach).
- [x] **G5** Testy (157) i smoke rozszerzone o czujniki, śluzę i halę; designy Etapu 1 zaktualizowane.
- [ ] **G6** Do ręcznego strojenia: siła zasysania, gęstość ramion, położenie półek; animacje (komentarze `TODO(animacje)` w `NetArm`, `LabHazardsView`, `GreyboxWorldView`, `level1Script`).
