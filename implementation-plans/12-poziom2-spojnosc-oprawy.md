# Plan 12 — Wyrównanie oprawy obu poziomów do leżącego wraku

> **Status:** zaakceptowany 2026-12-21 (w ciemności: przygaszone, ale widoczne), wdrożony (2026-12-21). Tego samego dnia rozszerzony o Poziom 1 (część 2).
> **Wzorzec:** leżący wrak (plan 11 D) — ściana w tle, przygaszone wyposażenie, wyraźne chwyty z drewna, rzeczy pod ciemnością.
> **Poprzednie plany:** [`10`](10-poziom2-oprawa.md) (oprawa Poziomu 2), [`11`](11-poziom2-ucieczka-z-wraku.md) (ucieczka z wraku).
> **Bez zmian (oba poziomy):** mapa, kolizje, mechanika, tryb Basic. Zmieniają się widoki i tekstury.

# Część 1 — Poziom 2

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
- [x] Rozdzielić widoki na **ciało** (pod ciemnością) i **świecenie** (nad): meduzy, ryby, wabiki, lampy i ostrzeżenia świecą dalej; maszt, schody, kładki, łańcuchy, haki, stoły, kontenery przestają.
- [x] Rysy pękających kładek zostają widoczne nad ciemnością (ostrzeżenie).
- [x] Lampki grodzi: mała oprawka z poświatą zamiast kwadracika.

**Decyzja gracza (2026-12-21):** przygaszone, ale widoczne (kopia 35% nad ciemnością, `view/ghost.ts`).

### Etap B — Wnętrze stojącego wraku (największy)
- [x] Ściana w tle jak w leżącym odcinku, z wyposażeniem stojącym prosto i przygaszonym.
- [x] Charakter pomieszczeń: maszynownia (rury, tłoki, zawory), ładownia (skrzynie, sieci), mesa (lady, naczynia), klatka schodowa (poręcze), korytarz (drzwi w rzędzie), kajuty (koje, bulaje, przechylone obrazy), mostek (koło sterowe, konsole, okna).
- [x] Burty: kilka wariantów zamiast jednego kafla, wręgi i duże wyrwy co pewien czas.
- [x] Napisy na tabliczkach przykręconych do ściany, bulaje tylko w burtach.

### Etap C — Skały Otchłani
- [x] Iglice i komin jako nieregularna, porowata skała; śliskie części jako gładki czarny bazalt.
- [x] Bez niebieskiego rantu (uwaga gracza o świecących obramówkach); chwytne rozróżnia jasna, chropowata góra.
- [x] Występy komina w 3–4 kształtach, słabe żyły na ścianach.

### Etap D — Rzeka i drabina
- [x] Brzegi, strop ze skał i wyraźna tafla solanki.
- [x] Kładki jako skalne płyty, bujające się meduzy o miękkim kształcie, spójne z meduzami z ogrodu.
- [x] Drabina jako żywy łańcuch: dzwony i czułki zamiast kulek.

### Etap E — Pokład i drobiazgi
- [x] Reling, kabestan, zerwane liny, resztki nadbudówki; sylwetki w tle z fakturą.
- [x] Stoły, silnik, ładownia i rura-podpowiedź narysowane porządnie.

### Na koniec
- [ ] Pomiar wydajności Poziomu 2 (`npm run perf`, zaległe A1/J1 z planu 10).
- [ ] Playtest `stage` całego poziomu na telefonie.

Po każdym etapie: typecheck, testy, zrzuty kontrolne w ciemności i przy świetle, wpis na liście testów, merge.

# Część 2 — Poziom 1 (laboratorium)

## Przegląd

25 zrzutów w grafice Docelowa: start i po cztery miejsca w każdej z sześciu sekcji, na komputerze, z postacią przenoszoną po odcinkach. **Nie oceniane:** ruch, scenki z naukowcami, zaciemnienie, pościg grodzi, finał, wygląd na telefonie.

**Co jest dobre i zostaje:** krewetki, bohater, zaciski, ramiona w hali, dysze z bąblami, grodzie w szybie, naukowcy w oknach, nastrój kolorów sekcji.

## Co odstaje (od najważniejszego)

| # | Problem | Gdzie | Przyczyna |
| :-- | :-- | :-- | :-- |
| 1 | Ściany i półki są te same w całym poziomie: turkusowa blacha ze świecącym rantem. Sekcje różnią się tylko kolorem tła. Najgorzej w szybie, gdzie ściany to pół ekranu i wciąż ten sam panel | Wszystkie sekcje | Jeden zestaw `surface/*` i jedna barwa `SURFACE_PALETTE.SAFE_STICKY`; `LabSurfacesView` nie zna sekcji |
| 2 | Za półkami jest pustka: kratownice i rury ledwo widać, nie ma ścian ani sprzętu. To samo było we wraku przed etapem B | Wszystkie sekcje | `LabParallaxView` trzyma warstwy na 0,4–0,8 krycia, elementów jest ok. 80 na 25 000 px i nie ma ściany w tle |
| 3 | Kolumna Akwariów nie ma akwariów: zbiorniki to blade kontury, a szkło to biała ramka z kreskami | Akwaria, też szkło w innych sekcjach | `aquarium` w paralaksie jako obrys; szkło jako 9-slice z rantem |
| 4 | Strzałki prądu zasłaniają całą halę równą siatką, jak tapeta albo element interfejsu | Hala Maszyn | Widok strefy prądu rysuje regularny wzór |
| 5 | Resztki greyboxa: rurki FEED i ekrany NOMINAL jako cienkie obrysy, wyloty rur jako czarne koła, membrany jako zielone pigułki | Różne | `LabBackdropView`, tekstury membran |
| 6 | Lampy wiszą w wodzie bez mocowania, a stożki światła mają widoczne paski i ostre boki | Wszystkie sekcje | Tekstura stożka z kilku warstw, brak uchwytu |
| 7 | Tabliczki są po angielsku mimo polskiej wersji gry | Końce sekcji, śluza | Teksty wpisane na sztywno w `level1Parallax.ts` i `level1Backdrop.ts` |

## Etapy

### Etap F — Materiały sekcji
- [x] Każda sekcja ma swój materiał ścian i półek: Kwarantanna — jasne, czyste panele; Akwaria — mokra stal z osadem; Filtracja — stal z miedzią i zaciekami; Hala — ciężka, rdzawa blacha; Węzeł — ciemny pancerz; Szyb — czarne żebra.
- [x] Bez świecącego rantu dookoła. Chwytne rozpoznaje się po jednym znaku, takim samym w całym poziomie: jasna krawędź z turkusową matą.
- [x] Kilka wariantów panelu i większe elementy co pewien czas (właz, kratka, rozdzielnia, łata), żeby szyb nie był jednym kaflem.

### Etap G — Wnętrza sekcji
- [x] Ściana w tle i przygaszone wyposażenie, jak we wraku: szafki i stoły (Kwarantanna), wielkie zbiorniki (Akwaria), filtry i manometry (Filtracja), maszyny i suwnica (Hala), rozdzielnie i szlabany (Węzeł), żebra i wentylatory (Szyb).
- [x] Okna naukowców osadzone w ścianie, nie zawieszone w wodzie.

### Etap H — Szkło, zbiorniki, membrany
- [x] Zbiorniki z wodą, dnem, roślinami i cieniami okazów; część pusta albo pęknięta.
- [x] Szkło jako gruba tafla z odblaskiem i uszczelką, wyraźnie śliska.
- [x] Membrany jako napięta guma w ramie zamiast pigułki.

### Etap I — Prąd, lampy i drobiazgi
- [x] Prąd w hali jako smugi i drobiny płynące w dół zamiast siatki strzałek; kierunek ma być czytelny także przy ograniczonym ruchu.
- [x] Lampy z uchwytem, gładki stożek światła.
- [x] FEED, NOMINAL, wyloty rur i tabliczki narysowane porządnie, teksty tłumaczone.

### Na koniec
- [ ] Pomiar płynności Poziomu 1 przed i po (`npm run perf`).
- [ ] Playtest `stage` całego Poziomu 1.

Ta część zastępuje etapy 2, 3 i część 6 planu [`06`](06-poziom1-rysowana-oprawa.md). Rysunki SVG z pilota zostają tam, gdzie pasują do nowego materiału.

## Ryzyka

- **Czytelność:** tło pomieszczeń nie może udawać chwytów. Obowiązuje reguła z leżącego wraku: tło ciemne i przygaszone, chwyty jasne.
- **Czytelność w Poziomie 1:** gracz zna turkus jako „tu się przyczepię”. Znak zostaje, zmienia się reszta bloku; szkło i membrany muszą się różnić także kształtem, nie tylko kolorem.
- **Wydajność:** więcej sprite’ów we wraku i w laboratorium. Jeden atlas, ukrywanie poza kadrem, pomiar po etapie B.

## Przy okazji (nie oprawa)

- `ui/Toasts.ts`: przy bardzo wielu powiadomieniach naraz GSAP potrafi animować już usunięte (błąd w konsoli, wywołany w przeglądzie sztucznie). W grze mało prawdopodobne; poprawka to jedna linia (`gsap.killTweensOf` przed `destroy`).
