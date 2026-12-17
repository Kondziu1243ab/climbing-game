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
  - `entities/` — obiekty gry (`Player`, `PlayerView`, `Shrimp`, `enemies/`)
  - `levels/` — zarządzanie poziomami (`LevelManager`) oraz poszczególne poziomy (`level1-laboratorium/`, `level2-row-oceaniczny/`, `level3-rafa/`, `level4-statki/`) oraz mapa testowa piaskownicy (`sandbox/`)
  - `audio/` — warstwa dźwięku (`AudioManager`)
  - `ui/` — interfejs i sceny UI (m.in. `PhysicsSandboxScene` — piaskownica fizyki, dostępna z Playground lub pod `#sandbox`; `sandbox/` — jej widoki i debug)
- `assets/` — zasoby gry
- `designs/` — projekty i założenia
- `implementation-plans/` — plany implementacji

## Aktualizacja tego pliku

W przypadku zmian architektonicznych (np. dodania nowych modułów, zmiany struktury folderów lub głównych bibliotek) agent może wprowadzać poprawki do `CLAUDE.md`, **po uprzednim zapytaniu użytkownika o zgodę**.
