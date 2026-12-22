# CLAUDE.md

Minimalne wytyczne dla agentów pracujących nad projektem **Ucieczka z Głębin** (TypeScript + Vite). Szczegółowe plany: `implementation-plans/` (ostatni: `15-trzy-etapy-i-porzadki.md`). Gra ma trzy gotowe etapy i kończy się na rafie; głębokości etapów trzyma `levels/stageDepths.ts`.

## Stos technologiczny i skille

- **Gra i rendering:** PixiJS v8 (`pixi.js`) — przed pisaniem lub zmianą kodu PixiJS zapoznaj się ze skillem [pixijs](.claude/skills/pixijs/SKILL.md).
- **Animacje:** GSAP (`gsap`) — przed użyciem zapoznaj się ze skillem [gsap-core](.claude/skills/gsap-core/SKILL.md) (w razie potrzeby z pozostałymi `gsap-*`). Animacje **świata** idą na `GameplayScene.worldClock` (`AnimClock` — staje przy pauzie, podpowiedzi i debug), animacje **UI** na globalnej osi GSAP. Pluginy GSAP rejestruje tylko `anim/gsapSetup.ts`.
- **Grafika:** proceduralny wektor rysowany kodem i wypiekany do tekstur przez `TextureFactory` (każdy element pod kluczem `grupa/element/...`, origin rysunku = kotwica, żeby dało się go później podmienić). Rysowana oprawa (plan 06, w toku): plik `assets/drawn/<klucz>.svg` podmienia teksturę o tym kluczu (`art/drawnAssets.ts`, manifest budowany z plików); wersja z kodu zostaje zapasowa. Rysunki są zawsze włączone.
- **Dwa tryby grafiki:** **Basic** (greybox do testów mechaniki) i **Docelowa** (oprawa) — (`engine/viewMode`). Gracz dostaje zawsze Docelową; przełącznik w panelu pauzy i klawisz `V` są tylko w wersji testowej. Każdy nowy widok świata rejestruje się w `ViewSlots` jako `greybox` albo `art`; greybox zawsze musi być grywalny.
- **Kolory:** globalne tokeny w `art/palette.ts` (UI, bohater, generyczne powierzchnie i przeszkody), kolory poziomu w jego `art/*Palette.ts` (Poziom 1: `labPalette.ts`). Nie wpisuj kolorów „na sztywno” w widokach oprawy. Wyjątki: widoki greybox i debug (płaskie kolory testowe), kolory skórek bohatera (`game/entities/skins.ts`) oraz `StationState` (kolory paneli stacji).
- **Urządzenie docelowe (minimum):** Samsung Galaxy S20 FE (412×915 CSS px, DPR 2,625 obcinane do 2, ekran 120 Hz).

## Struktura folderów (`src/`)

Zależności idą w dół: Elementy map (`rect`, `sticky`, `slick`, ściany) są w `game/level/mapKit.ts`. `game/`, `physics/`, `engine/` to czysta logika bez widoków; `render/` i `scenes/` rysują; `levels/` składa poziom z danych i widoków.

- `engine/` — rdzeń (`Engine`, `Scene`, `Camera`, `InputManager`, `FrameGate`, `difficulty`, `viewMode`). `physics/` — fizyka i kolizje. `anim/` — `AnimClock`, `motion`, `gsapSetup`. `audio/`, `vfx/` (cząsteczki, `WorldVfx`), `save/` (postęp w localStorage), `i18n/`.
- `game/` — logika rozgrywki **bez PixiJS**: `GameplayRuntime` (symulacja), `entities/` (Player, Shrimp, skórki), `ghost/` (nagranie biegu i jego odtwarzanie), `hazards/` (dysze, siatki, kable, zaciski, czujnik grupowy, pościg grodzi, ruchome platformy `MovingPlatform`, `CycleTimeline`), `enemies/`, `level/` (`LevelDef`, walidacja, checkpointy, mapowanie głębokości), `bots/` (`reachability`, `routeReplay` — boty przejezdności), `script/` (`LevelScript`, `StationState`). `light/` (Poziom 2: pola światła i ciemności, `collectLights` — lista świateł dla maski), `trench/` (`TrenchSystems`: meduzy, żabnice, spadające kamienie, błyski atramentu, ciemność i aura Poziomu 2).
- `render/` — wspólne widoki świata: `hero/` (`PlayerView`, `HeroFx`, `HeroRig` — rig ośmiornicy), `world/` (greybox świata i przeszkód, drzwi, pościg, blackout), `looks/` (czyste mapowania z testami, `ViewSlots`, `worldBand`), `contracts/` (`HazardArt`, `SurfacesArt`, `ChaseArt`, `DoorArt` — interfejsy widoków oprawy, które implementuje poziom).
- `scenes/gameplay/` — `GameplayScene` (baza scen poziomów), `StageScene` (baza poziomów fabularnych: ekran porażki i podsumowanie, podpowiedzi, checkpointy, zapis wyniku) i pomocnicy: `GameplayCamera`, `GameplayChrome` (HUD, pauza, podpowiedzi), `ArtHost` (widoki oprawy), `ScriptEffects`, `ScriptDirector` (wspólne akcje skryptu), `RuntimeFeedback` (reakcje na zdarzenia runtime), `GameplayKeys` (Escape dla wszystkich, reszta klawiszy tylko przy `DEBUG_TOOLS`), `GameplayPointer` (proca i wzrok za palcem), `GreyboxWorld` (wspólne widoki greybox, drzwi, blackout, pościg, dźwięki przeszkód), `AimView`. Hooki dla podklas: `onScriptAction`, `onFail`, `sectionName` itd.
- `ui/` — UI gry (napisy odświeżaj przy zmianie języka: scena woła `refreshTexts`, ekrany ustawiają teksty w `show`): `Hud`, `PillButton`, `PausePanel`, `FailOverlay`, `LevelCompleteOverlay`, `StartMenuOverlay`, `TipBubble`, `Toasts`.
- `art/` — tylko wspólna grafika: `palette`, `TextureFactory` (bake/atlas), `quality`, `heroTextures`, `lightTextures`, `uiTextures`, `drawnAssets`. Kolor palety jako CSS: `ui/css.ts`.
- `app/` — start aplikacji (`startScreen`, `routes` — adresy testowe przez hash, `Preloader`, fonty). `main.ts` tylko składa.
- `levels/` — `types.ts` (**kontrakt `LevelModule`**), `registry.ts` (`LEVELS`, `getLevel`, `createLevel`), `preloadStep.ts` (`bakeStep` — wypiekanie tekstur w preloaderze), `stageDepths` (głębokości etapów i pasek trasy), `level1-laboratorium/` (moduł Poziomu 1: `index.ts`, `Level1Laboratorium`, `data/` — mapa, skrypt, tło, paralaksa, szczeliny `level1Gaps.ts` i ich zawartość `level1Extensions.ts`; `art/` — generatory tekstur i `labPalette`; `view/` — widoki oprawy; `preload.ts`), `level2-row-oceaniczny/`, `level3-rafa/` (ten sam układ; `view/ReefHome` i `data/level3Home` to zakończenie gry).
- `devtools/` — `DebugOverlay`, `PerfMonitor`, `flags` (`DEBUG_TOOLS`: narzędzia testowe działają w dev, w buildzie `perf` i w podglądzie gałęzi na Vercelu, nigdy w opublikowanej grze).
- Poza `src/`: `assets/`, `public/` (manifest, ikony i obrazek linku, robi je `scripts/make-icons.mjs`), `scripts/` (`smoke/`, `perf-level1.mjs`), `designs/`, `implementation-plans/`.

## Wydłużanie poziomu (szczeliny)

Mapa Poziomu 1 jest zapisana w pierwotnych współrzędnych, a `level1Gaps.ts` mówi, gdzie wstawić dodatkowe px (`levelShift.ts`: wszystko wyżej przesuwa się, ściany się rozciągają, tło i paralaksa też). Zawartość wstawionego odcinka pisz w `level1Extensions.ts` we współrzędnych końcowych. Literały Y poza mapą (skrypt, testy, smoke) owijaj w `Y(...)`. Szczelinę umieszczaj w pustej wodzie między półkami, nigdy w środku półki. Każdy odcinek musi mieć trasę z samych przyczepnych półek (boty ignorują platformy, krewetki i czujniki).

## Jak dodać nowy poziom

1. Utwórz `src/levels/levelN-nazwa/` z danymi (`data/` — `LevelDef` + skrypt), sceną (podklasa `StageScene`) i ewentualnie `art/` (z własną paletą) oraz `view/` (widoki implementujące kontrakty z `render/contracts/`).
2. Wyeksportuj `LevelModule` w `index.ts` (`metadata`, `available: true`, `sectionCount`, `create`, opcjonalnie `preload`), dopisz go w `levels/registry.ts`, w `LevelId` i w `stageDepths.ts`, a poprzedniemu etapowi ustaw `next`.
3. Dla poziomu z przeszkodami dopisz testy przejezdności (`*.slow.test.ts`, boty z `game/bots`) i test mapy (`validateLevel`).

## Testy i narzędzia

- **Testy jednostkowe:** Vitest, w katalogach `__tests__` obok kodu. `npm test` (≈5 s) pomija testy wolne (`*.slow.test.ts`); `npm run test:slow` (≈150 s, boty przejezdności: Poziom 1 w plikach `level1Route.*`, które idą równolegle, oraz odcinki Poziomu 2 z samymi półkami przez `stretchBetween`; `findPlayableRoute` próbuje kilku ustawień wyszukiwania, bo pierwsza trasa bota bywa krucha) uruchamiaj **tylko** po zmianach w danych poziomu, fizyce, `game/hazards` lub `game/bots`. `npm run check` = `typecheck` + `test` z krótkim raportem.
- Przed zakończeniem pracy uruchom `npm run typecheck` i `npm test` (a przy zmianach wymienionych wyżej także `npm run test:slow`).
- **Po skończonym zadaniu zawsze merguj do `main`:** zatwierdź zmiany na gałęzi roboczej, wypchnij ją, a potem zmerguj do `main` i wypchnij `main`. Nie zostawiaj zakończonej pracy tylko na gałęzi.
- **Smoke w przeglądarce** (Playwright): `npm run smoke` = `smoke:level` (przejście Etapu 1) + `smoke:level2` + `smoke:level3` (każdy checkpoint, porażka, zakończenie gry); można je puścić równolegle. Wspólna obsługa w `scripts/smoke/kit.mjs`. Wynik to lista ✓/✗; zrzuty ekranu tylko z `--shots` (trafiają do `smoke-output/`) — nie oglądaj ich bez potrzeby.
- **Testy ręczne z graczem:** nie zadajemy technicznych pytań; w czacie podajemy krótką listę kroków prostym językiem polskim: gdzie wejść (w razie potrzeby adres `#levelN-cpM` w podglądzie gałęzi), co zrobić, na co patrzeć, co zgłosić i w której grafice (Basic do mechaniki, Docelowa do całości).
- **Wydajność:** `npm run perf` (build w trybie `perf` + Playwright z emulacją S20 FE i CPU ×4; raport w `perf-output/`). W buildach dev i `perf`: `F` — overlay wydajności (na telefonie parametr `?perf`), `Q` — preset jakości, `V` — greybox/oprawa.

## Grafika: zasady, żeby nie psuć

- Każda tekstura wypiekana przez `TextureFactory` pod kluczem `grupa/...`; widoki pokazują ją spritami (bez rysowania `Graphics` co klatkę poza greyboxem).
- Tekstury należą do fabryki: **nigdy `destroy(true)`** na spritach pokazujących teksturę ze wspólnego atlasu; widoki niszcz przez `destroy({ children: true })`, a tekstury zwalniaj `release` / `releaseAll(prefiks)`.
- Origin rysunku = kotwica tekstury (`anchorFor`), więc podmiana na rysunek nie przesuwa elementu.
- **Rysunki SVG** (`assets/drawn/`): `viewBox` = ramka tekstury z kodu (te same wymiary i punkt (0, 0)), `width`/`height` ok. ×8 ramki (max 4096). Styl z pilota: światło z lewej góry, 3 tony + jasny rant, ciemna dolna/prawa krawędź, nic cieńszego niż ~1 px świata. Elementy barwione w widoku (tło, ekrany, lampki) rysuj w bieli i szarościach. W 9-slice wzór tylko w narożnikach, środek i krawędzie jednolite. Kolory z palet.

## Aktualizacja tego pliku

W przypadku zmian architektonicznych (nowe moduły, zmiana struktury folderów lub głównych bibliotek) agent może poprawiać `CLAUDE.md`, **po uprzednim zapytaniu użytkownika o zgodę**. Plik trzymaj krótki: opisuj foldery i zasady, nie wylicz każdego pliku.
