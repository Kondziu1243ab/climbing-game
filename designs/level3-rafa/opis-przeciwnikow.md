# Etap 3: Rafa Koralowa — Opis Przeciwników i Zagrożeń

> **Dokument projektowy zagrożeń (Enemies & Hazards Spec)**  
> **Dokumenty nadrzędne:** [start-idea.md](file:///c:/dev/climbing-game/designs/start-idea.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [struktura-trasy-pacing-ekonomia.md](file:///c:/dev/climbing-game/designs/level3-rafa/struktura-trasy-pacing-ekonomia.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level3-rafa/opis-animacji.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level3-rafa/opis-eventow-mechanik.md)

---

## 1. Filozofia Zagrożeń w Etapie 3

W Rafie Koralowej przeciwnicy nie są maszynami strażniczymi ani polującymi potworami głębin — to **naturalne mechanizmy obronne żywego ekosystemu**. Projekt wszystkich przeszkód opiera się na trzech zasadach z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md):
1. **Rytm natury zamiast losowości:** Rozdymki, małże i lawiny krabów działają w czytelnych, powtarzalnych cyklach, pozwalając planować skoki podczas *Bullet-Time Aim*.
2. **Żelazna reguła Telegraphingu (`≥ 0.75 s`):** Każde aktywne zagrożenie daje wyraźny sygnał wizualny i dźwiękowy przed wejściem w fazę zadawania obrażeń.
3. **Sprawiedliwe hitboxy (`Fair Arcade Hitboxes`):** Strefy `HAZARD` są o `15–25%` mniejsze od warstwy wizualnej kolców, parzydełek czy szczypiec, dzięki czemu otarcie końcówki macki nie karze gracza utratą HP.

---

## 2. Ognisty Koralowiec Parzący (Stinging Fire Coral)

* **Rola:** Statyczne zagrożenie terenowe, które nadaje kształt trasom i wymusza precyzyjne lądowania na bezpiecznym wapieniu (`SAFE_STICKY`).
* **Pierwsze pojawienie się:** Sekcja 1 (`2,600 px` / `870 m`) — pojedyncze małe pasmo na środkowej wyspie.
* **Wygląd:** Jaskrawe szkarłatno-magentowe skupiska ostrych wachlarzy i igieł (`#FF2E54` z jasnopomarańczowymi czubkami `#FF9F68`).

### 2.1. Zachowanie i Parametry
* **Typ powierzchni:** Stały `HAZARD` (brak cyklu przełączania).
* **Hitbox:** Cofnięty o `4 px` względem zewnętrznych czubków graficznych kolców.
* **Kolizja:** Zadaje `-1 HP` i wyzwala `HURT_KNOCKBACK` prostopadle do ściany/półki, wypychając Oktusia w wolną toń kanału.

### 2.2. Warianty i Kontra Gracza
* **Koralowiec Krawędziowy (Sekcje 1–4):** Pasma o długości `60–140 px` porastające wybrane boki wysp lub fragmenty ścian bocznych (zawsze zostawiające bezpieczne półki obok).
* **Wachlarz Sufitowy (Sekcje 3–4):** Podwieszony pod górnymi łukami nad prądami wznoszącymi — gracz używa *Bullet-Time Aim*, by zeskoczyć z nurtu przed uderzeniem w sufit.

---

## 3. Nerwowa Rozdymka (Nervous Pufferfish)

* **Rola:** Dynamiczny bloker przestrzeni — w stanie spoczynku niegroźna, po nadęciu tworzy kolczastą barierę wymuszającą zmianę toru lub wyczekanie okna.
* **Pierwsze pojawienie się:** Sekcja 2 (`3,850 px` / `807 m`).
* **Wygląd:** Mała, pękata żółto-oliwkowa rybka z dużymi nerwowymi oczami (`promień w spoczynku ≈ 16 px`), zamieniająca się w najeżoną szkarłatnymi kolcami kulę (`promień wizualny ≈ 44 px`).

### 3.1. Cykl Zachowania i Parametry
1. **Spoczynek (`IDLE`, `2.00 s`):** Rozdymka jest mała (`16 px`) i unosi się łagodnie w miejscu (lub powoli patroluje). **W tej fazie nie zadaje obrażeń** — ewentualne muśnięcie działa jak miękkie `NON_STICKY` (`restitution = 0.50`, `0 HP`).
2. **Ostrzeżenie (`TELEGRAPH`, `0.75 s`):** Rybka zatrzymuje się, zaczyna szybko drgać, nadyma policzki, a wokół niej pojawia się przerywany czerwono-pomarańczowy okrąg pokazujący dokładny docelowy zasięg kolców.
3. **Nadęcie (`INFLATED / ACTIVE`, `1.60 s`):** Szybkie rozszerzenie w `0.15 s` do pełnej kolczastej kuli (`promień strefy HAZARD = 35 px`, mniejszy niż wizualne kolce `44 px`).
   * **Kolizja (`HAZARD`):** `-1 HP` i `HURT_KNOCKBACK` radialnie od środka rozdymki.
4. **Opróżnienie (`DEFLATE`, `0.40 s`):** Wypuszcza strużkę bąbelków z pyszczka i kurczy się z powrotem do `16 px` (w trakcie kurczenia nie zadaje obrażeń).

### 3.2. Warianty
* **Stacjonarna Rytmiczna (Sekcje 2–4):** Działa w stałym cyklu czasowym; w parach tworzą naprzemienne bramki (`faza 0°` i `180°`).
* **Patrolująca (Sekcje 3–4):** Pływa powoli po krótkim odcinku poziomym (`80–120 px`, prędkość `45 px/s`), zatrzymując się na fazę `TELEGRAPH` i `INFLATED`.

### 3.3. Kontra Gracza
* Przelot w fazie `IDLE` (`2.0 s` to bardzo szerokie okno na `1–2` skoki).
* Ominięcie nadętej rozdymki szerokim łukiem lub odbicie od sąsiedniej ściany.

---

## 4. Kłapiąca Małża-Pułapka (Giant Snap Clam)

* **Rola:** Rytmiczna pułapka półkowa i element *risk-reward* (często pilnuje krewetki rafowej lub wąskiego przejścia między wyspami).
* **Pierwsze pojawienie się:** Sekcja 2 (`4,550 px` / `772 m`).
* **Wygląd:** Masywna, pofałdowana muszla dwuskorupowa (`szerokość ≈ 64–76 px`) osadzona na półce skalnej, z mięsistym fioletowo-różowym wnętrzem i błyskiem perły/krewetki.

### 4.1. Cykl Zachowania i Parametry
1. **Otwarta (`OPEN`, `2.20 s`):** Skorupy rozwarte pod kątem `70°`. Przejście jest całkowicie bezpieczne; zewnętrzna powierzchnia dolnej muszli może służyć jako punkt odbicia lub krótkiego przyssania (`SAFE_STICKY` na podstawie skalnej).
2. **Ostrzeżenie (`TELEGRAPH`, `0.80 s`):** Skorupy drgają i przymykają się wstępnie o `15°`, z wnętrza ucieka seria bąbelków ostrzegawczych, a krawędzie muszli podświetlają się ostrzegawczym pomarańczem.
3. **Zatrzaśnięcie (`SNAP`, `0.15 s` ruchu + `1.10 s` zamknięta):** Gwałtowne klaśnięcie skorup.
   * **Okno obrażeń (`HAZARD`):** Trwa przez `0.25 s` w momencie samego zatrzaśnięcia w strefie styku szczęk (`hurtbox` wewnątrz paszczy). Trafienie zadaje `-1 HP` i **natychmiast wypycha Oktusia na zewnątrz** (`HURT_KNOCKBACK` w górę lub w bok — nigdy nie więzi bohatera w zamkniętej muszli!).
   * **Stan zamknięty (pozostałe `1.0 s`):** Zamknięta muszla staje się zwykłą gładką bryłą `NON_STICKY` (`0 HP`), blokującą jedynie przestrzeń pod sobą lub w wąskim przesmyku.
4. **Otwarcie (`OPENING`, `0.35 s`):** Powolne rozchylenie z powrotem do `70°`.

### 4.2. Warianty i Kontra Gracza
* **Małża Skarbcowa (Opcjonalna):** Umieszczona na bocznej półce z `1` krewetką w środku (`pickupRadius = 24 px` pozwala zebrać krewetkę jednym szybkim przelotem bez zatrzymywania się w paszczy).
* **Małża Przejściowa (Sekcje 2 i 4):** Ustawiona na brzegu korytarza; gdy jest zamknięta, nadal zostawia bezpieczny objazd górą lub drugą stroną ściany.

---

## 5. Spadające Ławice Krabów (Falling Crab Cascade — Finał Sekcji 5)

* **Rola:** Dynamiczne zagrożenie z góry w finałowej Strefie Wirów (`14,000 – 15,650 px`), wymuszające czujność w pionie i korzystanie z wnęk oraz wirów.
* **Pierwsze pojawienie się:** Sekcja 5 (`14,200 px` / `290 m`).
* **Wygląd:** Jaskrawo-koralowoczerwone kraby rafowe (`~26 px` szerokości) z uniesionymi szczypcami i drobnym śladem bąbelków za sobą.

### 5.1. Cykl Zachowania i Parametry
1. **Ostrzeżenie (`TELEGRAPH`, `0.85 s`):** Z krawędzi skalnej półki powyżej punktu zrzutu sypie się wyraźna struga jasnego piasku i bąbelków, a na górze toru pojawia się subtelna migająca ikona zagrożenia z góry (`v`).
2. **Spadanie (`FALLING`, `HAZARD`):** Kraby spadają w grupach po `2–4` osobniki (w odstępach `0.25 s` lub lekkim wachlarzem w poziomie `±25 px`) ze stałą, czytelną prędkością `280–340 px/s` w dół.
   * **Hitbox:** Okrąg `radius = 11 px` (mniejszy od rozłożonych szczypiec).
   * **Kolizja (`HAZARD`):** `-1 HP` i `HURT_KNOCKBACK` w bok od toru kraba (nie zrzuca pionowo w przepaść).
3. **Zniknięcie:** Po przeleceniu `~650 px` w dół lub uderzeniu w dolną krawędź półki kraby rozpraszają się w chmurce bąbelków poza strefą gry.

### 5.2. Kontra Gracza
* Korzystanie z **bezpiecznych wnęk pod półkami skalnymi**, które naturalnie osłaniają przed spadającymi krabami.
* Wskoczenie w łuk **wiru wodnego**, który przenosi Oktusia w bok dokładnie wtedy, gdy kraby mijają środek kanału.

---

## 6. Zjawiska Siłowe jako Przeciwnik Środowiskowy (Prądy i Wiry)

Prądy morskie oraz wiry w Sekcji 5 **nie zadają bezpośrednich obrażeń (`0 HP`)**, ale stanowią aktywną przeszkodę nawigacyjną:
* **Prądy Morskie (`Directional Force Zones`):** Znoszą Oktusia w locie (`SWIMMING`), co w połączeniu z ognistym koralowcem na ścianie docelowej zmusza do korygowania kąta strzału lub szybkiego użycia *Bullet-Time Aim*.
* **Wiry Wodne (`Radial & Vortex Force Zones` — Sekcja 5):** Tworzą wirujące pole sił (`promień 110–135 px`). Wpłynięcie w środek wiru obraca wektor lotu Oktusia po spirali — gracz może wykorzystać siłę odśrodkową wiru jako darmową katapultę w górę albo natychmiast wyskoczyć z niego jednym strzałem z procy. *(Szczegółowe równania sił zawiera [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level3-rafa/opis-eventow-mechanik.md)).*

---

## 7. Podmioty Neutralne i Narracyjne (Bez Walki)

* **Ławice Małych Rybek (Warstwa 1, `parallax 0.40x`):** Czysto wizualne; zero hitboxów. Tworzą żywy puls rafy i reagują rozproszeniem na szybki przelot bohatera.
* **Daleka Manta / Żółw Morski (Warstwa 0, `parallax 0.15x`):** Wolno płynące sylwetki w Sekcjach 3–4, budujące skalę oceanu.
* **Krewetki Rafowe (`Pickup`):** Unoszą się łagodnie w miejscu (`±6 px`); zebranie (`PLAYER_PICKUP_R = 24 px`) przywraca `+45` atramentu i delikatnie wyzerowuje opadanie w locie.
