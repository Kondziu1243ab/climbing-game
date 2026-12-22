# 15 — Trzy etapy: finał na rafie, sensowne głębokości, bez Playground

> **Status:** zrealizowany (2026-12-22).

## Context

Gra miała mieć 4 etapy. Zamykamy ją na 3: rafa to naturalny dom Oktusia, więc tu kończy się ucieczka. Etap 4 (statki, wyspa) znika z designów i kodu. Głębokości mają mieć sens w naturze i mogą przeskakiwać tam, gdzie uzasadnia to fabuła. Playground i pozostałe narzędzia testowe usuwamy teraz.

**Etap 3 jest skończony i otwarty dla graczy** (`main`, commit `e53ee26`). Poprzednia wersja tego planu zakładała, że go nie ma, bo powstała na kopii o 16 commitów starszej. Dziś jego finał zapowiada Etap 4: nasuwa się cień statku, ekran bieleje, a „Dalej” pokazuje „wkrótce”. Trzeba go zamienić na prawdziwe zakończenie gry.

## 1. Głębokości

| Miejsce | Było | Będzie | Dlaczego |
| :-- | :-- | :-- | :-- |
| Etap 1, Laboratorium | 3000 → 2000 | bez zmian | tajna stacja głęboko w rowie |
| Etap 2, Otchłań | 2000 → 1750 | **2000 → 1500** | otwarta, ciemna toń |
| Etap 2, Wrak | 1750 → 1350 | **1500 → 1350** | wraki leżą na bardzo różnych głębokościach (Titanic prawie 4000 m); nierealny był statek wysoki na 400 m, teraz ma 150 m |
| Lot na sondzie | licznik stoi | **1350 → 150** | fabularny skok: licznik pędzi podczas lotu |
| Etap 3, Legowisko | 1350 → 1180 | **150 → 120** | cienisty kanion u stóp rafy |
| Etap 3, Skałki | 1180 → 1000 | **120 → 100** | szczeliny, pierwsze smugi światła |
| Etap 3, Żywy Ogród | 1000 → 650 | **100 → 60** | korale mają już światło |
| Etap 3, Prądy | 650 → 350 | **60 → 40** | jasna, otwarta woda |
| Etap 3, Brama Rafy | 350 → 200 | **40 → 20** | słoneczna korona rafy, **koniec gry** |

Korale potrzebują światła: płytka rafa to 0–30 m, najgłębsza strefa sięga ok. 150 m (NOAA). Trasy, trudność, czasy i rankingi się nie zmieniają, tylko licznik. `courseVersion` zostaje.

**Kod**
- `level2Map.ts`: stopnie 2000 / 1500 / 1350 i nowy na końcu lotu (`RESCUE.hover.y - RESCUE.rise` → 150). `depthAtY` obsłuży to bez zmian.
- `level3Map.ts` i `Level3Reef.metadata`: `150 → 20` według tabeli. Wartości są pełnymi dziesiątkami, bo karta sekcji zaokrągla do 10 m (`StageScene.sectionCardText`).
- Testy `level2Map.test.ts`, `level3Map.test.ts` i komentarze w kodzie.
- `StageScene.onFail`: `stageTop` z metadanych, bo ostatni stopień Etapu 2 to teraz koniec lotu.
- `FailOverlay.drawRoute`: pasek trasy jest liniowy 3000 → 0, więc Etap 3 byłby niewidoczną kreską. Zmiana na trzy równe odcinki, po jednym na etap, z podpisami `3000 m` i `20 m`. Przeliczanie jako czysta funkcja z testem.

## 2. Nowe zakończenie w grze

Mureny, areny i wielkiego prądu nie ruszamy. Zmienia się to, co po nich, czyli krok `end` w `level3Script.ts` i `view/ReefCutscenes.ts`:

1. Wielki prąd wynosi Oktusia nad koronę rafy, świat zwalnia (istniejąca akcja `beat`).
2. Zamiast kadłuba: słoneczna korona rafy, promienie, ławica i 2–3 **inne ośmiornice** wyglądające spomiędzy korali.
3. Oktuś osiada w szczelinie obok nich. Całość ok. 6 s, potem podsumowanie.

- Rafa z istniejących tekstur Etapu 3 (`art/backdropTextures`, `lifeTextures`), ośmiornice z `HeroRig` w innych kolorach. Tekstura `creature/ship-shadow` znika.
- Obsłużyć ograniczony ruch (`prefersReducedMotion`), restart (`reset`) i grafikę Basic (prosta wersja: kółka i napis).
- Podsumowanie ostatniego etapu: tytuł **„OKTUŚ JEST W DOMU!”** / **“OKTUŚ IS HOME!”**, a zamiast „Dalej” przycisk **„MENU”**. Strój Strażnik Rafy nadal pojawia się po nim.

## 3. Usunięcie Etapu 4 z kodu

- `LevelId`, `LEVELS`, `MusicTrackId` (`level4_surface`), kolory w `art/palette.ts`, obrazek w `ui/levelTileArt.ts`, teksty PL/EN, komentarze „→ 0 m”.
- `StageConfig.next` staje się opcjonalne. Bez następnego etapu „Dalej” wraca do menu (`createLevel` już to robi).
- `save/skins.ts`: usunąć wpis `level3-rafa → level4-statki`. **Nikt nie straci stroju**, bo ukończenie Etapu 3 jest zapisane osobno (`completed`). Dodać test na zapisie, w którym jest stary `level4-statki`.
- `PlaceholderLevel` i pole `preview` usunąć, jeżeli po tym nic ich nie używa.

## 4. Usunięcie Playground i narzędzi

**Usuwamy**
- `src/devtools/`: `PlaygroundScene`, `PlaytestScene`, `playtests`, `SandboxScene`, `open`, całe `studio/` i ich testy.
- `src/levels/sandbox/`, `polygon/` Etapów 1 i 3, `playtests.ts` i `studio.ts` wszystkich trzech etapów, ich typy w `levels/types.ts`.
- Przycisk TESTING w menu wraz z ułożeniem górnego rzędu, `playground` w `StartMenuOptions`, `startScreen`, `main`.
- `scripts/smoke/devtools.mjs`, skrypt `smoke:devtools` i krok z poligonem w `level3.mjs`.
- Podglądy Studia w `TextureFactory` i inny kod, który traci ostatnie użycie. Mechanik gry nie ruszamy.
- Teksty `playground*`, `sandbox_*`, `lab_*`. Te używane w grze dostają zwykłe nazwy.

**Zostaje**
- Test areny z mureną (`reefPolygon.test.ts`) sprawdza finałową walkę, więc przechodzi do testów Etapu 3 razem ze swoją małą mapą.
- Przełącznik grafiki Basic / Docelowa w pauzie, `DebugOverlay`, `PerfMonitor`, `flags`, testy, boty, `smoke:level`, `smoke:level2`, `smoke:level3`, `perf`.

**Tylko w wersji testowej (`DEBUG_TOOLS`)**
- Adresy `#level3-cp5` itp. oraz klawisze testowe (`GameplayKeys`, `handleExtraKey`) z ich podpowiedzią. Dziś nieśmiertelność (`G`) i nieskończony atrament (`I`) działają u każdego gracza z klawiaturą. Escape zostaje dla wszystkich.
- `DEBUG_TOOLS` włącza się też w podglądzie Vercela (`VERCEL_ENV`, czytane w `vite.config.ts`), żeby dało się testować na telefonie.

**Ustawienia dostępne tylko w Playground:** „Rysunki” i „Sterowanie” znikają. Zapisane wartości ignorujemy, żeby nikt nie utknął z wyłączonymi rysunkami albo odwróconym celowaniem: rysunki zawsze włączone, sterowanie zawsze procą.

**Listy testów:** znikają razem z wpisami, których jeszcze nie sprawdziłeś (np. cała grafika Etapu 3, żółw i szybkość mureny). Na koniec dostaniesz w czacie krótką listę tego, co warto przejść.

**Rozmiar:** podam zmierzony wynik przed i po. Spodziewam się małego zysku, bo najwięcej ważą główny kod gry i muzyka pościgu.

## 5. Designy i dokumentacja

Wątek ABYSS zamyka się w Etapie 3: murena, miażdżąc reflektor sondy, niszczy też **nadajnik**, więc stacja traci ślad i nikt już nie przypłynie.

- Przepisać: `glowny-opis-fabuly.md` (3 akty, epilog na rafie), `start-idea.md`, `ekran-startowy-i-koncowy.md`, `przejscia-pomiedzy etapami.md`, `muzyka-i-dzwieki.md`, `design-bohatera.md`, `physics-main-mechanics.md`.
- `designs/level3-rafa/*`: głębokości i finał, bez statku.
- `designs/level2-row-oceaniczny/`: tylko notatka na górze o aktualnych głębokościach.
- Usunąć `designs/level4-statki/` (zostaje w historii gita).
- Plany 13 i 14: krótka notatka o nowych głębokościach i końcu gry, bez przepisywania. Ten plan zapisać jako `implementation-plans/15-trzy-etapy-i-porzadki.md`.
- `CLAUDE.md` i `README.md`: 3 gotowe etapy, bez Playground, listy testów, Studia, poligonów i piaskownicy; opis adresów testowych. Zatwierdzenie planu to zgoda na zmianę `CLAUDE.md`.

## Kolejność

Osobne commity: (1) głębokości, (2) zakończenie, (3) Etap 4, (4) Playground, (5) designy i dokumentacja. Praca na `claude/stoic-johnson-ape08p`, potem merge do `main` zgodnie z `CLAUDE.md`. **Push do `main` od razu publikuje grę graczom.** Przed startem i przed merge'em ponownie pobrać `main`, bo pracuje na nim też inna sesja.

## Weryfikacja

- `npm run typecheck`, `npm test`, `npm run build`; rozmiar `dist` przed i po.
- `npm run test:slow`, bo zmieniają się dane Etapów 2 i 3.
- `npm run smoke:level`, `smoke:level2`, `smoke:level3`.
- Playwright: menu bez TESTING, mapa z 3 etapami i nowymi głębokościami, ekran porażki w każdym etapie, licznik w locie 1350 → 150, zakończenie w obu trybach grafiki aż do podsumowania i menu.
- Build produkcyjny: `#level3-cp5` otwiera zwykłe menu, `G` i `I` nic nie robią.
- Wyszukiwanie w `src`, `designs`, `README`, `CLAUDE.md`: brak `level4`, „Etap 4”, `playground`, `studio`, `sandbox`.
