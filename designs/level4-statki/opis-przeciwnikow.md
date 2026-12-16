# Etap 4: Strefa Fal i Statków — Opis Przeciwników i Zagrożeń

> **Dokument projektowy zagrożeń (Enemies & Hazards Spec)**  
> **Dokumenty nadrzędne:** [start-idea.md](file:///c:/dev/climbing-game/designs/start-idea.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [struktura-trasy-pacing-ekonomia.md](file:///c:/dev/climbing-game/designs/level4-statki/struktura-trasy-pacing-ekonomia.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level4-statki/opis-animacji.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level4-statki/opis-eventow-mechanik.md)

---

## 1. Filozofia Zagrożeń w Etapie 4

W Strefie Fal i Statków zagrożenia łączą **ciężką, obojętną maszynerię morską ludzi** (kotwice, sieci, śliskie kadłuby) z **naturalnymi drapieżnikami z powietrza** (nurkujące mewy). Wszystkie elementy spełniają trzy zasady czytelności z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md):
1. **Czytelne ostrzeganie (Telegraphing Rule):** Każde dynamiczne zagrożenie z góry (kotwica lub mewa) posiada wyraźny sygnał wizualny w postaci kolumny bąbelków i/lub cienia na powierzchni przez minimum `0.85 s` przed wejściem w strefę lotu gracza.
2. **Wykorzystanie zagrożenia jako narzędzia:** Zatrzymany łańcuch kotwiczny może służyć jako punkt przyssania (`SAFE_STICKY`), a odbicie od pływaków sieci pozwala zmienić tor bez straty HP.
3. **Sprawiedliwe hitboxy:** Strefy obrażeń (`HAZARD`) są o `15–20%` mniejsze od warstwy graficznej ostrzy kotwicy i sylwetki mewy, aby unikać frustrujących trafień na ostatnich metrach przed metą.

---

## 2. Spadająca Kotwica i Łańcuch (Dropping Anchor)

* **Rola:** Wertykalne zagrożenie spadające z góry (odwrócenie kierunku uwagi gracza — trzeba patrzeć nie tylko pod siebie, ale też nad siebie), które po zatrzymaniu zmienia się w tymczasową podporę.
* **Pierwsze pojawienie się:** Sekcja 1 (`1,500 px` / `170 m`).
* **Wygląd:** Masywna żelazna kotwica z czerwono-pomarańczową poświatą zagrożenia na łapach w trakcie spadania, zawieszona na grubym, matowym łańcuchu.

### 2.1. Cykl Zachowania i Parametry
1. **Gotowość w Górze (`IDLE_TOP`, `1.4 – 1.8 s`):** Kotwica jest podniesiona nad strefą lub schowana pod cieniem kadłuba.
2. **Ostrzeżenie (`TELEGRAPH`, `0.85 s`):** Wzdłuż całego toru spadania pojawia się wyraźny, pionowy słup drobnych bąbelków powietrza oraz przerywana linia celownicza; z góry dobiega metaliczny zgrzyt zwalnianego hamulca.
3. **Spadanie (`FALLING / HAZARD`, `0.55 s`):** Kotwica opada gwałtownie z góry na dystans `340–420 px` (`prędkość ~680 px/s`).
   * **Kolizja w fazie spadania:** Korpus i łapy kotwicy mają klasę `HAZARD` (`-1 HP` i `HURT_KNOCKBACK` wypychający Oktusia w bok z toru kotwicy).
4. **Spoczynek na Dole (`REST_STICKY`, `1.60 s`):** Kotwica z hukiem wyhamowuje na końcu łańcucha (chmura bąbelków). W tej fazie **traci status `HAZARD`**, a sam gruby łańcuch oraz górna część trzonu kotwicy stają się powierzchnią **`SAFE_STICKY`** (gracz może się przyssać i odnowić atrament!).
5. **Wciąganie (`RETRACT`, `1.20 s`):** Powolny powrót w górę (brak obrażeń; jeśli Oktuś jest przyssany do łańcucha, może bezpiecznie strzelić w górę w trakcie podnoszenia, zyskując dodatkowy pęd!).

### 2.2. Warianty
* **Standardowa (Sekcja 1–2):** Pojedynczy tor zrzutu po jednej stronie kanału, zawsze z prześwitem `≥ 200 px` obok.
* **Naprzemienna Para (Sekcja 2–3):** Dwie kotwice po przeciwległych stronach (lewa / prawa), z przesunięciem fazy o `50%` cyklu.

### 2.3. Kontra Gracza
* Zejście w bok z linii kolumny bąbelków podczas `0.85 s` ostrzeżenia lub wykorzystanie łańcucha w fazie `REST_STICKY` jako windy do kolejnego skoku.

---

## 3. Dryfująca Sieć Rybacka (Drifting Fishing Net)

* **Rola:** Przeszkoda oplotowa przechwytująca gracza w locie — nie zabija od razu, lecz zatrzymuje pęd i zmusza do szybkiej reakcji dotykowej, by się wyswobodzić.
* **Pierwsze pojawienie się:** Sekcja 1, końcówka (`2,200 px` / `156 m`) w bezpiecznym, szerokim prześwicie.
* **Wygląd:** Półprzezroczysta, beżowa siatka o romboidalnych oczkach (`szerokość 110–140 px`, `wysokość 85–110 px`), utrzymywana przez jaskrawopomarańczowe pływaki u góry i ołowiane ciężarki u dołu.

### 3.1. Zachowanie i Mechanika Uwięzienia
* **Ruch:** Sieć dryfuje powoli poziomo między lewą a prawą stroną kanału (`prędkość 28–42 px/s`) oraz lekko kołysze się w pionie (`±8 px`) pod wpływem fal.
* **Kolizja z krawędziami:** Górna listwa z pływakami oraz dolna z ciężarkami działają jak `NON_STICKY` (delikatne odbicie).
* **Wejście w środek sieci (`TRAPPED_IN_NET`):**
  * Oktuś zaplątuje się w oczka sieci, a jego prędkość spada do `0`.
  * **Jak się uwolnić:** Gracz musi **szybko klikać / tapować w dowolnym miejscu ekranu**. Każde tapnięcie zwiększa pasek rozerwania sieci o `25%` (`4` szybkie tapnięcia uwalniają postać w mniej niż `1 s`).
  * **Nagroda za uwolnienie:** Sieć rozrywa się lokalnie (staje się nieaktywna na `2.5 s`), a Oktuś otrzymuje mikro-impuls w górę (`280 px/s`) oraz `0.6 s` ochrony przed ponownym zaplątaniem.
  * **Kara za brak reakcji:** Jeśli gracz nie uwolni się w ciągu **`3.5 s`**, sieć zaciska się na chwilę, zadając `-1 HP` i automatycznie wypychając Oktusia w bok/w dół z `1.2 s` nietykalności.

### 3.2. Kontra Gracza
* Przelot ponad pływakami lub pod ciężarkami (wykorzystanie *Bullet-Time Aim* w locie), albo błyskawiczne tapnięcie `4x` po wpadnięciu w sieć.

---

## 4. Nurkująca Mewa (Diving Seagull — Sekcja 4: `30 m – 0 m`)

* **Rola:** Finałowy drapieżnik z powietrza, atakujący od strony tafli wody na ostatnich `1,500 px` wspinaczki.
* **Pierwsze pojawienie się:** Sekcja 4 (`8,650 px` / `27 m`) — z wcześniejszym cieniem zapowiadającym w końcówce Sekcji 3.
* **Wygląd:** Zwinny biało-szary ptak morski z ciemnymi końcówkami skrzydeł, żółtym dziobem i ostrą smugą bąbelków w trakcie nurkowania.

### 4.1. Cykl Zachowania i Parametry
1. **Patrol Nad Taflą (`PATROL`, `1.0 – 1.4 s`):** Na falującej powierzchni wody (`0 m`) przesuwa się szybki, ciemny cień ptaka w lewo i w prawo, podążając z grubsza nad pasem, w którym znajduje się gracz.
2. **Namierzenie i Ostrzeżenie (`TELEGRAPH`, `0.85 s`):** Cień zatrzymuje się na tafli nad wybranym punktem (`x_target`). Bezpośrednio pod tym punktem w wodzie pojawia się pionowy, zwężający się ku dołowi **stożek bąbelków i jasna smuga światła** wskazująca dokładny tor nurkowania (`szerokość pasa 56 px`).
3. **Atak / Nurkowanie (`DIVE`, `0.45 s`):** Mewa przebija taflę wody z głośnym pluskiem i nurkuje pionowo (lub pod lekkim kątem `±10°`) na głębokość `380–460 px` pod powierzchnię (`prędkość ~920 px/s`).
   * **Kolizja (`HAZARD`):** Dziób i korpus ptaka zadają `-1 HP` i uruchamiają `HURT_KNOCKBACK` w bok od toru lotu.
4. **Wyjście nad Powierzchnię (`ASCEND`, `0.60 s`):** Na maksymalnej głębokości nurkowania mewa gwałtownie rozkłada skrzydła, hamuje i łukiem wraca nad taflę (w fazie powrotu **nie zadaje obrażeń** graczowi i odlatuje poza ekran).

### 4.2. Zasada Sprawiedliwości w Sekcji 4
* Jednocześnie mogą nurkować maksymalnie `2` mewy, zawsze z odstępem czasowym `≥ 0.9 s` między atakami oraz z gwarantowanym wolnym korytarzem o szerokości minimum `150 px`.
* W ostatnich `150 px` tuż pod taflą (`9,850 – 10,000 px`) mewy przestają namierzać gracza, aby finałowe przebicie `0 m` było zawsze czystą nagrodą.

---

## 5. Przeszkody Środowiskowe: Kadłuby Statków

* **Rola:** Masywne, statyczne lub bardzo wolno kołyszące się elementy w Sekcji 2 (`145 m – 85 m`), zmieniające geometrię kanału.
* **Klasa powierzchni:**
  * Gładkie, malowane dno kadłuba: **`NON_STICKY`** (`restitution = 0.55`).
  * Pasy porośnięte pąklami i zardzewiałe stępki na spodzie kadłubów: **`SAFE_STICKY`** (bezpieczne wyspy pośrodku trasy).
* **Uwaga projektowa:** Kadłuby **nie miażdżą** gracza od góry ani nie zadają obrażeń przy dotyku — służą jako urozmaicenie geometrii i tła dla zrzutów kotwic.

---

## 6. Podmioty Neutralne i Narracyjne (Bez Walki)

* **Ławice Srebrzystych Rybek:** Pływają w Warstwie 1 (`parallax 0.35x`). Gdy kotwica lub mewa wchodzi w fazę `TELEGRAPH`, rybki w pobliżu gwałtownie rozpierzchają się na boki — stanowi to dodatkowy, organiczny sygnał ostrzegawczy dla gracza.
* **Krewetki (Bio-pokarm):** Pasywne stworzenia (`oscylacja ±6 px`), zbierane w promieniu `PLAYER_PICKUP_R = 24 px`. Przywracają `+45` atramentu i delikatnie wyzerowują opadanie w locie.
