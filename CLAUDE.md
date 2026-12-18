# CLAUDE.md

Minimalne wytyczne dla agentów pracujących nad projektem **Ucieczka z Głębin** (TypeScript + Vite).

## Stos technologiczny i skille

- **Gra i rendering:** PixiJS v8 (`pixi.js`) — przed pisaniem lub zmianą kodu PixiJS zapoznaj się ze skillem [pixijs](.claude/skills/pixijs/SKILL.md).
- **Animacje:** GSAP (`gsap`) — do animacji używamy GSAP; przed użyciem zapoznaj się ze skillem [gsap-core](.claude/skills/gsap-core/SKILL.md) (oraz w razie potrzeby z pozostałymi skillami `gsap-*` w `.claude/skills/`). Animacje **świata** idą na `GameplayScene.worldClock` (`AnimClock` — staje przy pauzie, podpowiedzi i debug), animacje **UI** na globalnej osi GSAP. Pluginy GSAP rejestruje tylko `anim/gsapSetup.ts`.
- **Grafika:** proceduralny wektor rysowany kodem i wypiekany do tekstur przez `TextureFactory` (każdy element pod kluczem, żeby dało się go później podmienić). Rysowane assety odłożone do następnej dużej wersji (plan 03, Etap Q). Kolory tylko z `art/palette.ts`.
- **Dwa tryby grafiki:** **Basic** (greybox do testów mechaniki) i **Docelowa** (oprawa) — ustawienie gracza (`engine/viewMode`, Playground → Ustawienia → Grafika), w scenie klawisz `V`. Każdy nowy widok świata rejestruje się w `ViewSlots` jako `greybox` albo `art`; greybox zawsze musi być grywalny.
- **Urządzenie docelowe (minimum):** Samsung Galaxy S20 FE (412×915 CSS px, DPR 2,625 obcinane do 2, ekran 120 Hz).

## Testy

- **Testy jednostkowe:** Vitest (`npm test`) — testy leżą w katalogach `__tests__` obok testowanego kodu. Logika fizyki i encji (`physics/`, `entities/Player`) jest czystym TypeScriptem bez PixiJS, więc da się ją testować bez przeglądarki.
- Przed zakończeniem pracy uruchom `npm run typecheck` oraz `npm test`.
- **Testy ręczne z graczem:** nie zadajemy technicznych pytań w czacie — dopisujemy wpis do `ui/bugTests.ts` (Playground → TESTING → Lista testów). Dwie kategorie: `feature` (pojedyncze błędy i małe kawałki mechaniki, zawsze w grafice Basic) i `stage` (pełne wycinki etapu, oba tryby grafiki do wyboru przed startem).
- **Smoke w przeglądarce:** `npm run smoke` (Playwright: przejście Etapu 1, zrzuty do `smoke-output/`).
- **Wydajność:** `npm run perf` (build w trybie `perf` + Playwright z emulacją S20 FE i CPU ×4; raport w `perf-output/`). W buildach dev i `perf`: `F` — overlay wydajności (na telefonie parametr `?perf`), `Q` — preset jakości, `V` — greybox/oprawa.

## Struktura folderów

- `src/` — kod źródłowy gry:
  - `anim/` — warstwa animacji GSAP (`AnimClock` — zegar animacji świata, `motion` — reduced-motion przez `gsap.matchMedia`, `gsapSetup` — rejestracja pluginów i easingi projektu)
  - `art/` — oprawa graficzna bez widoków (`palette` — tokeny kolorów sekcji/stanów/zagrożeń/UI, `TextureFactory` — wypiekanie `Graphics` do tekstur i atlasów z kluczami i własnością tekstur, `atlasPacking`, `quality` — presety jakości high/low/auto; generatory tekstur pod kluczami: `heroTextures`, `surfaceTextures`, `backdropTextures`, `lightTextures`, `hazardTextures`, `tankTextures`, `scientistTextures`, `windowTextures`, `uiTextures`)
  - `debug/` — narzędzia debug (`PerfMonitor` — overlay i pomiar klatek, `frameStats`, `flags` — `DEBUG_TOOLS`)
  - `engine/` — rdzeń silnika (`Engine`, `Scene`, `Camera`, `InputManager`, `FrameGate` — limit 60 fps, `difficulty` — presety trudności z tempem pościgu, `viewMode` — tryb grafiki Basic/Docelowa)
  - `physics/` — fizyka, stałe i kolizje (`PhysicsWorld`, `collision`, `slingshot`)
  - `game/` — czysta logika rozgrywki bez PixiJS (`GameplayRuntime`, `LevelDef` — poziom jako dane, `checkpoints`, `depthMapping`, `levelValidation`, `knockback`, `reachability` — bot sprawdzający przejezdność trasy, `routeReplay` — odtworzenie trasy w runtime z zagrożeniami, `hazardSounds` — hooki dźwięków faz zagrożeń; `script/` — skrypt poziomu: `LevelScript` (triggery, sygnały runtime `finish` i `sensor:<grupa>`, przerywniki, odtwarzanie stanu przy restarcie) i `StationState` (nastrój stacji))
  - `entities/` — obiekty gry (`Player`, `PlayerView`, `HeroFx` — efekty bohatera, `Shrimp`, `enemies/`, `hazards/` — zagrożenia laboratorium: dysze, siatki, kable, zaciski, pościg grodzi, `GroupSensor` — czujnik grupowy wyłączający atramentem całą grupę ramion i prądów, `CycleTimeline`, `labConstants`)
  - `levels/` — zarządzanie poziomami (`LevelManager`) oraz poszczególne poziomy (`level1-laboratorium/` — mapa `level1Map`, skrypt `level1Script` (eksportuje `LEVEL1` = mapa + skrypt), tło `level1Backdrop`, paralaksa `level1Parallax` i widoki oprawy w `view/`: `LabSurfacesView`, `LabParallaxView`, `LabLighting`, `LabAmbientFx`, `TankView` (prolog), `hazards/` (`JetView`, `NetArmView`, `InkCloudView`), `scientists/` (`ScientistRig`, `scientistScenes` — choreografie reakcji z pozą końcową, `LabWindowsView` — okna z filtrem szyby i kablami do siatek); `level2-row-oceaniczny/`, `level3-rafa/`, `level4-statki/`) oraz mapy testowe (`sandbox/`: `sandboxMap` — piaskownica fizyki, `labMechanicsMap` — poligon mechanik Etapu 1, ze stanowiskiem hali maszyn i czujnika grupowego); Etap 1 ma 6 sekcji, w tym rozszerzenie `machine-hall` (śluza + Hala Maszyn)
  - `audio/` — warstwa dźwięku (`AudioManager`, `WebAudioBackend`, `sfxSynth` — syntezowane placeholdery SFX, `musicSynth` — generowana muzyka w tle, `soundMix` — lista sporadycznych efektów brzmiących w rozgrywce (reszta hooków milczy; galeria słyszy wszystko przez `previewSfx`), `VoiceLimiter`, `audioSettings`)
  - `vfx/` — cząsteczki (`ParticleSim`, `ParticlePool`, `vfxAtlas`, `emitters`, `WorldVfx` — wspólna pula efektów świata z budżetem jakości)
  - `save/` — zapis postępu w localStorage (`progress`: ukończone etapy, odblokowania, rekordy czasu)
  - `ui/` — interfejs i sceny UI (m.in. `PhysicsSandboxScene` — piaskownica fizyki pod `#sandbox` i poligon Etapu 1 pod `#lab-sandbox`, oba dostępne z Playground; `ArtGalleryScene` — galeria oprawy pod `#art-gallery` (paleta, tekstury, ruch, przeszkody, naukowcy, VFX, audio, bohater); `LevelCompleteOverlay` — podsumowanie ukończonego etapu; `Hud` — HUD z pigułką głębokości, HP i paskiem atramentu, `hudLooks`; `BugTestScene` + `bugTests` — lista testów dla testera pod `#tests` (z Playground): każda potrzeba ręcznego sprawdzenia to nowy wpis na górze `BUG_TESTS` z miejscem startu i instrukcją prostym językiem); `ui/gameplay/` — wspólna prezentacja rozgrywki (`GameplayScene` — bazowa scena poziomów i piaskownic, `GreyboxWorldView`, `LabHazardsView`, `BlackoutOverlay`, `ChaseView`, `DoorsView` — drzwi sterowane skryptem (z `DoorArt` dla pojedynczych drzwi w oprawie), `hazardVisuals`, `hazardArt`, `surfacesArt`, `screenFront` w scenie, `ViewSlots` — przełącznik greybox/oprawa per warstwa, `worldBand` — culling pasmowy według zakresu Y kamery, `TipBubble` — podpowiedź w zatrzymanym kadrze z dymkiem wskazującym obiekt, `DebugOverlay`)
- `assets/` — zasoby gry
- `scripts/` — skrypty Playwright (`smoke-level1.mjs`, `perf-level1.mjs`)
- `designs/` — projekty i założenia
- `implementation-plans/` — plany implementacji

## Aktualizacja tego pliku

W przypadku zmian architektonicznych (np. dodania nowych modułów, zmiany struktury folderów lub głównych bibliotek) agent może wprowadzać poprawki do `CLAUDE.md`, **po uprzednim zapytaniu użytkownika o zgodę**.
