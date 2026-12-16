# Etap 3: Rafa Koralowa — Opis Eventów i Mechanik Szczegółowych

> **Dokument mechanik i zdarzeń poziomu (Level Mechanics & Scripted Events)**  
> **Dokumenty nadrzędne:** [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [struktura-trasy-pacing-ekonomia.md](file:///c:/dev/climbing-game/designs/level3-rafa/struktura-trasy-pacing-ekonomia.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level3-rafa/opis-przeciwnikow.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level3-rafa/opis-animacji.md)

---

## 1. Zakres Mechaniczny Etapu 3

Zgodnie z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md), rdzeń fizyki (`ATTACHED`, `SWIMMING`, `HURT_KNOCKBACK`, proca i atrament) pozostaje spójny dla całej gry. Etap 3 konfiguruje następujące systemy specyficzne dla Rafy Koralowej:
1. Pełne wykorzystanie czterech klas powierzchni (`SAFE_STICKY` wapień, `NON_STICKY` perłowe muszle, `BOUNCE_PAD` sprężyste ukwiały, `HAZARD` ogniste koralowce).
2. Kierunkowe strefy sił dla **Prądów Morskich** (stałych i pulsacyjnych).
3. Radialno-styczne strefy sił dla **Wirów Wodnych** w Sekcji 5 (`Radial & Vortex Forces`).
4. Maszyny stanów czasowych dla **Rozdymek**, **Kłapiących Małży** oraz **Spadających Ławic Krabów**.
5. Skryptowane zdarzenia narracyjno-rozgrywkowe (**Wejście na Próg Światła**, **Finałowa Strefa Wirów**, **Wyrzut w Bramie Korony Rafy**).

---

## 2. Specyfikacja Stref Sił i Obiektów Interaktywnych

### 2.1. Strefy Sił: Prądy Morskie (`Ocean Current Force Zone`)
* **Typ z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md):** Kierunkowe pole sił (`Directional Force`).
* **Obszar działania:** Prostokąt `width = 110..260 px`, `height = 140..320 px` zorientowany wzdłuż znormalizowanego wektora prądu `dir` (poziomy `(±1, 0)`, ukośny `30°–45°` lub pionowy wznoszący `(0, -1)`).
* **Działanie fizyczne w stanie `SWIMMING`:**
  * Przykłada przyspieszenie `F_current = dir * CURRENT_ACCEL`, gdzie `CURRENT_ACCEL = 680..980 px/s²` (łagodniejsze dla prądów bocznych `680 px/s²`, silniejsze dla prądów wznoszących `980 px/s²`, co po odjęciu `GRAVITY_WATER = 420 px/s²` daje pewny ciąg w górę).
  * **Miękkie krawędzie strefy:** Na zewnętrznych `16 px` obrysu strefy siła rośnie liniowo od `0%` do `100%`, aby wejście w nurt nie powodowało szarpnięcia.
  * **Priorytet strzału gracza:** Wystrzał z procy (`launchVelocity`) w *Bullet-Time Aim* natychmiast nadpisuje prędkość, pozwalając wyskoczyć z prądu w dowolnym momencie.
* **Wariant Pulsacyjny (Sekcja 4):** Cykl `1.30 s` wyłączony (`OFF`) → `0.70 s` ostrzeżenia (`TELEGRAPH`) → `1.40 s` aktywny (`ACTIVE`).

### 2.2. Strefy Sił: Wiry Wodne (`Vortex Force Zone` — Sekcja 5)
* **Typ z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md):** Pole radialne / wirowe (`Radial & Vortex Force`).
* **Obszar działania:** Koło o promieniu `VORTEX_RADIUS = 115..135 px` wokół środka `(cx, cy)` z kierunkiem rotacji `spin ∈ {+1 (CW), -1 (CCW)}`.
* **Działanie fizyczne w stanie `SWIMMING`:**
  * Niech `r_vec = player.pos - center`, `dist = |r_vec|`, `r_hat = r_vec / dist`, a wektor styczny `t_hat = (-r_hat.y * spin, r_hat.x * spin)`.
  * **Siła styczna (obrotowa):** `F_tan = t_hat * VORTEX_TANGENTIAL_ACCEL * falloff(dist)` (`VORTEX_TANGENTIAL_ACCEL = 920 px/s²`), nadająca płynny ruch po łuku katapulty.
  * **Siła radialna (anty-uwięzieniowa):** Dla `dist > 45 px` działa lekkie przyciąganie do orbity (`-r_hat * 240 px/s²`), natomiast dla `dist <= 45 px` (blisko oka wiru) siła zmienia znak na odpychającą (`+r_hat * 380 px/s²`), dzięki czemu **gracz nigdy nie utknie w samym centrum wiru**.
  * **Zasada wyjścia:** W dowolnym punkcie orbity gracz może naciągnąć procę (lub poczekać na górną ćwiartkę łuku, gdzie pęd styczny sam wyrzuca go ku górze).

### 2.3. Sprężyste Ukwiały (`BOUNCE_PAD`)
* **Klasa powierzchni:** `BOUNCE_PAD`.
* **Działanie przy kolizji:**
  * Nie przechodzi w `ATTACHED` i nie zużywa atramentu.
  * Nadaje prędkość odbicia wzdłuż normalnej ukwiału: `v_out = normal * BOUNCE_SPEED` (`BOUNCE_SPEED = 800 px/s`, z zachowaniem `30%` składowej stycznej z `v_in`).
  * Nie odnawia atramentu (odnowienie wyłącznie na `SAFE_STICKY` oraz przez krewetki rafowe).
  * `bounceCooldown = 0.12 s`.

### 2.4. Perłowe Muszle (`NON_STICKY`)
* **Klasa powierzchni:** `NON_STICKY`.
* **Działanie:** Sprężyste odbicie `restitution = 0.55` od wektora normalnego ściany, bez utraty HP i bez odnowienia atramentu.

---

## 3. Skryptowane Eventy Poziomu (Timeline Zdarzeń)

### Event 1: Wejście — Próg Światła (`altitudePx = 0`)
* **Warunek startowy:** Przejście z finału Etapu 2 (lub bezpośredni wybór Etapu 3 w menu etapów).
* **Przebieg:**
  1. `0.00 – 1.20 s`: Miękkie rozjaśnienie palety z ciemnego błękitu Rowu Oceanicznego w pierwsze promienie *god rays*; własna bioluminescencja Oktusia płynnie zmniejsza intensywność o `30%`.
  2. Jeśli gracz wchodzi bezpośrednio z menu, startuje przyssany do dolnej półki wapiennej (`SAFE_STICKY`) na `x = 225, altitudePx = 40 px` z pełnym `100%` atramentu i `3 HP`.

### Event 2: Ewolucja Światła i Tła (Progresja Głębokości)
* **`altitudePx >= 3,200 px` (`840 m`):** Przejście palety w nasyconą lagunę (Sekcja 2), zwiększenie liczby ławic rybek w Warstwie 1.
* **`altitudePx >= 7,200 px` (`640 m`):** Włączenie ciepłych złotych *god rays* oraz pojawienie się dalekich sylwetek manty/żółwia w Warstwie 0 (Sekcja 3).
* **`altitudePx >= 11,200 px` (`440 m`):** Aktywacja świetlnych kaustyków na górnych krawędziach półek (Sekcja 4).
* **`altitudePx >= 13,650 px` (`317 m`):** Osiągnięcie **Bezpiecznej Laguny** — zapis wewnętrznego punktu kontrolnego (`CHECKPOINT_ALTITUDE`).

### Event 3: Finałowa Strefa Wirów i Lawina Krabów (`altitudePx = 14,000 → 15,650 px`)
* **Aktywacja:** Przekroczenie `14,000 px` (`300 m`).
* **Zasady systemowe:**
  1. Aktywacja `3` stałych stref wirów wodnych (1 duży wir centralny + 2 mniejsze przeciwstawne wiry wyżej).
  2. Spadające ławice krabów wyzwalają się w zsynchronizowanych falach co `3.2 s` z wyznaczonych górnych półek (zawsze poprzedzone `0.85 s` fazą `TELEGRAPH` — sypanie piasku i bąbelków).
  3. Brak pościgu od dołu — kamera swobodnie podąża za graczem zarówno w górę, jak i przy ewentualnym chwilowym zniesieniu przez wir.

### Event 4: Brama Korony Rafy i Wyjście do Etapu 4 (`altitudePx = 15,650 → 16,000 px`)
* **Aktywacja (`15,650 px`):** Gracz wpływa w centralny, potężny **Prąd Wznoszący** (`CURRENT_UPDRAFT_ACCEL = 1350 px/s²`, szerokość `120 px`), który automatycznie wyrównuje tor lotu ku szczytowi.
* **Przebieg po przekroczeniu `16,000 px` (`200 m`):**
  1. Krótkie przejęcie kontroli na `~2.2 s` (`EXIT_TRANSITION`): wylot na `~320 px` ponad koronę rafy w chmurze białej piany, lekkie oddalenie kamery (`zoom: 1.0 → 0.92`).
  2. Płynne rozjaśnienie wody do barwy strefy powierzchniowej (`#49BBE0 → #6ED4F5`) i pojawienie się pierwszego cienia kadłuba statku ponad głową.
  3. Zapisanie ukończenia Etapu 3 / odblokowanie **Etapu 4: Strefa Fal i Statków (`200 m → 0 m`)** i oddanie pełnej kontroli graczowi.

---

## 4. Tabela Parametrów Strojenia Etapu 3 (Level 3 Tuning)

| Parametr | Wartość | Jednostka | Zastosowanie |
| :--- | :---: | :---: | :--- |
| `LEVEL3_HEIGHT_PX` | `16000` | `px` | Całkowita wysokość logiczna etapu (`1000 m → 200 m`) |
| `DEPTH_SCALE` | `20` | `px/m` | Przelicznik wysokości na licznik głębokości |
| `BOUNCE_SPEED` | `800` | `px/s` | Prędkość odbicia od sprężystego ukwiału (`BOUNCE_PAD`) |
| `CURRENT_SIDE_ACCEL` | `680` | `px/s²` | Przyspieszenie poziomych i łagodnych prądów morskich |
| `CURRENT_UP_ACCEL` | `980` | `px/s²` | Przyspieszenie prądów wznoszących w Sekcji 3 |
| `CURRENT_UPDRAFT_FINAL` | `1350` | `px/s²` | Finałowy prąd wznoszący w Bramie Korony (`15,650 px`) |
| `VORTEX_RADIUS` | `115–135` | `px` | Promień działania wirów wodnych w Sekcji 5 |
| `VORTEX_TANGENTIAL_ACCEL` | `920` | `px/s²` | Siła obrotowa wiru nadająca pęd po łuku |
| `PUFFER_CYCLE` | `2.00 / 0.75 / 1.60 / 0.40` | `s` | Fazy rozdymki (`IDLE / TELEGRAPH / INFLATED / DEFLATE`) |
| `PUFFER_HAZARD_RADIUS` | `35` | `px` | Sprawiedliwy promień obrażeń nadętej rozdymki |
| `CLAM_CYCLE` | `2.20 / 0.80 / 1.25 / 0.35` | `s` | Fazy małży (`OPEN / TELEGRAPH / SNAP+CLOSED / OPENING`) |
| `CRAB_TELEGRAPH_S` | `0.85` | `s` | Czas ostrzeżenia (sypanie piasku) przed spadaniem krabów |
| `CRAB_FALL_SPEED` | `280–340` | `px/s` | Prędkość opadania krabów w Sekcji 5 |
| `CHECKPOINT_ALTITUDE` | `13650` | `px` | Wewnętrzny punkt kontrolny w Bezpiecznej Lagunie (`317 m`) |
