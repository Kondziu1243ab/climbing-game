# AGENTS.md

Minimalne wytyczne dla agentów pracujących nad projektem **Ucieczka z Głębin** (TypeScript + Vite).

## Stos technologiczny i skille

- **Gra i rendering:** PixiJS v8 (`pixi.js`) — przed pisaniem lub zmianą kodu PixiJS zapoznaj się ze skillem [pixijs](.agents/skills/pixijs/SKILL.md).
- **Animacje:** GSAP (`gsap`) — do animacji używamy GSAP; przed użyciem zapoznaj się ze skillem [gsap-core](.agents/skills/gsap-core/SKILL.md) (oraz w razie potrzeby z pozostałymi skillami `gsap-*` w `.agents/skills/`).

## Struktura folderów

- `src/` — kod źródłowy gry:
  - `engine/` — rdzeń silnika (`Engine`, `Scene`, `Camera`, `InputManager`)
  - `physics/` — fizyka, stałe i kolizje (`PhysicsWorld`)
  - `entities/` — obiekty gry (np. `Player`)
  - `levels/` — zarządzanie poziomami (`LevelManager`) oraz poszczególne poziomy (`level1-laboratorium/`, `level2-row-oceaniczny/`, `level3-rafa/`, `level4-statki/`)
  - `audio/` — warstwa dźwięku (`AudioManager`)
  - `ui/` — interfejs i sceny UI
- `assets/` — zasoby gry
- `designs/` — projekty i założenia
- `implementation-plans/` — plany implementacji

## Aktualizacja tego pliku

W przypadku zmian architektonicznych (np. dodania nowych modułów, zmiany struktury folderów lub głównych bibliotek) agent może wprowadzać poprawki do `AGENTS.md`, **po uprzednim zapytaniu użytkownika o zgodę**.
