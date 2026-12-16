# Etap 4: Strefa Fal i Statków — Opis Środowiska i Grafiki

> **Dokument wizualno-artystyczny poziomu (Environment & Art Direction)**  
> **Dokumenty nadrzędne:** [start-idea.md](file:///c:/dev/climbing-game/designs/start-idea.md), [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [opis-fabuly-poziomu.md](file:///c:/dev/climbing-game/designs/level4-statki/opis-fabuly-poziomu.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level4-statki/opis-animacji.md)  
> **Kanał rozgrywki:** `WORLD_WIDTH = 450 px`, orientacja pionowa (`9:16` / `9:19.5`), styl **czytelny 2D vector / crisp stylized graphic** pod silnik PixiJS.

---

## 1. Kierunek Artystyczny i Zasada Czytelności (Jasna Toń Mobile-First)

W przeciwieństwie do mrocznego Rowu Oceanicznego czy chłodnego Laboratorium, Etap 4 rozgrywa się w **bardzo jasnej, słonecznej, wzburzonej wodzie tuż pod powierzchnią**. Głównym wyzwaniem graficznym jest utrzymanie natychmiastowej czytelności przy wysokim nasyceniu błękitu, bieli piany i złotych refleksów:

1. **Tło (Background):** Jasny, lecz lekko zmiękczony gradient błękitu i turkusu z miękkimi promieniami słońca (*god rays*) i przyciemnionymi sylwetkami odległych kadłubów.
2. **Warstwa rozgrywki (Gameplay Layer):** Wyraźny, ciemniejszy obrys konstrukcji stalowych, drewna i lin (`#152838`) odcinający przeszkody od jasnej wody; wyraźne kodowanie fakturą i kolorem klas powierzchni (`SAFE_STICKY`, `NON_STICKY`, `BOUNCE_PAD`, `HAZARD`).
3. **Bohater i Krewetki (Focal Layer):** Koralowo-łososiowy odcień Oktusia (`#FF7E67` / `#FF9B7A`) naturalnie kontrastuje z błękitem oceanu. W bardzo jasnych partiach pod taflą (`30 m – 0 m`) bioluminescencja ustępuje subtelnemu, ciemniejszemu konturowi sylwetki (`2 px`), by postać nigdy nie „zginęła” w białej pianie fal.

---

## 2. Paleta Barw i Ewolucja Światła (`200 m → 0 m` + Epilog)

Światło w Etapie 4 przechodzi płynnie od klarownego morskiego błękitu, przez dramatyczne cienie pod kadłubami statków, aż po złocisty blask zachodu słońca na powierzchni:

| Sekcja / Głębokość | Nastrój Świetlny | Tło Bazowe (Gradient) | Akcenty Świetlne / Refleksy | Konstrukcje i Przeszkody |
| :--- | :--- | :--- | :--- | :--- |
| **Sekcja 1: Wody Przypowierzchniowe**<br>`200 m – 145 m` | Jasny, żywy błękit po wyjściu z rafy | `#0E5A8A` → `#1B8EC4` | Promienie słońca `#9EEBFF`, drobne bąbelki `#E8FAFF` | Porośnięte boje `#D99B26`, liny `#8A6F4E`, stalowe pale `#2D4559` |
| **Sekcja 2: Cień Flotylli**<br>`145 m – 85 m` | Kontrast cienia kadłubów i smug światła | `#0B3F66` → `#156E9E` | Chłodne refleksy na blasze `#7ED6F5`, cienie zrzutu kotwic `#072238` | Kadłuby `#21303D` z czerwoną linią `#9E3333`, łańcuchy `#4A5866` |
| **Sekcja 3: Strefa Połowowa**<br>`85 m – 30 m` | Wzburzona, słoneczna toń, biała piana | `#1A7DB5` → `#3BB4DE` | Złotawe przebłyski `#FFE49E`, spienione smugi `#FFFFFF` | Sieci rybackie `#C9B38C` z pływakami `#E86F3A`, zardzewiała stal `#5C4033` |
| **Sekcja 4: Ostatnie Metry**<br>`30 m – 0 m` | Srebrzysta tafla nad głową, pełnia światła | `#2FA3D6` → `#7CE0F5` | Ciepłe złoto zachodu przez taflę `#FFD07B`, cienie mew `#10283B` | Falująca powierzchnia `#E6FBFF`, piana `#FFFFFF`, drewniane pale `#6B4C35` |
| **Epilog: Wysepka (`0 m`)**<br>Powierzchnia | Spokojny, ciepły zachód słońca | Niebo `#FF8E53` → `#FFD166` → `#7B6D9E` | Złota tarcza słońca `#FFF0B8`, blask na wodzie `#FFB347` | Mokry złoty piasek `#E8BE78`, palma `#2D6A4F` / `#6F4E37` |

---

## 3. Warstwy Sceny i Paralaksa (Rendering Layers pod PixiJS)

Scena Etapu 4 wykorzystuje **6 warstw renderowania**, płynnie przechodzących w scenerię nadwodną w finale:

1. **Warstwa 0 — Dalekie Tło Oceanu / Niebo (`parallax: 0.12x`):**
   * Gradient głębinowo-powierzchniowy oraz miękkie, ukośne stożki promieni słonecznych (*god rays*) poruszające się powoli z ruchem fal.
   * W Sekcji 4 i Epilogu powyżej linii `0 m` odsłania się panorama nieba o zachodzie słońca, daleki horyzont oraz sylwetka wysepki.
2. **Warstwa 1 — Głębia Flotylli i Ruch Morski (`parallax: 0.35x`):**
   * Rozmyte, potężne sylwetki przepływających w oddali kadłubów statków z wolno obracającymi się śrubami napędowymi i smugami bąbelków.
   * Ławice małych srebrzystych rybek uciekających w panice, gdy z góry opada kotwica lub nurkuje mewa.
3. **Warstwa 2 — Bliskie Elementy Konstrukcyjne i Prądy (`parallax: 0.70x`):**
   * Pionowe liny cumownicze, łańcuchy w tle, zatopione fragmenty drewnianych pomostów, bojek i opadające w oddali cząsteczki światła.
   * Półprzezroczyste smugi wody sygnalizujące kierunek fal bocznych.
4. **Warstwa 3 — Warstwa Kolizyjna i Ściany Kanału (`parallax: 1.0x`):**
   * Ściany boczne kanału i wyspy wewnętrzne: burty i dna kadłubów, pływające boje, drewniane pale portowe pokryte pąklami, zablokowane kotwice i łańcuchy kotwiczne.
   * Pasywna tafla wody na `0 m` (warstwa przejściowa bez blokady fizycznej).
5. **Warstwa 4 — Aktorzy, Przeszkody i VFX (`parallax: 1.0x`):**
   * Oktuś, krewetki, aktywne spadające kotwice z kolumną bąbelków, dryfujące sieci rybackie, nurkujące mewy wraz z efektem rozbryzgu przy przebiciu tafli, chmury atramentu i piana.
6. **Warstwa 5 — Oświetlenie Powierzchniowe i Efekty Ekranowe (`parallax: 1.0x / Screen Space`):**
   * Delikatne refleksy kaustyczne (falująca siatka światła słonecznego) nakładane na górną część ekranu (`blendMode: add`, bardzo niska przezroczystość `0.06–0.12`).
   * W Sekcjach 3–4 subtelne rozbryzgi piany przy krawędziach bocznych podczas silnej fali.
   * Na szerokich ekranach (`> 450 px`): stylizowane obramowania kanału imitujące ciemne, zanurzone burty statków, liny i drewniane pale falochronu.

---

## 4. Język Wizualny Powierzchni (Kodowanie Mechanik w Grafice)

Zgodnie z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md), gracz musi w ułamku sekundy odróżnić powierzchnię chwytną od śliskiej i niebezpiecznej:

### 4.1. `SAFE_STICKY` — Powierzchnie Porośnięte Pąklami, Drewno i Grube Łańcuchy
* **Wygląd:**
  * **Porośnięte pale / ściany skalno-portowe:** Ciemniejsze drewno lub beton morski (`#4E3E33` / `#3B4D59`) z wyraźnymi jasnymi skupiskami pąkli, mchu morskiego i porowatą krawędzią (`3 px` chropowaty rant).
  * **Pasy na kadłubach i bojach:** Wyraźnie chropowate, zardzewiałe pasy nitów lub pasy porośnięte skorupiakami na bokach statków.
  * **Łańcuchy kotwiczne:** Masywne, matowe ogniwa stalowe (`#4E5B66`) o wyraźnej, nieregularnej sylwetce — gracz instynktownie rozpoznaje, że można się ich złapać jak drabiny.

### 4.2. `NON_STICKY` — Świeżo Malowane Dna Kadłubów i Gładki Plastik Boi
* **Wygląd:** Gładka, jednolita blacha stalowa kadłubów (np. ciemny granat `#1F3040` i czerwona farba przeciwporostowa `#A63434`) z ostrym, ukośnym połyskiem wody (`specular highlight`) i brakiem jakichkolwiek porostów czy nitów.
* **Kontrast wobec `SAFE_STICKY`:** Wizualnie wygląda jak śliski, wyślizgany metal — jedno spojrzenie wystarcza, by wiedzieć, że przyssawki Oktusia zjadą po nim odbiciem.

### 4.3. `BOUNCE_PAD` — Nadmuchiwane Odbijacze Portowe i Gumowe Boje Ratunkowe
* **Wygląd:** Charakterystyczne, pękate, żółto-pomarańczowe lub jaskrawo-turkusowe odbijacze okrętowe (`#FF9F1C` z czarnymi pasami gumowymi lub `#2CE8C6`) lekko uginające się wizualnie na wodzie. Posiadają czytelną strzałkę kierunku odbicia.

### 4.4. `HAZARD` i Strefy Pułapek
* **Kotwice w fazie spadania:** Ciężka żelazna kotwica z jasnoczerwoną/pomarańczową poświatą zagrożenia na ostrzach łap oraz białą smugą kawitacyjną za sobą.
* **Dryfujące sieci rybackie:** Wyraźna romboidalna siatka lin w kolorze piaskowo-beżowym (`#D9C398`) rozpięta między małymi jaskrawopomarańczowymi pływakami (`#FF6B35`) na górnej krawędzi i ciemnymi ołowianymi ciężarkami na dole — wygląda dokładnie jak pułapka oplotowa, a nie twardy kolec.
* **Nurkujące mewy:** Białoszary ptak z rozłożonymi do tyłu skrzydłami, wyraźnym żółtym dziobem i ostrą smugą bąbelków.

---

## 5. Architektura Otoczenia w Kolejnych Sekcjach

1. **Sekcja 1 — Wody Przypowierzchniowe (`200 m – 145 m`):**
   * Kanał ograniczony z boków drewnianymi palami falochronów, starymi linami oraz dużymi bojami morskimi. Pojawiają się pierwsze sprężyste odbijacze portowe (`BOUNCE_PAD`).
2. **Sekcja 2 — Cień Flotylli (`145 m – 85 m`):**
   * Do przestrzeni grywalnej wchodzą od góry lub z boków zaokrąglone części **kadłubów statków** (`NON_STICKY` z pasami `SAFE_STICKY` porośniętymi pąklami). Pomiędzy kadłubami zwisają grube łańcuchy kotwiczne.
3. **Sekcja 3 — Strefa Połowowa (`85 m – 30 m`):**
   * Otwarta, jasna toń z wyspami w postaci zatopionych klatek/skrzyń rybackich i dużych boi. Przez środek kanału powoli suną sieci rybackie, a cząsteczki piany pokazują kierunek cyklicznych fal bocznych.
4. **Sekcja 4 — Ostatnie Metry (`30 m – 0 m`):**
   * Nad całą szerokością kanału widać falującą od spodu **srebrzystą taflę wody** (`y = -10,000 px`), która nieustannie faluje sinusoidalnie. Przez taflę wpadają ukośne, ciepłe promienie zachodzącego słońca i szybkie, ciemne cienie przelatujących mew.
5. **Epilog — Bezludna Wysepka (`0 m`):**
   * Po wyskoku nad powierzchnię kamera podąża w prawo/lekko w górę za łukiem lotu Oktusia. W kadrze pojawia się zaokrąglony brzeg złotej piaszczystej wysepki, jedna pochylona palma kokosowa, kilka muszelek i spokojne, lśniące od zachodzącego słońca fale.

---

## 6. Elementy Ekosystemu i Rekwizyty Czytelne w Locie

* **Krewetki (Bio-pokarm):** Jasnokoralowe/różowe krewetki (`#FF8566` z bardzo wyraźnym ciemnym oczkiem i jasną obwódką `#FFF5D6` oraz subtelnym turkusowym błyskiem), by pozostawały w 100% widoczne zarówno na tle ciemnego kadłuba, jak i bardzo jasnej wody tuż pod taflą.
* **Cienie na Tafli (Telegraphing Mew):** Półprzezroczysty, ciemny owalny cień w kształcie rozłożonych skrzydeł sunący po falującej linii wody na `0 m`, zanim mewa przebije powierzchnię.
* **Pasma Bąbelków Kotwic:** Pionowy słup drobnych pęcherzyków powietrza drgający w dół przez cały ekran jako czytelne ostrzeżenie przed zrzutem kotwicy.

---

## 7. Specyfika HUD na Jasnym Tle Etapu 4

Ponieważ Etap 4 jest najjaśniejszym biomem w całej grze, HUD musi mieć zapewniony wysoki kontrast:
* **Górny pasek (`200 m → 0 m`):** Ciemna, matowa pigułka (`rgba(10, 24, 38, 0.80)`) z wyraźną białą/jasnozłotą czcionką licznika głębokości (`142 m`, `28 m`, `0 m`!). Pasek atramentu zyskuje `1 px` ciemnego obrysu, by nie zlewał się z jasnym błękitem.
* **Asysta celowania (Trajectory Dots):** `8–10` kropek w kolorze jasnego turkusu/bieli z wyraźną ciemnogranatową obwódką (`1.5 px`, `#0D2538`), gwarantującą czytelność na tle białej piany fal.
* **Ikona Uwolnienia z Sieci (Contextual Prompt):** Gdy Oktuś wpadnie w sieć rybacką, bezpośrednio przy postaci pojawia się pulsujący piktogram tapnięcia (krąg z palcem/falą) oraz mały łukowy pasek postępu uwalniania (`0% → 100%`).
* **Wygaszenie HUD w Epilogu:** W momencie przebicia `0 m` (`bullet-time`) HUD płynnie znika (`fade out 0.4 s`), zostawiając czysty kadr zachodu słońca na czas lotu i lądowania na wysepce, zanim pojawi się ekran końcowy z [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md).
