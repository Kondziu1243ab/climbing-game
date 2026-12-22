# 16 — Więcej frajdy i koloru: duch, sekrety, medale, stroje, tła, instalacja

## Context

Gra ma trzy gotowe etapy. Po przeglądzie wybrałeś wszystkie zaproponowane ulepszenia oprócz dźwięku, który robimy na końcu, osobnym planem. Cel: dać powód, żeby wracać do ukończonych etapów, i ożywić tła Etapów 2 i 3. **Trasy, trudność, czasy i rankingi się nie zmieniają** (`courseVersion` zostaje).

Twoje decyzje:
- **Duch:** własny rekord i lider rankingu, każdy włączany osobno (żaden, jeden albo oba).
- **Strój za poziom trudny:** za ukończenie dowolnego etapu na trudnym.
- **Tło Etapu 2:** ożywione delikatnie, nadal ciemno.

Przyjąłem sam, możesz zmienić: na start włączony jest tylko duch własnego rekordu, a strój za sekrety wymaga wszystkich 9 (mogą być z różnych przejść).

## Etap A — Porządki i instalacja na telefonie

- **Przełącznik Basic / Docelowa** widoczny tylko przy `DEBUG_TOOLS` (`ui/PausePanel.ts`). `loadSavedViewMode` w opublikowanej grze zawsze zwraca `art`, żeby nikt nie utknął w Basic.
- **Instalacja:** nowy `public/` z `manifest.webmanifest` (pełny ekran, dowolna orientacja, bo Etap 2 prosi o obrót), ikonami 192 / 512 / maskable / Apple i obrazkiem 1200×630 do linków. Tagi w `index.html`. Pełny adres obrazka wstawia `vite.config.ts` z adresu produkcyjnego Vercela.
- Ikony i obrazek robi skrypt `scripts/make-icons.mjs` z prawdziwego Oktusia (Playwright), pliki trafiają do repo.
- Bez trybu offline: gra nadal wymaga internetu do wczytania.

## Etap B — Osiągnięcia na serwerze (podstawa pod stroje)

Stroje są dziś liczone z serwera, więc nowe też muszą być, żeby działały na drugim telefonie.

- Migracja `achievements` (tylko dodaje, niczego nie zmienia): tabela `nick_key, key` zamknięta przez RLS oraz funkcje `add_achievements` i `get_achievements`, na wzór `20261222_completions.sql`. Klucze: `hard:<etap>` i `secret:<etap>:<id>`, format i liczba sprawdzane na serwerze.
- Jednorazowo dopisuje `hard:` graczom, którzy są już w **obecnych** rankingach na trudnym.
- Klient: `online/achievements.ts` i rozszerzone `online/completionSync.ts`. To, co zdobyte bez internetu, czeka i wysyła się później, jak ukończenia.
- `OctopusSkin.unlockedBy: LevelId` zmienia się w `unlock` (etap / trudny / wszystkie sekrety). Poprawki w `save/skins.ts` i podpowiedzi zamka w `StartMenuOverlay.ts`.
- `StageScene.pendingReward` staje się kolejką, bo jedno przejście może dać kilka strojów.

## Etap C — Medale, sekrety i dwa stroje

**Medale** (`levels/medals.ts`, czysta funkcja z testem), liczone z najlepszego czasu na wybranej trudności, więc bez nowego zapisu:

| Etap | Złoto | Srebro | Brąz | Najlepszy czas w rankingu |
| :-- | :-- | :-- | :-- | :-- |
| 1 | 2:50 | 3:30 | 4:40 | 2:53 normalny (stary ranking), 3:26 trudny |
| 2 | 4:30 | 5:40 | 7:30 | 4:42 trudny |
| 3 | 4:40 | 5:50 | 7:40 | 4:52 trudny |

Złoto jest trochę szybsze niż dzisiejsze rekordy. W obecnych rankingach są tylko 3 wyniki, więc progi to pierwsza przymiarka. Medal widać na kafelku etapu i w podsumowaniu, razem z tekstem „do złota brakuje 0:12”.

**Sekrety: po trzy na etap** (dziś 0 / 1 / 2)
- Etap 1: trzy oderwane plakietki innych obiektów ABYSS. To zapowiedź ośmiornic, które Oktuś spotyka w domu na rafie. Miejsca: Kwarantanna, Wieża Filtracji, bezpieczna kieszeń Węzła Blokady.
- Etap 2: do dziennika kapitana dochodzi kompas w Otchłani i dzwon okrętowy we wraku.
- Etap 3: trzecia perła w Żywym Ogrodzie.
- Leżą obok trasy, z dala od nowych półek i zmian w mapie: dopisujemy tylko punkty w `secrets`.
- Zapis od razu po znalezieniu, nie dopiero na mecie. Znaleziony wcześniej sekret jest przygaszony. Na kafelku etapu `★★☆`, a po znalezieniu napis „2 z 3”.
- Widoki w Basic i Docelowej, na wzór `ReefHelpersView` i `WreckArtView`.

**Stroje** (`game/entities/skins.ts`, dodatki w `HeroRig.ts`)
- **Postrach Głębin** za poziom trudny: ciemny, z kolcami i czerwonym blaskiem.
- **Odkrywca** za 9 sekretów: mosiężny hełm nurka.

## Etap D — Duch

**Nagrywanie i odtwarzanie** (`game/ghost/`, czysta logika bez PixiJS)
- `GhostRecorder` zapisuje pozycję 10 razy na sekundę według `runTime`, czyli tego samego czasu, który liczy ranking (razem z porażkami). Pauza i scenki się nie liczą. `GhostTrack` odtwarza ruch płynnie, a duże skoki (powrót do punktu kontrolnego) pokazuje od razu.
- Zapis jako zwarty tekst, ok. 16 KB na 5 minut, limit 15 minut. Biegi rozpoczęte w środku etapu się nie liczą.
- **Własny duch** jest zapisany na telefonie, osobno dla gracza, etapu, trudności i wersji trasy. Gdy brakuje pamięci, gra działa dalej bez ducha.

**Duch lidera**
- Migracja `ghosts`: jeden najszybszy zapis na etap i trudność, z nickiem i strojem. `submit_ghost` przyjmuje go tylko, gdy czas zgadza się z wynikiem tego gracza w rankingu i jest lepszy od obecnego ducha; sprawdza format i rozmiar. `get_ghost` go zwraca.
- Pobiera się w tle po wejściu do etapu. Brak internetu oznacza po prostu brak ducha.
- **Ograniczenie:** dotychczasowe rekordy nie mają nagranej trasy. Własny duch pojawi się po pierwszym nowym przejściu. Duchem lidera będzie najszybsze *nagrane* przejście, z podanym nickiem i czasem, więc na początku może to nie być pierwsza osoba z rankingu.
- Tak jak ranking, nie ma pełnej ochrony przed oszustwem, bo gra nie używa haseł.

**Wygląd:** jedna tekstura Oktusia w jego stroju (wypieczona przez `TextureFactory`), półprzezroczysta, turkusowa dla własnego i złota z nickiem dla lidera. Pod bohaterem, bez kolizji i bez oświetlania mroku w Etapie 2. W Basic zwykłe kółko.

**Ustawienia:** dwa przełączniki „Mój rekord” i „Lider” w oknie wyboru etapu oraz w pauzie, w miejscu po przełączniku grafiki. Zmiana działa od razu. Gdy to Ty jesteś liderem i oba duchy to ten sam bieg, widać jednego. Przy okazji sprawdzę, czy panel pauzy mieści się na poziomym telefonie w Etapie 2.

**Pliki:** `StageScene.ts` (nagranie, zapis na mecie), `GameplayScene.ts` (warstwa pod `playerView`), `render/world/GhostRunnerView.ts`, `save/ghosts.ts`, `online/ghosts.ts`. Istniejąca klasa `render/world/ghost.ts` to co innego (słabe kopie w ciemności) i zostaje.

## Etap E — Kolory Żywego Ogrodu

- `reefPalette.ts`: zestaw kolorów korali dla stref: pełny w Ogrodzie, kilka akcentów w Prądach, nic w ciemnych sekcjach. Różowy, pomarańczowy i fiolet, spójne z finałem (`REEF_HOME.corals`).
- `ReefBackdropView.layout`: część sylwetek dostaje kolor i cień, jak korale w `ReefHome`. Im dalej, tym bardziej przygaszone wodą.
- `ReefSurfacesView`: małe kępy korali na ścianach i pod półkami, wrastające w skałę, żeby nie wyglądały jak miejsce do złapania. Do tego ławice z istniejącej tekstury ryby.
- **Czytelność ważniejsza niż kolor:** karmazyn nadal znaczy „rani”, a turkus, limonka i żółć „pomaga”. Tło jest ciemniejsze od elementów gry i nie świeci.

## Etap F — Delikatne życie w tle Etapu 2

- `backdropLooks.ts`, `backdropTextures.ts`, `TrenchBackdropView.ts`: co jakiś czas w oddali przepływa wieloryb albo wielka ryba (czyste tory z testem, na wzór `ExplorerClock`), a przed wejściem do wraku widać miękką, bardzo ciemną bryłę statku. Bez świecących konturów, które wcześniej kazałeś usunąć.
- Limit światełek w tle rośnie z 3 do 5, jasność zostaje na 30% prawdziwych świateł. Ciemność rozgrywki bez zmian. Nic nie przypomina złotego wabika ani zielonych oczu mureny.
- Przy ograniczonym ruchu zwierzęta nie przepływają. Zmiana limitu trafi jako notatka do planu 10.

## Później — dźwięk (osobny plan)

Muzyka Etapów 2 i 3, odgłosy mureny i wraku, cichy strzał i lądowanie.

## Kolejność i publikacja

1. Zapis planu jako `implementation-plans/16-duch-sekrety-kolory.md`, potem etapy A → F, każdy w osobnym commicie na `claude/pensive-faraday-246d1k`.
2. Po każdym sprawdzonym etapie merge do `main` zgodnie z `CLAUDE.md`. **Push do `main` od razu publikuje grę graczom.** Przed każdym pobieram świeży `main`.
3. Migracje B i D uruchamiam na prawdziwej bazie przed publikacją kodu, który ich używa.

Zatwierdzenie planu to zgoda na te dwie migracje, publikację kolejnych etapów i drobną zmianę `CLAUDE.md` (przełącznik grafiki tylko w wersji testowej, nowe `game/ghost/` i `public/`).

## Weryfikacja

- **Każdy etap:** `npm run typecheck`, `npm test`, `npm run build` oraz `smoke:level`, `smoke:level2`, `smoke:level3` równolegle. `npm run test:slow` po Etapie C, bo zmieniają się dane poziomów.
- **Nowe testy:** progi medali, odblokowanie strojów, synchronizacja offline i zmiana gracza, sekrety (9 sztuk, żaden w skale, każdy osiągalny i możliwy do opuszczenia), zapis i odtworzenie ducha (kodowanie, skok po porażce, limit, uszkodzone dane).
- **Baza:** po migracji sprawdzam uprawnienia, odrzucanie złych danych i doradcę bezpieczeństwa Supabase, na testowym wpisie, który potem usuwam. Z tego środowiska gra nie łączy się z Supabase, więc połączenie na żywo sprawdzimy na stronie.
- **Playwright:** duch w czterech ustawieniach (żaden, własny, lider, oba), kafelki, podsumowanie, kolejka strojów i pauza w pionie i poziomie. Build produkcyjny nie pokazuje przełącznika Basic.
- **Wygląd:** zrzuty Ogrodu i Etapu 2 przed i po, w Docelowej i przy niskiej jakości.
- **Wydajność:** `npm run perf` przed i po etapach D–F, bez spadku płynności.
- **Na koniec:** krótka lista kroków dla Ciebie na telefon: instalacja, duch, sekrety, medale, kolory i ciemność.
