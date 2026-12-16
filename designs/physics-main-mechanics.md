# Ucieczka z Głębin — Główna Fizyka i Rdzeń Mechanik Rozgrywki

> **Dokument techniczno-projektowy (Core Gameplay & Physics Spec)**  
> **Dokumenty powiązane:** [start-idea.md](file:///c:/dev/climbing-game/designs/start-idea.md), [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md)  
> **Platforma docelowa:** Web (Mobile-first, orientacja pionowa `9:16` / `9:19.5`, obsługa dotykiem i myszą)  
> **Zakres dokumentu:** Wyłącznie uniwersalna fizyka ruchu, sterowanie i główne systemy rozgrywki wspólne dla całej gry. Szczegółowe przeszkody, przeciwnicy i eventy poszczególnych stref opisane są w plikach `opis-eventow-mechanik.md` w folderach poziomów.

---

## 1. Filozofia Fizyki i „Game Feel”

Fizyka gry ma dawać wrażenie **responsywnego, zręcznościowego pływania pod wodą**, a nie ciężkiej, realistycznej symulacji płynów:
* **Czytelność ponad realizm:** Gracz musi intuicyjnie przewidywać tor lotu ośmiornicy z pierwszego rzutu oka.
* **Kontrola pod jednym palcem:** Celowanie działa w dowolnym punkcie ekranu, aby kciuk nigdy nie zasłaniał bohatera ani trasy nad nim.
* **Rytm „Przyssanie → Celowanie → Wystrzał → Korekta w locie”:** Łatwy do opanowania w pierwszych sekundach, ale pozwalający na płynne łączenie skoków, zarządzanie atramentem i reagowanie na zmienne siły otoczenia.

---

## 2. Skala Świata, Współrzędne i Pętla Symulacji

### 2.1. Wirtualna Przestrzeń Gry
* **Układ współrzędnych:** 2D, oś `X` w prawo (`0 .. WORLD_WIDTH`), oś `Y` w dół (wspinaczka w górę oznacza malejące `Y`).
* **Logiczna szerokość kanału rozgrywki:** `WORLD_WIDTH = 450` jednostek (px logicznych). Na szerszych ekranach kanał jest wycentrowany z czytelnymi ścianami bocznymi.
* **Stały krok czasowy (Fixed Timestep):** Symulacja fizyczna działa ze stałym `dt = 1 / 60 s` (`60 Hz`) z akumulatorem delta-time. Zapewnia to identyczne trajektorie skoków niezależnie od odświeżania ekranu (`60 Hz`, `120 Hz`, spadki FPS).

### 2.2. Zasada Odliczania Głębokości (`3000 m → 0 m`)
* Gra jest pionową wspinaczką z dna (`3000 m`) na powierzchnię (`0 m`).
* Licznik głębokości (`depthMeters`) jest mapowany odcinkowo na wysokość logiczną poszczególnych etapów, dzięki czemu tempo zdobywania metrów jest spójne z długością i trudnością danej strefy.

---

## 3. Maszyna Stanów Fizycznych Bohatera

Rdzeń zachowania ośmiornicy opiera się na trzech podstawowych stanach (z możliwością chwilowego rozszerzenia przez specjalne eventy etapowe):

1. **`ATTACHED` (Przyssana do powierzchni)**
   * Prędkość `v = (0, 0)`, grawitacja i opór wody nie działają.
   * Ośmiornica jest zakotwiczona w punkcie kontaktu i dopasowana wizualnie do wektora normalnego ściany (`surfaceNormal`).
   * **Efekt główny:** Natychmiastowe (lub bardzo szybkie `0.15 s`) odnowienie atramentu do `100%`.
   * **Przejście:** Wystrzał z procy → `SWIMMING`.

2. **`SWIMMING` (Lot / Pływanie w toni)**
   * Działają: grawitacja wodna, opór wody oraz aktywne pola sił otoczenia.
   * Gracz może wykonać kolejny strzał w locie (Mid-Air Dash), jeśli posiada wystarczającą ilość atramentu.
   * **Przejścia:**
     * Kontakt z bezpieczną ścianą (poza `reattachCooldown`) → `ATTACHED`
     * Kolizja z zagrożeniem (bez aktywnych klatek nieśmiertelności) → `HURT_KNOCKBACK`
     * Wejście w specjalną mechanikę etapu (np. uwięzienie lub sekwencja finałowa) → stan nadpisany przez event poziomu

3. **`HURT_KNOCKBACK` (Odrzut po obrażeniu)**
   * Uruchamiany po otrzymaniu obrażeń (`-1 HP`).
   * Krótka utrata kontroli (`hitstun ≈ 0.22 s`) i nadanie wektora odrzutu od źródła zagrożenia w bezpiecznym kierunku.
   * Aktywuje klatki nieśmiertelności (`invulnerabilityTimer = 1.2 s`), by zapobiec wielokrotnemu trafieniu w jednej kolizji.
   * **Przejście:** Po upływie `hitstun` → `SWIMMING`.

---

## 4. Model Fizyki Podwodnej (Równania Ruchu)

W stanie `SWIMMING` w każdym kroku `dt_scaled = dt * worldTimeScale`:

1. **Suma sił (`F_total`):**
   * **Grawitacja / opadanie w wodzie:** `F_gravity = (0, GRAVITY_WATER)` — łagodna siła w dół (znacznie słabsza niż w powietrzu), dająca czas na ocenę sytuacji i wycelowanie w locie.
   * **Zewnętrzne pola sił (`F_env`):** Suma sił aplikowanych przez aktywne strefy lub eventy poziomu (np. ciągi, prądy, fale czy wyporność).

2. **Integracja prędkości:**
   `v += (F_total / mass) * dt_scaled`

3. **Opór wody (Water Drag):**
   * Wykładnicze tłumienie ruchu niezależne od częstotliwości odświeżania:
     `v.x *= exp(-DRAG_X * dt_scaled)`
     `v.y *= exp(-DRAG_Y * dt_scaled)`
   * Opór płynnie wygasza impuls startowy, dzięki czemu postać naturalnie zwalnia zamiast spadać gwałtownie jak kamień.
   * Silnik wspiera tymczasowe **modyfikatory ruchu** (`speedMultiplier`, `impulseMultiplier`), które mogą być nakładane przez mechaniki etapowe (np. spowolnienie).

4. **Limit prędkości i zapobieganie tunelowaniu:**
   * `|v| <= MAX_SPEED` (np. `1250 px/s`).
   * Jeśli przemieszczenie w klatce `|v * dt_scaled| > 0.5 * PLAYER_PHYSICS_R`, krok dzielony jest na podkroki (**sub-stepping**), aby bohater nigdy nie przeniknął przez cienką ścianę lub przeszkodę.

---

## 5. Główna Pętla Sterowania: Slingshot (Proca) i Celowanie

### 5.1. Dotyk w Dowolnym Miejscu Ekranu (Touch Anywhere)
* Gest przeciągnięcia można rozpocząć **w dowolnym punkcie ekranu** (`pointerdown`).
* Punkt startowy `dragStart` zapisywany jest przy dotknięciu, a bieżąca pozycja palca to `dragCurrent`.
* **Wektor naciągu:** `pull = dragStart - dragCurrent` (klasyczna proca: ciągniesz w dół, ośmiornica strzela w górę).
  * *Opcja dostępności:* W ustawieniach warto przewidzieć przełącznik kierunku sterowania (proca vs bezpośrednie wskazanie).

### 5.2. Martwa Strefa, Anulowanie i Krzywa Mocy
* **Deadzone (`MIN_DRAG_PX`):** Jeśli `|pull| < MIN_DRAG_PX` (np. `14 px`), celowanie pozostaje nieaktywne — puszczenie palca **anuluje strzał** bez zużycia atramentu. Pozwala to bezpiecznie wycofać się ze złego rzutu.
* **Normalizacja naciągu (`MAX_DRAG_PX`):** Maksymalny naciąg odpowiada ustalonemu procentowi szerokości ekranu (`0.35 * viewportWidth`), aby sterowanie działało identycznie na różnych smartfonach.
* **Siła strzału (`power ∈ [0, 1]`):**
  `raw = clamp((|pull| - MIN_DRAG_PX) / (MAX_DRAG_PX - MIN_DRAG_PX), 0, 1)`
  `power = pow(raw, 0.85)` *(ułatwia osiąganie średnio-mocnych skoków bez naciągania palca do krawędzi ekranu)*.
* **Impuls startowy:**
  `launchSpeed = lerp(MIN_IMPULSE, MAX_IMPULSE, power)`
  `launchVelocity = normalize(pull) * launchSpeed`
  * Ze ściany (`ATTACHED`): ustawia prędkość na `launchVelocity` i włącza `reattachCooldown` (`0.14 s`), by ośmiornica nie przykleiła się natychmiast do ściany startowej.
  * W locie (`SWIMMING`): nowy strzał **nadpisuje** bieżącą prędkość (zamiast dodawać ją do dużego opadania), co zapewnia pełną precyzję i możliwość ratowania się przed upadkiem lub przeszkodą.

### 5.3. Celowanie w Locie (*Bullet-Time Aim*) i Podgląd Trajektorii
* **Slow-Motion podczas celowania w locie:**
  * Gdy gracz naciąga procę w stanie `SWIMMING` (i ma zapas atramentu), skala czasu gry płynnie spada do `AIM_TIME_SCALE = 0.28`.
  * Limit czasowy: maksymalnie `1.2 s` ciągłego spowolnienia na jeden lot (po czym czas płynnie wraca do `1.0`), aby nie zatrzymywać gry w nieskończoność. Na ścianie (`ATTACHED`) limit nie obowiązuje.
* **Asysta celowania (Trajectory Dots):**
  * Podczas naciągu wyświetla się łuk z `8–10` kropek liczonych dokładnie tą samą funkcją grawitacji i oporu wody co główna pętla fizyki (`~0.45 s` w przód).
  * W stanie `ATTACHED` dozwolony kąt strzału jest ograniczony do półprzestrzeni wychodzącej ze ściany (min. `10°` od jej płaszczyzny), aby uniknąć strzału „w głąb ściany”.

---

## 6. System Zasobów: Atrament i Krewetki

### 6.1. Zbiornik Atramentu
* **Pojemność maksymalna:** `100` jednostek (`INK_MAX = 100`).
* **Koszt strzału:** Skalowany lekko z mocą naciągu:
  `inkCost = lerp(INK_COST_MIN, INK_COST_MAX, power)` (np. `22` przy lekkim skoku – `34` przy pełnym naciągu).
  * Gracz zawsze ma do dyspozycji **3 pełne strzały** lub **4 krótkie korekty** bez dotykania ściany.
* **Zasada przebaczenia (Forgiveness Rule):** Gdy atrament jest większy od `0`, ale niższy niż koszt pełnego strzału, gracz może wykonać ostatni, proporcjonalnie słabszy skok za cały pozostały zapas. Przy `0` pkt strzał jest zablokowany (wyraźny sygnał wizualno-dźwiękowy).
* *Uwaga:* Wybrane etapy mogą nadawać wystrzałom atramentu dodatkowe efekty środowiskowe (np. interakcje ze światłem i drapieżnikami), co regulują dokumenty odpowiednich poziomów.

### 6.2. Odnawianie Atramentu
* **Przyssanie do bezpiecznej ściany (`ATTACHED`):** Natychmiastowe uzupełnienie zbiornika do `100%`.
* **Krewetki (Pickups):** Małe stworzenia rozmieszczone w kluczowych miejscach trasy. Zjedzenie krewetki w locie natychmiast przywraca część zapasu (`+45` pkt) i zapewnia delikatne wyzerowanie opadania / mikro-podtrzymanie lotu, nagradzając ryzykowne lub precyzyjne trasy.

---

## 7. Ogólny System Powierzchni, Hitboxów i Pól Sił

### 7.1. Warstwy Hitboxów Bohatera („Fair Arcade Hitboxes”)
Aby kolizje na ekranie dotykowym były sprawiedliwe i nie karały za minimalne otarcia, bohater korzysta z **trzech współśrodkowych okręgów**:

| Warstwa | Promień | Zastosowanie |
| :--- | :--- | :--- |
| **`physicsRadius`** | `16 px` | Kolizje ze ścianami, platformami, blokadami i odbicia |
| **`hurtboxRadius`** | `11 px` | Detekcja obrażeń — wyraźnie mniejsza od wizualnego obrysu postaci |
| **`pickupRadius`** | `24 px` | Zbieranie krewetek — większy promień dla płynnego zbierania w locie |

### 7.2. Bazowe Typy Powierzchni i Kolizji
Silnik obsługuje cztery uniwersalne klasy powierzchni wykorzystywane przez etapy:

| Typ Powierzchni | Przyssanie? | Odnawia Atrament? | Zachowanie Fizyczne |
| :--- | :--- | :--- | :--- |
| **`SAFE_STICKY`** | **Tak** | **Tak (100%)** | Zatrzymanie w punkcie styku, przejście w `ATTACHED` (po `reattachCooldown`). |
| **`NON_STICKY`** | **Nie** | Nie | Sprężyste odbicie (`restitution ≈ 0.55`) bez utraty HP. |
| **`BOUNCE_PAD`** | **Nie** | Opcjonalnie (wg obiektu) | Automatyczne, elastyczne odbicie wzdłuż normalnej powierzchni bez zużycia atramentu gracza. |
| **`HAZARD`** | **Nie** | Nie | Zadanie `-1 HP`, aktywacja `HURT_KNOCKBACK` w kierunku normalnej od przeszkody. |

### 7.3. Architektura Zewnętrznych Pól Sił (Force Zones)
Aby poszczególne poziomy mogły swobodnie budować własne zjawiska środowiskowe bez zmian w rdzeniu fizyki, pętla ruchu obsługuje ogólne strefy i impulsy:
* **Pola kierunkowe (Directional Forces):** Obszary przykładające stały lub pulsujący wektor przyspieszenia `(fx, fy)` do bohatera w stanie `SWIMMING` (wykorzystywane m.in. przy prądach, wyporności czy strumieniach).
* **Pola radialne / wirowe (Radial & Vortex Forces):** Obszary liczące wektor względem punktu centralnego (przyciąganie, odpychanie lub siła styczna) oraz jednorazowe impulsy wybuchowe malejące z odległością.
* **System ostrzeżeń (Telegraphing Rule):** Każda dynamiczna przeszkoda lub zagrożenie z zewnątrz w tej grze musi posiadać czytelne ostrzeżenie wizualne przed fazą aktywną — szczegółowe czasy i zachowania definiują opisy poszczególnych etapów.

---

## 8. System Zdrowia, Obrażeń i Kamery

### 8.1. Zdrowie i Feedback Uderzenia
* **Punkty życia (HP):** `3` punkty na start podejścia.
* **Reakcja na obrażenia:** Krótkie zatrzymanie symulacji (`hitstop ≈ 45 ms`), trzęsienie kamery (*screen shake*), odrzut (`HURT_KNOCKBACK`) oraz `1.2 s` nietykalności z migotaniem postaci.
* **Warunek porażki:** Spadek HP do `0` lub dogonienie przez zagrożenie pościgowe etapu.

### 8.2. Kamera Śledząca
* **Pozycja bazowa bohatera na ekranie:** Ośmiornica utrzymywana jest w dolnej części widoku (`~68%–72%` wysokości ekranu od góry), aby zapewnić maksymalną widoczność przeszkód *powyżej*.
* **Płynne podążanie (`Smooth Damp / Lerp`):** Kamera podąża sprężyście za `player.y`, nie szarpiąc przy nagłych impulsach.
* **Aim Look-Ahead:** Podczas naciągania procy w górę kamera może delikatnie przesunąć się o dodatkowe `40–60 px` w górę, ułatwiając celowanie.
* **Spadanie i blokada dolnej krawędzi:** Poza sekwencjami pościgowymi kamera płynnie podąża za graczem również w dół, jeśli spadnie poniżej progu powrotu. W sekcjach pościgowych dolna krawędź jest zablokowana względem zagrożenia.

---

## 9. Tabela Bazowych Parametrów Startowych (Tuning Core)

Wartości wyjściowe dla prototypu w silniku 2D (przy `WORLD_WIDTH = 450 px`, `dt = 1/60 s`):

| Parametr | Wartość Startowa | Jednostka | Rola / Uwagi |
| :--- | :--- | :--- | :--- |
| `GRAVITY_WATER` | `420` | `px/s²` | Delikatne opadanie pod wodą |
| `DRAG_X` / `DRAG_Y` | `1.8` / `1.4` | `1/s` | Opór wody wyhamowujący lot |
| `MAX_SPEED` | `1250` | `px/s` | Bezpieczny limit prędkości |
| `MIN_IMPULSE` | `380` | `px/s` | Minimalny skok (lekki naciąg) |
| `MAX_IMPULSE` | `940` | `px/s` | Pełny wystrzał z procy |
| `MIN_DRAG_PX` | `14` | `px` | Martwa strefa anulowania strzału |
| `MAX_DRAG_FACTOR` | `0.35` | `% szer.` | Pełen naciąg = 35% szerokości ekranu |
| `AIM_TIME_SCALE` | `0.28` | `mnożnik` | Spowolnienie czasu przy celowaniu w locie |
| `MAX_AIM_SLOWMO_S` | `1.2` | `s` | Limit czasu slow-mo na jeden lot |
| `REATTACH_COOLDOWN` | `0.14` | `s` | Blokada ponownego przyssania tuż po strzale |
| `INK_MAX` | `100` | `pkt` | Maksymalny zapas atramentu |
| `INK_COST_MIN / MAX` | `22` / `34` | `pkt` | Koszt strzału (3 pełne / 4 krótkie skoki) |
| `SHRIMP_INK_RESTORE` | `45` | `pkt` | Odnawianie atramentu po zjedzeniu krewetki |
| `PLAYER_PHYSICS_R` | `16` | `px` | Promień kolizji ze ścianami |
| `PLAYER_HURTBOX_R` | `11` | `px` | Promień otrzymywania obrażeń |
| `PLAYER_PICKUP_R` | `24` | `px` | Promień zbierania krewetek |
| `PLAYER_MAX_HP` | `3` | `HP` | Liczba punktów życia |
| `INVULNERABILITY_S` | `1.2` | `s` | Czas nietykalności po trafieniu |

---

## 10. Powiązania z Mechanikami Szczegółowymi Etapów

Konkretne przeszkody, przeciwnicy, parametry stref sił i zdarzenia specjalne dla każdego biomu definiują osobne dokumenty:
* Etap 1 — Laboratorium: [level1-laboratorium/opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-eventow-mechanik.md)
* Etap 2 — Rów Oceaniczny: [level2-row-oceaniczny/opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-eventow-mechanik.md)
* Etap 3 — Rafa Koralowa: [level3-rafa/opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level3-rafa/opis-eventow-mechanik.md)
* Etap 4 — Strefa Fal i Statków: [level4-statki/opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level4-statki/opis-eventow-mechanik.md)
