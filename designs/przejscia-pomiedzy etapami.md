# Ucieczka z Głębin — Przejścia Pomiędzy Etapami

> **Dokument systemowo-narracyjny (Inter-Level Transitions Spec)**  
> **Dokumenty powiązane:** [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md), [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md), [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md)

---

## 1. Zasady Ogólne Przejść (Wspólne dla Wszystkich Aktów)

Aby zachować płynne doświadczenie ciągłej wspinaczki (`3000 m → 0 m`) bez ekranów ładowania, wszystkie przejścia między etapami działają według jednego kontraktu systemowego:

1. **Stan `EXIT_TRANSITION`:** Po przekroczeniu `LEVEL_HEIGHT_PX` danego etapu silnik tymczasowo przejmuje kontrolę na `1.8 – 3.0 s`, wyłącza aktywne pościgi i zagrożenia, płynnie przestraja paletę oraz warstwę światła, a następnie oddaje sterowanie w nowym etapie.
2. **Reset zasobów na starcie etapu (Kampania ciągła i Wybór etapu):**
   * **Atrament:** Zawsze odnawiany do **`100%` (`100 pkt`)** na starcie nowego etapu.
   * **Zdrowie (HP):** Odnowienie do pełnych **`3 HP`** na progu każdego nowego aktu, dzięki czemu gracz nigdy nie wchodzi w trudniejszy biom na skraju porażki *(opcjonalny tryb wyzwań / Hardcore może zachowywać HP między aktami)*.
   * **Licznik głębokości (`depthMeters`):** Przekazywany płynnie w dół bez przeskoku (`2000 m → 1350 m → 200 m → 0 m`), zmienia się wyłącznie przelicznik `DEPTH_SCALE` kolejnego etapu.
3. **Odblokowanie i Zapis Postępu:** Ukończenie etapu natychmiast zapisuje odblokowanie kolejnego biomu w menu **Wybór etapu** (z zachowaniem dotychczasowego rekordu głębokości/czasu).

---

## 2. Zestawienie Przejść Między Etapami

### 2.1. Etap 1 → Etap 2 (`2000 m`: Zawór Odpływowy „ABYSS” → Próg Otchłani)
* **Wyzwalacz:** przyssanie do Awaryjnego Zaworu Odpływowego na szczycie szybu w [Etapie 1](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-eventow-mechanik.md) (w obecnej mapie ok. `16 400 px`; pierwotny cel długości to `15 000 px`).
* **Czas trwania:** `~1.8 s` (+ `0.4 s` adaptacji wzroku na starcie Etapu 2).
* **Przebieg fizyczny i kamerowy:**
  * Zatrzymanie pościgu grodzi (`bulkheadActive = false`) i wyciszenie alarmów.
  * Wyrzut Oktusia na `~280 px` ponad zawór, lekkie oddalenie kamery (`zoom: 1.0 → 0.90`), zatrzaśnięcie zaworu za plecami i osadzenie na pierwszej bazaltowej półce `SAFE_STICKY` (`altitudePx = 40 px` w Etapie 2).
* **Zmiana wizualna:** Przejście palety z chłodnego cyjanu i czerwieni alarmu w głęboką czerń Rowu Oceanicznego; aktywacja Lightmapy oraz bioluminescencji Oktusia (`~170 px`).
* **Dopóki Etapu 2 nie ma:** po wyrzucie i wygaszeniu do czerni pokazuje się ekran ukończenia etapu, a „Dalej” prowadzi do zaślepki Etapu 2.

### 2.2. Etap 2 → Etap 3 (`1350 m`: Lot na Sondzie → Legowisko Mureny)
* **Wyzwalacz:** Lądowanie na grzbiecie sondy w finale Etapu 2.
* **Koniec Etapu 2 (gotowe w grze):** Sonda odrywa się od walącego się wraku, kamera pokazuje daleką, świecącą rafę, ekran gaśnie i pojawia się podsumowanie etapu.
* **Początek Etapu 3 („Zgaszona latarnia”, kilka sekund):** Sonda z zapalonym reflektorem mija krawędź kanionu. Z ciemności uderza murena i miażdży reflektor. Sonda klinuje się w skałach, a Oktuś ląduje na półce w Legowisku.
* **Zmiana wizualna:** Ciemność zostaje aż do końca Legowiska. Pierwsze światło dnia pojawia się dopiero na `1000 m`, wewnątrz Etapu 3: murena zatrzymuje się na jego granicy, a własny blask Oktusia słabnie.

### 2.3. Etap 3 → Etap 4 (`200 m`: Brama Korony Rafy → Wody Przypowierzchniowe)
* **Wyzwalacz:** Wejście w wielki prąd wznoszący na szczycie rafy ([Etap 3](level3-rafa/opis-eventow-mechanik.md)).
* **Czas trwania:** ok. 3 s.
* **Przebieg fizyczny i kamerowy:** Prąd wynosi Oktusia nad koronę rafy w chmurze białej piany, kamera się oddala. Etap 4 zaczyna się lotem w górę, który szybko wygasa i oddaje sterowanie.
* **Zmiana wizualna:** Woda jaśnieje, rafa zostaje w dole, a na kadr nasuwa się cień jednego ogromnego kadłuba ze snopem białego światła.

### 2.4. Etap 4 → Epilog (`0 m`: Przebicie Tafli → Bezludna Wysepka)
* **Wyzwalacz:** Przebicie tafli (`0 m`) w [Etapie 4](file:///c:/dev/climbing-game/designs/level4-statki/opis-eventow-mechanik.md).
* **Czas trwania:** `~3.5 s` (sekwencja `SURFACE_FINALE`).
* **Przebieg fizyczny i kamerowy:**
  * Natychmiastowe wyłączenie zagrożeń (mewy, sieci, kotwice) i wygaszenie HUD (`0.4 s`).
  * `0.00 – 1.20 s`: **Bullet-Time** (`worldTimeScale = 0.20`), paraboliczny wyskok `~180 px` ponad falującą taflę.
  * `1.20 – 3.50 s`: Powrót `worldTimeScale = 1.0`, oddalenie kamery (`zoom: 1.0 → 0.85`), lądowanie na mokrym piasku wysepki (`FINALE`), daleki statek ABYSS odpływający w złą stronę i wyświetlenie ekranu końcowego z [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md).
