# Etap 3: Rafa Koralowa — Opis Środowiska i Grafiki

> **Dokument wizualno-artystyczny poziomu (Environment & Art Direction)**  
> **Dokumenty nadrzędne:** [start-idea.md](file:///c:/dev/climbing-game/designs/start-idea.md), [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [opis-fabuly-poziomu.md](file:///c:/dev/climbing-game/designs/level3-rafa/opis-fabuly-poziomu.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level3-rafa/opis-animacji.md)  
> **Kanał rozgrywki:** `WORLD_WIDTH = 450 px`, orientacja pionowa (`9:16` / `9:19.5`), styl **czytelny 2D vector / crisp stylized graphic** pod silnik PixiJS.

---

## 1. Kierunek Artystyczny i Zasada Czytelności (Walka z „Wizualnym Szumem” Rafy)

Rafa Koralowa jest najbardziej kolorowym i żywym biomem w całej grze, co stanowi największe wyzwanie projektowe na małym ekranie mobilnym: **bogactwo barw nie może zamaskować ścian, zagrożeń ani Oktusia**. Aby zachować natychmiastową czytelność w ruchu, stosujemy żelazną hierarchię kontrastu:

1. **Tło (Background — Niski kontrast, chłodniejsza saturacja):** Rozproszone błękity, szmaragdy i przygaszone fiolety dalekich koralowców; brak ostrych konturów.
2. **Warstwa rozgrywki (Gameplay Layer — Wyraźny kontur i kodowanie faktur):** Ściany wapienne mają jasną, ciepło-kremową krawędź styku, gładkie muszle mają chłodny perłowy połysk, a zagrożenia (`HAZARD`) są kodowane agresywną czerwienią, magentą i ostrymi kształtami kolców.
3. **Bohater i Krewetki (Focal Layer — Czysty kontrast sylwetki):** Ciepły koralowo-brzoskwiniowy korpus Oktusia otrzymuje delikatny ciemny obrys zewnętrzny (`1.5 px`, `#1D1128`) oraz turkusową bioluminescencję, dzięki czemu nigdy nie zlewa się z różowymi czy pomarańczowymi koralowcami w tle.

---

## 2. Paleta Barw i Ewolucja Światła (`1000 m → 200 m`)

Kolorystyka etapu opowiada podróż od głębinowego półmroku ku słonecznej strefie przy powierzchni:

| Sekcja / Głębokość | Nastrój Świetlny | Tło Bazowe (Gradient) | Akcenty Świetlne / God Rays | Konstrukcje / Ściany |
| :--- | :--- | :--- | :--- | :--- |
| **Sekcja 1: Krawędź Zmierzchu**<br>`1000 m – 840 m` | Pierwszy blady błękit po wyjściu z rowu | `#071A2E` → `#0C2D4A` | Chłodny błękit dzienny `#52C7FF` (delikatne smugi) | Ciemny bazalt przechodzący w porowaty wapień `#2F4B66`, pierwsze ukwiały `#2AE8B8` |
| **Sekcja 2: Kolorowy Labirynt**<br>`840 m – 640 m` | Ożywiona, nasycona laguna koralowa | `#0A2E4D` → `#135075` | Jasny turkus `#64E9FF`, ciepłe prześwity `#A6F4FF` | Jasny wapień `#4A6E82`, perłowe muszle `#CBEBF7`, ogniste koralowce `#FF3D5A` |
| **Sekcja 3: Korytarze Prądów**<br>`640 m – 440 m` | Pęd, czysty szmaragd i promienie słońca | `#0D4A6B` → `#197396` | Wyraźne złoto-białe *god rays* (`#FFE9A3` przy `18%` krycia) | Koralowe łuki `#3F6C7A`, jasne gąbki `#38D996`, smugi prądów `#8DF6FF` |
| **Sekcja 4: Górna Korona**<br>`440 m – 300 m` | Zbliżający się żywioł powierzchni, silne słońce | `#156A8F` → `#2795B8` | Mocne smugi słońca `#FFF3C4`, refleksy fal z góry | Twarda skała przybojowa `#3E5D6B`, falujące wodorosty `#1FA87A` |
| **Sekcja 5: Strefa Wirów (Finał)**<br>`300 m – 200 m` | Wzburzona toń, biała piana, dynamika finału | `#2187AD` → `#49BBE0` | Jasne słoneczne rozbłyski `#FFFFFF` / `#B8F5FF`, białe smugi wirów | Erozyjne półki wapienne `#4B6E7D`, cienie kadłubów u szczytu `#1A3A4F` |

---

## 3. Warstwy Sceny i Paralaksa (Rendering Layers pod PixiJS)

Scena Etapu 3 dzieli się na **6 warstw**, zaprojektowanych tak, by budować głębię żywego oceanu bez obciążania czytelności:

1. **Warstwa 0 — Daleka Toń i God Rays (`parallax: 0.15x`):**
   * Płynny pionowy gradient wody z subtelnymi, powoli przesuwającymi się skośnymi słupami światła (*god rays* pod kątem `15°–22°`, `blendMode: add`, opacity `0.06–0.20` rosnące wraz ze zbliżaniem do `200 m`).
   * W Sekcji 3 i 4 bardzo rozmyte, przygaszone sylwetki dużych stworzeń oceanu (powolna manta lub żółw morski przepływający w oddali).
2. **Warstwa 1 — Dalekie Ogrody Koralowe i Ławice (`parallax: 0.40x`):**
   * Masywne wachlarze gorgonii, wysokie koralowce kominowe i skalne łuki w niskim kontraście (przygaszone niebiesko-fioletowym filtrem głębi wodnej).
   * **Ławice małych rybek:** Grupy po `8–15` drobnych rybek (`6–10 px`) płynące płynnymi łukami w tle, reagujące rozproszeniem na szybki przelot gracza w pobliżu.
3. **Warstwa 2 — Bliska Flora, Plankton i Strugi Prądu (`parallax: 0.75x`):**
   * Falujące wodorosty przyczepione do krawędzi dalszych skał, drobinki złotego planktonu unoszące się w świetle oraz delikatne, półprzezroczyste wstęgi pokazujące ogólny kierunek prądów morskich.
4. **Warstwa 3 — Warstwa Kolizyjna i Interaktywna (`parallax: 1.0x`):**
   * Ściany wapienne kanału (`SAFE_STICKY`), wyspy koralowe, gładkie tafle wielkich muszli (`NON_STICKY`), sprężyste ukwiały (`BOUNCE_PAD`), pasma ognistych koralowców (`HAZARD`), gniazda małży i krewetki rafowe.
5. **Warstwa 4 — Aktorzy, Przeciwnicy i VFX (`parallax: 1.0x`):**
   * Oktuś (wg [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md)), rozdymki, spadające kraby, ruchome smugi prądów i wirów, cząsteczki bąbelków, chmury atramentu i pierścienie odbicia.
6. **Warstwa 5 — Światło Powierzchniowe i Ramy Kanału (`parallax: 1.0x / Screen Space`):**
   * Delikatne „kaustyki” (świetlne siatki odbić wody) widoczne na górnych krawędziach półek skalnych w Sekcjach 3–5.
   * Na ekranach szerszych niż `450 px`: boczne kolumny rafowe (`Letterbox Pillars`) stylizowane na ciemne, porośnięte koralami zbocza skalne kanionu.

---

## 4. Język Wizualny Powierzchni (Kodowanie Mechanik w Grafice)

Gracz w locie musi rozpoznać typ powierzchni w **< 100 ms**, mimo bogactwa kolorów rafy:

### 4.1. `SAFE_STICKY` — Porowaty Wapień Rafowy i Miękkie Gąbki
* **Wygląd:** Jasne, chropowate skały wapienne (`#3B5E73` / `#4E7B91`) z wyraźną, nieregularną fakturą porów i drobnymi kępkami krótkiego morskiego mchu. Krawędź grywalna ma wyraźny `3 px` jasny obrys (`#8CE0D8`) sygnalizujący bezpieczną przyczepność.
* **Spójność z Etapem 1:** Zachowuje chłodno-turkusowy akcent krawędzi przyczepnej, dzięki czemu nawyk wzrokowy z Laboratorium działa natychmiastowo.

### 4.2. `NON_STICKY` — Perłowe Muszle i Śliskie Koralowce Woskowe
* **Wygląd:** Gładkie, zaokrąglone płyty z masy perłowej (fragmenty wielkich muszli lub wypolerowanego koralowca) w kolorze chłodnej bieli/jasnego błękitu (`#D4F3FF`) z tęczowym, ukośnym połyskiem i wyraźnym efektem „śliskiej tafli” (identyczna zasada wizualna jak pancerne szkło w Etapie 1).
* **Kontrast wobec `SAFE_STICKY`:** Brak porów, ostre bliki światła i gładka geometria natychmiast komunikują: *„przyssawka się tu ześlizgnie”*.

### 4.3. `BOUNCE_PAD` — Sprężyste Ukwiały Koralowe
* **Wygląd:** Mięsiste, półkoliste poduszki ukwiałów w jaskrawym, przyjaznym kolorze szmaragdowo-limonkowym (`#29F2A8`) z krótkimi, zaokrąglonymi czułkami na szczycie i delikatnym wewnętrznym blaskiem.
* **Zasada czytelności:** Brak ostrych kolców; kształt przypomina miękką poduszkę/trampolinę i lekko pulsuje w spoczynku, zapraszając do skoku.

### 4.4. `HAZARD` — Ogniste Koralowce Parzące i Kolce
* **Wygląd:** Zwarty, ostry rysunek przypominający zęby, igły lub płonące wachlarze w wysokokontrastowym kolorze **alarmowego szkarłatu i magenty** (`#FF2E54` z jaskrawym pomarańczowo-białym czubkiem `#FF9F68`).
* **Zasada bezpieczeństwa wizualnego:** Żaden element tła (Warstwy 0–2) nie może używać czystej, jaskrawej czerwieni `#FF2E54` — ten odcień jest **wyłącznie zarezerwowany dla zagrożeń (`HAZARD`) i ostrzeżeń (`TELEGRAPH`)**.

---

## 5. Architektura Otoczenia w Kolejnych Sekcjach

1. **Sekcja 1 — Krawędź Zmierzchu (`1000 m – 840 m`):**
   * Ściany boczne z ciemniejszego kamienia stopniowo obrastającego kolorowymi polipami i pierwszymi dużymi ukwiałami (`BOUNCE_PAD`).
   * W tle widać oddalający się w dół mrok uskoku z Etapu 2 oraz pierwsze ukośne smugi światła z góry.
2. **Sekcja 2 — Kolorowy Labirynt (`840 m – 640 m`):**
   * Środkowe wyspy zbudowane z łuków koralowych i gniazd wielkich muszli (`NON_STICKY`).
   * Pierwsze gniazda wielkich małży wkomponowane w naturalne wnęki skalne oraz ogniste koralowce porastające wybrane krawędzie platform.
3. **Sekcja 3 — Korytarze Prądów (`640 m – 440 m`):**
   * Otwarte, szerokie tunele między filarami koralowymi, przecinane wyraźnymi, półprzezroczystymi pasmami prądów morskich (`Force Zones`) wypełnionych drobinkami bąbelków i pędzących cząsteczek planktonu.
4. **Sekcja 4 — Górna Korona (`440 m – 300 m`):**
   * Formacje skalne stają się wyższe i bardziej strzeliste; z półek zwisają długie wstęgi zielonych wodorostów falujących w rytmie prądów. Woda jest jasna, pełna świetlnych kaustyków.
5. **Sekcja 5 — Strefa Wirów i Finał (`300 m – 200 m`):**
   * Szeroka arena przy koronie rafy z wyraźnie widocznymi koncentrycznymi smugami wirów wodnych, spienioną wodą i skalnymi półkami na górze, z których sypie się jasny piasek zwiastujący spadające kraby.
   * Na samym szczycie (`200 m`): monumentalna **Brama Korony Rafy** z potężnym słupem białych bąbelków prądu wznoszącego, ponad którą majaczą pierwsze cienie powierzchni.

---

## 6. Elementy Ekosystemu i Rekwizyty Czytelne w Locie

* **Krewetki Rafowe (`Pickup`):** Żywy koralowo-złoty odcień (`#FFB067`) z jasną, ciepłą poświatą (`#FFF0B8`) i drobnym błyskiem na ogonie — wyraźnie odróżnialne od czerwonych koralowców parzących.
* **Strzałki Kierunkowe Prądów (Diegetyczne):** Prądy morskie nie używają UI-strzałek — ich kierunek i siłę komunikuje gęstość oraz prędkość płynących smug wody, pęcherzyków powietrza i pochylenie drobnych wodorostów na krawędziach strefy.
* **Wskaźnik Wiru (Vortex Telegraph):** Każdy wir ma wyraźne, obracające się „oko” w centrum oraz spiralne linie prądu, dzięki którym gracz widzi kierunek rotacji (zgodnie lub przeciwnie do wskazówek zegara) z dużej odległości.

---

## 7. Specyfika HUD na Tle Etapu 3

Ponieważ w wyższych sekcjach tło staje się znacznie jaśniejsze niż w Etapie 1 i 2 (`#2187AD → #49BBE0`), interfejs musi utrzymać wysoki kontrast:
* **Górny pasek (`1000 m → 200 m`, `HP`, `Atrament`):** Osadzony na ciemnej, lekko rozmytej pigułce (`rgba(8, 22, 38, 0.78)`) z cienką jasną ramką (`1 px`, `rgba(255,255,255,0.18)`), by licznik nigdy nie zlał się ze słonecznymi *god rays*.
* **Asysta celowania (Trajectory Dots):** Kropki o jasnym turkusowo-białym środku (`#E8FFFF`) z wyraźną ciemnogranatową obwódką (`1.5 px`, `#0A2438`), gwarantujące `100%` czytelności nawet bezpośrednio na tle białej piany wiru czy jasnych promieni słońca.
