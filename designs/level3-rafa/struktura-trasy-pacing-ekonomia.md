# Etap 3: Rafa Koralowa — Struktura Trasy, Pacing i Ekonomia

> **Dokument level designu (Layout, Pacing & Economy)**  
> **Dokumenty nadrzędne:** [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md), [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md)  
> **Powiązania poziomowe:** [opis-fabuly-poziomu.md](file:///c:/dev/climbing-game/designs/level3-rafa/opis-fabuly-poziomu.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level3-rafa/opis-przeciwnikow.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level3-rafa/opis-eventow-mechanik.md)

---

## 1. Parametry Przestrzenne i Mapowanie Głębokości

* **Szerokość logiczna kanału (`WORLD_WIDTH`):** `450 px` (`x = 0 .. 450`).
* **Całkowita wysokość logiczna Etapu 3:** `16,000 px` (lokalna oś `Y`: `y = 0` na wejściu przy `1000 m` → `y = -16,000` przy wylocie na `200 m`). W tabelach poniżej stosujemy wysokość wzniesienia `altitudePx = -y` (`0 → 16,000 px`).
* **Docelowy czas przejścia (czysty bieg):** `80–105 s` (średnio `~92 s`, czyli `~174 px/s` efektywnej wspinaczki; dzięki prądom morskim i łańcuchom ukwiałów w Sekcjach 3 i 5 tempo odczuwalne jest bardzo dynamiczne).
* **Skala pojedynczego skoku (z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)):**
  * Pełny strzał pionowy (`MAX_IMPULSE = 940 px/s`): szczyt ok. `320–360 px` w górę.
  * Przeciętny skok skośny (`45°–65°`): `200–270 px` w górę.
  * Prądy morskie w tym etapie modyfikują trajektorię — prąd wznoszący wydłuża skok do `450–550 px`, a prąd boczny znosi o `80–140 px/s`, co gracz kontruje kątem strzału lub korektą w *Bullet-Time Aim*.

### 1.1. Mapowanie Odcinkowe Głębokości (`1000 m → 200 m`)

Stały przelicznik `DEPTH_SCALE = 20 px / 1 m` przekłada `800 m` wspinaczki na `16,000 px` trasy:

| Sekcja | Nazwa Strefy | Głębokość (`m`) | Zakres `altitudePx` | Wysokość (`px`) | Docelowy Czas | Rola w Krzywej Nauki |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Krawędź Zmierzchu** | `1000 m – 840 m` | `0 – 3,200` | `3,200 px` | `16–20 s` | Oddech po Etapie 2; ukwiały `BOUNCE_PAD`, pierwszy łagodny prąd i ognisty koralowiec |
| **2** | **Kolorowy Labirynt** | `840 m – 640 m` | `3,200 – 7,200` | `4,000 px` | `20–26 s` | Śliskie muszle `NON_STICKY`, wprowadzenie rozdymek i kłapiących małży; rozwidlenia tras |
| **3** | **Korytarze Prądów** | `640 m – 440 m` | `7,200 – 11,200` | `4,000 px` | `18–24 s` | Czysty *flow*: łączenie prądów kierunkowych, ukwiałów i korekt *Bullet-Time Aim* |
| **4** | **Górna Korona** | `440 m – 300 m` | `11,200 – 14,000` | `2,800 px` | `14–18 s` | Test kombinacji (prądy + małże + rozdymki) i Bezpieczna Laguna przed finałem |
| **5** | **Finał: Strefa Wirów** | `300 m – 200 m` | `14,000 – 16,000` | `2,000 px` | `12–17 s` | Silne wiry wodne, spadające ławice krabów i finałowy prąd wznoszący w bramie `200 m` |

---

## 2. Szczegółowa Struktura Trasy (Sekcja po Sekcji)

### Sekcja 1: Krawędź Zmierzchu (`0 – 3,200 px` | `1000 m – 840 m`)
* **Szerokość grywalna:** `340 px` (`x = 55 .. 395`), szeroka i przyjazna po napiętym finale Etapu 2.
* **Kluczowa lekcja:** *Rafa nagradza pęd — ukwiały odbijają za darmo, a kolory ostrzegają przed parzącym koralowcem.*
* **Układ segmentów:**
  1. **`0 – 500 px` (Próg Światła):** Łagodne wejście z bazaltowych ścian w wapienne tarasy `SAFE_STICKY`. Brak zagrożeń. Na środku `2` krewetki rafowe zachęcające do pierwszego długiego skoku w światło.
  2. **`500 – 1,650 px` (Szlak Ukwiałów):** Trzy duże sprężyste ukwiały (`BOUNCE_PAD`) ustawione naprzemiennie pod kątem `35°–45°` na półkach skalnych. Pozwalają przelecieć niemal cały odcinek zygzakiem bez zużycia atramentu.
  3. **`1,650 – 2,450 px` (Pierwszy Łagodny Prąd):** Szeroki, stały prąd wznosząco-ukośny (`30°` w prawo, delikatne przyspieszenie) niosący linię `3` krewetek. Na końcu prądu bezpieczna ściana `SAFE_STICKY`.
  4. **`2,450 – 3,200 px` (Pierwszy Ognisty Koralowiec):** Pojedynczy pas parzącego koralowca (`HAZARD`, długość `90 px`) porastający krawędź środkowej wyspy, z szerokim na `140 px` prześwitem po obu stronach — uczy wizualnego kodu zagrożenia bez presji czasu.

### Sekcja 2: Kolorowy Labirynt (`3,200 – 7,200 px` | `840 m – 640 m`)
* **Szerokość grywalna:** `320–360 px`, dzielona koralowymi filarami na równoległe korytarze.
* **Kluczowa lekcja:** *Czytanie rytmu żywych mieszkańców rafy (rozdymek i małży) oraz omijanie śliskich muszli.*
* **Układ segmentów:**
  1. **`3,200 – 4,400 px` (Śliskie Muszle `NON_STICKY` + Rozdymka):** Lewy filar pokryty perłową muszlą (`NON_STICKY`), prawy wapieniem (`SAFE_STICKY`). Na wysokości `3,850 px` pojawia się pierwsza **Rozdymka** w szerokim przejściu — wyraźny cykl nadymania uczy gracza czekania na moment skurczenia lub przelotu drugą stroną.
  2. **`4,400 – 5,800 px` (Wprowadzenie Kłapiących Małży):** Dwie **Wielkie Małże** umieszczone na półkach przy ścianach. Pierwsza jest całkowicie opcjonalna (kryje krewetkę w środku — nagroda za refleks), druga pilnuje wąskiego przejścia między wyspami (`prześwit po otwarciu = 120 px`).
  3. **`5,800 – 7,200 px` (Rozwidlenie: Korytarz Muszli vs Ogród Koralowy):**
     * *Tor Lewy (Bezpieczny / Techniczny):* Wapienne ściany `SAFE_STICKY`, `1` rozdymka i `1` krewetka; spokojne tempo.
     * *Tor Prawy (Szybki / Ryzykowny):* Dwa ukwiały `BOUNCE_PAD` przerzucające nad pasmem ognistych koralowców prosto do małży z `2` krewetkami.

### Sekcja 3: Korytarze Prądów (`7,200 – 11,200 px` | `640 m – 440 m`)
* **Szerokość grywalna:** `350–380 px` (duża przestrzeń manewrowa pod dynamiczne prądy).
* **Kluczowa lekcja:** *Płynięcie z nurtem oceanu i korygowanie lotu w Bullet-Time Aim.*
* **Układ segmentów:**
  1. **`7,200 – 8,600 px` (Prądy Naprzemienne):** Dwa poziome pasma prądów (`lewo → prawo`, wyżej `prawo → lewo`, wysokość pasma `160 px`) przedzielone wyspami z ukwiałami. Gracz celuje pod lekkim kątem „pod prąd”, by wylądować dokładnie na kolejnym ukwiale lub krewetce.
  2. **`8,600 – 9,900 px` (Slalom w Nurcie):** Ukośny prąd wznoszący (`45°`) prowadzi wprost w stronę grupy `2` rozdymek zsynchronizowanych naprzemiennie oraz pasma parzącego koralowca na suficie łuku — idealny moment na krótkie użycie *Bullet-Time Aim* i wyskok z nurtu w bok.
  3. **`9,900 – 11,200 px` (Autostrada Rafowa):** Sekwencja łącząca pionowy prąd wznoszący, `2` krewetki w powietrzu i parę ukośnych ukwiałów `BOUNCE_PAD`. Buduje ekscytujące poczucie prędkości i lekkości przed trudniejszą końcówką etapu.

### Sekcja 4: Górna Korona (`11,200 – 14,000 px` | `440 m – 300 m`)
* **Szerokość grywalna:** `290–330 px`.
* **Kluczowa lekcja:** *Opanowanie zmiennych prądów przybojowych i regeneracja przed finałową strefą wirów.*
* **Układ segmentów:**
  1. **`11,200 – 12,500 px` (Prądy Pulsacyjne i Małże):** Pierwsze **prądy pulsacyjne** (włączają się i słabną w czytelnym `3.4 s` rytmie) w sąsiedztwie wielkich małży i ścian z fragmentami ognistych koralowców.
  2. **`12,500 – 13,650 px` (Komora Przybojowa):** Wąski komin z `2` rozdymkami patrolującymi i perłową taflą muszli na jednej ze ścian, prowadzący do półki końcowej.
  3. **`13,650 – 14,000 px` (Bezpieczna Laguna — Checkpoint Wewnętrzny):** Krótka, spokojna grota (`350 px` wysokości) z dwiema ścianami `SAFE_STICKY`, `2` krewetkami i zero zagrożeń. Daje `1.5–2 s` oddechu oraz pełny zapas atramentu przed wejściem w finałową Strefę Wirów.

### Sekcja 5: Finał Aktu III — Strefa Wirów i Lawina Krabów (`14,000 – 16,000 px` | `300 m – 200 m`)
* **Szerokość grywalna:** `330–360 px` (otwarta korona rafy, by wiry nie wbijały gracza w ciasne ściany).
* **Zasada konstrukcji finału:**
  * Ściany boczne są w `90%` `SAFE_STICKY` (brak śliskich pułapek na sam koniec, by gracz mógł zawsze pewnie złapać się skały po wyjściu z wiru).
  * **Nie ma tu pościgu od dołu** (odróżnia to finał Etapu 3 od finału Etapu 1 i 2) — napięcie buduje **chaos przestrzeni wokół gracza**: znoszące wiry + zagrożenie spadające z góry!
* **Przebieg sekwencji:**
  1. **`14,000 – 14,750 px` (Pierwszy Wir i Kraby Zwiadowcze):** Duży wir obracający się zgodnie z ruchem wskazówek zegara pośrodku areny (`x = 225`), znoszący lecącego Oktusia w stronę prawej półki `SAFE_STICKY`. Z wyższej półki spada pierwsza mała grupa `2` krabów z wyraźnym `0.85 s` sypaniem piasku z góry.
  2. **`14,750 – 15,650 px` (Podwójny Wir i Lawina Krabów):** Dwa mniejsze wiry o przeciwnych kierunkach rotacji tworzą efekt „procy wodnej” (wystarczy wlecieć w ich zewnętrzny łuk, by zyskać pęd w górę!). Jednocześnie z `3` półek u góry schodzą falami małe ławice krabów (`3–4` kraby na falę) — bezpieczne wnęki pod występami skalnymi pozwalają przeczekać lawinę lub ominąć ją bokiem.
  3. **`15,650 – 16,000 px` (Brama Korony — Potężny Prąd Wznoszący):** W centrum szczytu rafy otwiera się potężny, ciągły **Prąd Wznoszący** (`x = 165 .. 285`), który zasysa Oktusia i wystrzeliwuje go ponad koronę rafy prosto w jasną, spienioną toń **Etapu 4 (`200 m`)**.

---

## 3. Wykres Pacingu (Napięcie vs Tempo)

```
Napięcie / Flow
  ▲
5 │                                                      ╭─── Sekcja 5: Wiry + Kraby!
4 │                                     ╭──╮  Sekcja 4   │
3 │                    ╭───╮  Sekcja 3  │  ╰──╮(Laguna)──╯
2 │        ╭───╮ Sek.2 │   ╰────────────╯
1 │  ╭─────╯   ╰───────╯
0 └──┴─────────────────────────────────────────────────────────► Wysokość (px)
     0    3200       7200           11200   13650  14000    16000
    1000m 840m       640m            440m   317m   300m     200m
```

* **Fale napięcia i „flow”:** Etap 3 ma najwyższe poczucie płynności ruchu w całej grze — po technicznej Sekcji 2 gracz dostaje szybkie, satysfakcjonujące Korytarze Prądów (Sekcja 3), a przed chaotycznym finałem w Sekcji 5 odpoczywa w Bezpiecznej Lagunie.
* **Zasada „Nie ma ślepych zaułków”:** Nawet jeśli rozdymka jest nadęta, a małża zamknięta, gracz ma zawsze albo bezpieczną ścianę `SAFE_STICKY` w zasięgu `≤ 260 px`, albo alternatywną nitkę korytarza o prześwicie `≥ 130 px`.

---

## 4. Ekonomia Zasobów: Atrament, Krewetki i Zdrowie

### 4.1. Rozkład Krewetek (`SHRIMP_INK_RESTORE = +45 pkt`)
W całym Etapie 3 znajduje się **30 krewetek rafowych** (średnio `1` krewetka na każde `~533 px` trasy):

| Sekcja | Liczba Krewetek | Cel Projektowy Rozmieszczenia |
| :--- | :---: | :--- |
| **Sekcja 1** | `5` | Nagroda za środkową linię lotu nad ukwiałami i w pierwszym prądzie |
| **Sekcja 2** | `7` | `4` na trasie głównej + `3` umieszczone wewnątrz otwartych małży (risk-reward) |
| **Sekcja 3** | `8` | Łańcuchy dashów między pasmami prądów bez konieczności lądowania na ścianach |
| **Sekcja 4** | `6` | `4` w komorze przybojowej + `2` w Bezpiecznej Lagunie przed finałem |
| **Sekcja 5 (Finał)** | `4` | Umieszczone na zewnętrznych łukach wirów — pomagają skorygować lot bez przyssania |

* **Reguła uczciwości:** Cały etap można ukończyć przy `0` zebranych krewetek, wykorzystując ściany `SAFE_STICKY`, darmowe odbicia od ukwiałów `BOUNCE_PAD` oraz wektory prądów morskich.

### 4.2. Ekonomia Obrażeń i Punktów Kontrolnych
* **HP na start:** `3 HP` (standardowe dla trybu gry). Brak przedmiotów leczących w trakcie etapu; trafienie przywraca `1.2 s` nietykalności.
* **Punkt Kontrolny (Checkpoint):**
  * Wewnętrzny checkpoint dla trybu standardowego znajduje się w **Bezpiecznej Lagunie (`13,650 px` / `317 m`)** tuż przed Sekcją 5 (opcjonalnie drugi wcześniejszy na starcie Sekcji 3 przy `7,200 px` / `640 m`). Po restarcie od checkpointu gracz otrzymuje pełne `3 HP` i `100%` atramentu.
