# Etap 1: Podwodne Laboratorium — Opis Przeciwników i Zagrożeń

> **Dokument projektowy zagrożeń (Enemies & Hazards Spec)**  
> **Dokumenty nadrzędne:** [start-idea.md](file:///c:/dev/climbing-game/designs/start-idea.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [struktura-trasy-pacing-ekonomia.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/struktura-trasy-pacing-ekonomia.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-animacji.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-eventow-mechanik.md)

---

## 1. Filozofia Zagrożeń w Etapie 1

W Podwodnym Laboratorium nie ma jeszcze dzikich drapieżników morskich — przeciwnikiem gracza jest **zautomatyzowany system zabezpieczeń kompleksu „ABYSS” oraz jego awarie**. Każde zagrożenie spełnia trzy zasady:
1. **Rytm i przewidywalność:** Mechanizmy działają w czytelnych cyklach czasowych (brak losowych ataków z zaskoczenia).
2. **Żelazna reguła Telegraphingu:** Faza aktywna jest zawsze poprzedzona wyraźnym sygnałem wizualnym (i dźwiękowym) trwającym minimum `0.7 s`.
3. **Sprawiedliwe hitboxy:** Strefy obrażeń (`HAZARD`) są o ok. `15–25%` mniejsze od warstwy wizualnej efektu (np. otoczki iskry czy obręczy siatki), dzięki czemu gra wybacza minimalne otarcia na ekranie dotykowym.

---

## 2. Siatka Przechwytująca na Wysięgniku (Robotic Capture Net)

* **Rola:** Pierwsze aktywne zagrożenie rytmiczne, zmuszające gracza do obserwacji timingu przed skokiem wzdłuż ściany.
* **Pierwsze pojawienie się:** Sekcja 2 (`3,350 px` / `~2776 m`).
* **Wygląd:** Stalowa puszka bazowa wmontowana w ścianę boczną, z której wysuwa się teleskopowe ramię zakończone półkolistą obręczą z drobną, napiętą siatką i czerwoną diodą alarmową.

### 2.1. Cykl Zachowania i Parametry
1. **Spoczynek (`IDLE`, `1.8 – 2.2 s`):** Ramię schowane w obudowie. Obudowa ma bezpieczną powierzchnię (`SAFE_STICKY` na froncie lub wkomponowana w ścianę), a dioda świeci na przygaszony zielony/bursztynowy kolor.
2. **Ostrzeżenie (`TELEGRAPH`, `0.70 s`):** Dioda szybko pulsuje na żółto/czerwono, ramię drga w gnieździe, a w przestrzeni przed nim pojawia się cieniutka przerywana ramka zasięgu wysunięcia.
3. **Wysunięcie (`EXTEND`, `0.18 s`):** Szybki ruch teleskopu na dystans `95–120 px` w głąb kanału.
4. **Faza Aktywna (`ACTIVE`, `0.80 s`):** Siatka pozostaje wysunięta, blokując pas przy ścianie.
   * **Kolizja z głowicą/siatką (`HAZARD`):** Zadaje `-1 HP` i uruchamia `HURT_KNOCKBACK` wypychający Oktusia ukośnie w dół/do środka kanału (nie więzi gracza w miejscu, aby nie psuć rytmu wspinaczki).
   * **Ramię teleskopu (trzon za siatką):** W fazie aktywnej traktowane jako `NON_STICKY` (bezpieczne odbicie, bez obrażeń), jeśli gracz przeleci za głowicą siatki.
5. **Powrót (`RETRACT`, `0.35 s`):** Płynne wsunięcie z powrotem do ściany (w trakcie powrotu nie zadaje obrażeń).

### 2.2. Warianty
* **Standardowy (Sekcja 2–3):** Cykl `~3.8 s`, wysięg `95 px`.
* **Naprzemienny / Podwójny (Sekcja 4):** Dwie siatki naprzeciw siebie przesunięte w fazie o `180°` (gdy lewa się wysuwa, prawa jest schowana). Tworzą wyraźny rytm slalomu.

### 2.3. Kontra Gracza
* Wycelowanie skoku w oknie `IDLE` lub użycie środka kanału / przeciwległej ściany, gdy siatka jest wysunięta.

---

## 3. Uszkodzony Przewód Pod Napięciem (Live High-Voltage Cable)

* **Rola:** Przeszkoda przestrzenna kontrolująca trajektorię lotu w środku kanału i nad dyszami bąbelkowymi.
* **Pierwsze pojawienie się:** Sekcja 1, końcówka (`1,950 px` / `~2870 m`) — w układzie bardzo łatwym do ominięcia.
* **Wygląd:** Grube czarno-żółte kable zasilające zwisające z sufitów wysp lub rozpięte między ścianami, zakończone odsłoniętym miedzianym rdzeniem.

### 3.1. Cykl Zachowania i Parametry
1. **Spoczynek (`SAFE`, `1.60 s`):** Kabel zwisa spokojnie. W tym czasie **jest całkowicie nieszkodliwy** — gracz może swobodnie przelecieć przez jego obszar.
2. **Ładowanie (`TELEGRAPH`, `0.85 s`):** Przy puszce elektrycznej i na końcówce kabla pojawiają się drobne żółto-białe iskierki, a sam kabel zaczyna lekko wibrować.
3. **Wyładowanie (`ACTIVE`, `0.95 s`):** Przez kabel i obszar wokół niego przeskakuje jasny błękitno-biały łuk elektryczny (`promień strefy HAZARD ≈ 26 px` wokół linii kabla, podczas gdy wizualna poświata ma `34 px`).
   * **Kolizja (`HAZARD`):** `-1 HP`, krótki efekt porażenia i `HURT_KNOCKBACK` od linii kabla.

### 3.2. Warianty
* **Zwisający Pojedynczy (Sekcja 1–3):** Pionowy lub lekko łukowaty kabel o długości `80–130 px`, wiszący pod platformami lub nad dyszami.
* **Rozpięty Poziomy / Skośny (Sekcja 3–4):** Łączy dwie ściany lub wyspę ze ścianą (długość `120–180 px`), tworząc elektryczną „bramkę” wymagającą przeczekania cyklu lub przeskoku pod/nad nią.
* **Wahadłowy (Sekcja 4):** Kabel kołyszący się powoli ruchem sinusoidalnym (`±20°`), zmieniający kąt strefy rażenia (rzadki — max `2` sztuki w całym etapie).

### 3.3. Kontra Gracza
* Przelot w fazie `SAFE` (`1.6 s` to wystarczająco dużo czasu na `1–2` skoki).
* W locie nad dyszą: użycie *Bullet-Time Aim* do szybkiego strzału w bok i ominięcia łuku.

---

## 4. Dysza Wentylacyjna z Bąbelkami (High-Pressure Bubble Jet)

* **Rola:** Dynamiczny modyfikator ruchu (pęd w górę), który jest **jednocześnie narzędziem i zagrożeniem** — pomaga oszczędzać atrament, ale brak kontroli nad kierunkiem może wepchnąć gracza w kabel lub siatkę powyżej.
* **Pierwsze pojawienie się:** Sekcja 1 (`1,250 px` / `~2916 m`) — jako bezpieczny tutorial.
* **Wygląd:** Stalowy wylot dyszy z kratką i błękitnym podświetleniem w głębi rury.

### 4.1. Zachowanie Fizyczne
* Nie zadaje bezpośrednich obrażeń (`0 HP`).
* Tworzy prostokątną strefę siły (`Force Zone`: szerokość `56–70 px`, długość `260–380 px`), przykładającą silne przyspieszenie wzdłuż osi dyszy (`≈ 1150 px/s²` w górę lub pod kątem `30°–45°`).
* Jeśli gracz w stanie `SWIMMING` wpłynie w strumień, zostaje porwany przez słup bąbelków. Może jednak w każdej chwili naciągnąć procę (*Bullet-Time Aim*) i wystrzelić się w bok, opuszczając strumień.

### 4.2. Warianty
* **Dysza Ciągła (Sekcja 1, 3, 5):** Strumień działa bez przerwy. Świetna do budowania pędu i w sekwencji pościgowej.
* **Dysza Pulsacyjna (Sekcja 3–4):**
  * `1.4 s` wyłączona (`OFF`) → `0.7 s` ostrzeżenia (`TELEGRAPH`: z kratki wydobywa się kilka pojedynczych bąbelków i drga kratka) → `1.8 s` pełnego wyrzutu (`ACTIVE`).

---

## 5. System Grodzi Odcinających (Lockdown Bulkheads — Finał Sekcji 5)

* **Rola:** Zbiorowy „Boss Pościgowy” kończący Etap 1 w Głównym Szybie Wentylacyjnym (`12,300 – 15,000 px`).

### 5.1. Fala Zamykających Się Grodzi od Dołu (Dolna Granica Śmierci)
* **Mechanizm:** Co `~350 px` wysokości szybu znajdują się ciężkie, dwuskrzydłowe stalowe grodzie, które zamykają się od dołu jedna po drugiej, a za nimi podąża ciągła strefa odcięcia z czerwonym światłem awaryjnym.
* **Prędkość pościgu:** Bazowo `135 px/s` (łagodny *rubber-banding*: jeśli gracz jest ponad `700 px` wyżej, prędkość rośnie do `165 px/s`, by utrzymać napięcie; jeśli gracz stracił HP i spadł blisko, zwalnia na `2 s` do `105 px/s`, dając realną szansę na uratowanie się).
* **Konsekwencja kontaktu:** Natychmiastowa porażka etapu (*„Złapana w śluzie!”* — ekran porażki z opcją szybkiego restartu).

### 5.2. Boczne Zaciski Śluzowe (Szybkie Przewężenia w Szybie)
* **Zachowanie:** W wybranych miejscach szybu (`3` sztuki na całej długości Sekcji 5) po obu ścianach wystają krótkie rygle zwężające kanał z `290 px` do `140 px` w środku.
* **Cykl:** `1.5 s` otwarte → `0.9 s` ostrzeżenia (czerwone koguty + przerywana linia) → `0.7 s` przymknięte (zawsze zostawiają minimum `130 px` wolnego prześwitu na środku!).
* **Kolizja:** Czoło rygla ma `HAZARD` (`-1 HP` i odrzut w górę/środek, **nigdy w dół prosto w pościg**!), natomiast górna/boczna powierzchnia rygla nie blokuje drogi w górę.

---

## 6. Podmioty Neutralne i Narracyjne (Bez Walki)

* **Naukowcy Projektu „ABYSS”:** Zawsze w Warstwie 1 (za pancernym szkłem). Zero hitboxów; pełnią rolę wizualnych sygnalizatorów uruchamiania pułapek i rosnącej paniki stacji.
* **Krewetki (Bio-pokarm):** Pasywne stworzenia unoszące się lekko w miejscu (`oscylacja ±6 px` w pionie). Promień zbierania `PLAYER_PICKUP_R = 24 px`; zebranie daje `+45` atramentu i delikatne wyzerowanie opadania w locie.
