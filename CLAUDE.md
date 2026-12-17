# CLAUDE.md

Minimalne wytyczne dla agentów pracujących nad projektem **Ucieczka z Głębin** (TypeScript + Vite).

## Stos technologiczny i skille

- **Gra i rendering:** PixiJS v8 (`pixi.js`) — przed pisaniem lub zmianą kodu PixiJS zapoznaj się ze skillem [pixijs](.claude/skills/pixijs/SKILL.md).
- **Animacje:** GSAP (`gsap`) — do animacji używamy GSAP; przed użyciem zapoznaj się ze skillem [gsap-core](.claude/skills/gsap-core/SKILL.md) (oraz w razie potrzeby z pozostałymi skillami `gsap-*` w `.claude/skills/`).

## Testy

- **Testy jednostkowe:** Vitest (`npm test`) — testy leżą w katalogach `__tests__` obok testowanego kodu. Logika fizyki i encji (`physics/`, `entities/Player`) jest czystym TypeScriptem bez PixiJS, więc da się ją testować bez przeglądarki.
- Przed zakończeniem pracy uruchom `npm run typecheck` oraz `npm test`.

## Struktura folderów

- `src/` — kod źródłowy gry:
  - `engine/` — rdzeń silnika (`Engine`, `Scene`, `Camera`, `InputManager`)
  - `physics/` — fizyka, stałe i kolizje (`PhysicsWorld`, `collision`, `slingshot`)
  - `game/` — czysta logika rozgrywki bez PixiJS (`GameplayRuntime`, `LevelDef` — poziom jako dane, `checkpoints`, `depthMapping`, `levelValidation`, `knockback`, `reachability` — bot sprawdzający przejezdność trasy, `routeReplay` — odtworzenie trasy w runtime z zagrożeniami, `hazardSounds` — hooki dźwięków faz zagrożeń; `script/` — skrypt poziomu: `LevelScript` (triggery, przerywniki, odtwarzanie stanu przy restarcie) i `StationState` (nastrój stacji))
  - `entities/` — obiekty gry (`Player`, `PlayerView`, `Shrimp`, `enemies/`, `hazards/` — zagrożenia laboratorium: dysze, siatki, kable, zaciski, pościg grodzi, `GroupSensor` — czujnik grupowy wyłączający atramentem całą grupę ramion i prądów, `CycleTimeline`, `labConstants`)
  - `levels/` — zarządzanie poziomami (`LevelManager`) oraz poszczególne poziomy (`level1-laboratorium/` — mapa `level1Map`, skrypt `level1Script` (eksportuje `LEVEL1` = mapa + skrypt), tło `level1Backdrop` i widoki w `view/`; `level2-row-oceaniczny/`, `level3-rafa/`, `level4-statki/`) oraz mapy testowe (`sandbox/`: `sandboxMap` — piaskownica fizyki, `labMechanicsMap` — poligon mechanik Etapu 1, ze stanowiskiem hali maszyn i czujnika grupowego); Etap 1 ma 6 sekcji, w tym rozszerzenie `machine-hall` (śluza + Hala Maszyn)
  - `audio/` — warstwa dźwięku (`AudioManager`)
  - `save/` — zapis postępu w localStorage (`progress`: ukończone etapy, odblokowania, rekordy czasu)
  - `ui/` — interfejs i sceny UI (m.in. `PhysicsSandboxScene` — piaskownica fizyki pod `#sandbox` i poligon Etapu 1 pod `#lab-sandbox`, oba dostępne z Playground; `LevelCompleteOverlay` — podsumowanie ukończonego etapu); `ui/gameplay/` — wspólna prezentacja rozgrywki (`GameplayScene` — bazowa scena poziomów i piaskownic, `GreyboxWorldView`, `LabHazardsView`, `BlackoutOverlay`, `ChaseView`, `DoorsView` — drzwi sterowane skryptem, `TipBubble` — podpowiedź w zatrzymanym kadrze z dymkiem wskazującym obiekt, `DebugOverlay`)
- `assets/` — zasoby gry
- `designs/` — projekty i założenia
- `implementation-plans/` — plany implementacji

## Aktualizacja tego pliku

W przypadku zmian architektonicznych (np. dodania nowych modułów, zmiany struktury folderów lub głównych bibliotek) agent może wprowadzać poprawki do `CLAUDE.md`, **po uprzednim zapytaniu użytkownika o zgodę**.
