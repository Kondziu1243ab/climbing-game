# Plan 12 — Poziom 2: wyrównanie oprawy do leżącego wraku

> **Status:** propozycja po przeglądzie z 2026-12-21, czeka na akceptację. Nic z planu nie jest jeszcze zrobione.
> **Wzorzec:** leżący wrak (plan 11 D) — ściana w tle, przygaszone wyposażenie, wyraźne chwyty z drewna, rzeczy pod ciemnością.
> **Poprzednie plany:** [`10`](10-poziom2-oprawa.md) (oprawa Poziomu 2), [`11`](11-poziom2-ucieczka-z-wraku.md) (ucieczka z wraku).
> **Bez zmian:** mapa, kolizje, mechanika, tryb Basic. Zmieniają się widoki i tekstury.

## Przegląd

Zrzuty w grafice Docelowa z całej trasy (przy zapalonym świetle i w ciemności), na komputerze, z postacią przenoszoną po odcinkach. **Nie oceniane:** ruch (upadek masztu, sonda, pęknięcie kadłuba, spadający złom, ataki żabnic) i wygląd na telefonie.

## Co odstaje (od najważniejszego)

| # | Problem | Gdzie | Przyczyna |
| :-- | :-- | :-- | :-- |
| 1 | W ciemności świecą rzeczy, które nie są światłem: maszt z żaglami, schody, kładki, łańcuchy i haki, stoły, kontenery. Są jaśniejsze niż wszystko dookoła, jak elementy interfejsu | Wrak, pokład | Całe warstwy `abyssArt`, `wreckArt`, `creaturesArt` leżą w `worldOverDark` (`Level2Trench.ts`), wbrew zasadzie dwóch warstw z planu 10 §1 |
| 2 | Stojący wrak nie ma wnętrza: za półkami jest pustka, napisy i bulaje wiszą w wodzie, burty to ten sam kafel w kółko (wraca wrażenie fabryki) | Od zęz do mostka | Brak widoku tła dla wraku; leżący odcinek ma `LyingWreckView`, reszta nie |
| 3 | Skały Otchłani to płaskie granatowe prostokąty z niebieskim rantem, jak greybox | Iglice w ogrodzie i ławicy, komin i jego występy | Jeden 9-slice `trench/rock` / `trench/obsidian` rozciągany na każdy kształt |
| 4 | Rzeka jest płaska: czarne tło, ściany jako kreski, kładki jak patyczki, meduzy jak ikonki, tafla solanki prawie niewidoczna | Rzeka | Brak brzegów i stropu; prosta tekstura bujającej się meduzy |
| 5 | Resztki greyboxa: czerwone i zielone kwadraciki przy grodziach, stoły jako szare płytki z nitami, silnik i ładownia jako ciemne pudła, rura-podpowiedź jako cienka kreska, drabina jako szare kulki na nitce | Różne | `TrenchDoorArt` (lampka 6×6 z białej tekstury), proste sprite’y w pozostałych widokach |
| 6 | Pokład główny i kanion są puste: brak relingu i nadbudówek, sylwetki w tle to płaskie trójkąty | Pokład, maszt | Tylko maszt i płyty pokładu |

## Etapy

### Etap A — Jedno światło dla całego poziomu
- [ ] Rozdzielić widoki na **ciało** (pod ciemnością) i **świecenie** (nad): meduzy, ryby, wabiki, lampy i ostrzeżenia świecą dalej; maszt, schody, kładki, łańcuchy, haki, stoły, kontenery przestają.
- [ ] Rysy pękających kładek zostają widoczne nad ciemnością (ostrzeżenie).
- [ ] Lampki grodzi: mała oprawka z poświatą zamiast kwadracika.

**Decyzja gracza:** w ciemności te rzeczy mają być **przygaszone, ale widoczne** (rekomendacja: trudność bez zmian) albo **niewidoczne poza poświatą i błyskiem**, jak reszta półek (trudniej).

### Etap B — Wnętrze stojącego wraku (największy)
- [ ] Ściana w tle jak w leżącym odcinku, z wyposażeniem stojącym prosto i przygaszonym.
- [ ] Charakter pomieszczeń: maszynownia (rury, tłoki, zawory), ładownia (skrzynie, sieci), mesa (lady, naczynia), klatka schodowa (poręcze), korytarz (drzwi w rzędzie), kajuty (koje, bulaje, przechylone obrazy), mostek (koło sterowe, konsole, okna).
- [ ] Burty: kilka wariantów zamiast jednego kafla, wręgi i duże wyrwy co pewien czas.
- [ ] Napisy na tabliczkach przykręconych do ściany, bulaje tylko w burtach.

### Etap C — Skały Otchłani
- [ ] Iglice i komin jako nieregularna, porowata skała; śliskie części jako gładki czarny bazalt.
- [ ] Bez niebieskiego rantu (uwaga gracza o świecących obramówkach); chwytne rozróżnia jasna, chropowata góra.
- [ ] Występy komina w 3–4 kształtach, słabe żyły na ścianach.

### Etap D — Rzeka i drabina
- [ ] Brzegi, strop ze skał i wyraźna tafla solanki.
- [ ] Kładki jako skalne płyty, bujające się meduzy o miękkim kształcie, spójne z meduzami z ogrodu.
- [ ] Drabina jako żywy łańcuch: dzwony i czułki zamiast kulek.

### Etap E — Pokład i drobiazgi
- [ ] Reling, kabestan, zerwane liny, resztki nadbudówki; sylwetki w tle z fakturą.
- [ ] Stoły, silnik, ładownia i rura-podpowiedź narysowane porządnie.

### Na koniec
- [ ] Pomiar wydajności Poziomu 2 (`npm run perf`, zaległe A1/J1 z planu 10).
- [ ] Playtest `stage` całego poziomu na telefonie.

Po każdym etapie: typecheck, testy, zrzuty kontrolne w ciemności i przy świetle, wpis na liście testów, merge.

## Ryzyka

- **Czytelność:** tło pomieszczeń nie może udawać chwytów. Obowiązuje reguła z leżącego wraku: tło ciemne i przygaszone, chwyty jasne.
- **Wydajność:** więcej sprite’ów we wraku. Jeden atlas, ukrywanie poza kadrem, pomiar po etapie B.

## Przy okazji (nie oprawa)

- `ui/Toasts.ts`: przy bardzo wielu powiadomieniach naraz GSAP potrafi animować już usunięte (błąd w konsoli, wywołany w przeglądzie sztucznie). W grze mało prawdopodobne; poprawka to jedna linia (`gsap.killTweensOf` przed `destroy`).
