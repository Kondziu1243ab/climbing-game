# Plan implementacji 04 — refaktor po planie 03: struktura, Playground, Studio (assety + animacje), narzędzia

## Context

Plan 03 (oprawa Etapu 1) jest zaimplementowany. Przy okazji narosło sporo bałaganu:

**Playground**
- Wybór poziomu z przyciskiem „Uruchom” nie ma sensu: działa tylko poziom 1, a do gry i tak wchodzi się z ekranu startowego.
- „Poligon Etapu 1” wisi jako osobny przycisk.
- Lista testów nie jest powiązana z poziomem.

**Galeria oprawy**
- Ma puste zakładki („wkrótce”: przeszkody, VFX).
- Ma zbędne „Audio” i próbkowe „Tekstury”.
- Brakuje przeglądarki wszystkich assetów i animacji.

**Kod**
- Poziom-1-specyficzna grafika siedzi we wspólnym `art/`.
- Widoki Pixi siedzą w `entities/` (logika).
- `GameplayScene` ma 1234 linie.
- Poziom dodaje się przez `switch` w `LevelManager` i 3 skopiowane klasy-zaślepki.
- Ten sam zestaw 7 widoków przeszkód jest zbudowany dwa razy (`Level1Laboratorium` i `PhysicsSandboxScene`).
- `HelloWorldScene` to martwy kod.

**Testy**
- `npm test` trwa ~43 s, z czego 41,7 s to boty przejezdności w `level1Map.test.ts`.

**Decyzje użytkownika (AskUserQuestion)**
- Playground = Ustawienia + Galeria + Testy + Piaskownica fizyki. Poligon Etapu 1 przechodzi do Listy testów, do grupy „Poziom 1”.
- Lista testów zaczyna się od wyboru poziomu.
- **Pełna przebudowa struktury**, łącznie z podziałem `GameplayScene`.
- Tło w panelu assetów = prawdziwe tło gry wybranej sekcji. Wyłączone tło = białe.

**Zasady z pamięci projektu (wiążące)**
- Grafika zostaje proceduralna, rysowane assety dopiero w następnej dużej wersji. Każdy element musi mieć klucz do podmiany.
- Testy ręczne opisujemy jako wpisy na liście testów (prostym językiem), nie jako pytania w czacie.

**Cel:** czysta baza pod kolejne poziomy:
- jeden moduł poziomu = dane + skrypt + widoki + testy ręczne + katalog do Studia;
- Studio do przeglądania assetów i animacji;
- szybsze testy;
- aktualny `CLAUDE.md`.

Rozgrywka się nie zmienia. Pracuję na gałęzi `claude/modest-curie-l4c9u0`, z commitem po każdym etapie. Na początku zapisuję ten plan jako `implementation-plans/04-refaktor-struktura-studio-narzedzia.md` (po polsku, w stylu planów 01–03, z checklistą etapów).

---

## Etap A — Struktura katalogów (pełna przebudowa, bez zmiany działania)

Przenosimy pliki przez `git mv`, żeby zachować historię. Importy poprawiamy, a po każdym kroku uruchamiamy `npm run typecheck` i `npm test`.

### Docelowe drzewo `src/`

```
main.ts                  tylko bootstrap
app/                     routes.ts (tabela hash → scena, z main.ts), startScreen, Preloader, fontLoader, fonts
engine/ physics/ anim/ audio/ vfx/ save/ i18n/   bez zmian
game/                    czysta logika, bez PixiJS
  entities/              Player, Shrimp, heroLook, skins (z entities/)
  hazards/               BubbleJet, NetArm, LiveWire, SideClamp, InkCloud, GroupSensor, BulkheadChase, CycleTimeline, easing
  enemies/               PatrolEnemy, PulsingHazard
  level/                 LevelDef, levelValidation, checkpoints, depthMapping, knockback
  bots/                  reachability, routeReplay
  script/                LevelScript, StationState
  GameplayRuntime.ts, hazardSounds.ts
render/                  wspólne widoki świata (PixiJS), używane przez każdy poziom
  hero/                  PlayerView, HeroFx, HeroRig (dawny ui/OctopusPreview)
  world/                 GreyboxWorldView, HazardsGreyboxView (dawny LabHazardsView: mechaniki są wspólne),
                         DoorsView, ChaseView, ChaseArtView, BlackoutOverlay, HitFlash, TrajectoryArt, TrajectoryDots
  looks/                 czyste mapowania z testami: hazardVisuals, chaseLook, hudLooks, wireShape, worldBand, viewSlots
  contracts.ts           HazardArt, SurfacesArt, DoorArt (dawne hazardArt.ts, surfacesArt.ts, typ DoorArt)
scenes/gameplay/         GameplayScene po podziale (Etap B)
ui/                      UI gry: Hud, PillButton, FailOverlay, LevelCompleteOverlay, PausePanel, StartMenuOverlay,
                         TipBubble, Toasts, SectionCard, ShotHintView
art/                     tylko wspólne: palette (tokeny globalne), TextureFactory, atlasPacking, quality,
                         heroTextures, uiTextures, lightTextures, drawnAssets (nowy, Etap D)
devtools/                Playground, studio/ (Etap D), playtests/ (BugTestScene + typy), PhysicsSandboxScene,
                         DebugOverlay, PerfMonitor, frameStats, flags (dawne debug/)
levels/
  types.ts               LevelModule (niżej)
  registry.ts            LEVELS: LevelModule[] (zastępuje LevelManager i LEVEL_ORDER)
  PlaceholderLevel.ts    jedna klasa zaślepki zamiast trzech kopii (poziomy 2–4)
  level1-laboratorium/
    index.ts             LEVEL1_MODULE
    Level1Laboratorium.ts
    data/                level1Map, level1Script, level1Backdrop, level1Parallax, labConstants (z entities/hazards)
    art/                 tekstury laboratorium: backdrop, door, fauna, finale, frame, hazard, scientist, sensor,
                         shaft, surface, tank, window, wire + labPalette (sekcje i światło stacji laboratorium)
    view/                jak dziś + labHazardArt.ts (Etap B)
    polygon/             labMechanicsMap (z levels/sandbox)
    playtests.ts         wpisy testów ręcznych poziomu 1 (Etap C)
    studio.ts            katalog assetów i animacji poziomu 1 (Etap D)
    preload.ts
  sandbox/               sandboxMap (piaskownica fizyki, wspólna)
```

### Kontrakt `LevelModule` (`levels/types.ts`)

Dzięki niemu dodanie poziomu to dopisanie modułu do `registry.ts`, bez zmian w Playground, liście testów i Studiu.

```ts
interface LevelModule {
  metadata: LevelMetadata;
  available: boolean;                      // false = zaślepka „wkrótce”
  create(engine, opts: LevelLaunch): Scene;
  // LevelLaunch = { onBack, startSection?, viewMode?, onNext?, startMenu? }
  preload?(engine): PreloadStep;
  playtests?: readonly Playtest[];
  polygon?(engine, onBack): Scene;         // stanowisko mechanik w liście testów
  studio?: LevelStudio;                    // Etap D
}
```

- Konstruktor `Level1Laboratorium` dostaje obiekt opcji zamiast 6 parametrów pozycyjnych.
- `main.ts` i `startScreen` korzystają z rejestru.

### Paleta

`art/palette.ts` zostaje z tokenami globalnymi:
- UI;
- `HERO_FX`;
- generyczne `HAZARD_PALETTE` i `SURFACE_PALETTE` (używa ich wspólny greybox);
- nowe `GREYBOX` i `DEV_UI`.

Do `level1-laboratorium/art/labPalette.ts` przechodzą `SECTION_PALETTES` i `STATION_LIGHT`.

Kolory zapisane na sztywno przenosimy do tokenów, według liczby wystąpień:

| Plik | Liczba kolorów |
| :-- | --: |
| `LabHazardsView` | 33 |
| `LabBackdropView` | 31 |
| `GreyboxWorldView` | 30 |
| `PlaygroundScene`, `BugTestScene`, `DebugOverlay`, `ChaseView`, `GameplayScene` | po kilka |

Kolory skórek (`skins.ts`, 44) to dane skórek, więc zostają w miejscu. Opisuję to jako wyjątek w `CLAUDE.md`.

### Do usunięcia

- `ui/HelloWorldScene.ts` (nieużywany);
- `levels/LevelManager.ts`;
- 3 klasy zaślepek poziomów 2–4.

---

## Etap B — Podział `GameplayScene` i wspólne fabryki widoków

`scenes/gameplay/GameplayScene.ts` zostaje jako orkiestrator, około 400 linii. Wydzielamy z niego klasy z wąskim API.

| Moduł | Zakres | Źródło w dzisiejszym pliku |
| :-- | :-- | :-- |
| `GameplayCamera.ts` | `zoomState`, `beatCam`, `menuCam`, `chaseFrame`, `leanBeat`, `viewScale`, część `layout` dotycząca świata | pola i metody kamery |
| `GameplayChrome.ts` | HUD, przyciski ← i ↻, `PausePanel`, podpowiedź i komunikat (hint / message), toasty, karta sekcji, `TipBubble`, `setChromeAlpha`, układ HUD | pola UI, `showHint` / `showMessage` / `showTip` / `refreshTexts` |
| `ArtHost.ts` | rejestracja `useSurfacesArt` / `useHazardArt` / `useDoorArt`, warstwy art, `reset` / `update` / `destroy` widoków, `hazardArtKinds` | 513–533 i pętla w `onUpdate` |
| `ScriptEffects.ts` | wizualne skutki akcji skryptu: shake, migotanie świateł, bąbelki, bullet-time, blackout | `handleScriptAction`, `flickerLights`, `burstBubbles`, `playBulletTime` |
| `AimController.ts` | wskaźnik, trajektoria, wskaźnik siły naciągu | `handlePointer*`, `drawPullIndicator` |

**Hooki dla podklas zostają bez zmian** (`onScriptAction`, `onFail`, `sectionName`…), więc `Level1Laboratorium` i piaskownica zmieniają się tylko w importach.

**Wspólna fabryka przeszkód:** `levels/level1-laboratorium/view/labHazardArt.ts` z funkcją `createLabHazardArt(runtime, textures, clock, vfx, opts)`. Zwraca widoki Jet, NetArm, InkCloud, Clamp, Wire, Sensor i Fauna. Używają jej zarówno `Level1Laboratorium`, jak i poligon, więc znika duplikacja.

---

## Etap C — Playground i lista testów per poziom

### `devtools/Playground.ts`
- Zostają: tytuł, ← (do ekranu startowego), rozwijane Ustawienia (bez zmian) i 3 duże przyciski: **Studio oprawy**, **Lista testów (n otwartych)**, **Piaskownica fizyki**.
- Znika wybór poziomu z „Uruchom” i przycisk Poligonu.

### Lista testów (`devtools/playtests/`)
- `BugTest` dostaje pole `level: LevelId`. Wpisy przenosimy do `levels/level1-laboratorium/playtests.ts`, a `bugTests.ts` zostaje jako typy i zapis „zrobione”.
- `startSection` znaczy teraz „sekcja tego poziomu”.

### `PlaytestScene` (dawny `BugTestScene`)
1. **Ekran wyboru poziomu.** Lista modułów z rejestru: Poziom 1 z licznikiem otwartych testów, poziomy 2–4 wyszarzone z napisem „wkrótce”.
2. **Strona poziomu**, od góry:
   - przycisk **„Poligon mechanik”**, jeśli moduł ma `polygon` (dla poziomu 1 jest to dawny `#lab-sandbox`);
   - grupa „Testy funkcji (Basic)”;
   - grupa „Pełne testy etapów” z wyborem grafiki, jak dziś.
3. Start testu: `module.create(engine, { startSection, viewMode, onBack })`. Powrót wraca na tę samą stronę z otwartą kartą.

Hashe:
- `#tests` otwiera wybór poziomu, `#tests-level1` stronę poziomu 1;
- `#lab-sandbox` zostaje jako skrót.

Testy `ui/__tests__/bugTests.test.ts` przenosimy i rozszerzamy: każdy wpis ma poziom z rejestru i sekcję w zakresie tego poziomu.

---

## Etap D — Studio oprawy (zastępuje `ArtGalleryScene`)

`devtools/studio/StudioScene.ts` przejmuje ze starej galerii wspólną ramę (nagłówek, zakładki, przewijanie, maska, `AnimClock` z 1× / ¼× / ❚❚). Każda zakładka to osobny plik `devtools/studio/tabs/*.ts`, a nie jedna klasa na 836 linii.

**Zakładki:** Assety · Animacje · Bohater · Paleta.
- Usuwamy: Audio, Ruch (pokaz easingów idzie do Animacji jako grupa „Easingi”), Tekstury (próbka), puste „Przeszkody” i „VFX”.
- Hash: `#studio-<zakładka>`. `#art-gallery*` przekierowuje na Studio.

### D1. Rejestr assetów

**`TextureFactory`**
- Nowe `entries(prefix?)`: iteruje po `[klucz, tekstura]` (bake i kawałki atlasów). Dzięki temu lista assetów powstaje z prawdziwych kluczy gry i nie ma osobnej listy do utrzymywania.
- Nowe `ownerOf(key)`: atlas albo bake.

**`LevelStudio.assetSets`** w `levels/level1-laboratorium/studio.ts`
- Lista `{ group, label, build(factory) }`, która wywołuje istniejące generatory:
  - `hazardTextures`, `surfaceTextures`, `backdropTextures`, `doorTextures`, `scientistTextures`, `windowTextures`, `tankTextures`, `finaleTextures`, `shaftTextures`, `frameTextures`, `faunaTextures`, `sensorTextures`, `wireTextures`, `lightTextures`;
  - warianty dynamiczne: każdy `signTexture(tekst)` z `level1Backdrop`, każdy `placardTexture(ikona)`, `tentacleStrip(skórka, a/b)` dla każdej skórki.
- Grupy wspólne (bohater, UI) dostarcza `art/sharedStudio.ts`.
- Dzięki temu poziom 2 dopisze tylko swój `studio.ts`.

### D2. Zakładka Assety (`AssetsTab.ts`)

**Pasek u góry:**
- chipy grup (Wszystko, Bohater, Powierzchnie, Przeszkody, Tło, Naukowcy, Drzwi, Światło, Fauna, Zbiornik, Finał, UI);
- przełącznik poziomu (z rejestru, gdy będzie więcej poziomów);
- przełącznik **Tło**: wyłączone = białe, włączone = tło gry;
- wybór sekcji (Kwarantanna … Szyb);
- przełącznik **Kod / Rysowane**.

**Siatka kart:** miniatura dopasowana do komórki, nazwa, klucz i rozmiar w px.

**Widok szczegółu (po dotknięciu karty):**
- asset na środku;
- skala 1× / 2× / 4×;
- krzyżyk w punkcie zakotwiczenia (origin rysunku);
- ramka granic;
- strzałki ← → do poprzedniego i następnego assetu.

**Tło gry:** `LevelStudio.backdrop(sectionIndex, width, height)` zwraca kontener. Dla poziomu 1 to gradient wody z `labPalette` plus `LabParallaxView` ustawiony na środek wybranej sekcji (statyczna kamera, `update` z pasmem tej sekcji). Dzięki temu Studio nie zna szczegółów poziomu.

**Kod / Rysowane:**
- Nowy `art/drawnAssets.ts`: manifest `klucz → plik` (na razie pusty) i `drawnTexture(key)`, który zwraca `null`, dopóki pliku nie ma.
- W trybie „Rysowane” karta pokazuje teksturę z manifestu albo **placeholder**: kreskowany prostokąt w kolorze z palety `DEV_UI`, tego samego rozmiaru i z tą samą kotwicą co wersja z kodu, z napisem „brak rysunku”.
- Licznik w nagłówku: „rysowane: 0 / N”.
- To jest szkielet pod Etap Q. Gra nadal używa kodu.

### D3. Zakładka Animacje (`AnimationsTab.ts`)

Lista grup, a w każdej karty z podglądem w ramce. Kartę można odtwarzać w pętli albo raz (▶ / ↻), na zegarze Studia (1× / ¼× / pauza).

**Logika i widoki:**
- Przeszkody działają na **prawdziwej logice** z `game/hazards`: w każdej klatce wołamy `update(dt)`. Definicje bierzemy z `LEVEL1` (pierwszy egzemplarz każdego wariantu, przesunięty do lokalnego układu karty).
- Rysuje je **prawdziwy widok art** z `createLabHazardArt` z pasmem `ALL_WORLD`.
- Wspólny `WorldVfx` dla cząsteczek.

**Katalog:** `LevelStudio.animations: AnimationEntry[]` w `levels/level1-laboratorium/studio.ts`, każda pozycja w postaci `{ group, label, mount(ctx) → { update(dt), replay(), destroy() } }`.

| Grupa | Animacje |
| :-- | :-- |
| Sceny z naukowcami | Każda scena ze skryptu z prawdziwymi przesunięciami `at`, odtwarzana przez `LabWindowsView.react` w swoim oknie: **Nocna warta** (`s1-notice`), **Galeria** (stuka + klika panel + młody się cofa), **Technik** (`runLevers`), **Operator hali** (`slamConsole`), **Operator: blackout** (`cutPower`), **Szef i młody badacz** (`pressButton` + `restrain`). Do tego przełącznik „poza końcowa (restart)”. Listę bierzemy z `LEVEL1_SCRIPT` (triggery z krokami `scientist`), więc nowa scena pojawi się sama. |
| Ruchome przeszkody | dysza ciągła, dysza pulsacyjna, siatka laboratorium, ramię hali, kabel zwisający / bramka / wahadło, zacisk, chmura atramentu, czujnik grupowy z przyciskiem „trafienie atramentem” (wyłącza ramiona), gródź pościgu |
| Drzwi i maszyny | pokrywa zbiornika (prolog), śluza (cykl dolne → górne drzwi), gródź szybu, zawór finału, wentylatory i prąd hali |
| Efekty | bąbelki, rozprysk atramentu, iskry, para, pierścienie (emitery z `vfx/emitters`) |
| Easingi | dawna zakładka „Ruch” (telegraph, rattle, limpDrop, netShoot) |

### D4. Bohater i Paleta

- **Bohater:** przenosimy dzisiejszy `buildHero` bez zmian zachowania do `HeroTab.ts`, z wybieraną skórką.
- **Paleta:** przenosimy `buildPalette` do `PaletteTab.ts`, z podziałem na globalną i poziomu.

### D5. Wydajność Studia

- Karty poza widokiem przewijania mają `visible = false` i nie dostają `update`.
- Zakładka niszczy swoje widoki przy zmianie.
- Tekstury gry zostają w fabryce (te same klucze co w grze), a Studio zwalnia tylko swoje `studio/*`, czyli placeholdery.

---

## Etap E — Narzędzia testowe i deweloperskie (czas i tokeny)

### Vitest

Boty przejezdności przenosimy do `level1Map.route.slow.test.ts`.

| Skrypt | Co uruchamia | Czas |
| :-- | :-- | :-- |
| `npm test` | wszystko poza `*.slow.test.ts` | ~3 s zamiast 43 s |
| `npm run test:slow` | tylko testy wolne | ~40 s |
| `npm run check` | `typecheck` + `test`, zwięzły reporter `dot` | — |

W `CLAUDE.md` zapiszemy zasadę: `test:slow` uruchamiamy tylko po zmianach w danych poziomu, fizyce, `game/hazards` albo `game/bots`.

### Smoke

`smoke-level1.mjs` dzielimy:
- `scripts/smoke/level.mjs` — dzisiejszy przebieg poziomu;
- `scripts/smoke/devtools.mjs` (nowy):
  - Playground;
  - lista testów (wybór poziomu → strona poziomu 1 → start i powrót);
  - Studio: każda zakładka, każda grupa assetów w trybach białe / tło / rysowane, każda animacja zamontowana i zniszczona;
  - kontrola, że nie ma błędów konsoli ani wycieku tekstur `studio/*`.

Zmiany wspólne dla obu skryptów:
- **Zrzuty ekranu tylko z flagą `--shots`**. Domyślnie skrypt wypisuje zwięzłe ✓ / ✗, więc agent nie czyta obrazków bez potrzeby. Z flagą zrzuty idą do `smoke-output/`.
- `npm run smoke` = oba skrypty, `npm run smoke:level` / `npm run smoke:devtools` osobno.

### Pozostałe

- **Perf:** bez zmian funkcjonalnych, tylko ścieżki w `scripts/`. Pozostaje pozycja Z1 z planu 03.
- **Bundle:** `devtools/` ładowane przez dynamiczny `import()` (Playground, Studio, lista testów, piaskownice). Główny chunk gry robi się mniejszy, a Playground dalej działa na telefonie.

---

## Etap F — Przegląd grafiki i rysowania, `CLAUDE.md`, raport

### Przegląd grafiki

Sprawdzam i poprawiam to, co znajdę, a resztę wpisuję do raportu w planie 04.

1. Każdy generator `*Textures` ma klucze `poziom/element/…` i zwraca tekstury z fabryki. Szukam rysunków „tylko z kodu” bez klucza, czyli `Graphics` rysowanego w widoku co klatkę poza greyboxem.
2. Kotwice: origin rysunku zgadza się z `anchorFor`. Sprawdzamy to wizualnie krzyżykiem w Studiu, a dla kilku kawałków atlasu dodajemy test jednostkowy.
3. Niszczenie: nigdzie `destroy(true)` na spritach ze wspólnego atlasu (grep). Widoki niszczone przez `destroy({ children: true })`. `releaseAll` per prefiks poziomu przy wyjściu z poziomu.
4. Kolory: wyłącznie z palet (Etap A), z wyjątkiem skórek.
5. Lista „Pitfalls that fail silently” ze skilla `pixijs` dla `NineSliceSprite`, `MeshRope`, `ParticleContainer` i `generateTexture` w zmienionych plikach.

### `CLAUDE.md`

Użytkownik prosi o weryfikację, co traktuję jako zgodę na zmiany. Zakres:
- nowe drzewo;
- kontrakt `LevelModule` i przepis **„Jak dodać nowy poziom”** (5 kroków: dane, skrypt, widoki, `playtests`, `studio`, wpis w `registry`);
- Studio zamiast galerii;
- lista testów per poziom;
- skrypty `test` / `test:slow` / `check` / `smoke`, z zasadą kiedy który uruchamiać;
- zasada palet (globalna + poziomu);
- `drawnAssets` jako miejsce na rysunki z Etapu Q.

Plik ma być krótszy niż dziś: opis folderów zamiast wyliczania każdego pliku.

### Raport w planie 04

Sekcja „Ocena struktury i rekomendacje na dalej”:
- co wydzielono do wspólnych modułów;
- co celowo zostało w poziomie 1 (grafika laboratorium);
- ryzyka (np. `GameplayRuntime` 593 linii, `LabWindowsView` 481 linii jako kolejni kandydaci do podziału);
- czasy testów przed i po.

### Wpisy na liście testów (zgodnie z pamięcią projektu)

Dwa nowe wpisy `feature` dla poziomu 1, prostym językiem:
- „Nowy Playground, lista testów i Studio: przejrzyj assety na białym i na tle, przełącz Kod/Rysowane, odpal każdą animację”;
- „Po refaktorze: przejdź etap 1 od początku do końca”, typu `stage`, w obu trybach grafiki.

---

## Kluczowe pliki

| Rola | Pliki |
| :-- | :-- |
| Do zmiany | `src/main.ts`, `src/ui/gameplay/GameplayScene.ts`, `src/levels/level1-laboratorium/Level1Laboratorium.ts`, `src/ui/PhysicsSandboxScene.ts`, `src/ui/PlaygroundScene.ts`, `src/ui/BugTestScene.ts`, `src/ui/bugTests.ts`, `src/art/TextureFactory.ts`, `src/art/palette.ts`, `src/levels/LevelManager.ts` → `registry.ts`, `src/ui/startScreen.ts`, `scripts/smoke-level1.mjs`, `package.json`, `CLAUDE.md` |
| Do podziału lub zastąpienia | `src/ui/ArtGalleryScene.ts` (836 linii) → `devtools/studio/*` |
| Do ponownego użycia | `AnimClock` (zegar Studia), `ViewSlots`, `ALL_WORLD` z `worldBand`, `LabWindowsView.react` / `reset`, `LabParallaxView`, `WorldVfx`, `PillButton`, logika przeszkód z `entities/hazards/*` (konstruktory `(id, def, speed)` i `update(dt)`), `LEVEL1` / `LEVEL1_SCRIPT` / `LEVEL1_BACKDROP` jako źródło definicji, `loadDoneTests` / `saveDoneTests` |

## Weryfikacja

1. Po każdym etapie: `npm run typecheck` i `npm test`, a po etapach A, B i E dodatkowo `npm run test:slow`. Wszystkie testy zielone, liczba testów co najmniej 319 (testy przenosimy, nie usuwamy).
2. `npm run smoke`: poziom 1 przechodzi tak jak przed refaktorem, a nowy `smoke:devtools` jest zielony. Raz z `--shots`: oglądam zrzuty Studia (assety na białym i na tle, placeholder „Rysowane”, karty animacji) i porównuję zrzuty poziomu z obecnymi.
3. `npm run build`: build przechodzi, a chunk `devtools` jest osobny.
4. Ręcznie, przez skill `run` / Playwright: otwieram `#studio-assets`, `#studio-animations`, `#tests` i `#tests-level1`, uruchamiam test z listy i wracam.
5. Na koniec commit per etap i push na `claude/modest-curie-l4c9u0`. Bez PR, chyba że użytkownik poprosi.

---

## Postęp

- [x] A — Struktura katalogów, `LevelModule`, paleta
- [x] B — Podział `GameplayScene`, `createLabHazardArt`
- [x] C — Playground i lista testów per poziom
- [x] D — Studio oprawy
- [x] E — Narzędzia testowe i deweloperskie
- [x] F — Przegląd grafiki, `CLAUDE.md`, raport

## Ocena struktury i rekomendacje na dalej

### Co wydzielono do wspólnych modułów
- **Kontrakt `LevelModule` + `levels/registry.ts`** zamiast `LevelManager` i trzech skopiowanych klas poziomów. Playground, lista testów i Studio czytają rejestr: nowy poziom = nowy moduł + wpis w rejestrze (przepis w `CLAUDE.md`).
- **`game/`** (czysta logika) oddzielone od **`render/`** (wspólne widoki) i **`scenes/`**. `GameplayScene` oddała kamerę, interfejs, widoki oprawy, efekty skryptu i celowanie pięciu pomocnikom.
- **`render/contracts/`** (`HazardArt`, `SurfacesArt`, `ChaseArt`): wspólny kod nie zna widoków laboratorium, a poziom je podpina.
- **`createLabHazardArt`**: jedna lista widoków przeszkód dla poziomu, poligonu i Studia (wcześniej zbudowana dwa razy).
- **`art/`** zawiera tylko wspólną grafikę; generatory tekstur laboratorium i `labPalette` przeszły do modułu poziomu.
- **Studio** (`devtools/studio/`) zastąpiło galerię: lista assetów czytana z `TextureFactory.entries()` (bez ręcznej listy), animacje na prawdziwej logice i widokach.

### Co celowo zostało w Poziomie 1
Grafika laboratorium (`levels/level1-laboratorium/art`, `view`), mapa, skrypt, tło, paralaksa, poligon mechanik, `LabWindowsView` i choreografie naukowców. Poziom 2 ma własną paletę i własne widoki; wspólne są kontrakty i mechaniki z `game/hazards`.

### Odchylenia od planu
- `render/contracts/` to cztery pliki (`hazardArt.ts`, `surfacesArt.ts`, `chaseArt.ts`, `doorArt.ts`), a nie jeden `contracts.ts`.
- `GameplayScene` ma 676 linii (cel był ~400, wcześniej 1234): oddała też `RuntimeFeedback` (wszystkie reakcje na zdarzenia runtime), `ScriptDirector`, `GameplayKeys`, `GameplayPointer` i `GreyboxWorld`. Zostały konstruktor (składanie pomocników), kolejność warstw, pętla i ~160 linii udokumentowanych hooków dla podklas — to celowe API, dalsze cięcie wymagałoby zmiany kontraktu z poziomami.
- Routing hashy jest w `app/routes.ts`; `main.ts` tylko składa grę.
- `OctopusPreview` → `HeroRig`, `LabHazardsView` → `HazardsGreyboxView` (nazwy zgodne z planem).
- Kolory w widokach greybox/debug i skórki bohatera zostały poza regułą palety (opisane w `CLAUDE.md`). Do `UI_PALETTE` przeniesiono kolory przycisków, dymka i komunikatów. Zostały jeszcze: `StationState` (8 kolorów paneli) i `LabBackdropView` (greybox tła, 38 kolorów).
- Zakładka „Drzwi i maszyny” w Studiu ma pokrywę zbiornika, śluzę (cykl dolne → górne drzwi), gródź szybu, zawór i właz; pościg grodzi i chmura atramentu są w grupie „Przeszkody” (dodane po pierwszym przeglądzie). Studio ma 31 animacji.

### Ryzyka i kandydaci do podziału
- `GameplayRuntime` (≈590 linii) łączy fizykę, zagrożenia, skrypt i pościg.
- `LabWindowsView` (≈480 linii) łączy pokoje, kable i reakcje naukowców.
- `GameplayScene` (≈680 linii, z czego ~160 to hooki) — kolejny krok tylko przy okazji Poziomu 2: hooki podklas w osobny interfejs, jeśli drugi poziom pokaże, które są naprawdę wspólne.
- Główny chunk (≈865 kB, 280 kB gzip) przekracza 500 kB: narzędzia już ładują się na żądanie, kolejny krok to osobny chunk dla `audio/musicSynth` i widoków laboratorium (po dodaniu poziomu 2 wystarczy podział według poziomu).
- Boty przejezdności rosną liniowo z liczbą poziomów (≈42 s dla Poziomu 1): każdy poziom trzyma je w swoim `*.slow.test.ts`.

### Czasy testów
| | Przed | Po |
| :-- | --: | --: |
| `npm test` | ≈43 s (319 testów) | ≈5 s (317 testów) |
| `npm run test:slow` | — | ≈42 s (9 testów, boty) |
| razem | 319 | 326 (+ testy Studia i `anchorFor`) |
| `npm run smoke` | jeden skrypt, zrzuty zawsze | poziom + narzędzia (≈50 s), zrzuty tylko z `--shots` |
