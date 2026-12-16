# Etap 1: Podwodne Laboratorium — Opis Animacji i VFX

> **Dokument animacji i efektów specjalnych (Animation & VFX Spec)**  
> **Dokumenty nadrzędne:** [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md), [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [opis-srodowiska-grafiki.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-srodowiska-grafiki.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-przeciwnikow.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-eventow-mechanik.md)

---

## 1. Animacje Specyficzne dla Bohatera w Etapie 1

Bazowe stany animacji Oktusia (`ATTACHED`, `AIMING`, `SWIMMING`, `HURT_KNOCKBACK`) definiuje [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md). W Etapie 1 dochodzą następujące kontekstowe reakcje:

1. **Idle w Zbiorniku (Ekran Startowy / Prolog):**
   * Delikatne unoszenie sinusoidalne (`±4 px`, okres `2.4 s`), miękkie falowanie macek.
   * Śledzenie punktu dotyku oczami przed naciśnięciem **„Uciekaj”**.
2. **Wyjście ze Zbiornika (Start Ucieczki):**
   * W momencie wstrząsu i uchylenia pokrywy: `0.15 s` krótkiego zdziwienia (szeroko otwarte oczy, zadrganie macek), po czym natychmiastowa gotowość do celowania.
3. **Odbicie od Szkła `NON_STICKY`:**
   * Krótki *squash* na `0.08 s` przy uderzeniu w szybę, po czym szybkie odbicie z wyrazem lekkiego zaskoczenia oczu; na tafli szkła zostaje na `0.6 s` ledwo widoczny, znikający odcisk przyssawek / drobny krąg bąbelków.
4. **Surfowanie w Strumieniu Dyszy (`Bubble Jet`):**
   * Korpus lekko wibruje pod wpływem pędu powietrza, macki falują szybciej niż przy zwykłym pływaniu, a wokół płaszcza wirują drobne bąbelki.
5. **Porażenie Prądem (Trafienie Przewodem):**
   * Przez pierwsze `0.18 s` fazy `HURT_KNOCKBACK` sylwetka Oktusia jest owinięta `2–3` błyskającymi niebiesko-białymi iskierkami (kontrast z bazowym czerwonym błyskiem obrażeń).
6. **Wyrzut przez Zawór Odpływowy (Finał Etapu 1):**
   * Po przekroczeniu `15,000 px` bohater zostaje wystrzelony w górę z mocnym *stretchem* (`1.35x` długości) w chmurze gęstej białej piany, po czym zwalnia w otwartej toni i rozgląda się spokojnie po ciemności.

---

## 2. Animacje Antagonistów Narracyjnych (Naukowcy za Szybą)

Animacje w Warstwie 1 (`parallax 0.40x`) działają w pętli lub wyzwalają się w momencie, gdy kamera mija daną sekcję:

* **Sekcja 1 (Obserwator przy konsoli):**
  * *Idle:* Lekkie kiwanie głową nad notatnikiem.
  * *Trigger (gdy gracz przekroczy `600 px`):* Gwałtowny obrót głowy w stronę szybu, upuszczenie/odłożenie notatnika i podejście o 2 kroki do szyby.
* **Sekcja 2 (Galeria — 2 naukowców):**
  * Jedna postać wykonuje cykliczny gest stukania dłonią w szybę (`co 1.4 s`), druga naciska podświetlony panel na ścianie (co synchronizuje się wizualnie z uruchomieniem wysięgników siatek).
* **Sekcja 3 (Technik na kładce):**
  * Krótki bieg wzdłuż ukośnych schodów za bulajami oraz szarpanie dużego czerwonego zaworu kołowego.
* **Sekcja 4 (Główny Badacz w Centrum Blokady):**
  * Podniesienie osłony przycisku awaryjnego i mocne uderzenie pięścią/dłonią w czerwony przycisk — w tej samej klatce zapalają się czerwone koguty w całym szybie.

---

## 3. Animacje Przeszkód i Zagrożeń

### 3.1. Siatka Przechwytująca na Wysięgniku
* **Spoczynek:** Dioda na puszce pulsuje spokojnie (`0.5 Hz`).
* **Ostrzeżenie (`0.70 s`):** Dioda przyspiesza miganie (`8 Hz`, kolor bursztynowy → czerwony), obudowa drga (`±1.5 px` losowo), a przed wylotem pojawia się rosnący przerywany obrys zasięgu.
* **Wysunięcie (`0.18 s`):** Teleskop wysuwa się z wyraźnym *overshootem* (`105%` docelowej długości, po czym w `0.06 s` stabilizuje się na `100%` — daje wrażenie mechanicznej masy i sprężystości).
* **Powrót (`0.35 s`):** Gładkie wsunięcie z krzywą *ease-in-out*.

### 3.2. Uszkodzony Przewód Pod Napięciem
* **Spoczynek:** Przewód lekko kołysze się w prądzie wody (`±3°`, wolna sinusoida).
* **Ładowanie (`0.85 s`):** Od puszki wzdłuż kabla przebiega coraz szybszy błyszczący impuls (`2 → 3` przejścia), a końcówka sypie `2–4` drobnymi żółtymi iskierkami na sekundę.
* **Wyładowanie (`0.95 s`):** Proceduralnie lub klatkowo generowana łamana linia błyskawicy (`3–4` segmenty odświeżane co `50 ms`) otoczona półprzezroczystą błękitną poświatą (`blendMode: add`).

### 3.3. Dysza Wentylacyjna z Bąbelkami
* **Wylot dyszy:** Kratka drga subtelnie podczas wyrzutu, a z otworu bije ciągła smuga półprzezroczystych kółek bąbelków w 2 rozmiarach (`4–7 px` i `8–14 px`), przyspieszających w górę w granicach strefy siły i rozpraszających się łagodnie na jej końcu.
* **Ostrzeżenie wariantu pulsacyjnego (`0.70 s`):** Wylot wypuszcza najpierw `3` większe, powolne bąbelki zapowiadające i rozjaśnia błękitną diodę u nasady.

### 3.4. Grodzie Odcinające (Sekcja 5 — Finał)
* **Zamykanie grodzi dolnych:** Dwa ciężkie stalowe skrzydła zjeżdżają do środka z lekkim tarciem iskier na styku w momencie zatrzaśnięcia (`camera micro-shake: 2–3 px` na każde zamknięcie słyszalnej grodzi tuż pod kamerą).
* **Boczne zaciski śluzowe:** Płynne wysunięcie z `0.9 s` pulsującym czerwonym światłem na szynie prowadzącej przed zamknięciem.

---

## 4. Animacje Elementów Otoczenia i Ekosystemu

* **Krewetki:**
  * Delikatne szybkie ruchy odnóży/odwłoka + łagodna pionowa lewitacja (`±6 px`).
  * **Zebranie (Pickup VFX):** Krewetka znika w rozbłysku turkusowego pierścienia (`rozszerzający się okrąg 16 → 44 px` w `0.22 s`) i `5–7` małych iskierek bioluminescencji lecących w stronę korpusu Oktusia.
* **Elastyczne Membrany (`BOUNCE_PAD`):**
  * *Idle:* Subtelne oddychanie (`skala 1.0 → 1.03` w cyklu `2.0 s`).
  * *Odbicie:* Gwałtowne wgniecenie do `0.75` grubości w `0.06 s`, a następnie sprężyste odbicie do `1.15` i powrót do `1.0` (*elastic ease-out*) z wyrzutem pierścienia wody.
* **Oświetlenie Alarmowe (Sekcje 2–5):**
  * Obrotowe lampy ścienne w tle obracają stożki światła (`add`), rzucając okresowe czerwone/bursztynowe rozbłyski na ściany szybu.
* **Pęknięcie Zbiornika Startowego (Prolog):**
  * Pokrywa odskakuje pod kątem `35°`, uwalniając jednorazową kolumnę `25–30` bąbelków w górę.

---

## 5. Sekwencja Przejścia Wyjściowego (Etap 1 → Etap 2)

W momencie dotarcia do `altitudePx = 15,000 px` (`2000 m`):
1. **Otwarcie Zaworu (`0.0 – 0.4 s`):** Cztery masywne zapadki **Awaryjnego Zaworu Odpływowego** rozsuwają się promieniście na zewnątrz; pojawia się biała fala ciśnienia i gęsta zasłona bąbelków.
2. **Wyrzut Bohatera (`0.4 – 1.4 s`):** Kontrola na chwilę przechodzi w automatyczny lot w górę (`~280 px`), kamera płynnie oddala się lekko (`zoom: 1.0 → 0.90`), ukazując za plecami Oktusia oddalającą się, jarzącą cyjanem i czerwienią kopułę stacji „ABYSS”.
3. **Zamknięcie i Cisza (`1.4 – 2.8 s`):** Zawór za plecami bohatera zatrzaskuje się z dalekim błyskiem, czerwona winieta alarmu znika całkowicie, tło przechodzi w głęboką czerń Rowu Oceanicznego (`#03060D`), a wokół Oktusia miękko rozświetla się jego własna błękitna bioluminescencja — przekazując pełną kontrolę graczowi na początku **Etapu 2**.
