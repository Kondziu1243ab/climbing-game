# Etap 4: Strefa Fal i Statków — Struktura Trasy, Pacing i Ekonomia

> **Dokument level designu (Layout, Pacing & Economy)**  
> **Dokumenty nadrzędne:** [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md), [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md)  
> **Powiązania poziomowe:** [opis-fabuly-poziomu.md](file:///c:/dev/climbing-game/designs/level4-statki/opis-fabuly-poziomu.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level4-statki/opis-przeciwnikow.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level4-statki/opis-eventow-mechanik.md)

---

## 1. Parametry Przestrzenne i Mapowanie Głębokości

* **Szerokość logiczna kanału (`WORLD_WIDTH`):** `450 px` (`x = 0 .. 450`).
* **Całkowita wysokość logiczna Etapu 4:** `10,000 px` (`altitudePx = 0` na wejściu przy `200 m` → `altitudePx = 10,000` na tafli oceanu przy `0 m`).
* **Skala głębokości (`DEPTH_SCALE`):** `50 px / 1 m` (finałowe `200 m` ma bardzo dynamiczne, sprinterskie tempo — każdy pełny skok to ok. `6–8 m` w dół na liczniku!).
* **Docelowy czas przejścia (czysty bieg):** `50–65 s` (średnio `~55 s`, efektywna wspinaczka `~182 px/s` wspomagana rosnącą wypornością wody).
* **Wpływ wyporności na zasięg skoku (względem bazowych parametrów z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)):**
  * Na `200 m` (start): grawitacja netto lekko zmniejszona przez wyporność, skok pionowy `~360 px`.
  * Na `30 m – 0 m` (tuż pod taflą): wysoka wyporność równoważy niemal całą grawitację wodną (`netto opadanie bliskie 0`), dzięki czemu Oktuś unosi się znacznie swobodniej, a głównym wyzwaniem stają się **fale boczne** oraz unikanie zagrożeń z powietrza.

### 1.1. Mapowanie Odcinkowe Głębokości (`200 m → 0 m`)

| Sekcja | Nazwa Strefy | Głębokość (`m`) | Zakres `altitudePx` | Wysokość (`px`) | Docelowy Czas | Rola w Krzywej Nauki i Finału |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **1** | **Wody Przypowierzchniowe i Boje** | `200 m – 145 m` | `0 – 2,750` | `2,750 px` | `14–17 s` | Oddech po Rafie, wprowadzenie wyporności, odbijaczy `BOUNCE_PAD`, 1. kotwicy i 1. sieci |
| **2** | **Cień Flotylli: Kadłuby i Kotwice** | `145 m – 85 m` | `2,750 – 5,750` | `3,000 px` | `16–20 s` | Lawirowanie pod dnem statków (`NON_STICKY`), łańcuchy `SAFE_STICKY`, zrzuty kotwic |
| **3** | **Strefa Połowowa: Sieci i Fale** | `85 m – 30 m` | `5,750 – 8,500` | `2,750 px` | `14–18 s` | Fale boczne znoszące lot + dryfujące sieci rybackie + checkpoint wewnętrzny |
| **4** | **Ostatnie Metry: Tafla i Mewy** | `30 m – 0 m` | `8,500 – 10,000` | `1,500 px` | `8–12 s` | Maksymalna wyporność, silne fale, nurkujące mewy i przebicie tafli `0 m` |

---

## 2. Szczegółowa Struktura Trasy (Sekcja po Sekcji)

### Sekcja 1: Wody Przypowierzchniowe i Boje (`0 – 2,750 px` | `200 m – 145 m`)
* **Szerokość grywalna:** `350 px` (`x = 50 .. 400`) — szeroka, otwarta toń po wyjściu z wirów Etapu 3.
* **Kluczowa lekcja:** *Poczucie lżejszej wody (wyporność) oraz bezpieczne zapoznanie z kotwicą i siecią.*
* **Układ segmentów:**
  1. **`0 – 550 px` (Wejście i Oddech):** Prąd z Rafy wygasa w `0.5 s`. Dwie przyjazne ściany z drewnianych pali `SAFE_STICKY` oraz `2` krewetki w linii środkowej. Zero zagrożeń — gracz wyczuwa łagodniejsze opadanie.
  2. **`550 – 1,350 px` (Odbijacze Portowe):** Para gumowych odbijaczy (`BOUNCE_PAD`) ustawionych ukośnie (`40°`) między dwoma bojami. Pozwalają płynnie przeskoczyć na wysokość `1,350 px` bez zużycia atramentu.
  3. **`1,350 – 2,050 px` (Pierwsza Kotwica):** W szerokim kanale (`350 px`) po lewej lub prawej stronie (zawsze zostawiając `> 220 px` wolnego miejsca) pojawia się kolumna bąbelków ostrzegawczych, po czym opada pierwsza kotwica, zatrzymując się na łańcuchu `SAFE_STICKY` jako nowy punkt chwytny!
  4. **`2,050 – 2,750 px` (Pierwsza Sieć w Przestronnym Kanale):** Pojedyncza mała sieć rybacka (`szerokość 110 px`) dryfuje powoli po środku, zostawiając po `120 px` prześwitu z obu stron. Nawet jeśli gracz w nią wpadnie, ma czas na spokojne wykliknięcie się bez presji innych zagrożeń.

### Sekcja 2: Cień Flotylli — Kadłuby i Kotwice (`2,750 – 5,750 px` | `145 m – 85 m`)
* **Szerokość grywalna:** `300–340 px`, miejscami zawężana przez zaokrąglone dna kadłubów statków.
* **Kluczowa lekcja:** *Czytanie śliskich kadłubów (`NON_STICKY`) vs pasów z pąklami i łańcuchów (`SAFE_STICKY`) podczas unikania zrzutów kotwic.*
* **Układ segmentów:**
  1. **`2,750 – 3,850 px` (Pierwszy Kuter):** Z prawej strony wchodzi łukowate dno kadłuba (`NON_STICKY`) z jednym wyraźnym pasem pąkli (`SAFE_STICKY` o długości `140 px`) u spodu. Po lewej stronie ciągła ściana pali portowych i `1` pionowy łańcuch pośrodku.
  2. **`3,850 – 4,900 px` (Korytarz Kotwic):** Dwa zsynchronizowane tory zrzutu kotwic (naprzemienne lewy/prawy, w cyklu `3.4 s`). Pomiędzy nimi unoszą się `2` odbijacze `BOUNCE_PAD` oraz `3` krewetki w linii zygzaka, zachęcające do dynamicznego slalomu w locie.
  3. **`4,900 – 5,750 px` (Podwójny Kadłub i Bezpieczna Kieszeń):** Przejście między dwoma kadłubami statków (`prześwit 220 px`) z lekką falą boczną (`65 px/s²`). Na `5,500 – 5,750 px` znajduje się **spokojna zatoczka między bojami** (brak zagrożeń, `SAFE_STICKY` po obu stronach, `2` krewetki) — pełni rolę **wewnętrznego punktu kontrolnego (`Checkpoint: 85 m`)**.

### Sekcja 3: Strefa Połowowa — Sieci i Fale (`5,750 – 8,500 px` | `85 m – 30 m`)
* **Szerokość grywalna:** `330–360 px`.
* **Kluczowa lekcja:** *Kontrola toru lotu przy cyklicznych falach bocznych i unikanie dryfujących sieci.*
* **Układ segmentów:**
  1. **`5,750 – 6,850 px` (Wprowadzenie Silniejszych Fal):** Wyraźny, rytmiczny puls fali bocznej (`3.0 s` w prawo → `0.8 s` ciszy → `3.0 s` w lewo). Ściany mają regularne odcinki `SAFE_STICKY`, aby gracz mógł „przeczekać” szczyt fali lub użyć *Bullet-Time Aim* do skontrowania dryfu.
  2. **`6,850 – 7,850 px` (Kaskada Sieci):** Dwie średnie sieci rybackie (`130 px` szerokości) mijające się na różnych wysokościach, w towarzystwie jednej kotwicy spadającej po zewnętrznym torze. Nad każdą siecią znajduje się krewetka nagradzająca precyzyjny przelot górą.
  3. **`7,850 – 8,500 px` (Prześwit przed Taflą):** Otwarty odcinek z dwoma odbijaczami `BOUNCE_PAD` i wysokim ciągiem bąbelków, wyprowadzający gracza w pełne światło ostatniej sekcji. Nad głową widać już falującą taflę wody i pierwsze **cienie mew**.

### Sekcja 4: Ostatnie Metry — Tafla i Mewy (`8,500 – 10,000 px` | `30 m – 0 m`)
* **Szerokość grywalna:** `360 px` (`x = 45 .. 405`) — szeroka arena finałowa bez ciasnych korytarzy, aby dać pełną swobodę unikania ataków z góry.
* **Kluczowa lekcja:** *Obserwacja cieni na tafli wody i szybkie korekty w locie przy wysokiej wyporności.*
* **Układ segmentów:**
  1. **`8,500 – 9,300 px` (Pierwsze Nurkowania):** Wyporność mocno spowalnia opadanie. Po lewej i prawej stronie pływają `2` duże boje `SAFE_STICKY` z odbijaczami. Z tafli na `10,000 px` spadają naprzemiennie dwie nurkujące mewy (każda z `0.85 s` czytelnym cieniem i bąbelkowym ostrzeżeniem).
  2. **`9,300 – 9,850 px` (Ostatni Sprint):** Jedna dryfująca sieć w dolnej połowie strefy oraz `2` szybkie tory nurkowania mew (zawsze zostawiające minimum `150 px` bezpiecznego korytarza!). Na środku `3` krewetki ułożone pionowo w linii prowadzącej prosto ku światłu.
  3. **`9,850 – 10,000 px` (Linia Tafli `0 m`):** Brak kolizyjnych przeszkód w ostatnich `150 px` — czysty, triumfalny wlot w falującą powierzchnię oceanu, uruchamiający finałowy **Bullet-Time** i sekwencję na wysepce.

---

## 3. Wykres Pacingu (Napięcie vs Wysokość)

```
Napięcie / Trudność
  ▲
5 │                                            Sekcja 4: Mewy i Tafla ╭──★ (0m Bullet-Time!)
4 │                        Sekcja 3: Sieci+Fale ╭───╮                ╭╯
3 │          Sekcja 2: Flotylla ╭───╮           │   ╰──╮   (Fale) ───╯
2 │   Sekcja 1: Boje ╭───╮      │   ╰─(Oddech)──╯
1 │  ╭───────────────╯   ╰──────╯    Checkpoint (85m)
0 └──┴───────────────────────────────────────────────────────────────► Wysokość (px)
     0             2750        5750           8500                10000
    200m          145m         85m            30m                   0m
```

* **Fale oddechu:** Po wymagającej Sekcji 2 (kadłuby i kotwice) gracz trafia na bezpieczną zatoczkę-checkpoint (`5,500 – 5,750 px`), a w Sekcji 4 szerokość kanału rośnie do `360 px`, by finał dawał poczucie ekscytacji i otwartej przestrzeni, a nie klaustrofobii.
* **Zasada uczciwego finału:** Ostatnie `150 px` pod samą taflą są wolne od sieci i kotwic, aby gracz nie zginął tuż w ułamku sekundy przed wyjściem na `0 m`.

---

## 4. Ekonomia Zasobów: Atrament, Krewetki i Zdrowie

### 4.1. Rozkład Krewetek (`SHRIMP_INK_RESTORE = +45 pkt`)
W całym Etapie 4 rozmieszczone są **22 krewetki** (średnio `1` krewetka na każde `~455 px` trasy — nieco gęściej niż w Etapie 1, co wspiera dynamiczny, powietrzno-falowy styl końcówki gry):

| Sekcja | Liczba Krewetek | Cel Projektowy Rozmieszczenia |
| :--- | :---: | :--- |
| **Sekcja 1** | `5` | Płynny start i łączenie skoków między bojami i odbijaczami |
| **Sekcja 2** | `6` | Utrzymanie lotu obok śliskich kadłubów `NON_STICKY` bez konieczności cofania |
| **Sekcja 3** | `6` | Kontrowanie bocznego znoszenia fal i nagroda za przelot nad sieciami |
| **Sekcja 4 (Finał)** | `5` | Stałe paliwo do unikania mew w locie + linia prowadząca prosto w taflę `0 m` |

* **Reguła uczciwości:** Cały etap można ukończyć bez zebrania ani jednej krewetki, korzystając z pąkli `SAFE_STICKY`, łańcuchów kotwicznych, odbijaczy `BOUNCE_PAD` oraz rosnącej wyporności.

### 4.2. Ekonomia Obrażeń i Punktu Kontrolnego
* Gracz wchodzi do Etapu 4 z pełnymi `3 HP` (w trybie pełnego biegu z poprzedniego etapu wejście przez prąd z Rafy również odnawia lub zachowuje stan wg ogólnej progresji — zalecane odnowienie do `3 HP` w przejściu między aktami lub przy starcie z wyboru etapu).
* **Punkt Kontrolny (Checkpoint):**
  * **1 wewnętrzny checkpoint** na `5,750 px` (`85 m` — bezpieczna zatoczka na wejściu do Sekcji 3). Po porażce gracz może natychmiast wznowić od `85 m` z pełnymi `3 HP` i `100%` atramentu (w trybie *Speedrun / Pełny Bieg* restart cofa do początku etapu `200 m`).
* **Brak apteczek na trasie:** Podobnie jak w Laboratorium, utrzymanie `3 HP` buduje napięcie finałowej wspinaczki aż do samego wyskoku na `0 m`.
