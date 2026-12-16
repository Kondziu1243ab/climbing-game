# Etap 1: Podwodne Laboratorium — Struktura Trasy, Pacing i Ekonomia

> **Dokument level designu (Layout, Pacing & Economy)**  
> **Dokumenty nadrzędne:** [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md), [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md)  
> **Powiązania poziomowe:** [opis-fabuly-poziomu.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-fabuly-poziomu.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-przeciwnikow.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-eventow-mechanik.md)

---

## 1. Parametry Przestrzenne i Mapowanie Głębokości

* **Szerokość logiczna kanału (`WORLD_WIDTH`):** `450 px` (`x = 0 .. 450`).
* **Całkowita wysokość logiczna Etapu 1:** `15,000 px` (lokalna oś `Y`: `y = 0` na starcie przy `3000 m` → `y = -15,000` przy zaworze wyjściowym na `2000 m`). Dla czytelności w tabelach poniżej podano wysokość wzniesienia `altitudePx = -y` (`0 → 15,000 px`).
* **Docelowy czas przejścia (czysty bieg):** `75–100 s` (średnio `~85 s`, co daje `~176 px/s` efektywnej wspinaczki z uwzględnieniem krótkich przerw na celowanie).
* **Skala pojedynczego skoku (z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)):**
  * Pełny strzał pionowy (`MAX_IMPULSE = 940 px/s`): szczyt ok. `320–360 px` w górę.
  * Przeciętny skok skośny między ścianami (`45°–65°`): `200–270 px` w górę.
  * Zasięg na jednym pełnym zbiorniku atramentu (`100 pkt`, bez dotykania ścian): `3` pełne strzały (~`750–900 px`) lub `4` krótkie korekty.

### 1.1. Mapowanie Odcinkowe Głębokości (`3000 m → 2000 m`)

Jednolite tempo `15 px / 1 m` utrzymuje czytelny, przewidywalny przyrost postępu na HUD, a w sekcjach szybszych (dysze, pościg) licznik metrów naturalnie przyspiesza dzięki większej prędkości wznoszenia gracza:

| Sekcja | Nazwa Strefy | Głębokość (`m`) | Zakres `altitudePx` | Wysokość (`px`) | Docelowy Czas | Rola w Krzywej Nauki |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Zbiornik Izolacyjny i Kwarantanna** | `3000 m – 2850 m` | `0 – 2,250` | `2,250 px` | `15–18 s` | Onboarding: proca, przyssanie `SAFE_STICKY`, krewetki, 1. bezpieczna dysza |
| **2** | **Kolumna Akwariów i Lab Badawcze** | `2850 m – 2600 m` | `2,250 – 6,000` | `3,750 px` | `20–25 s` | Wprowadzenie `NON_STICKY` (szkło), siatek na wysięgnikach i przewodów |
| **3** | **Strefa Filtracji i Wieża Ciśnień** | `2600 m – 2350 m` | `6,000 – 9,750` | `3,750 px` | `18–22 s` | Flow pionowy: dysze z bąbelkami + membrany `BOUNCE_PAD` + kable |
| **4** | **Węzeł Alarmowy i Korytarz Blokady** | `2350 m – 2180 m` | `9,750 – 12,300` | `2,550 px` | `15–18 s` | Test wielozadaniowości przed finałem + „bezpieczna kieszeń” przed śluzą |
| **5** | **Finał: Główny Szyb Wentylacyjny** | `2180 m – 2000 m` | `12,300 – 15,000` | `2,700 px` | `16–20 s` | Pościg grodzi od dołu, szybkie przeskoki, wylot przez zawór odpływowy |

---

## 2. Szczegółowa Struktura Trasy (Sekcja po Sekcji)

### Sekcja 1: Zbiornik Izolacyjny i Kwarantanna (`0 – 2,250 px` | `3000 m – 2850 m`)
* **Szerokość grywalna:** `320 px` (`x = 65 .. 385`), przyjazna dla pierwszych strzałów.
* **Układ segmentów:**
  1. **`0 – 350 px` (Prolog w Zbiorniku):** Zbiornik na środku (`x = 165 .. 285`). Górna pokrywa uchyla się, tworząc wyjście o szerokości `110 px`. Brak jakichkolwiek zagrożeń; gracz wykonuje pierwszy strzał na lewą lub prawą stalową ścianę `SAFE_STICKY`.
  2. **`350 – 1,200 px` (Czysta Wspinaczka):** Dwie ciągłe ściany boczne `SAFE_STICKY` z naprzemiennymi wysuniętymi półkami filtracyjnymi (występ na `55 px`), które uczą celowania pod kątem `45°–70°`. Na środku toru lotu umieszczone `3` krewetki w linii łuku — zachęcają do strzału w locie (*Mid-Air Dash*).
  3. **`1,200 – 1,750 px` (Pierwsza Dysza Bezpieczna):** Pionowa dysza bąbelkowa na dole korytarza (`x = 205 .. 245`) wypycha gracza o `~350 px` w górę prosto między dwie bezpieczne ściany i parę krewetek. Zero kabli w strefie wyjścia.
  4. **`1,750 – 2,250 px` (Pierwszy Przewód Ostrzegawczy):** Pojedynczy krótki przewód pod napięciem zwisa ze środkowej wyspy (`x = 225`), zostawiając po `130 px` wolnego prześwitu z lewej i prawej strony. Uczy cyklu iskry w całkowicie bezpiecznych warunkach.

### Sekcja 2: Kolumna Akwariów i Lab Badawcze (`2,250 – 6,000 px` | `2850 m – 2600 m`)
* **Szerokość grywalna:** `340 px` (`x = 55 .. 395`), miejscami dzielona pionowymi wyspami na dwa tory (`lewy` / `prawy`).
* **Kluczowa lekcja:** *Nie do każdej ściany można się przyssać.*
* **Układ segmentów:**
  1. **`2,250 – 3,200 px` (Wprowadzenie Szkła `NON_STICKY`):** Lewa ściana ma pas `300 px` z pancernego szkła akwarium, podczas gdy naprzeciwległa prawa ściana (oraz mała wyspa pośrodku) są ze stali `SAFE_STICKY`. Gracz widzi, że odbicie od szkła nadal daje szansę na korektę w locie.
  2. **`3,200 – 4,600 px` (Wprowadzenie Siatki na Wysięgniku):** Pierwsza siatka przechwytująca pojawia się na wysokości `3,350 px` na prawej ścianie. Wyraźny rytm (`2.2 s` spoczynku → `0.7 s` ostrzeżenia → `0.8 s` wysunięcia). Na `4,000–4,600 px` dwie siatki ustawione naprzemiennie z przesunięciem fazy o połowę cyklu.
  3. **`4,600 – 6,000 px` (Rozwidlenie — Trasa Bezpieczna vs Szybka):**
     * *Tor Lewy (Bezpieczny):* Szerszy, więcej ścian `SAFE_STICKY`, jedna siatka i `1` krewetka.
     * *Tor Prawy (Szybki / Ryzykowny):* Szkło `NON_STICKY` + przewód pod napięciem, ale `2` krewetki w jednej linii lotu pozwalające przelecieć segment na dwóch dashach bez przyssania.

### Sekcja 3: Strefa Filtracji i Wieża Ciśnień (`6,000 – 9,750 px` | `2600 m – 2350 m`)
* **Szerokość grywalna:** `300–360 px`, zmienna przez masywne rury i bloki pomp.
* **Kluczowa lekcja:** *Łączenie pędu dysz i membran `BOUNCE_PAD` z szybką korektą w locie (`Bullet-Time Aim`).*
* **Układ segmentów:**
  1. **`6,000 – 7,100 px` (Wprowadzenie `BOUNCE_PAD`):** Dwie ukośne membrany ciśnieniowe ustawione jak „pinballowe” odbijacze (`45°`) przerzucają Oktusia zygzakiem nad parą kabli rozpiętych poziomo. Oszczędzają atrament i budują poczucie prędkości.
  2. **`7,100 – 8,500 px` (Strumienie Bąbelków + Przewody):** Pionowe i lekko skośne dysze bąbelkowe. Nad jedną z dysz wisi okresowo iskrzący przewód — strumień bąbelków wynosi gracza wysoko, ale wymaga wykonania jednego strzału w bok podczas *Bullet-Time Aim*, aby nie wlecieć w łuk elektryczny.
  3. **`8,500 – 9,750 px` (Komora Wyrównawcza):** Zespół dwóch naprzemiennych dysz pulsacyjnych i `2` wysięgników z siatkami. Dużo przestrzeni manewrowej (`360 px`), by gracz czuł kontrolę mimo szybkiego tempa.

### Sekcja 4: Węzeł Alarmowy i Korytarz Blokady (`9,750 – 12,300 px` | `2350 m – 2180 m`)
* **Szerokość grywalna:** `280–320 px`.
* **Kluczowa lekcja:** *Precyzja pod presją narastającego alarmu i przygotowanie do pościgu.*
* **Układ segmentów:**
  1. **`9,750 – 11,100 px` (Strefa Mieszana):** Połączenie śliskiego szkła (`NON_STICKY`), przewodu wahadłowego i rytmicznej siatki. Wymaga świadomego zarządzania atramentem (krewetka w połowie odcinka stanowi kluczowy punkt uzupełnienia dla graczy wybierających lot środkiem).
  2. **`11,100 – 12,000 px` (Kaskada Odbić):** Dwie membrany `BOUNCE_PAD` + dysza ciągła prowadzące stromo w górę wzdłuż czerwonych lamp alarmowych.
  3. **`12,000 – 12,300 px` (Bezpieczna Kieszeń / Checkpoint Wewnętrzny):** Krótka, całkowicie bezpieczna komora wejściowa (`SAFE_STICKY` po obu stronach, `2` krewetki, zero zagrożeń). To **strefa oddechu (`1.5–2 s`)** tuż przed uruchomieniem alarmu `LOCKDOWN` i otwarciem szybu wentylacyjnego.

### Sekcja 5: Finał Aktu I — Główny Szyb Wentylacyjny (`12,300 – 15,000 px` | `2180 m – 2000 m`)
* **Szerokość grywalna:** `270–310 px` (wyraźnie ciaśniejszy, szybki komin pionowy).
* **Zasada konstrukcji trasy pościgowej:**
  * Ściany boczne są niemal w całości `SAFE_STICKY` (brak frustrującego ślizgania się na szkle w trakcie ucieczki przed śmiercią!).
  * Co `450–550 px` znajdują się ciągłe dysze wznoszące lub skośne membrany `BOUNCE_PAD`, które premiują utrzymywanie płynnego rytmu w górę.
  * Przeszkody po drodze (pojedyncze kable o długim bezpiecznym oknie, boczne zaciski grodziowe z wyraźnym prześwitem `≥ 130 px`) są zaprojektowane tak, by dało się je minąć **bez zatrzymywania na ścianie**.
* **Przebieg pościgu:**
  * Na wysokości `12,450 px` dolna gródź zatrzaskuje się za plecami gracza, a kamera blokuje dolną krawędź nad linią zamykających się grodzi.
  * Prędkość wznoszenia strefy odcięcia: bazowo `135 px/s` (z lekkim *rubber-bandingiem*, opisanym w [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-eventow-mechanik.md)), podczas gdy sprawny gracz wspina się z prędkością `190–250 px/s`.
  * Na `14,850 – 15,000 px`: ostatni długi pionowy ciąg bąbelkowy wprost w **Awaryjny Zawór Odpływowy**, który pęka/otwiera się automatycznie przy kontakcie, kończąc Etap 1.

---

## 3. Wykres Pacingu (Napięcie vs Tempo)

```
Napięcie / Trudność
  ▲
5 │                                                      ╭─── Sekcja 5: Szyb (Pościg!)
4 │                                     ╭──╮  Sekcja 4   │
3 │                    ╭───╮  Sekcja 3  │  ╰──╮(Oddech)──╯
2 │        ╭───╮ Sek.2 │   ╰────────────╯
1 │  ╭─────╯   ╰───────╯
0 └──┴─────────────────────────────────────────────────────────► Wysokość (px)
     0    2250       6000            9750    12000  12300    15000
    3000m 2850m      2600m           2350m   2200m  2180m    2000m
```

* **Fale napięcia:** Po każdej intensywniejszej sekwencji następuje `250–350 px` odcinek o niższym zagęszczeniu przeszkód, pozwalający graczowi odnowić atrament i ocenić trasę powyżej.
* **Zasada „Nie ma ślepych zaułków”:** W każdym miejscu trasy gracz ma co najmniej dwie drogi ominięcia zagrożenia lub bezpieczną ścianę `SAFE_STICKY` w zasięgu `1` pełnego skoku (`≤ 280 px`).

---

## 4. Ekonomia Zasobów: Atrament, Krewetki i Zdrowie

### 4.1. Rozkład Krewetek (`SHRIMP_INK_RESTORE = +45 pkt`)
W całym Etapie 1 znajduje się **28 krewetek** (średnio `1` krewetka na każde `~535 px` wspinaczki):

| Sekcja | Liczba Krewetek | Cel Projektowy Rozmieszczenia |
| :--- | :---: | :--- |
| **Sekcja 1** | `4` | Nauka zbierania w locie i nagroda za środkową linię lotu |
| **Sekcja 2** | `6` | Umożliwienie przelotu obok szyb `NON_STICKY` bez lądowania |
| **Sekcja 3** | `7` | Zasilanie łańcuchów dashów nad dyszami bąbelkowymi |
| **Sekcja 4** | `5` | Ratunek w trudniejszych przejściach + `2` w Bezpiecznej Kieszeni |
| **Sekcja 5 (Finał)** | `6` | Utrzymanie ciągłego sprintu w locie bez konieczności przyssania do ścian |

* **Reguła uczciwości:** Cały etap **da się przejść nawet przy zebraniu 0 krewetek**, korzystając wyłącznie z przyssania do ścian `SAFE_STICKY` i membran `BOUNCE_PAD`. Krewetki są nagrodą za płynny, szybki i odważny styl gry (*speed/flow*), a także ratunkiem przy błędnym strzale w locie.

### 4.2. Ekonomia Obrażeń i Punktów Kontrolnych
* Gracz zaczyna etap z `3 HP`. W Etapie 1 nie ma apteczek leczących HP (buduje to wartość każdego punktu zdrowia przed finałem w szybie; opcjonalnie przy powtórce od punktu kontrolnego gracz odzyskuje pełne `3 HP`).
* **Punkt Kontrolny (Checkpoint):**
  * Zalecany 1 wewnętrzny checkpoint dla trybu standardowego na wejściu do **Sekcji 4 (`12,000 px` / `2200 m`)** lub na początku **Sekcji 3 (`6,000 px` / `2600 m`)**, aby porażka w finałowym pościgu nie zmuszała początkujących graczy do powtarzania całego 1000-metrowego laboratorium. (W trybie pełnego biegu / bicia rekordu czasowego z [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md) restart etapu zaczyna się od `3000 m`).
