# Plan 10 — Poziom 2: oprawa graficzna, assety i animacje

> **Status:** zaakceptowany 2026-12-19, decyzje w §9. Kolejność: od Otchłani. Czeka na „działaj” do Etapu A.
> **Poprzednie plany:** [`03`](03-poziom1-oprawa-graficzna-animacje-audio.md) (oprawa Poziomu 1 — wzorzec architektury), [`06`](06-poziom1-rysowana-oprawa.md) (rysunki SVG), [`09`](09-poziom2-otchlan-wrak-murena.md) (mechanika Otchłani i Wraku, §12 — nowa Otchłań).
> **Design:** [`designs/level2-row-oceaniczny/opis-srodowiska-grafiki.md`](../designs/level2-row-oceaniczny/opis-srodowiska-grafiki.md) i [`opis-animacji.md`](../designs/level2-row-oceaniczny/opis-animacji.md). Opisują jeszcze starą trasę z 5 sekcjami (plan 07). Z designu bierzemy **paletę, język powierzchni, warstwy i zasady czytelności**, a sceny mapujemy na nową trasę (§3). Liczby ciemności i poświaty zostają z planu 09 (gra je wymaga), nie z designu.
> **Zakres:** sekcje 1 (Otchłań) i 2 (Wrak) w trybie **Docelowa** plus scenki mureny i maszt. Sekcja 3 (Legowisko mureny) dostaje oprawę razem ze swoją mechaniką; tu przygotowujemy tylko rig mureny, który ona przejmie. Dźwięk jest poza zakresem (§10).
> **Zasady bez zmian:** tryb Basic (greybox) się nie zmienia i zawsze jest grywalny. Każdy widok rejestruje się w `ViewSlots`. Kolory pochodzą z palet. Tekstury są pieczone przez `TextureFactory` pod kluczami `grupa/...`, a origin rysunku to kotwica. Animacje świata idą na `worldClock`.

---

## 0. Stan wyjściowy

| Co jest | Gdzie | Stan |
| :-- | :-- | :-- |
| Ciemność (maska RT, światła, błysk atramentu) | `render/world/DarknessView`, `game/light/collectLights` | Działa w obu trybach, obraca się ze światem |
| Ślad po błysku (żarzące się krawędzie) | `render/world/FlashMemoryView` | Działa w obu trybach |
| Otchłań: meduzy (też bokiem), kontenery, drabina, ławice, ryby z lampkami, kładki, maszt, prąd rzeki, pył | `render/world/AbyssGreyboxView` (`Graphics` co klatkę) | Tylko greybox |
| Wrak: haki, koła, równonogi, dziennik | `render/world/WreckGreyboxView` | Tylko greybox |
| Meduzy małe, żabnice, spadające kamienie | `render/world/TrenchGreyboxView` | Tylko greybox |
| Napisy pokładów, wręgi, bulaje, rury | `render/world/DecalsView` | Proste kształty, pod ciemnością |
| Scenki mureny (oko, przelot, owinięcie, obrót) | `render/world/MorayCutsceneView` | Greybox |
| Ściany, półki, drzwi, szkło | `GreyboxWorld` (wspólny) | Greybox; w trybie Docelowa Poziom 2 nie ma własnej oprawy |
| Bohater, HUD, nakładki, monit obrotu | wspólne | Gotowe (oprawa z Poziomu 1) |
| Moduł poziomu | `levels/level2-row-oceaniczny/` | Brak `art/`, `view/`, `studio.ts`, `preload.ts` |

**Skutek:** dziś tryb Docelowa Poziomu 2 wygląda jak Basic. Pod każdym elementem jest działająca logika, więc oprawa to „tylko” widoki i tekstury, które czytają stan z `GameplayRuntime`.

---

## 1. Kierunek: oprawa, którą widać w ciemności

**Decyzja gracza (2026-12-19):** Otchłań jest **pusta i ponura**, z zachowaniem balansu, bo to mrok jest tu bohaterem. Ciemność zostaje taka jak w grze (0,95–0,97). Ładny obraz powstaje z **punktowego oświetlenia**: blasku meduz, ryb głębinowych i pojedynczych, subtelnych świateł w tle (§3.11). Światła są rzadkie i małe. Gdy się waha, wybieramy mniej światła, nie więcej.

Poziom 2 gra się przy kryciu ciemności 0,95–0,97. Klasyczna oprawa (ładne ściany i tła) byłaby w większości niewidoczna, więc zasady są inne niż w Poziomie 1.

1. **Każdy obiekt ma dwie warstwy.**
   - **Ciało** leży pod ciemnością. To rysunek widoczny w poświacie bohatera, w błysku atramentu i pod lampą.
   - **Świecenie** leży nad ciemnością (`hazardsLit` / nowa warstwa `glow`, `blendMode: 'add'`). To bioluminescencja, lampy, oczy i wabiki: tylko to, co w świecie naprawdę świeci.
   - Gra musi być czytelna z samego świecenia i poświaty. Ciało to nagroda za rozejrzenie się.
2. **Nigdy czarny ekran** (design §1.1). Krawędzie powierzchni chwytnych mają słaby chłodny kontur (12–16% kontrastu), rysowany nad ciemnością jako osobna, bardzo słaba linia. Korytarz zawsze jest wyczuwalny, a szczegóły odsłania dopiero światło. Ślad po błysku (`FlashMemoryView`) staje się w oprawie jaśniejszą wersją tego samego konturu.
3. **Kod kolorów świateł** (spójny z Poziomem 1):

   | Kolor | Znaczenie |
   | :-- | :-- |
   | Turkus / cyjan | Bezpieczne: Oktuś, atrament, chwytne |
   | Fiolet | Meduzy: kapelusz chwytny |
   | Magenta / róż | Parzy: czułki, kolce |
   | Złoto | Wabiki ryb: zwodnicze, rani |
   | Bursztyn | Cel i wyjście: koło zaworu, lampy awaryjne przy wyjściu |
   | Czerwień | Alarm: wstrząs, zamykająca się gródź |

4. **Światło w rysunkach bez słońca.** Na tej głębokości nie ma kierunku słońca, a rzeka obraca świat o 90°. Rysunki cieniujemy miękko „od środka” (jaśniejszy rdzeń, ciemny brzeg) z chłodnym rantem dookoła, zamiast reguły „światło z lewej góry” z planu 06. Dzięki temu obiekt wygląda dobrze także po obrocie.
5. **Skala i telefon** jak w planie 06: czytelna sylwetka, 2–3 tony, nic cieńszego niż ok. 1 px świata. Obiekty świecące: jasny rdzeń i miękka poświata (tekstura poświaty z `lightTextures`, nie filtr).
6. **Różnorodność odcinków.** Każdy odcinek trasy ma własny „podpis światła” (§3), żeby gracz po samym kolorze wiedział, gdzie jest.

---

## 2. Architektura

### 2.1. Pliki

```
levels/level2-row-oceaniczny/
  art/
    trenchPalette.ts        — kolory poziomu (tokeny per odcinek, §3) + test kontrastów
    rockTextures.ts         — bazalt, iglice, występy komina, żyły minerałów, osad
    hullTextures.ts         — blachy kadłuba, nity, pąkle, rdza, wręgi, bulaje, napisy
    abyssTextures.ts        — meduza (kapelusz, czułek), kontener, węzły drabiny, ryby, wabik
    wreckTextures.ts        — hak i łańcuch, koło zaworu, równonóg (segmenty, nogi), kładka, stół, maszt
    morayTextures.ts        — segment ciała, głowa, szczęka, oko, płetwa
    backdropTextures.ts     — tła i paralaksa per odcinek, śnieg morski, sylwetki
    glowTextures.ts         — poświaty (miękkie koła, smugi), jeśli `lightTextures` nie wystarczy
  view/
    TrenchSurfacesView.ts   — SurfacesArt: materiał wg strefy (skała / kadłub) i typu powierzchni
    EdgeContourView.ts      — słaby kontur krawędzi nad ciemnością (zasada „nigdy czarny ekran”)
    TrenchBackdropView.ts   — gradient + 3 warstwy paralaksy per odcinek, obsługa obrotu
    MarineSnowView.ts       — śnieg morski i prąd rzeki (ParticleContainer)
    AbyssArtView.ts         — meduzy, kontenery, drabina, ławice, ryby z lampkami, kładki
    WreckArtView.ts         — haki, koła, równonogi, kładki, stoły, okna mostka, dziennik, lampy
    TrenchCreaturesView.ts  — małe meduzy, żabnice, spadający złom (dziś TrenchGreyboxView)
    MorayRig.ts             — murena: MeshRope ciała + głowa (scenki teraz, sekcja 3 później)
    MastArtView.ts          — maszt, olinowanie, przewracanie, zsunięcie wraku
    TrenchDoorArt.ts        — DoorArt: grodzie wraku, zawór stacji, pieczęć rzeki
    TrenchFx.ts             — pył przy wstrząsie, parzenie, ugryzienie, pęknięcia, bąbelki
  studio.ts                 — LevelStudio: bakeAssets, sections (6 kadrów), backdrop, animations, palette
  preload.ts                — krok preloadera pieczący tekstury poziomu
```

Widoki implementują istniejące kontrakty z `render/contracts/` (`SurfacesArt`, `HazardArt`, `DoorArt`). Nowe elementy (meduzy, kontenery, haki…) nie mają jeszcze kontraktu. Dodajemy jeden ogólny kontrakt **`WorldArt`** (`unlit`, `lit`, `update(dt, band)`, `reset()`, `destroy()`), który `ArtHost` montuje obok hazardów. Greybox tych elementów (`AbyssGreyboxView`, `WreckGreyboxView`, `TrenchGreyboxView`, `DecalsView`, `MorayCutsceneView`) rejestruje się w `ViewSlots` jako `greybox`, a nowe widoki jako `art`, więc `V` przełącza je razem.

### 2.2. Kolejność warstw (design §3, dopasowana do sceny)

| # | Warstwa | Zawartość | Obrót rzeki |
| :-- | :-- | :-- | :-- |
| 0 | `screenBack` | Gradient wody per odcinek | Gradient liczony w kierunku grawitacji |
| 1–2 | Paralaksa (świat, ×0,1 / ×0,35 / ×0,7) | Sylwetki, śnieg morski, dalekie wraki | W kontenerze świata, obraca się z nim |
| 3 | Powierzchnie (`surfacesLayer`) | Skała, kadłub | jw. |
| 4 | Ciała (`hazardsUnlit` + `WorldArt.unlit`) | Meduzy, kontenery, równonogi, maszt, murena | jw. |
| 5 | Ciemność (`worldDark`) | Maska RT | Już obsługuje obrót |
| 6 | Świecenie (`worldOverDark`: `lit` + kontur + ślad po błysku) | Bioluminescencja, lampy, wabiki, ostrzeżenia | jw. |
| 7 | `screenFront` | Winieta, drżenie, błysk trafienia | Ekranowa, bez obrotu |

Paralaksa leży w kontenerze świata, a nie na ekranie. Dzięki temu obrót o 90° w rzece obraca też tło i nic nie trzeba liczyć osobno. Przesunięcie paralaksy liczymy wzdłuż osi postępu (−Y świata) niezależnie od obrotu.

### 2.3. Animacje: kto czym rusza

- **Ruch z logiki** (bujanie meduzy, tonięcie kontenera, wahadło haka, kroki równonoga, przechył masztu): widok co klatkę czyta stan z runtime. Nie dublujemy go tweenem, bo musi zgadzać się z kolizjami.
- **Ruch wtórny** (falowanie czułków, puls świecenia, oddech kapelusza, drganie płetw): kod w `update(dt)` na sinusach z fazą per obiekt. Tani i deterministyczny.
- **Jednorazowe zdarzenia** (pęknięcie kładki, zatrzaśnięcie grodzi, otwarcie koła, ogłuszenie równonoga, scenki mureny): GSAP na `worldClock`, wywoływane z `onWreckEvent` / `onScriptAction` / `RuntimeFeedback`.
- **Długie ciała** (czułki, łodyga drabiny, łańcuch haka, olinowanie, murena): `MeshRope` z punktami liczonymi w `update`.
- **Klatki** (`klucz@1..n`, plan 06 Etap 7): tylko tam, gdzie kod nie wystarczy (np. pękająca blacha). Domyślnie ich nie potrzebujemy.
- **Mniej ruchu** (`prefersReducedMotion`): bez drgań ekranu i bez mrugania lamp, krótsze tweeny. Ruch z logiki zostaje.

---

## 3. Specyfikacja oprawy — odcinek po odcinku

Tokeny palety (`trenchPalette.ts`) wychodzą z designu §2. Kolumna „podpis” to światło, po którym gracz rozpozna odcinek.

| Odcinek | Tło (gradient) | Ściany | Podpis światła |
| :-- | :-- | :-- | :-- |
| **Wyjście ze stacji** (start) | `#040812` → `#071020` | Kopuła stacji ABYSS (stal), dalej bazalt `#162030` / rant `#2C435E` | Gasnący cyjan stacji w dole |
| **Ogród meduz** | `#040812` → `#071020` | Bazalt, białe koralowce głębinowe | Fiolet `#A86BFF` meduz, cyjan ławic rybek |
| **Ławica ryb** | `#02040A` → `#050914` | Czarne iglice `#121926`, porowate szczyty `#25374D` | Złote wabiki `#FFBA42`, nic więcej |
| **Komin** | `#080912` → `#121322` | Bazalt wulkaniczny `#1E1B24`, żyły minerałów | Słaby żar żył `#FF6B35` |
| **Podwodna rzeka** | `#030812` → `#0A1A26` | Brzeg solankowy, osad `#1A2D3D` | Srebrno-zielona tafla solanki, smugi prądu |
| **Żywa drabina i cisza** | `#02040A` → `#040710` | Brak ścian | Biało-niebieska fala światła syfonofora |
| **Wrak** (zęzy → mostek) | `#040710` → `#09111E` | Rdzawa stal `#2D2624`, pąkle `#3B4D54`, śliskie płyty `#1A2D3D` | Bursztyn lamp awaryjnych `#E8B84B`, czerwone alarmy |
| **Pokład i maszt** | `#050914` → `#0B1626` | Pokład, reling, skała kanionu | Zielono-cyjanowe oczy mureny `#38FFB3` |

### 3.1. Powierzchnie

- **Skała `SAFE_STICKY`** (Otchłań, komin, kanion):
  - Porowaty bazalt: 9-slice z nierównym, ząbkowanym brzegiem i drobnymi pąklami. Wzór tylko w narożnikach.
  - Długie ściany dzielimy modułami (szczeliny, narośla), jak `surface/seam` w Poziomie 1.
  - Iglice ławicy i występy komina mają osobne tekstury z charakterem, bo jest ich mało i są kluczowe.
- **Skała `NON_STICKY`:** gładki obsydian z ostrym ukośnym refleksem `#6EC6E8` (design §4.2). Refleks świeci słabo nad ciemnością, więc śliskość widać zawsze.
- **Kadłub wraku:** blachy z nitami, zacieki rdzy, pąkle przy krawędziach. Materiał wybieramy po strefie Y (jak `worldBand`). `DecalsView` przechodzi na tekstury (wręgi, bulaje z grubym szkłem, rury, napisy szablonowe), nadal pod ciemnością: odkrywanie napisów to część zabawy.
- **Kontur krawędzi** (`EdgeContourView`): jedna linia na zewnętrznych krawędziach brył, pieczona do tekstur pasów (nie `Graphics` co klatkę), krycie ok. 0,14. Ślad po błysku przechodzi na te same pasy, tylko jaśniejsze.
- **Kontakt:** turkusowy błysk przy przyssawkach po przyczepieniu (design §4.1). Efekt bohatera, wspólny dla poziomów.

### 3.2. Otchłań — żywe platformy

| Element | Ciało (pod ciemnością) | Świecenie (nad) | Animacja |
| :-- | :-- | :-- | :-- |
| Wielka meduza | Półprzezroczysty kapelusz (2 warstwy: skórka + wnętrze) | Fioletowy brzeg kapelusza, magentowe czułki | Oddech kapelusza z bujaniem (skala 1,04 / 0,96), czułki `MeshRope` falują z przesunięciem faz, na stojącym bohaterze kapelusz ugina się lekko. Bokiem w rzece ta sama tekstura obrócona |
| Mała meduza | Kapelusz | Fiolet / róż | Skurcz co 1,2 s (design §2.1), czułki |
| Kontener | Rdzawy kontener z napisem konwoju ABYSS, wgniecenia | Mała lampka pozycyjna, gaśnie gdy tonie | Przechył przy lądowaniu, bąbelki spod spodu przy tonięciu, osad wzbijany przy dnie |
| Ławica rybek | — | Cyjanowe kropki (ParticleContainer) | Krążenie, rozprysk i gaśnięcie po błysku |
| Ryba z lampką | Ciemne ciało, zęby (widoczne tylko w świetle własnej lampki i aury) | Złoty wabik na łodyżce, puls | Płynie w kierunku `heading`, wabik się kołysze. Po błysku: szarpnięcie, smuga, wabik gaśnie na 3,2 s i powoli się zapala |
| Żywa drabina (syfonofor) | Przezroczysta łodyga | Biało-niebieskie węzły | Łodyga `MeshRope` faluje, fala światła biegnie w górę po dotyku (stan z logiki) |
| Kładki pękające | Cienka płyta skalna / blacha | Rysy jarzą się przed rozpadem | Rysy rosną z timerem logiki, potem odłamki opadają wzdłuż grawitacji (też w rzece) |

### 3.3. Ławica ryb

- **Iglice:** wysokie, czarne, smukłe. Szczyty są porowate i jaśniejsze, bo to jedyne miejsce do lądowania.
- **Tło:** dalekie, rozmyte światełka innych ryb (paralaksa ×0,35). Sugeruje ogrom, ale nie myli z prawdziwymi wabikami: są mniejsze, nie pulsują i mają kolor bardziej żółty niż złoty.
- **Odcinek bez światła poza wabikami.** Rozbłysk atramentu po raz pierwszy pokazuje, że ryby wokół są ogromne. Ciała ryb rysujemy z zębami w obu stanach.

### 3.4. Komin

- **Ściany:** bazalt z poziomymi żyłami minerałów, które żarzą się słabo na pomarańczowo. Żyły co ok. 120 px wysokości dają skalę wysokości i pokazują, jak daleko się spadło.
- **Występy:** kanciaste, każdy trochę inny (3–4 warianty).
- **Pył:** drobiny lecące w dół komina wzmacniają poczucie głębokości upadku.

### 3.5. Podwodna rzeka (świat bokiem)

- **Dno rzeki:** długi brzeg z osadu oraz **tafla solanki** wzdłuż niego, czyli lustro gęstej wody z falującym srebrno-zielonym połyskiem (pas tekstury przesuwany w `update`, lekko świecący). Tafla jest też wizualną granicą ratunku: wpadnięcie w nią wraca na chwyt.
- **Prąd:** smugi i drobiny w ParticleContainer (zastępuje `drawCurrent`), płynące wzdłuż +X świata, czyli „w dół” na obróconym ekranie. Szybsze przy wejściu, spokojniejsze w środku.
- **Scenka wejścia:**
  - Gdy bohater stoi na półce, prąd zbiera się w wir bąbelków.
  - Na czas obrotu kamery prąd przyspiesza i rysuje łuk, a winieta się przyciemnia.
  - Po obrocie prąd uspokaja się i pada uderzenie.
  - **Pieczęć rzeki** to osuwisko skał, które zsuwa się za bohaterem (`DoorArt`, styl `slide`: bryły skalne zamiast płyty).
- **Wyjście:** prąd słabnie i rozprasza się, a obrót kamery wraca do pionu.

### 3.6. Drabina i cisza

- **Cisza:** wszystkie światła gasną, a w oddali, na warstwie paralaksy ×0,35, przesuwa się **sylwetka mureny** z jednym zielonym błyskiem oka. To zapowiedź finału, bez napisu.

### 3.7. Wrak

| Element | Oprawa | Animacja |
| :-- | :-- | :-- |
| Pokłady, ściany, schody | Kadłub (§3.1), napisy szablonowe pokładów, drabinki | — |
| Lampy awaryjne | Klosz z kratką, bursztyn / czerwień (lampy z `LevelDef.lights`) | Nieregularne mruganie (design §3, wyłączane przy mniej ruchu), przy wstrząsie migają wszystkie |
| Hak dźwigu | Hak + łańcuch `MeshRope` | Wahadło z logiki, łańcuch napina się i luzuje |
| Koło zaworu | Koło z ośmioma szprychami, bursztynowa lampka-cel | Obrót przy trzymaniu, rura od koła do drzwi rozjaśnia się falą przy otwarciu |
| Grodzie (zwykłe i na cyklu) | `TrenchDoorArt`: gruba gródź z kołem, lampa ostrzegawcza | Lampa świeci na żółto w `telegraph` i na czerwono w `active`, z hukiem i pyłem przy zatrzaśnięciu |
| Równonóg | Segmentowany pancerz (7 segmentów), nogi, czułki | Fala kroków nóg, zwinięcie w kulkę po nadepnięciu (ogłuszenie) i rozwinięcie, ucieczka po błysku |
| Kładki pękające | Deski / blacha | Jak w §3.2 |
| Stoły mesy | Stoły i ławy | Zsuwanie przy wstrząsie (stan z logiki) |
| Okna mostka | `BreakableGlass` w kadłubie | Pęknięcia po 1. uderzeniu, rozprysk po 2. |
| Dziennik kapitana | Książka na biurku, słaby złoty blask | Unoszenie się kartek przy znalezieniu i napis sekretu |
| Wstrząs (murena) | Pył i drobiny rdzy z sufitu | Ostrzeżenie: sypie się pył (już w logice), potem uderzenie, drgania, migające lampy |
| Spadający złom | Fragment blachy, kamień | Obrót podczas spadku, ostrzeżenie nad ciemnością (design §2.3) |

### 3.8. Murena i maszt

- **`MorayRig`:**
  - Ciało to `MeshRope` (ok. 24 punkty) z teksturą segmentu: ciemnozielona skóra, cętki, a wzdłuż grzbietu linia bioluminescencji, po której przebiega fala światła.
  - Głowa i szczęka to osobne sprite'y (zęby świecą w otwartej paszczy). Oko to świecący sprite z mrugnięciem.
  - Rig przyjmuje tor (punkty) i fazę fali, więc posłuży scenkom i sekcji 3.
- **Scenki** (`MorayCutsceneView` → art):
  - **oko** za bulajem: źrenica śledzi bohatera;
  - **przelot**: cielsko przesuwa się za kadłubem, widoczne w szparach;
  - **owinięcie** wokół podstawy masztu;
  - **obrót** w stronę bohatera po finale.
- **Maszt:** drąg, poprzeczki, olinowanie (`MeshRope`, luzuje się przy przechyle), bandera w strzępach.
  - Przechył i uderzenie idą z logiki. Przy uderzeniu: pył, odłamki skały, zgięcie relingu.
  - **Outro:** wrak zsuwa się w dół (jest w logice); dodajemy smugę osadu i gasnące lampy wraku.

### 3.9. Efekty (`TrenchFx`, pula cząsteczek `WorldVfx`)

- **Atrament:**
  - Błysk ma w Poziomie 2 promień 220 px (z gry), a rozszerzenie trwa 0,15 s.
  - Na krawędzi błysku biegnie turkusowy pierścień.
  - Zostaje świecący kleks, który gaśnie przez 2,5 s.
- **Parzenie** (meduza): magentowe iskierki na bohaterze (0,25 s).
- **Ugryzienie** (ryba, murena): krótki błysk zębów i bąbelki.
- **Pęknięcia, pył, odłamki** wzdłuż kierunku grawitacji.
- **Bąbelki otoczenia**, w Otchłani rzadkie.
- **Śnieg morski** na całym poziomie, w rzece porwany przez prąd.

### 3.10. UI

- **HUD:** bez zmian. Ramka pigułki dostaje subtelny turkusowy rant (design §7).
- **Kropki trajektorii:** dostają poświatę, żeby były widoczne w najciemniejszych miejscach.
- **Monit „Obróć telefon”:** zostaje; dopieszczamy tylko ikonę.
- **Leżący HUD:** na telefonie z blokadą obrotu HUD leży bokiem. Rozwiązanie w pytaniach (§9).

---

### 3.11. Światła w tle: mrok z życiem

Subtelne, rzadkie światełka, które pokazują, że głębiny żyją, bez rozjaśniania gry. Leżą na warstwach paralaksy (×0,1 i ×0,35), nigdy na warstwie gry, żeby nie myliły się z wabikami ani lampami.

| Światło | Opis | Zachowanie |
| :-- | :-- | :-- |
| **Dalekie meduzy** | Bardzo słabe fioletowe plamy, rozmyte, bez kształtu | Dryfują powoli w górę i w dół, kilka na ekran, nie więcej |
| **Eksplorator głębin** | Mały, jednostajnie świecący obiekt (sonda lub głębinowy dron z jednym białym reflektorem) daleko w tle | Raz na kilkadziesiąt sekund przepływa po tle po łagodnym torze, reflektor omiata ściany, po czym znika w mroku. Nie reaguje na bohatera i nigdy nie jest celem. W ciszy przed wrakiem i w rzece potrafi mignąć między skałami |
| **Dalekie ryby** | Pojedyncze żółte punkciki, mniejsze od prawdziwych wabików, bez pulsu | Przesuwają się w tle w poziomie, nieregularnie |
| **Planktonowy połysk** | Garść pojedynczych cyjanowych iskierek w wodzie | Mrugają i gasną, gdzie nie gdzie, zwłaszcza po błysku atramentu |
| **Żar żył w kominie** | Bardzo słaby pomarańcz na ścianach | Stały, minimalny puls |

Zasady:
- **Maks. 5 świateł w tle na kadrze** jednocześnie, razem z eksploratorem (było 3; zmiana z planu 16, Etap F).
- W dali przepływają bardzo ciemne sylwetki wieloryba i wielkiej ryby, a pod wrakiem majaczy bryła statku: bez świecenia i konturów, a przy ograniczonym ruchu nic nie przepływa (plan 16).
- **Jasność tła maks. ok. 30% jasności prawdziwego światła** gry (lampy, wabiki, meduzy platformowe).
- **Eksplorator nie powtarza się** w tym samym miejscu: tory losowane z kilku zapisanych tras, żeby nie dało się go „wyuczyć”.
- W trybie „mniej ruchu” światła tła stoją w miejscu i nie omiatają.

---

## 4. Wydajność (S20 FE, 60 fps)

- **Budżet świateł:** maks. 34 (`MAX_LIGHTS`), jak dziś. Świecenie ciał to sprite'y z addytywnym blendem w jednej warstwie i jednym atlasie, więc nie psuje batchowania.
- **Bez `Graphics` co klatkę w trybie Docelowa.** Rysunek istnieje tylko w greyboxie, wszystko inne to sprite'y i `MeshRope`.
- **Culling pasmowy** (`worldBand`) dla każdego widoku. Obiekty poza pasmem mają `visible = false`.
- **Cząsteczki:** śnieg ≤ 120, prąd ≤ 80, ławice ≤ 60, efekty z puli `WorldVfx`.
- **Atlas:** jeden atlas Poziomu 2 (pieczony w `preload.ts`), tła osobno. Tekstury Poziomu 1 zwalniane przy wejściu (`releaseAll`).
- **Pomiar:** `npm run perf` dostaje scenariusz Poziomu 2 (Otchłań, rzeka z obrotem, wstrząsy we wraku). Mierzymy pomiar bazowy greyboxu przed oprawą (Etap A) i po każdym etapie.

---

## 4a. Rysunki od początku

**Decyzja gracza (2026-12-19):** nie robimy pilota rysunków na koniec. Każdy element w każdym etapie powstaje od razu jako **rysunek SVG** w `assets/drawn/<klucz>.svg` (zasady planu 06: `viewBox` = ramka tekstury z kodu, `width`/`height` ok. ×8, kolory z palet, kotwica = punkt (0, 0)). Wersja z kodu (`TextureFactory`) powstaje obok jako prosty zapas i jako specyfikacja klucza, wymiarów i kotwicy, więc brak lub błąd rysunku nigdy nie psuje gry.

Konsekwencje:
- Każdy etap B–H kończy się tak: klucze + zapas z kodu, rysunki SVG, widoki, przegląd w Studio (Kod / Rysowane), wpis na liście testów.
- **Styl rysunków (inny niż w Poziomie 1):** brak słońca, więc miękkie cieniowanie od środka, ciemny brzeg, chłodny rant i, tam gdzie obiekt świeci, **biały rdzeń w osobnym pliku** (`…/glow`), który kolorujemy w widoku. Świecenia rysujemy w bieli i szarościach (barwione w widoku, jak ekrany w planie 06), żeby kolor świecenia zmieniał się z palety i ze stanu (np. wabik gaśnie).
- Elementy obracane w rzece (meduzy, kładki) rysujemy tak, żeby wyglądały dobrze po obrocie o 90°: bez cieni i refleksów zależnych od „góry”.
- Rysunki powstają **po akceptacji sylwetki z kodu**: najpierw widok z zapasem (grywalny), potem SVG, żeby nie rysować czegoś, co się jeszcze zmieni.

---

## 5. Studio, Playground, testy

- **`studio.ts`:**
  - **Kadry tła:** Ogród, Ławica, Komin, Rzeka (obrócona), Wrak, Pokład.
  - **Animacje:** meduza (też bokiem), ryby po błysku, fala drabiny, kontener tonie, kładka pęka, równonóg (chód, zwinięcie), koło i gródź, wstrząs, scenki mureny, maszt, wejście do rzeki z obrotem.
  - **Paleta:** z `trenchPalette`.
- **Rysunki SVG (plan 06):** każdy nowy klucz działa od razu z pipeline’em `assets/drawn/` (§4a).
- **Playtesty:** po każdym etapie jeden wpis `stage` (oba tryby) na liście Poziomu 2: co oglądać i co zgłosić, prostym językiem.
- **Testy jednostkowe:** kontrasty palety (jak `labPalette.test`), czyste funkcje widoków (np. punkty `MeshRope`, wybór materiału per strefa, paralaksa z obrotem).

---

## 6. Etapy

> Kolejność wykonania: A → C (tła i światła w tle) → B → D → E → F → G → H → I → J. Pierwsze efekty widać więc po Etapach A i C, a Otchłań (D–E) przed wrakiem (F).

Kolejność daje najwcześniej to, co gracz widzi pierwsze i najdłużej (Otchłań). Po każdym etapie: typecheck, testy, smoke Studia, wpis na liście testów, merge.

### Etap A — Fundament
- [ ] **A1** Pomiar bazowy wydajności Poziomu 2 (scenariusz w `npm run perf`).
- [x] **A2** `trenchPalette.ts` + test (strefy pokrywają trasę, ciemne tło, płynne przejścia); tokeny z §3, kod świateł, kontur krawędzi. Strefy trasy w `data/level2Look.ts`.
- [x] **A3** *(zmiana)* Zamiast kontraktu `WorldArt`: nowy slot `creatures` w `ViewSlots`; `AbyssArtView` (w poziomie) rejestruje się jako `art`, a `AbyssGreyboxView.skipCreatures` wyłącza rysowanie stworzeń i kładek w greyboxie.
- [x] **A4** `preload.ts`, `studio.ts` (kadry stref, animacja „Eksplorator głębin”, paleta), wpis w `index.ts`; grupa `trench` w `studioKit`.
- [x] **A5** `EdgeContourView` (kontur „nigdy czarny ekran”, statyczna geometria nad ciemnością, śliskie chłodniejsze) i warstwa świateł w tle nad ciemnością. *Ślad po błysku na tych samych pasach: później (E–H).*

### Etap B — Powierzchnie
- [x] **B1** Bazalt, obsydian, kolce `HAZARD` (`TrenchSurfacesView`, 9-slice + pąkle, rysy, refleksy).
- [x] **B2** Kadłub wraku: blachy, nity, zacieki rdzy; materiał per strefa, schody jako rozciągnięte płyty.
- [x] **B3** Napisy, wręgi, bulaje, rury: `DecalsView` z własnym wyglądem (`DECAL_ART`: nity, refleks bulaja), przełączany `V`.
- [x] **B4** Skała barwiona per strefa (komin ciepły, rzeka zielonkawa, ławica zimna). *Osobne bryły iglic: nie zrobione.*

### Etap C — Tła i atmosfera
- [x] **C1** Gradient wody per odcinek (płynne przejścia po Y).
- [x] **C2** Paralaksa 3 warstwy per odcinek (sylwetki skał, iglic, dalekich wraków, żeber, łańcuchów) + światła w tle (§3.11: dalekie meduzy, ryby, plankton, eksplorator, limit 3). *Sylwetka stacji na starcie: później.*
- [x] **C3** Śnieg morski (zimny, w każdej strefie; widać go tylko w świetle); poprawny po obrocie rzeki. *Prąd rzeki: z Etapem E.*

### Etap D — Otchłań: żywe platformy
- [x] **D1** Wielka meduza (kapelusz, czułki ze sprite'ów, świecenie), też bokiem. *Mała meduza (`TrenchGreyboxView`) czeka na Etap H.*
- [x] **D2** Kontenery, ławice rybek.
- [x] **D3** Ryby z lampkami (ciało, zęby, wabik, reakcja na błysk).
- [x] **D4** Żywa drabina (łodyga, węzły, fala światła).
- [x] **D5** Kładki pękające (rysy, odłamki wzdłuż grawitacji).

### Etap E — Komin i rzeka
- [x] **E1** Żyły minerałów w kominie, pył spadający (`ZoneFxView`).
- [x] **E2** Tafla solanki, prąd (zastępuje smugi greyboxa w oprawie).
- [~] **E3** Prąd przyspiesza na 3 s po obrocie świata. *Wir bąbelków, winieta i osuwisko-pieczęć (`DoorArt`) czekają na Etap H.*
- [x] **E4** Murena w ciszy drabiny: tylko dwoje zielonych oczu i ledwie widoczna smuga (sylwetka zlewa się z mrokiem z założenia).

### Etap F — Wrak
- [x] **F1** Lampy awaryjne (mruganie, reakcja na wstrząs) — `WreckArtView`.
- [x] **F2** Haki z łańcuchem, koło zaworu z lampką, grodzie (`TrenchDoorArt`; lampy ostrzegawcze grodzi cyklicznych zostają z greyboxa), rura-podpowiedź (świeci do postępu koła, po otwarciu fala do drzwi).
- [x] **F3** Równonogi (chód, zwinięcie, budzenie).
- [x] **F4** Dziennik, kładki, schody, stoły mesy i okna mostka (`TrenchHazardArt`: deski na szynie, pękające szkło z bąbelkami).
- [x] **F5** Migające lampy, pył, spadający złom i kamienie z ostrzeżeniem (`CreaturesArtView`, razem z małą meduzą i anglerfishem).

### Etap G — Maszt (murena przeniesiona do Poziomu 3, decyzja użytkownika 2026-12-19)
- Murena (`MorayRig`, jej scenki i oczy w ciszy drabiny) nie dostaje oprawy w tym poziomie. Do usunięcia razem z jej logiką przy przenosinach.
- [~] **G1** ~~`MorayRig`~~: wypada (Poziom 3).
- [~] **G2** ~~Scenki mureny~~: wypadają (Poziom 3).
- [x] **G3** Maszt z olinowaniem (`WreckArtView`). *Outro wraku i efekt uderzenia w skałę: jak w greyboxie.*

### Etap H — Efekty i dopieszczenie
- [ ] **H1** Atrament w Poziomie 2 (pierścień, kleks), parzenie, ugryzienie.
- [ ] **H2** HUD: rant pigułki, poświata trajektorii.
- [ ] **H3** Mniej ruchu, przegląd wszystkich animacji w Studio.

### Etap I — Przegląd stylu rysunków
- [ ] **I1** Zestawienie wszystkich rysunków Poziomu 2 obok wersji z kodu (Studio: Kod / Rysowane) na tle prawdziwego kadru; wyrównanie tonów i rantów między odcinkami.
- [ ] **I2** Ocena na telefonie (wpis `stage`), poprawki.

### Etap J — Wydajność i playtest
- [ ] **J1** Pomiar po oprawie vs bazowy (A1), optymalizacje.
- [ ] **J2** Playtest `stage` całego poziomu na telefonie (oba tryby), poprawki.

---

## 7. Ryzyka

| Ryzyko | Co robimy |
| :-- | :-- |
| Ciemność zjada oprawę („po co rysować, skoro nic nie widać”) | Zasada dwóch warstw (§1.1): świecenie i kontur widać zawsze, ciało w świetle. Ewentualnie lekkie rozjaśnienie w trybie Docelowa (pytanie 2) |
| Obrót w rzece psuje tła i efekty | Paralaksa i cząsteczki w kontenerze świata, ruch liczony wzdłuż grawitacji; kadr „Rzeka obrócona” w Studio |
| Wydajność: maska ciemności + addytywne świecenie + cząsteczki | Jeden atlas, bez `Graphics` w trybie Docelowa, limity cząsteczek, pomiar po każdym etapie |
| Murena jako `MeshRope` wygląda „gumowo” | Segmenty z teksturą o wyraźnych cętkach, fala opóźniona od głowy do ogona; ocena w Studio przed scenkami |
| Design opisuje starą trasę | Mapowanie w §3; design zaktualizujemy po akceptacji planu |

---

## 8. Kolejność względem reszty

- **Sekcja 3** (Legowisko mureny) czeka. Gdy powstanie jej mechanika, oprawa dostanie `MorayRig` i podpis światła z designu (kanion, prześwit błękitu u góry).
- **Rysunki Poziomu 1** (plan 06, pilot P6) idą niezależnie. Styl zatwierdzony tam przenosimy tutaj w Etapie I.

---

## 9. Decyzje (2026-12-19)

1. **Klimat Otchłani:** pusta i ponura, z zachowaniem balansu. Mrok jest bohaterem (§1, §3.11).
2. **Ciemność w trybie Docelowa:** zostaje jak w grze. Efekty uzyskujemy punktowym światłem: blask meduz, ryb głębinowych, rzadkie subtelne światła w tle, m.in. mały eksplorator głębin (§3.11).
3. **Kolejność:** od Otchłani (Etapy D–E przed F). *Nie padło w odpowiedzi, przyjęta rekomendacja.*
4. **Rysunki SVG:** od razu w każdym etapie (§4a), bez osobnego pilota na koniec.
5. **HUD w rzece na zablokowanym telefonie:** *nie padło w odpowiedzi, przyjęta rekomendacja* — obracamy tylko licznik głębokości i serca do rogu, który po obrocie jest „górą”. Do zmiany, jeśli wolisz zostawić.

---

## 9a. Uwagi z implementacji

### Etapy A i C (2026-12-19)
- **Kod tła jest czysty i przetestowany** (`view/backdropLooks.ts`): rozmieszczenie sylwetek per strefa, rozmieszczenie dalekich świateł, zegar i tory eksploratora. Testy pilnują, że tło jest rzadkie (maks. 3 światła naraz, sylwetki co najmniej ~300 px od siebie na ekranie), że światła znikają we wraku i że przelot nie „skacze”.
- **Eksplorator:** przelot trwa 18 s, przerwa 38–70 s (pierwszy po 14–24 s), 4 ręczne tory na przemian w obie strony, reflektor omiata. Pojawia się w ogrodzie, na ławicy, w rzece i na drabinie; we wraku nigdy. Przy „mniej ruchu” nie pojawia się wcale.
- **Śnieg morski** jest zawsze zimnoszary: kolorowy pyłek wyglądałby jak wabik albo meduza.
- **Rysunki SVG:** tło i sylwetki są jeszcze z kodu (zapas z klucza `trench/...`). Rysujemy je wraz z elementami, które sylwetki zastępują (§4a), czyli od Etapu D.
- **Wydajność:** nie mierzona (A1 czeka): kontur to statyczna geometria, sylwetek jest ok. 25, cząsteczek 52 + 3 światła.

---

## 10. Poza zakresem

- Dźwięk i muzyka Poziomu 2 (osobny plan, wzorem planu 03 §3.8).
- Mechanika sekcji 3 (Legowisko mureny).
- Przejście Etap 2 → Etap 3 (design animacji §4) — razem z sekcją 3.

- SVG z Etapu D: `assets/drawn/abyss/bell|crate|fish.svg`; pozostałe klucze `abyss/*` (czułek, węzeł, lampka, deska, rysy) na razie z kodu.

- Etap E: bez nowych SVG (efekty to rozmyte plamy z `trench/soft`).

- Etap F: kody tekstur w `art/wreckTextures.ts`, bez SVG (rysunki po akceptacji sylwetek, Etap I).

- Powierzchnie i grodzie (B, F2) są z kodu, bez SVG; `DecalsView` (B3: napisy, bulaje, rury) i iglice/występy (B4) jeszcze nie przerobione.

- Etap I (częściowo): SVG dla `abyss/bell|crate|fish|angler` i `wreck/isopod|wheel|book|lamp`; powierzchnie 9-slice, haki, tła i efekty zostają z kodu. Etapy H1, H2 (atrament, HUD), J (pomiar wydajności) nie zrobione.

## Poprawka 2026-12-19: wrak jak statek, nie fabryka

Uwaga gracza: wrak wyglądał jak metalowa hala. Zmiany w oprawie (logika bez zmian):
- ściany wraku: kafel `wreck/plating` (pasy poszycia, nity w szwie, zacieki rdzy), dziury w burcie na otwartą wodę, ukwiały, gąbki i gorgonie na ścianach;
- pokłady: kafel `wreck/planks` (drewno na zardzewiałej belce), poszarpane końce, krótkie sople rdzy, muł w rogach, rzeczy załogi (beczka, koło ratunkowe, butelki, skrzynia konwoju, krzesło), pochylone schody z desek;
- tło: żebra statku (przechylone) zamiast łuków; paleta kadłuba zielonkawo-rdzawa (`WRECK_SURF`);
- maszt: słoje drewna, podarte żagle pod rejami, zwisające liny, wodorosty;
- klucz `trench/hull` powierzchni → `trench/hull-plate` (kolidował z sylwetką tła).
