# Etap 1: Podwodne Laboratorium — Opis Środowiska i Grafiki

> **Dokument wizualno-artystyczny poziomu (Environment & Art Direction)**  
> **Dokumenty nadrzędne:** [start-idea.md](file:///c:/dev/climbing-game/designs/start-idea.md), [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [opis-fabuly-poziomu.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-fabuly-poziomu.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-animacji.md)  
> **Kanał rozgrywki:** `WORLD_WIDTH = 450 px`, orientacja pionowa (`9:16` / `9:19.5`), styl **czytelny 2D vector / crisp stylized graphic** pod silnik PixiJS.

---

## 1. Kierunek Artystyczny i Zasada Czytelności (Mobile-First)

Środowisko Etapu 1 to **sterylny, industrialny kompleks badawczy pod wodą**. Kluczowym wyzwaniem graficznym jest utrzymanie **natychmiastowej separacji trzech planów**:
1. **Tło (Background):** Ciemniejsze, lekko wygaszone (niski kontrast, delikatna mgła wodna i poświaty neonów).
2. **Warstwa rozgrywki (Gameplay Layer):** Wysoki kontrast krawędzi ścian, wyraźne kodowanie kolorystyczno-fakturowe powierzchni (`SAFE_STICKY` vs `NON_STICKY` vs `BOUNCE_PAD` vs `HAZARD`).
3. **Bohater i Krewetki (Focal Layer):** Ciepły koralowo-łososiowy kolor Oktusia i jasna bioluminescencja odcinają się od chłodnej, niebiesko-stalowej palety stacji.

---

## 2. Paleta Barw i Ewolucja Światła (`3000 m → 2000 m`)

Kolorystyka laboratorium nie jest monotonna — zmienia się płynnie wraz ze wzrostem stanu alarmowego stacji:

| Sekcja / Głębokość | Nastrój Świetlny | Tło Bazowe (Gradient) | Akcenty Świetlne (Neony / Lampy) | Konstrukcje / Ściany |
| :--- | :--- | :--- | :--- | :--- |
| **Sekcja 1: Kwarantanna**<br>`3000 m – 2850 m` | Sterylny chłód, nocna cisza | `#081826` → `#0D263B` | Chłodny cyjan `#3AE8FF`, biel kliniczna `#DDF7FF` | Grafitowa stal `#26394A`, gumowane uchwyty `#3A5F78` |
| **Sekcja 2: Akwaria**<br>`2850 m – 2600 m` | Wykrycie ucieczki, stan ostrzegawczy | `#091928` → `#122B40` | Cyjan + pulsujący bursztyn ostrzegawczy `#FFAE33` | Ciemna stal `#233342`, pancerne szkło `#7BDFF2` (półprzezroczyste) |
| **Sekcja 3: Wieża Filtracji**<br>`2600 m – 2350 m` | Przeciążenie techniczne, para i iskry | `#0B1A26` → `#152533` | Elektryczny błękit `#5CF2FF`, żółć BHP `#FFD13B`, awaryjny pomarańcz `#FF7A29` | Rury miedziano-stalowe `#354754`, zawory `#D9822B` |
| **Sekcja 4: Węzeł Blokady**<br>`2350 m – 2180 m` | Pełny alarm, napięcie przed kulminacją | `#111521` → `#1C1929` | Dominująca czerwień alarmowa `#FF334B`, zimne odbicia `#6BE2FF` | Wzmocniony pancerz `#1E2633`, żółto-czarne pasy ostrzegawcze |
| **Sekcja 5: Szyb Wentylacyjny**<br>`2180 m – 2000 m` | Pęd, klaustrofobia, finisz | `#14101A` → `#070B14` | Szkarłat pościgu `#FF2442` z dołu + chłodna poświata wody oceanicznej `#1E7A9C` u szczytu | Ciemny żebrowany szyb `#1B2330`, grodzie `#475263` |

---

## 3. Warstwy Sceny i Paralaksa (Rendering Layers pod PixiJS)

Aby uzyskać wrażenie głębi szybu bez zasłaniania trasy, scena podzielona jest na **6 wyraźnych warstw**:

1. **Warstwa 0 — Dalekie Tło Kompleksu (`parallax: 0.15x`):**
   * Rozmyty gradient głębinowej wody widoczny przez ogromne szyby zewnętrzne stacji oraz potężne, ledwo zarysowane kratownice szkieletu wieży „ABYSS”.
2. **Warstwa 1 — Korytarze Obserwacyjne i Naukowcy (`parallax: 0.40x`):**
   * Oświetlone wnętrza pomieszczeń za pancernym szkłem: biurka z monitorami EKG/bioluminescencji, szafy serwerowe z drobnymi diodami, kolumny zbiorników badawczych, stojaki na probówki.
   * **Sylwetki naukowców:** Pół-sylwetki w jasnych kitlach (`#DCEAF2` przyciemnione o `35%` przez filtr szyby, aby nie konkurować z bohaterem).
   * Subtelna warstwa skośnych refleksów na szkle (2–3 ukośne pasy o opacity `0.08–0.14`).
3. **Warstwa 2 — Bliska Infrastruktura Szybu (`parallax: 0.75x`):**
   * Pionowe rury transportowe, wiązki kabli spięte obejmami, kładki kratownicowe, wentylatory działające w tle, tablice z oznaczeniami głębokości (`-2800m`, `-2500m`, `SECTOR B`).
   * Tu mieszczą się bąbelki dekoracyjne unoszące się powoli w toni szybu.
4. **Warstwa 3 — Warstwa Kolizyjna i Interaktywna (`parallax: 1.0x`):**
   * Zbiornik startowy (Prolog), ściany boczne, platformy i przegrody wewnętrzne.
   * Zaczepy i gniazda przeszkód: obudowy wysięgników siatek, puszki elektryczne przewodów, dysze wentylacyjne, membrany odbijające oraz krewetki.
5. **Warstwa 4 — Aktorzy, Przeszkody i VFX (`parallax: 1.0x`):**
   * Oktuś (wg warstw z [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md)), aktywne ramiona siatek, wyładowania łuków elektrycznych, kolumny gęstych bąbelków z dysz, chmury atramentu, iskry, zamykające się grodzie.
6. **Warstwa 5 — Oświetlenie, Alarm i Ekranowe Efekty (`parallax: 1.0x / Screen Space`):**
   * Stożki światła z lamp sufitowych/ściennych (tryb mieszania `add` / `screen` o niskiej intensywności).
   * Pulsująca czerwona winieta krawędziowa podczas alarmu i pościgu grodzi (opacity `0.08–0.22`, bez blokowania widoczności krawędzi ścian!).
   * Na szerszych ekranach (> `450 px` szerokości logicznej): ciemne, masywne ramy pancerza szybu po obu stronach kanału (`Letterbox Pillars` stylizowane na grubą stal nitowaną z rurami).

---

## 4. Język Wizualny Powierzchni (Kodowanie Mechanik w Grafice)

Gracz musi w **< 100 ms** rozpoznać, co się stanie po dotknięciu danej powierzchni. Każda z 4 klas z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md) ma unikalną formę i kod wizualny:

### 4.1. `SAFE_STICKY` — Gumowane Panele Techniczne / Chropowata Stal
* **Wygląd:** Matowe stalowe płyty z wyraźną, subtelną fakturą nitów lub prążkowanych gumowych nakładek przyczepnych w kolorze przygaszonego błękitu/tealu (`#2E6B80` z jasną krawędzią `#52B7D8` od strony grywalnej).
* **Detal komunikujący przyczepność:** Krawędź styku ma wyraźny, `3 px` matowy rant o lekko „gumowej” lub porowatej teksturze. W momencie przyssania Oktusia w miejscu styku zapala się subtelny turkusowy pierścień.

### 4.2. `NON_STICKY` — Pancerne Szkło Akwariów i Gładki Teflon
* **Wygląd:** Gładkie, półprzezroczyste tafle szkła (`#7ADBF0` z przezroczystością `~35%`) osadzone w cienkich chromowanych ramach z wyraźnym ukośnym połyskiem („błysk szyby”) oraz mikro-kroplami / efektem śliskości.
* **Kontrast wobec `SAFE_STICKY`:** Szkło odbija światło na jasno i ma ostre, gładkie krawędzie — wizualnie „ślizga się” pod wzrokiem. Gracz natychmiast rozumie, że przyssawki nie złapią szkła.

### 4.3. `BOUNCE_PAD` — Elastyczne Membrany Ciśnieniowe
* **Wygląd:** Wypukłe, półkoliste lub poduszkowate amortyzatory hydrauliczne w kolorze żywego turkusu/limonki (`#28E0A8`) z ciemną gumową opaską i wyraźnymi strzałkami kierunkowymi (`^` / `>>`) na powierzchni.
* **Zasada czytelności:** Wizualnie przypominają miękką poduszkę lub trampolinę — w spoczynku lekko „oddychają” w pionie/wzdłuż normalnej.

### 4.4. `HAZARD` — Elementy Pod Napięciem i Zaciski Grodzi
* **Wygląd:** Kable oznaczone żółto-czarnymi opaskami BHP (`#FFD13B` / `#14181F`) oraz jaskrawym rdzeniem iskry (`#8CFAFF` / `#FFFFFF`). Wszystkie krawędzie grodzi i kolczastych zaczepów mają wyraźną czerwoną lub pomarańczową obwódkę zagrożenia (`#FF3B4E`).
* **Zasada Telegraphing:** Element, który zaraz stanie się `HAZARD` (np. przewód przed wyładowaniem lub wysięgnik siatki przed wysunięciem), ma dedykowany wskaźnik ostrzegawczy (dioda LED przechodząca z zielonej → migającej żółtej → czerwonej oraz cieniutka przerywana linia zasięgu).

---

## 5. Architektura Otoczenia w Kolejnych Sekcjach

1. **Zbiornik Startowy (`3000 m`):**
   * Okrągły lub zaokrąglony prostokątny cylinder z grubego szkła na dnie kadru, stojący na podstawie z rurami tlenowymi.
   * Nad nim półotwarta stalowa pokrywa z siłownikiem i pęknięta górna uszczelka, przez którą uciekają strużki bąbelków.
   * Naklejka / nadruk techniczny na podstawie: `ABYSS // 08` i dioda przechodząca z cyjanu w migający pomarańcz.
2. **Korytarz Kwarantanny i Kolumna Akwariów (`3000 m – 2600 m`):**
   * Ściany boczne naprzemiennie: panele stalowe (`SAFE_STICKY`) oraz wysokie na `240–380 px` okna pancernych akwariów (`NON_STICKY`).
   * Na wewnętrznych „wyspach” (platformach zawieszonych pośrodku szybu): prostokątne moduły filtrów z gumowanymi ściankami bocznymi — bezpieczne punkty przesiadkowe.
3. **Wieża Filtracji (`2600 m – 2350 m`):**
   * Rury o dużej średnicy przecinające tło pod kątem `45°` i `90°`, wielkie zbiorniki ciśnieniowe z manometrami.
   * Dysze wentylacyjne osadzone w ścianach lub podłodze klatek technicznych jako wyraźne stalowe kielichy z kratką i podświetlonym na błękitno wnętrzem.
4. **Węzeł Blokady i Główny Szyb Wentylacyjny (`2350 m – 2000 m`):**
   * Szyb zwęża się lekko wizualnie przez masywne żebra konstrukcyjne i pionowe szyny prowadzące dla grodzi.
   * Na ścianach bocznych co `300 px` zamontowane są oprawione lampy obrotowe (koguty alarmowe) rzucające omiatające czerwone smugi po ścianach.
   * Na samym szczycie (`2000 m`): monumentalny okrągły **Awaryjny Zawór Odpływowy** z żółto-czarnym pierścieniem ostrzegawczym i napisem `PURGE // EXT`, za którego szczelinami widać już głęboką, atramentową czerń otwartego oceanu.

---

## 6. Elementy Ekosystemu i Rekwizyty Czytelne w Locie

* **Krewetki (Bio-pokarm):** Małe, półprzezroczyste krewetki w ciepłym odcieniu jasnego różu/pomarańczu (`#FF9E7D`) z subtelną jasną obwódką (`#FFE2B8`) i delikatną smugą bąbelków za ogonem — muszą błyskawicznie wyróżniać się na tle chłodnego laboratorium i nie kojarzyć z zagrożeniem (brak czerwieni/ostrych kolców).
* **Podajniki Pokarmu (`FEED`):** Krótkie przezroczyste rurki przy ścianach z pozostałymi wewnątrz krewetkami, tłumaczące ich obecność w stacji.
* **Ekrany Statusowe w Tle:** Proste matryce pikselowe/wektorowe z 1–2 słowami i prostą ikoną (np. wykrzyknik w trójkącie, symbol pioruna przy kablach, ikona zamkniętej kłódki w Sekcji 4–5).

---

## 7. Specyfika HUD na Tle Etapu 1

Interfejs musi pozostawać lekki i czytelny na tle jasnych neonów i czerwonych alarmów:
* **Górny pasek:** Licznik głębokości (`3000 m` → `2000 m`) na ciemnej, półprzezroczystej pigułce (`rgba(6, 14, 24, 0.72)`), ikony `3 HP` (małe świecące serduszka/ośmiorniczki) oraz pasek atramentu w kolorze jasnego turkusu `#2CE8F5`.
* **Asysta celowania (Trajectory Dots):** `8–10` kropek o jasnym turkusowym rdzeniu z ciemną obwódką (`1 px`), dzięki czemu są widoczne zarówno na tle ciemnej stali, jak i jasnego szkła akwarium czy czerwonego alarmu.
* **Wskaźnik pościgu (Sekcja 5):** Dyskretny czerwony trójkącik ostrzegawczy przy dolnej krawędzi ekranu z ikoną grodzi, jeśli grodzie zbliżą się na mniej niż `180 px` do dolnej granicy widoku gracza.
