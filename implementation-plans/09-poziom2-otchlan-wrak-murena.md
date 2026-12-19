# Plan 09 — Poziom 2 po pierwszym playteście: Otchłań → Wrak → Murena

> **Status:** zaakceptowany 2026-12-19 (decyzje w §10); kroki 1–5 zrobione (greybox, §11), sekcja 3 czeka. Powstała po uwagach z pierwszego przejścia wraku (plan 08, §2.9).
> **Zmienia plan [`08`](08-poziom2-przebudowa-trzy-sekcje.md):** kolejność sekcji, układ wraku, ciemność, równonogi. Opis Toni Otchłani (08 §3) i Legowiska Mureny (08 §4) zostaje, z poprawkami z §5 i §6 niżej. Plan oprawy Poziomu 2 przesuwa się na numer 10.
> **Zakres głębokości bez zmian:** `2000 m → 1000 m`.

---

## 0. Co wyszło z playtestu (uwagi gracza)

| # | Uwaga | Co zmieniamy |
| :-- | :-- | :-- |
| U1 | Skok na „chodzącego potworka” (równonoga) powinien go ogłuszać | Nadepnięcie z góry ogłusza (§2) |
| U2 | Za jasno, wszystko widać | Prawdziwa ciemność: mniejsza poświata, mniej lamp, błysk atramentu jako główne „oczy” (§1) |
| U3 | Zawór i właz to niewykorzystany potencjał | **Rozwidlenie na 3 drogi** z zagadką: drzwi ↔ koło na niższym pokładzie (§4.3) |
| U4 | Wrak ma bardziej przypominać statek | Układ pokładów jak w prawdziwym statku, wręgi, bulaje, grodzie, napisy na ścianach (§3) |
| U5 | Zawalanie się wraku — dłuższe i bardziej zawiłe | Kilka pomieszczeń, które sypią się po kolei: okna, kajuty, zamykające się grodzie (§4.5) |
| U6 | Na końcu wyjście na pokład i padający maszt, bez żadnej informacji | Finał „Maszt”: gracz sam widzi, że nie ma wyjścia i musi uciekać (§4.6) |
| U7 | Trzęsienia wywołuje murena; scenka, w której się pojawia | Murena jest przyczyną zawalenia, krótka scenka przy pierwszym wstrząsie (§4.4) |
| U8 | Kolejność: Otchłań → Wrak → Murena | Nowa kolejność sekcji (§5) |

---

## 1. Ciemność, która naprawdę jest ciemnością (U2)

Dziś: ciemność 72–88% krycia, poświata bohatera 95–170 px, lampa prawie w każdym pomieszczeniu, świecą też haki, koła i równonogi. Efekt: widać całe pomieszczenie.

**Nowe zasady:**

| Element | Teraz | Nowe |
| :-- | :-- | :-- |
| Krycie ciemności | 0,72–0,88 | **0,95–0,97** (Łatwy 0,9) |
| Poświata bohatera (pełny / pusty atrament) | 170 / 95 px | **110 / 60 px**, miękka krawędź |
| Błysk atramentu | 140 px, 2 s | **220 px, 2,5 s** — to główny sposób „rozejrzenia się” |
| Ślad po błysku (nowe) | — | Krawędzie ścian i półek oświetlone błyskiem **żarzą się słabo jeszcze ~4 s** (gracz „zapamiętuje” mapę i planuje skok po zgaśnięciu) |
| Lampy | prawie w każdym pokoju | **Tylko awaryjne**: 1 na pomieszczenie, przy wyjściu albo kole; część mruga. Reszta martwa |
| Haki, koła, równonogi | własne światło 45–70 px | Haki: tylko odblask 20 px. Koło: mała czerwona lampka (cel, 40 px). Równonogi: **brak światła** — widać je tylko w błysku i w poświacie (stąd napięcie) |
| Krewetki | 40 px | 25 px (świecą słabo, prowadzą wzrok) |

- Ostrzeżenia (spadający złom, żabnica, drżący równonóg) dalej rysujemy **nad** ciemnością — zagrożenie nigdy nie jest niewidzialne, ale otoczenie tak.
- W Basic geometria też idzie pod maskę ciemności (sprawdzić, czy żadna warstwa greyboxu nie wylatuje nad nią).
- Wszystkie liczby w `trenchConstants` i na mapie (`darkness`), test jednostkowy pilnuje progów (żeby nikt nie rozjaśnił przypadkiem).

---

## 2. Równonóg: nadepnięcie ogłusza (U1)

- **Kontakt z góry** (bohater leci w stronę grzbietu, czyli przeciwnie do `up` równonoga, z prędkością > ~150 px/s): równonóg **zwija się na 3 s**, bohater lekko się odbija (jak od trampoliny, ok. 40% prędkości), **bez obrażeń**. Dźwięk „chrup”, gwiazdki.
- **Kontakt z boku / od przodu** podczas pełzania: obrażenia jak dziś.
- Zwinięty: niegroźny, śliski (zostaje). Na skok w niego też się odbijasz.
- **Błysk atramentu** już go nie zwija — **odpędza**: równonóg zawraca i ucieka od światła. Dwie różne odpowiedzi na jednego wroga: nadepnąć (żeby przejść po nim) albo przegonić (żeby zrobił miejsce).
- Test jednostkowy: kontakt z góry = zwinięcie i brak trafienia; z boku = trafienie.

---

## 3. Wrak, który wygląda jak statek (U4)

Statek stoi prosto (z lekkim przechyłem w górnych pokładach), my wchodzimy **od dna i idziemy w górę przez kolejne pokłady**, jak w przekroju prawdziwego statku:

```
           ┌──── maszt (bocianie gniazdo, olinowanie)
           │
   ════════╧═══════  POKŁAD GŁÓWNY (otwarta woda nad głową)
   │ mostek │ nadbudówka │
   ├────────┴────────────┤  POKŁAD A — kajuty załogi, mesa, klatka schodowa
   ├─────────────────────┤  POKŁAD B — korytarz grodziowy (ROZWIDLENIE), kajuta kapitana
   │ szyb   ║ dolna       │
   │ drabin.║ ładownia    │  POKŁAD C — szyb drabinowy | ładownia (za grodzią z bulajami)
   ├────────╨─────────────┤
   │     maszynownia      │  POKŁAD D — maszynownia, wał śruby
   └──── zęzy / przebicie w dnie (wejście z Otchłani)
```

**Co ma „czytać się” jak statek (greybox i potem oprawa):**
- **Wręgi** — co ~160 px poziome żebra w ścianach kadłuba (cienkie, niekolidujące), dno zwęża się do stępki (skośne ściany zęz).
- **Bulaje** — okrągłe okienka w ścianach (za nimi czarna woda, czasem przepływa coś świecącego). W grodzi między szybem drabinowym a ładownią: bulaje, przez które **widać ładownię i czerwoną lampkę koła** już w drodze w górę.
- **Grodzie i owalne drzwi** z kołem zamka, **trapy** (skośne schody = kapsuły), **drabiny** (wąskie szyby), **koje** w kajutach (małe półki jedna nad drugą), stoły w mesie, rury i zawory, wał śruby w maszynowni.
- **Napisy na ścianach** (szablonowe, jak na statku): `POKŁAD C`, `ŁADOWNIA 2`, `MASZYNOWNIA`, `KAJUTA KAPITANA`, strzałki ewakuacyjne. W greyboxie zwykły tekst w świecie — tani, a od razu wiadomo, gdzie jesteśmy.
- **Rura sterująca**: od zamka drzwi grodziowych (droga 1) biegnie po ścianie rura aż do koła w dolnej ładowni. W błysku atramentu widać, dokąd prowadzi — to jedyna „podpowiedź” zagadki, bez tekstu.

---

## 4. Sekcja 2 — Wrak Konwoju ABYSS (`1750 → 1350 m`, ok. 10 500 px)

Logika z planu 08 zostaje (koła zaworów, haki, równonogi, ukośne pokłady, świetlik, złom). Zmienia się układ i dochodzi kilka nowych elementów (§7).

### 4.1. Wejście: zęzy i maszynownia (pokład D, ~1800 px)

- Z Otchłani wpływamy **przez przebicie w dnie** (skośne ściany zęz, wręgi jak klatka żeber).
- **Właz z kołem** do maszynowni — nauka koła (jak dziś).
- Maszynownia: śliski silnik, przejście pod ramą, **pierwszy równonóg na płaskiej podłodze**: nauka nadepnięcia (§2). Drugi na ścianie: nauka odpędzania błyskiem.

### 4.2. Pokład C: szyb drabinowy (~1000 px)

- Wąski szyb (ok. 120 px szerokości) po lewej, szybkie odbijanie ściana–ściana. Po prawej, za grodzią z bulajami, **dolna ładownia**: przez bulaje widać kołyszące się haki, meduzy i **czerwoną lampkę koła** na dole. Gracz jeszcze nie wie, po co.
- Na szczycie szybu: punkt kontrolny „Korytarz grodziowy”.

### 4.3. Pokład B: ROZWIDLENIE na trzy drogi (U3)

Korytarz grodziowy na całą szerokość statku. Trzy wyjścia, każde widać od razu:

1. **W lewo i w górę — drzwi grodziowe (droga dalej).** Krótka drabina do wielkich owalnych drzwi z kołem zamka i czerwoną lampką. **Zamknięte.** Złapanie się ich nic nie daje (zgrzyt). Z zamka biegnie w dół rura sterująca (§3).
2. **Środek, przez okienko — kajuta kapitana (ślepa uliczka, easter egg).** Wąski bulaj w suficie (ledwo się mieścisz), za nim mała kajuta:
   - **akwarium z malutką ośmiornicą**, która macha do Oktusia i chowa się, gdy strzelisz atramentem;
   - **dziennik kapitana** — zebrany pokazuje krótką notkę fabularną (ABYSS chciało złapać „coś dużego w kanionie” — zapowiedź mureny) i liczy się jako **sekret** (zapis w postępie, gwiazdka na ekranie ukończenia);
   - dzwon okrętowy, który dzwoni po trafieniu;
   - nagroda za ciekawość: pełne uzupełnienie atramentu i 3 krewetki.
3. **W prawo, przez dziurę w podłodze — dolna ładownia (wyzwanie).** Postrzępiona dziura w pokładzie, pod nią ciemność.

**Dolna ładownia (pokład C, prawa część, ~290 × 1000 px) — zejście w dół i koło:**
- Zejście jest **w dół**, czyli coś nowego w grze wspinaczkowej. Na dnie **„zupa meduz”**: zalane zęzy pełne meduz (wpadnięcie = parzenie i wyczołgiwanie się, nie śmierć).
- Droga na dół: **3 haki** nad zupą (skaczesz z haka na hak w dół i w bok), **skrzynie na wspornikach, po których chodzą równonogi** (nadepnij albo przegoń błyskiem, żeby wylądować), jedna **pękająca kładka** (§7), meduzy dryfują między hakami.
- **Koło** stoi na półce tuż nad zupą, przy grodzi — w tym miejscu, które było widać przez bulaj. Kręcenie trwa dłużej (1,2 s), a po rurze w stronę koła pełznie równonóg: najpierw się nim zajmij.
- Obrót koła: zgrzyt w całym statku, **drzwi z drogi 1 otwierają się** (słychać daleki trzask i syk), a **dźwig opuszcza paletę na łańcuchu** — winda (`lift`), która wywozi bohatera z powrotem na korytarz grodziowy przez dziurę. Kto woli, może też wrócić po hakach.

### 4.4. Pokład A: kajuty załogi i pierwsze wstrząsy — scenka z mureną (U7)

- Za drzwiami grodziowymi: korytarz kajut, z rzędem bulajów w prawej ścianie.
- **Scenka (ok. 4 s, sterowanie zablokowane):** cisza, potem w bulajach przesuwa się **ogromne oko i świecąca obroża ABYSS**, za nim długie ciało, które nie chce się skończyć. Uderzenie — cały statek się przechyla, gasną resztki lamp, z sufitu sypie się pył. Od tej chwili murena co kilka sekund uderza we wrak.
- Bez tekstu, bez podpowiedzi. Gracz rozumie: coś wielkiego jest na zewnątrz.

### 4.5. Zawalanie się wraku — długie i zawiłe (U5, ~3000 px)

**Zamiast licznika czasu z obecnej wersji: wstrząsy.** Co ~7 s (Łatwy ~9 s) murena uderza: najpierw zapowiedź (dudnienie, drżenie ekranu, pył z sufitu w miejscach, gdzie coś spadnie), po ~1 s uderzenie. Każde uderzenie zmienia pomieszczenie: spada złom, pękają kładki, przesuwają się meble, zatrzaskują się grodzie. Nie ma śmierci za czas; giną tylko HP i jest kilka punktów kontrolnych. To ma być inne niż pościg grodzi z Poziomu 1 (tam goni linia od dołu, tu **świat zmienia się wokół ciebie**).

Pomieszczenia po kolei (każde ma swój pomysł):
1. **Mesa** — stoły to przyczepne blaty; przy wstrząsie **zjeżdżają** po przechylonej podłodze (krótkie ruchome platformy). Krzesła spadają jak złom.
2. **Klatka schodowa** — trap w górę **zawala się na oczach gracza** przy pierwszym wstrząsie. Objazd: przez **okno do kajuty obok** i w górę przez dziurę w jej suficie (koje jako półki).
3. **Korytarz z grodziami** — grodzie przed tobą **zamykają się po kolei** w rytmie wstrząsów (drzwi na cyklu). Albo zdążysz, albo idziesz przez kajuty bocznymi oknami (dłużej, ale bezpieczniej).
4. **Przechylone kajuty** (obecne ukośne pokłady) — tym razem **podłogi pękają** po chwili stania.
5. **Nadbudówka i mostek** — okna mostka trzeba wybić (dwa uderzenia, jak świetlik), za nimi pokład główny.

Punkty kontrolne: wejście na pokład A (przed scenką), klatka schodowa, mostek.

### 4.6. Finał: pokład główny i maszt (U6)

- Wylot na **otwarty pokład**: nad głową tylko czarna woda, z boku ściana kanionu, w oddali krąży świecąca obroża mureny.
- Jedyna rzecz, po której można iść wyżej, to **maszt** (wysoki, z poprzeczkami i olinowaniem). Gracz wspina się po nim, bo to oczywista droga.
- W połowie masztu murena **owija się wokół jego podstawy**. Wanty pękają jedna po drugiej (trzask, liny opadają), **maszt zaczyna się przechylać**: najpierw powoli, potem coraz szybciej, w stronę ściany kanionu. Za plecami zapada się właz na mostek (nie ma powrotu), pokład zaczyna się zsuwać.
- **Żadnej informacji, licznika ani dymka.** Gracz widzi, że świat dosłownie leci pod nim, i sam musi wymyślić ucieczkę: **biec po padającym maszcie do jego czubka** (maszt to obracająca się przyczepna belka, niesie bohatera jak hak) i **wyskoczyć na półkę ściany kanionu**, zanim maszt uderzy w skały.
- Jeśli zostaniesz na maszcie, gdy uderzy: zrzuca cię w dół, tracisz 1 HP i wracasz na początek pokładu (punkt kontrolny „Pokład główny”). Na Łatwym maszt pada wolniej.
- **Scenka przejścia (ok. 3 s):** bohater na półce, wrak z masztem zsuwa się z krawędzi w otchłań, murena odrywa się od niego, odwraca łeb w stronę światła Oktusia… cięcie → sekcja 3.

---

## 5. Nowa kolejność sekcji (U8)

| # | Sekcja | Głębokość | Treść | Przejście dalej |
| :-- | :-- | :-- | :-- | :-- |
| 1 | **Toń Otchłani** | `2000 → 1750 m` | Plan 08 §3: otwarta woda bez ścian, żywe lądowiska (meduzy, świecące ryby), dryfujące kontenery ABYSS (ładunek, który wypadł z wraku nad nami), spadnięcie w otchłań = 1 HP (nie na Łatwym). Start: zawór stacji zatrzaskuje się za nami (obecne intro). | Nad głową z ciemności wyłania się **dno wraku**; błysk pokazuje przebicie w kadłubie → wpływamy do środka |
| 2 | **Wrak Konwoju ABYSS** | `1750 → 1350 m` | §4 | Maszt i półka kanionu |
| 3 | **Legowisko Mureny** | `1350 → 1000 m` | Plan 08 §4: kanion z norami, murena poluje na światło, chmura atramentu jako wabik | Murena cofa się przed światłem → Poziom 3 |

- **Toń Otchłani jest krótsza** (250 m zamiast 400 m), bo jest wstępem. W połowie: **zapowiedź mureny** — daleko w ciemności przesuwa się świecąca obroża (1–2 s), bez żadnej interakcji.
- Wrak jest dłuższy (400 m) i jest sercem poziomu.

## 6. Murena spina cały poziom (U7)

- Sekcja 1: tylko odległy błysk obroży.
- Sekcja 2: oko w bulajach, wstrząsy, owinięty maszt — **nigdy nie widać jej całej**.
- Sekcja 3: polowanie (plan 08 §4) — wreszcie widać ją w całości.

---

## 7. Nowe elementy (logika w `game/`, bez PixiJS)

| Element | Co robi | Gdzie |
| :-- | :-- | :-- |
| `Isopod` — nadepnięcie, odpędzanie | Kontakt z góry ogłusza (zwinięcie 3 s, odbicie, bez obrażeń); błysk zawraca go | §2 |
| `CrumbleFloor` (pękająca kładka) | Przyczepna; po ~0,8 s stania (albo przy wstrząsie) pęka i spada; wraca po restarcie | ładownia, kajuty |
| `QuakeDirector` (wstrząsy mureny) | Rytm: zapowiedź → uderzenie; przy uderzeniu wysyła sygnał `quake`, na który reagują: kładki, złom, przesuwane stoły, grodzie. Włączany i wyłączany skryptem | §4.5 |
| Grodzie na cyklu | Drzwi z `CycleTimeline` (otwarte / zamykają się / zamknięte), zgrane z wstrząsami | korytarz grodziowy pokładu A |
| `FallingMast` | Przyczepna kapsuła obracająca się wokół podstawy (start skryptem, przyspiesza); niesie bohatera jak hak; uderzenie z bohaterem na pokładzie = zrzut i 1 HP | §4.6 |
| Koło → kilka skutków | Sygnał `valve:<id>` w skrypcie otwiera drzwi **i** rusza windę (`lift` — jest już w `MovingPlatform`) | §4.3 |
| Sekret | `secrets` w `LevelDef` (zbieralny dziennik), zapis w `save/progress`, gwiazdka na ekranie ukończenia | §4.3 |
| Napisy na ścianach i wręgi | `decals` w `LevelDef` (tekst, pozycja, obrót) — czysto wizualne, w greyboxie tekst | §3 |
| Ślad po błysku | Oświetlone błyskiem krawędzie żarzą się ~4 s (w `LightField` / `DarknessView`) | §1 |
| Scenki | Akcje skryptu: `cameraPan` (kamera do punktu i z powrotem), `moraySighting` (sylwetka/oko w zadanym miejscu, widok greybox nad ciemnością) | §4.4, §4.6 |

**Usuwamy / zmieniamy:** licznik zawalenia (`timer`) znika z wraku (akcja zostaje w skrypcie na przyszłość); świetlik mostka zamienia się w okna mostka; obecny finał (zsuwający się wrak + `complete`) przenosi się na koniec sekcji 3, a w sekcji 2 zostaje scenka przejścia.

---

## 8. Trudność i długość

- Wrak dla wprawnego gracza ~2,5 min (z kajutą kapitana ~3 min), Toń ~1 min, Legowisko ~1,5 min. Cały poziom ok. 5 min.
- Łatwy: ciemność 0,9, wstrząsy co ~9 s, maszt pada o 30% wolniej, spadnięcie w otchłań bez kary.
- Trudny: wstrząsy co ~6 s, krótsze okno na grodziach.

## 9. Kolejność prac

1. **Ciemność (§1) i nadepnięcie równonoga (§2)** na obecnym wraku — szybko do sprawdzenia przez gracza (wpis w playtestach).
2. **Przebudowa wraku do §4.1–4.3** (statek, rozwidlenie, kajuta kapitana, dolna ładownia, koło + winda, napisy, wręgi, bulaje).
3. **Pokład A: scenka z mureną, wstrząsy, zawalanie (§4.4–4.5)** — `QuakeDirector`, `CrumbleFloor`, grodzie na cyklu.
4. **Finał z masztem (§4.6)** — `FallingMast`, scenka przejścia.
5. **Toń Otchłani jako sekcja 1 (§5)** — nowa mapa pod wrakiem, zapowiedź mureny, przejście przez dno wraku.
6. Sekcja 3 (Legowisko Mureny) — osobny etap prac, po akceptacji 1–5.

Po każdym kroku: `npm run typecheck`, `npm test`, wpisy w `playtests.ts` (feature w Basic + stage), merge do `main`. Boty przejezdności i testy end-to-end — po stronie użytkownika (jak ustalono przy planie 08).

## 10. Decyzje (2026-12-19)

1. **Dziennik kapitana** liczy się jako sekret z gwiazdką na ekranie ukończenia — tak.
2. **Maszt:** zostanie na maszcie w chwili uderzenia = **od razu porażka** (powtórka od punktu kontrolnego „Pokład główny”).
3. **Wstrząsy zamiast licznika** — tak.

## 11. Stan realizacji (2026-12-19)

Kroki 1–5 zrobione w grafice Basic (greybox; Docelowa pokazuje na razie te same widoki):

- **Logika:** `game/wreck/` — `CrumbleFloor` (kładki i schody, pękają pod graczem albo przy wstrząsie, opcjonalnie wracają po `backS`), `Quakes` (uderzenia mureny: spokój → pył → uderzenie; tempo zależy od trudności), `FallingMast` (przechył → uderzenie w skałę → zsuw; zostanie na maszcie = porażka `crushed`); `game/abyss/` — `GiantJelly`, `SinkingCrate`, `Siphonophore`. Runtime: nadepnięcie równonoga, pamięć błysku, ławice, sekrety, pasy otchłani (`LevelDef.abyss`: daleki upadek wraca na ostatni chwyt za 1 serce, na Łatwym bez kary), zatrzaśnięte koła zaworów przy restarcie wyżej, skały i platformy „na wstrząs”.
- **Mapa** (`level2Map.ts`): sekcje `abyss` (0 → −2950) i `wreck` (−2950 → −13600), 8 punktów kontrolnych (start, kontener, zęzy, rozwidlenie, pokład załogi, klatka schodowa, mostek, pokład główny). Napisy pokładów, wręgi, bulaje i rury (`decals`).
- **Skrypt:** zapowiedź mureny w Otchłani (błysk obroży, cisza), scenka z okiem w bulajach (`cameraPan`, `moray`), wstrząsy zamiast licznika, maszt bez żadnej podpowiedzi, wyjście na półkę i odwrócenie się mureny.
- **Widoki:** `AbyssGreyboxView` (meduzy, kontenery, drabina, ławice, kładki, maszt, pył), `DecalsView` (pod ciemnością), `FlashMemoryView`, `MorayCutsceneView`, dziennik w `WreckGreyboxView`.
- **Testy:** `level2Map.test.ts`, `level2Runtime.test.ts` (bezpieczne punkty kontrolne, wstrząsy po restarcie, sekret, upadek w otchłań, zasięg masztu), `collapse.test.ts`.

Zostaje: boty przejezdności i smoke (`level2Map.route.slow.test.ts` nie zna ruchomych platform Otchłani ani kół zaworów — po stronie użytkownika), oprawa Docelowa, sekcja 3 (Legowisko Mureny).

## 12. Otchłań — druga wersja (2026-12-19)

Prośba gracza: pilot „poziomego” odcinka (meduzy w górę i w dół, pękające półki, scenka wejścia), trudny komin, z którego spada się na dno, i ławica ryb z lampkami na czołach. Otchłań od dołu:

1. **Ogród meduz** (`ABYSS_START` → ok. 2200): kontenery, wielkie meduzy, ławica rybek. Punkt `cp-shoal` na skale.
2. **Ławica ryb głębinowych** (2200 → 1170): skalne iglice; trzy ławice `LureShoal` (`game/abyss/LureShoal.ts`) — ryby to kółka `bite` na orbitach z lampką (światło w `collectLights`). Każdy strzał błyska: ryby w promieniu `INK_FLASH_RADIUS` rozpierzchają się i gasną na `LURE_DARK_S`.
3. **Komin** (`CHIMNEY`, 1000 → −300): wąska szczelina z występami 34×16 na zmianę. Żaden pas ratunkowy go nie obejmuje — upadek kończy się na dnie komina. Punkt `cp-chimney` na dnie.
4. **Podwodna rzeka** (`RIVER`, −380 → −2300): fabularnie strumień ciężkiej, słonej wody płynący po dnie oceanu. Skrypt `river-enter` (trzęsienie, prąd porywa bohatera) włącza akcję `{type:'gravity', side:true}` — grawitacja w `PhysicsWorld` idzie w +X, opór osi się zamienia. Meduzy `side: true` jeżdżą wzdłuż X, pękające półki `river-shelf-*` stoją pionowo. Pas `side` z `deep` (dno rzeki) zwraca na ostatni chwyt. `river-exit` przy wysokiej półce przywraca pion. Punkt `cp-river` (normalna −X).
5. **Żywa drabina** i dalej bez zmian.

**Obrót widoku:** gdy grawitacja jest boczna, a ekran poziomy, `GameplayCamera.setTurn` obraca świat o 90° (postęp w prawo, grawitacja w dół). Na pionowym telefonie `RotatePhonePrompt` prosi o obrót w prawo — przy blokadzie obrotu fizyczny dół wypada wtedy na +x płótna. Proca przelicza ciągnięcie przez `camera.screenToWorldDir`. HUD się nie obraca (na zablokowanym telefonie leży bokiem — do decyzji przy oprawie).

**Do zrobienia później:** boty tras (`level2Map.route.slow.test.ts`) nie znają ruchomych platform ani bocznej grawitacji; smoke Poziomu 2; oprawa (meduzy bokiem, ryby, komin, rzeka).
