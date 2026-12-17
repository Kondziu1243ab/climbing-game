# AGENTS.md

Minimalne wytyczne dla agentów pracujących nad projektem **Ucieczka z Głębin** (TypeScript + Vite).

## Stos technologiczny i skille

- **Gra i rendering:** PixiJS v8 (`pixi.js`) — przed pisaniem lub zmianą kodu PixiJS zapoznaj się ze skillem [pixijs](.agents/skills/pixijs/SKILL.md).
- **Animacje:** GSAP (`gsap`) — do animacji używamy GSAP; przed użyciem zapoznaj się ze skillem [gsap-core](.agents/skills/gsap-core/SKILL.md) (oraz w razie potrzeby z pozostałymi skillami `gsap-*` w `.agents/skills/`).
- **Playground testowy:** Podczas implementacji i debugowania bohatera, fizyki, przeszkód lub poziomów korzystaj ze sceny `HeroPlaygroundScene` oraz procedury ze skilla [playground-testing](.agents/skills/playground-testing/SKILL.md).

## Struktura folderów

- `src/` — kod źródłowy gry:
  - `engine/` — rdzeń silnika (`Engine`, `Scene`, `Camera`, `InputManager`)
  - `physics/` — fizyka, stałe i kolizje (`PhysicsWorld`)
  - `hero/` — wydzielony moduł głównego bohatera (`Hero`, `HeroView`, `HeroVfx`, `HeroHitboxDebug`)
  - `entities/` — pozostałe obiekty gry i fasady (np. `Player`)
  - `levels/` — zarządzanie poziomami (`LevelManager`), komponenty współdzielone (`shared/`: `LevelCollision`, `LevelHud`, `ProgressStore`, `TrajectoryRenderer`) oraz poszczególne poziomy (`level1-laboratorium/`, `level2-row-oceaniczny/`, `level3-rafa/`, `level4-statki/`)
  - `audio/` — warstwa dźwięku (`AudioManager`)
  - `ui/` — interfejs, ekran startowy i scena playgroundu (`StartScreenScene`, `HeroPlaygroundScene`)
- `assets/` — zasoby gry
- `designs/` — projekty i założenia
- `implementation-plans/` — plany implementacji

## Testowanie i rozbudowa Playgroundu

- Podczas implementacji nowych animacji, mechanik fizycznych, pól sił, przeszkód, przeciwników lub biomów wykorzystuj [HeroPlaygroundScene.ts](src/ui/HeroPlaygroundScene.ts) (przycisk `TEST HERO` na ekranie startowym lub parametry URL `?scene=playground&tab=...`).
- Jeśli dodajesz nową mechanikę wymagającą testowania w izolacji, rozbuduj Playground o odpowiedni preset, spawner lub zakładkę — szczegóły opisuje skill [playground-testing](.agents/skills/playground-testing/SKILL.md).

## Aktualizacja tego pliku

W przypadku zmian architektonicznych (np. dodania nowych modułów, zmiany struktury folderów lub głównych bibliotek) agent może wprowadzać poprawki do `AGENTS.md`, **po uprzednim zapytaniu użytkownika o zgodę**.
