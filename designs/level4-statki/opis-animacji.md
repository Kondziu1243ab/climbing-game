# Etap 4: Strefa Fal i Statków — Opis Animacji i VFX

> **Dokument animacji i efektów specjalnych (Animation & VFX Spec)**  
> **Dokumenty nadrzędne:** [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md), [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [opis-srodowiska-grafiki.md](file:///c:/dev/climbing-game/designs/level4-statki/opis-srodowiska-grafiki.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level4-statki/opis-przeciwnikow.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level4-statki/opis-eventow-mechanik.md)

---

## 1. Animacje Specyficzne dla Bohatera w Etapie 4

Bazowe stany Oktusia (`ATTACHED`, `AIMING`, `SWIMMING`, `HURT_KNOCKBACK`, `FINALE`) opisuje [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md). W Etapie 4 dochodzą poniższe animacje kontekstowe:

1. **Dryf w Fali Bocznej (Sekcje 2–4):**
   * W trakcie aktywnej fali bocznej macki Oktusia wyraźnie odchylają się w kierunku prądu wody, a wokół korpusu pojawiają się krótkie, białe smugi piany.
2. **Uwięzienie w Sieci (`TRAPPED_IN_NET`):**
   * Korpus delikatnie ściśnięty, macki zaplątane i lekko drgające; oczy zmrużone z determinacją.
   * **Reakcja na każde tapnięcie gracza:** Szybki impuls *squash & stretch* (`skala 1.12 ↔ 0.90`), szarpnięcie oczek sieci oraz `2–3` drobne bąbelki.
   * **Rozerwanie sieci:** Gwałtowne rozprostowanie macek, wyrzut białej piany i szybki *stretch* w górę.
3. **Przyssanie do Łańcucha Kotwicy:**
   * Oktuś dopasowuje pozycję do krzywizny ogniwa i lekko kołysze się razem z łańcuchem (`±2 px`).
4. **Wyskok nad Taflę (`0 m` — Bullet-Time):**
   * W momencie przekroczenia `10,000 px` sylwetka rozciąga się dynamicznie (`1.30x`) przy przebiciu powierzchni, oczy otwierają się szeroko z zachwytu na widok słońca, a wokół macek wirują krople wody w zwolnionym tempie.
5. **Epilog na Wysepce (`FINALE`):**
   * Miękki *squash* przy lądowaniu na mokrym piasku (`0.78x` wysokości → powrót do `1.0x`), po czym spokojny siad, powolne oddychanie korpusu (`cykl 2.8 s`) i ciepłe spojrzenie w stronę zachodzącego słońca.

---

## 2. Animacje Przeszkód i Zagrożeń

### 2.1. Spadająca Kotwica i Łańcuch
* **Ostrzeżenie (`0.85 s`):** Wzdłuż całego toru zrzutu unosi się wibrujący słup drobnych bąbelków, a górna krawędź ekranu sygnalizuje ruch drżeniem pierwszych ogniw łańcucha.
* **Spadanie (`0.55 s`):** Kotwica ciągnie za sobą długi, gęsty ogon białych bąbelków kawitacyjnych; ostrza łap mają subtelną czerwoną poświatę (`opacity 0.55`).
* **Wyhamowanie na dole (`REST_STICKY`):** Po osiągnięciu dolnego punktu łańcuch sprężyście szarpie (`±6 px` w pionie przez `0.18 s`), uwalniając pierścień bąbelków na boki; czerwona poświata łap gaśnie, sygnalizując przejście w stan bezpieczny.

### 2.2. Dryfująca Sieć Rybacka
* **Dryf (`IDLE`):** Pływaki na górnej listwie unoszą się falowo, a sama romboidalna siatka wygina się miękko przeciwnie do kierunku dryfu (symulacja oporu wody).
* **Rozerwanie po uwolnieniu:** Centralne oczka sieci pękają z animacją rozchodzących się na boki luźnych końców lin (`0.35 s`), po czym sieć blednie (`opacity 0.35`) na czas `2.5 s` odnowy.

### 2.3. Nurkująca Mewa (Sekcja 4)
* **Patrol i Namierzenie:** Na falującej tafli `0 m` przesuwa się wyraźny, lekko zniekształcony przez fale cień ptaka w kształcie rozłożonych skrzydeł. W fazie `TELEGRAPH` (`0.85 s`) cień zatrzymuje się, lekko powiększa (ptak obniża lot nad wodą), a pod taflą rozświetla się stożek bąbelków.
* **Przebicie Tafli i Nurkowanie (`0.45 s`):** W miejscu styku z powierzchnią wybucha gęsty pióropusz białej piany (`18–24` cząsteczki kropel i bąbelków). Mewa ma złożone do tyłu skrzydła niczym strzała.
* **Nawrót (`0.60 s`):** Na dole nurkowania skrzydła rozkładają się gwałtownie (wyhamowanie w chmurze bąbelków), a ptak eleganckim łukiem wylatuje z powrotem ponad taflę.

### 2.4. Odbijacze Portowe (`BOUNCE_PAD`) i Kadłuby
* **Odbijacze:** Unoszą się lekko na wodzie (`±3 px`), a przy kontakcie z Oktusiem uginają się do `0.72` grubości i sprężyście odbijają do `1.14` z wyrzutem pierścienia wody.
* **Statki w Tle (Warstwa 1):** Wolny, majestatyczny przesuw kadłubów w poprzek ekranu (`15–25 px/s`) oraz ciągłe obracanie łopat śrub napędowych z miękką smugą bąbelków.

---

## 3. Animacje Otoczenia, Tafli i Ekosystemu

* **Falująca Tafla Oceanu (`0 m`):** Dynamiczna krzywa złożona z `24–32` punktów połączonych falą sinusoidalną (`amplituda 8–12 px`), z jasną srebrzysto-białą linią załamania światła na styku wody i powietrza.
* **Promienie Słońca (*God Rays*):** `4–5` szerokich, półprzezroczystych smug światła w Warstwie 0, powoli zmieniających kąt i jasność (`opacity 0.08 → 0.16`) w rytmie fal.
* **Ławice Rybek (Tło):** Płyną zsynchronizowanym łukiem; na sygnał `TELEGRAPH` kotwicy lub mewy rozpraszają się promieniście na `1.0 s`.
* **Krewetki:** Delikatne drganie odnóży + lewitacja `±6 px`. Zebranie wywołuje złoto-turkusowy rozbłysk (`16 → 44 px` w `0.22 s`) i `5–7` iskierek lecących do Oktusia.

---

## 4. Sekwencja Finałowa Gry (`0 m` → Bullet-Time → Epilog na Wysepce)

Po przekroczeniu `altitudePx >= 10,000 px` (`0 m`) rozgrywa się płynna, `~3.5`-sekundowa sekwencja zakończenia gry:

1. **Przebicie i Bullet-Time (`0.0 – 1.2 s`):**
   * `worldTimeScale` spada płynnie do `0.20` (zwolnione tempo).
   * Z tafli wody wystrzeliwuje efektowny rozbryzg srebrzysto-białej piany i pojedynczych lśniących kropel.
   * HUD płynnie wygasa (`opacity 1.0 → 0.0` w `0.4 s`).
   * Oktuś wznosi się wysokim łukiem ponad falującą wodę na tle ogromnej, ciepłej tarczy zachodzącego słońca.
2. **Przejście Kamery i Powrót Czasu (`1.2 – 2.2 s`):**
   * `worldTimeScale` wraca płynnie do `1.0`.
   * Kamera delikatnie oddala się (`zoom: 1.0 → 0.85`) i przesuwa w prawo/lekko w dół, odsłaniając małą, bezludną wysepkę z palmą na horyzoncie.
3. **Lądowanie i Cisza (`2.2 – 3.5 s`):**
   * Oktuś ląduje miękko na mokrym piasku na brzegu wysepki (drobny rozbryzg ziarenek piasku/wody).
   * W tle delikatnie kołyszą się liście palmy na wieczornym wietrze, a małe fale liżą brzeg wyspy.
   * Po `~1.5 s` spokojnego podziwiania zachodu słońca pojawia się półprzezroczysty panel zwycięstwa z [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md) (`„Wolność! 0 m”`).
