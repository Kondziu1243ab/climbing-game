# Etap 2: Rów Oceaniczny — Struktura Trasy, Pacing i Ekonomia

> **Aktualne głębokości (2026-12-22):** Otchłań `2000 → 1500 m`, Wrak `1500 → 1350 m`, potem lot na sondzie `1350 → 150 m`. Gra ma trzy etapy i kończy się na rafie. Liczby niżej pochodzą z pierwszej wersji.

> **Dokument level designu (Layout, Pacing & Economy)**  
> **Dokumenty nadrzędne:** [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md), [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md)  
> **Powiązania poziomowe:** [opis-fabuly-poziomu.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-fabuly-poziomu.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-przeciwnikow.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-eventow-mechanik.md)

---

## 1. Parametry Przestrzenne i Mapowanie Głębokości

* **Szerokość logiczna kanału (`WORLD_WIDTH`):** `450 px` (`x = 0 .. 450`).
* **Całkowita wysokość logiczna Etapu 2:** `15,000 px` (lokalna oś `Y`: `y = 0` na wyjściu z zaworu „ABYSS” przy `2000 m` → `y = -15,000` na krawędzi kanionu przy `1000 m`). W tabelach poniżej stosujemy wartość wzniesienia `altitudePx = -y` (`0 → 15,000 px`).
* **Docelowy czas przejścia (czysty bieg):** `80–105 s` (średnio `~90 s`, efektywna prędkość wspinaczki `~167 px/s` — nieco wolniejsza niż w Etapie 1 ze względu na ostrożniejsze rozpoznawanie terenu w ciemności, z przyspieszeniem w Sekcji 4 i 5).
* **Skala pojedynczego skoku (z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)):**
  * Pełny strzał pionowy (`MAX_IMPULSE = 940 px/s`): ok. `320–360 px` w górę.
  * Przeciętny skok skośny (`45°–65°`): `200–270 px` w górę.
  * Zasięg na pełnym zbiorniku atramentu (`100 pkt`): `3` pełne strzały (~`750–900 px`) lub `4` krótkie korekty.

### 1.1. Mapowanie Odcinkowe Głębokości (`2000 m → 1000 m`)

Jednolita skala `15 px / 1 m` zachowuje ciągłość tempa licznika względem Etapu 1:

| Sekcja | Nazwa Strefy | Głębokość (`m`) | Zakres `altitudePx` | Wysokość (`px`) | Docelowy Czas | Rola w Krzywej Nauki |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Próg Otchłani** | `2000 m – 1850 m` | `0 – 2,250` | `2,250 px` | `15–19 s` | Onboarding ciemności: rozbłysk atramentu przy strzale, 1. świecące meduzy jako latarnie |
| **2** | **Cmentarzysko Wraków** | `1850 m – 1600 m` | `2,250 – 6,000` | `3,750 px` | `20–26 s` | Spadające kamienie/złom, śliskie blachy `NON_STICKY`, wrakowe boje `BOUNCE_PAD` |
| **3** | **Strefa Świateł Złudnych** | `1600 m – 1350 m` | `6,000 – 9,750` | `3,750 px` | `21–27 s` | Wprowadzenie żabnic, rozróżnianie wabika od krewetki, ogłuszanie atramentem |
| **4** | **Kominy Hydrotermalne** | `1350 m – 1180 m` | `9,750 – 12,300` | `2,550 px` | `15–19 s` | Naturalne prądy wznoszące (kominy), test mieszany + Bezpieczna Kieszeń przed kanionem |
| **5** | **Finał: Kanion Mureny** | `1180 m – 1000 m` | `12,300 – 15,000` | `2,700 px` | `16–20 s` | Pościg gigantycznej mureny od dołu, szybkie odbicia z gąbek i kominów, wyjście ku błękitowi |

---

## 2. Szczegółowa Struktura Trasy (Sekcja po Sekcji)

### Sekcja 1: Próg Otchłani (`0 – 2,250 px` | `2000 m – 1850 m`)
* **Szerokość grywalna:** `320 px` (`x = 65 .. 385`).
* **Kluczowa lekcja:** *Ciemność nie jest ślepa — Twój atrament rozświetla drogę.*
* **Układ segmentów:**
  1. **`0 – 400 px` (Wyjście z „ABYSS”):** Oktuś ląduje na pierwszej bazaltowej półce `SAFE_STICKY` tuż nad zamkniętym zaworem stacji. Pierwszy strzał procy uwalnia świecącą turkusową chmurę atramentu, pokazując graczowi, jak rozświetlać mrok na `2.0 s`.
  2. **`400 – 1,300 px` (Bazaltowy Korytarz):** Naprzemienne półki skalne `SAFE_STICKY` w odległości `180–230 px` (zawsze w zasięgu jednego lekkiego skoku). `2` krewetki ustawione tuż poza kręgiem światła startowego zachęcają do strzału w ciemność.
  3. **`1,300 – 2,250 px` (Pierwsze Meduzy):** Pojawiają się `2` powolne, świecące meduzy patrolujące pionowo środek kanału. Ich światło odsłania bezpieczne ściany boczne po lewej i prawej stronie (`min. 115 px` prześwitu obok meduzy), ucząc omijania parzydełek.

### Sekcja 2: Cmentarzysko Wraków (`2,250 – 6,000 px` | `1850 m – 1600 m`)
* **Szerokość grywalna:** `330–360 px` (`x = 45 .. 405`), podzielona miejscami wrakami batyskafów i statków.
* **Kluczowa lekcja:** *Obserwuj sypiący się pył z góry i korzystaj ze sprężystych boi.*
* **Układ segmentów:**
  1. **`2,250 – 3,350 px` (Kadłub Batyskafu):** Stary, przekrzywiony batyskaf wbity w lewą ścianę z migającym reflektorem. Jego górna część to śliska blacha `NON_STICKY`, a pod nim znajduje się pierwsza sprężysta boja `BOUNCE_PAD`, wyrzucająca Oktusia prosto na bezpieczną burtę `SAFE_STICKY` po prawej.
  2. **`3,350 – 4,700 px` (Strefa Osuwisk):** Pierwsze **spadające kamienie i zardzewiały złom** z górnych nawisów skalnych. Zawsze wyraźne `0.80 s` ostrzeżenia (sypiący się żwir + przerywana linia toru), zostawiające co najmniej `160 px` bezpiecznej szerokości po bokach.
  3. **`4,700 – 6,000 px` (Rozwidlenie Wrakowe — Trasa Bezpieczna vs Szybka):**
     * *Tor Lewy (Przez Wnętrze Wraku):* Ciasniejszy (`145 px`), ale osłonięty dachem kadłuba przed spadającymi kamieniami; `2` ściany `SAFE_STICKY` i `1` krewetka.
     * *Tor Prawy (Otwarta Rozpadlina):* Szeroki, ale z cyklicznym osuwiskiem i śliską płytą `NON_STICKY`; zawiera parę boi `BOUNCE_PAD` oraz `2` krewetki pozwalające przeskoczyć cały segment bez zatrzymywania.

### Sekcja 3: Strefa Świateł Złudnych (`6,000 – 9,750 px` | `1600 m – 1350 m`)
* **Szerokość grywalna:** `350–380 px` (szeroka, mroczna otchłań — najwyższy poziom ciemności w całej grze).
* **Kluczowa lekcja:** *Nie każde światło jest bezpieczne; atrament ogłusza drapieżniki.*
* **Układ segmentów:**
  1. **`6,000 – 7,150 px` (Pierwsza Żabnica):** Na wysokości `6,300 px` wisi pojedyncza żabnica w odległości `150 px` od bezpiecznej ściany `SAFE_STICKY`. Gracz widzi jej złoty wabik i uczy się: albo ominąć ją szerokim łukiem, albo wystrzelić w pobliżu, by **chmura atramentu ogłuszyła żabnicę na `1.5 s`**.
  2. **`7,150 – 8,550 px` (Galeria Meduz i Zasadzki):** `3` świecące meduzy wyznaczają główny szlak w górę, a w bocznych niszach czają się `2` żabnice pilnujące skrótów z krewetkami.
  3. **`8,550 – 9,750 px` (Mroczna Przeprawa):** Szeroka przestrzeń z wyspami bazaltowymi pośrodku i jedną śliską wyspą obsydianową (`NON_STICKY`). Wymaga dobrego wyczucia trajektorii kropek w ciemności.

### Sekcja 4: Kominy Hydrotermalne (`9,750 – 12,300 px` | `1350 m – 1180 m`)
* **Szerokość grywalna:** `300–340 px`.
* **Kluczowa lekcja:** *Wykorzystuj ciepłe prądy wznoszące, uważaj na osuwiska nad wylotem.*
* **Układ segmentów:**
  1. **`9,750 – 11,050 px` (Wprowadzenie Kominów Hydrotermalnych):** Pierwsze kominy (naturalny odpowiednik dysz z Etapu 1, wyrzucający ciepłe bąbelki gazu w górę o `~320 px`). Pierwszy komin jest w 100% bezpieczny; drugi wynosi gracza w pobliże pasa spadających kamieni, wymagając korekty w locie (*Bullet-Time Aim*).
  2. **`11,050 – 12,000 px` (Kaskada Kominów i Żabnica):** Dwa naprzemienne kominy termalne + sprężysta gąbka `BOUNCE_PAD` i pojedyncza żabnica przy wyjściu.
  3. **`12,000 – 12,300 px` (Bezpieczna Kieszeń / Checkpoint Wewnętrzny):** **Grota Przedkanionowa** — spokojna komora skalna ze ścianami `SAFE_STICKY` po obu stronach, ciepłym światłem kryształów i `2` krewetkami. Daje `1.5–2 s` oddechu tuż przed przebudzeniem mureny.

### Sekcja 5: Finał Aktu II — Kanion Pradawnej Mureny (`12,300 – 15,000 px` | `1180 m – 1000 m`)
* **Szerokość grywalna:** `270–300 px` (ciasny, dynamiczny kanion skalny).
* **Zasada konstrukcji trasy pościgowej:**
  * Ściany kanionu są w większości `SAFE_STICKY` (brak śliskich pułapek `NON_STICKY` na głównym torze ucieczki, by nie karać frustrującym ześlizgiem w trakcie pościgu).
  * Co `420–520 px` rozmieszczone są elastyczne gąbki `BOUNCE_PAD` lub pionowe kominy hydrotermalne przyspieszające wspinaczkę bez zużycia atramentu.
  * Przeszkody po drodze (`2` meduzy przy krawędziach oraz `2` pojedyncze osuwiska skalne o dużym prześwicie `≥ 140 px`) ułożone są tak, by zachować płynny slalom bez konieczności zatrzymywania się.
* **Przebieg pościgu:**
  * Na `12,450 px` z rozpadliny poniżej wysuwa się gigantyczna świecąca murena; kamera blokuje dolną krawędź nad jej paszczą.
  * Prędkość pościgu mureny: bazowo `145 px/s` (z *rubber-bandingiem* opisanym w [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-przeciwnikow.md)).
  * Od `14,100 px` (`~1060 m`) ciemność ustępuje bladoniebieskiej poświacie wyższych wód. Na `14,850 – 15,000 px` potężny komin termalny + gąbka wyrzucają Oktusia ponad krawędź kanionu (`1000 m`), kończąc pościg.

---

## 3. Wykres Pacingu (Napięcie vs Tempo)

```
Napięcie / Trudność
  ▲
5 │                                                      ╭─── Sekcja 5: Kanion (Murena!)
4 │                                     ╭──╮  Sekcja 4   │
3 │                    ╭───╮  Sekcja 3  │  ╰──╮(Grota)───╯
2 │        ╭───╮ Sek.2 │   ╰────────────╯
1 │  ╭─────╯   ╰───────╯
0 └──┴─────────────────────────────────────────────────────────► Wysokość (px)
     0    2250       6000            9750    12000  12300    15000
    2000m 1850m      1600m           1350m   1200m  1180m    1000m
```

* **Kontrola tempa w ciemności:** Po każdym odcinku o ograniczonej widoczności z żabnicą lub osuwiskiem następuje `250–350 px` spokojniejsza półka z wyraźnym źródłem światła (meduza, reflektor wraku lub krewetka), pozwalająca graczowi zorientować się w dalszej drodze.
* **Zasada „Światło zawsze w zasięgu”:** Z każdej bezpiecznej ściany `SAFE_STICKY` kolejna bezpieczna powierzchnia lub punkt odbicia znajduje się w odległości `≤ 270 px` (zawsze w zasięgu `1` pełnego strzału procy i w granicach widoczności po rozbłysku atramentu).

---

## 4. Ekonomia Zasobów: Atrament, Krewetki i Zdrowie

### 4.1. Rozkład Krewetek (`SHRIMP_INK_RESTORE = +45 pkt`)
W całym Etapie 2 znajduje się **26 krewetek** (średnio `1` na każde `~577 px` wspinaczki):

| Sekcja | Liczba Krewetek | Cel Projektowy Rozmieszczenia |
| :--- | :---: | :--- |
| **Sekcja 1** | `4` | Zachęta do strzałów w mrok i pokazanie różnicy wizualnej względem przyszłych wabików |
| **Sekcja 2** | `5` | Nagroda za wybór szybszego toru między wrakami i osuwiskami |
| **Sekcja 3** | `6` | Uzupełnianie atramentu po częstszym użyciu rozbłysku/ogłuszania przy żabnicach |
| **Sekcja 4** | `5` | Przeloty nad kominami termalnymi + `2` w Grocie Przedkanionowej |
| **Sekcja 5 (Finał)** | `6` | Utrzymanie szybkiego pędu w kanionie przed mureną bez przestojów na ścianach |

* **Reguła uczciwości:** Cały etap **można przejść przy zebraniu 0 krewetek**, korzystając z bazaltowych ścian `SAFE_STICKY`, boi/gąbek `BOUNCE_PAD` oraz kominów hydrotermalnych. Krewetki nagradzają agresywny styl gry i częste rozświetlanie trasy atramentem w locie.

### 4.2. Ekonomia Obrażeń i Punktów Kontrolnych
* Gracz zaczyna etap z pełnymi `3 HP` (zgodnie z kontraktem przejść w [przejscia-pomiedzy etapami.md](file:///c:/dev/climbing-game/designs/przejscia-pomiedzy%20etapami.md), HP odnawia się na progu nowego aktu oraz przy wyborze etapu). W Etapie 2 brak dodatkowych apteczek HP.
* **Punkt Kontrolny (Checkpoint):**
  * 1 wewnętrzny checkpoint w trybie standardowym na wejściu do **Groty Przedkanionowej (`12,000 px` / `1200 m`)**, aby porażka w pościgu mureny nie cofała gracza na samo dno rowu (`2000 m`).
