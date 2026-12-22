# Etap 2: Rów Oceaniczny — Opis Animacji i VFX

> **Aktualne głębokości (2026-12-22):** Otchłań `2000 → 1500 m`, Wrak `1500 → 1350 m`, potem lot na sondzie `1350 → 150 m`. Gra ma trzy etapy i kończy się na rafie. Liczby niżej pochodzą z pierwszej wersji.

> **Dokument animacji i efektów specjalnych (Animation & VFX Spec)**  
> **Dokumenty nadrzędne:** [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [opis-srodowiska-grafiki.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-srodowiska-grafiki.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-przeciwnikow.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-eventow-mechanik.md)

---

## 1. Animacje Specyficzne dla Bohatera w Etapie 2

Bazowe stany Oktusia (`ATTACHED`, `AIMING`, `SWIMMING`, `HURT_KNOCKBACK`) opisuje [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md). W warunkach Rowu Oceanicznego dochodzą następujące zachowania wizualne:

1. **Adaptacja do Ciemności (Start Etapu 2, `2000 m`):**
   * Po wyrzuceniu ze stacji „ABYSS” bohater na `0.4 s` zastyga lekko w toni, mrugając szeroko otwartymi oczami, po czym jego bioluminescencyjne plamki i aura światła płynnie rozjarzają się do pełnego promienia (`~170 px`).
2. **Dynamiczna Aura Bioluminescencji:**
   * W stanie `ATTACHED` krąg światła wokół Oktusia lekko „oddycha” (`±6 px` w rytmie `2.2 s`).
   * Gdy poziom atramentu spada poniżej `35%`, aura miękko pulsuje i kurczy się proporcjonalnie (do `~95 px` przy `0%`), dając czytelny sygnał bez odrywania wzroku od trasy.
3. **Rozbłysk Atramentu (*Ink Flash* przy strzale):**
   * Każdy wystrzał z procy uwalnia świecącą na turkusowo chmurę atramentu, która rozszerza się błyskawicznie (`0 → 140 px` w `0.15 s`), a następnie powoli faluje i gaśnie przez `2.0 s`, wycinając tymczasowe okno światła w Warstwie 5 (Lightmap).
4. **Odbicie od Śliskich Powierzchni (`NON_STICKY`):**
   * Krótkie *squash* (`0.08 s`) przy kontakcie z obsydianem lub śliską blachą wraku, połączone z delikatnym ślizgnięciem macek i krótką smugą bąbelków.
5. **Parzenie przez Meduzę (`HURT_KNOCKBACK` + Spowolnienie):**
   * Przez pierwsze `0.25 s` na korpusie Oktusia pojawiają się drobne różowo-magentowe iskierki jadu, a przez `1.0 s` trwania spowolnienia macki falują nieco wolniej i z lekkim drżeniem.
6. **Wznoszenie w Kominie Hydrotermalnym:**
   * Korpus lekko drga w ciepłym prądzie, macki wyciągają się za głową w górę, a wokół płaszcza wirują złoto-białe bąbelki gazu.

---

## 2. Animacje Przeciwników i Zagrożeń

### 2.1. Świecąca Meduza
* **Ruch pływający:** Rytmiczny skurcz kapelusza co `1.2 s` (`skala X: 1.08 → 0.92`, `skala Y: 0.92 → 1.08`, powrót miękkim *ease-out*), zsynchronizowany z płynnym ruchem pionowym.
* **Parzydełka:** Miękkie, sinusoidalne falowanie w dół (przesunięcie fazowe między poszczególnymi nitkami dla naturalnego efektu podwodnego).
* **Reakcja na atrament:** Gdy chmura atramentu pojawi się w pobliżu (`≤ 110 px`), meduza na `1.5 s` zwalnia rytm skurczów o połowę, a wokół niej osiada lekka turkusowa mgiełka.

### 2.2. Żabnica Głębinowa
* **Zasadzka (`IDLE / LURE`):** Ciało niemal nieruchome (`±4 px`), jedynie płetwy piersiowe wykonują powolny ruch wachlarza, a złoty wabik kołysze się hipnotycznie (`±5°`, lekki puls jasności).
* **Ostrzeżenie (`TELEGRAPH`, `0.70 s`):** Wabik gwałtownie gaśnie lub staje się ostro pomarańczowy, oczy rozbłyskują ponad warstwą ciemności, paszcza otwiera się szeroko, a ogon cofa się lekko (wyraźne *anticipation* przed skokiem).
* **Szarża (`DASH`, `0.35 s`):** Gwałtowne rozciągnięcie sylwetki (`stretch 1.22x`) wzdłuż osi ataku z krótką smugą bąbelków i piany.
* **Ogłuszenie Atramentem (`STUNNED`, `1.50 s`):** Wabik gaśnie całkowicie, żabnica obraca się lekko na bok z drganiem (`±3°`), a nad jej głową krążą `3` drobne turkusowe bąbelki/gwiazdki dezorientacji.

### 2.3. Spadające Kamienie i Złom z Wraków
* **Ostrzeżenie (`TELEGRAPH`, `0.80 s`):** Z górnej krawędzi sypie się `4–6` drobnych ziaren pyłu/rdzy, nad miejscem spadku pulsuje ostrzegawczy trójkąt, a w dół biegnie cienka przerywana linia (widoczna mimo ciemności).
* **Spadek (`FALL`):** Bryła kamienia lub fragment blachy obraca się powoli wokół własnej osi (`40–90°/s`), ciągnąc za sobą subtelną smugę bąbelków i drobnego osadu.

### 2.4. Komin Hydrotermalny
* **Krater:** Szczelina w skale żarzy się ciepłym pomarańczowo-czerwonym światłem (`puls 0.8 Hz`).
* **Strumień bąbelków:** Gęsta kolumna bąbelków w 2 rozmiarach (`4–7 px` i `9–15 px`), które u wylotu mają ciepły złocisty odcień, a wyżej bledną do półprzezroczystej bieli i rozpraszają się na końcu strefy siły.
* **Ostrzeżenie wariantu pulsacyjnego (`0.70 s`):** Żar w kraterze gwałtownie jaśnieje, a z otworu uciekają `3` duże, powolne bąbelki zapowiadające wyrzut.

### 2.5. Gigantyczna Świecąca Murena (Sekcja 5 — Finał)
* **Ruch wężowy w pościgu:** Długie cielsko animowane proceduralnie (np. łańcuch segmentów lub `MeshRope` z falą sinusoidalną biegnącą od pyska do ogona). Wzdłuż grzbietu przesuwa się rytmicznie limonkowo-cyjanowa fala bioluminescencji.
* **Wypad Kłapnięcia (`TELEGRAPH 0.80 s` → `LUNGE 0.30 s`):**
  * W fazie ostrzeżenia paszcza rozwiera się szeroko, odsłaniając rząd świecących zębów, a wokół głowy wibrują pierścienie wody.
  * W fazie wypadu głowa wystrzeliwuje w górę o `~110 px` i zatrzaskuje szczęki z krótkim błyskiem i lekkim *screen shakiem* (`2–3 px`).

---

## 3. Animacje Otoczenia i Ekosystemu

* **Krewetki Głębinowe:**
  * Delikatna lewitacja (`±6 px`) i szybkie ruchy odnóży.
  * **Zebranie (Pickup VFX):** Krewetka znika w rozbłysku turkusowego pierścienia (`16 → 46 px` w `0.22 s`) i `5–7` iskierek lecących do korpusu Oktusia, co chwilowo rozjaśnia również jego własną aurę światła.
* **Gąbki i Boje Odbijające (`BOUNCE_PAD`):**
  * *Idle:* Miękkie oddychanie (`skala 1.0 → 1.04` w cyklu `2.0 s`) i delikatny puls seledynowej poświaty.
  * *Odbicie:* Wgniecenie do `0.72` grubości w `0.06 s`, po czym sprężysty powrót przez `1.16` do `1.0` (*elastic ease-out*) z wyrzutem pierścienia bioluminescencji.
* **Reflektory Starych Wraków (Sekcja 2):**
  * Nieregularne, klimatyczne mruganie starej żarówki (krótkie przygaśnięcie na `0.08–0.15 s` co `3–5 s`), rzucające słaby stożek żółtego światła na zardzewiałą stal.
* **Morski Śnieg (Warstwa 0):**
  * Ciągły, bardzo powolny opad drobnych cząstek (`8–15 px/s`), wzmacniający poczucie głębi i bezruchu oceanu.

---

## 4. Sekwencja Przejścia Wyjściowego (Etap 2 → Etap 3)

W momencie osiągnięcia `altitudePx = 15,000 px` (`1000 m`):
1. **Przebicie Krawędzi Kanionu (`0.0 – 0.5 s`):** Oktuś wybija się z ostatniego komina/gąbki ponad skalny próg. Czyste, jasnoniebieskie światło wyższych warstw oceanu zalewa górną część ekranu, a warstwa ciemności (Lightmap) płynnie wygasa (`opacity: 0.80 → 0.0`).
2. **Odwrót Mureny (`0.5 – 1.8 s`):** Kamera oddala się lekko (`zoom: 1.0 → 0.92`). Gigantyczna murena wynurza się na próg światła, gwałtownie mruży jarzące ślepia przed błękitem i z sykiem zanurza się z powrotem w mrok kanionu.
3. **Otwarcie Rafy (`1.8 – 3.0 s`):** Kamera wraca na Oktusia, który spogląda z zachwytem w górę — z błękitu wyłaniają się pierwsze barwne koralowce i ławica małych rybek, oddając pełną kontrolę graczowi na starcie **Etapu 3**.
