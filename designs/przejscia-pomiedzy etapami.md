# Ucieczka z Głębin — Przejścia Pomiędzy Etapami

> **Dokument systemowo-narracyjny (Inter-Level Transitions Spec)**  
> **Dokumenty powiązane:** [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md), [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md), [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md)

---

## 1. Zasady Ogólne Przejść (Wspólne dla Wszystkich Aktów)

Aby zachować płynne doświadczenie ciągłej wspinaczki (`3000 m → 20 m`) bez ekranów ładowania, wszystkie przejścia między etapami działają według jednego kontraktu systemowego:

1. **Stan `EXIT_TRANSITION`:** Po przekroczeniu `LEVEL_HEIGHT_PX` danego etapu silnik tymczasowo przejmuje kontrolę na `1.8 – 3.0 s`, wyłącza aktywne pościgi i zagrożenia, płynnie przestraja paletę oraz warstwę światła, a następnie oddaje sterowanie w nowym etapie.
2. **Reset zasobów na starcie etapu (Kampania ciągła i Wybór etapu):**
   * **Atrament:** Zawsze odnawiany do **`100%` (`100 pkt`)** na starcie nowego etapu.
   * **Zdrowie (HP):** Odnowienie do pełnych **`3 HP`** na progu każdego nowego aktu, dzięki czemu gracz nigdy nie wchodzi w trudniejszy biom na skraju porażki *(opcjonalny tryb wyzwań / Hardcore może zachowywać HP między aktami)*.
   * **Licznik głębokości (`depthMeters`):** Każdy etap zaczyna się tam, gdzie skończył się poprzedni (`3000 → 2000 → 150 → 20 m`). Duży skok jest dozwolony, gdy tłumaczy go fabuła: podczas lotu na sondzie licznik pędzi z `1350 m` na `150 m`.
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

### 2.2. Etap 2 → Etap 3 (`1350 m → 150 m`: Lot na Sondzie → Legowisko Mureny)
* **Wyzwalacz:** Lądowanie na grzbiecie sondy w finale Etapu 2.
* **Koniec Etapu 2 (gotowe w grze):** Sonda odrywa się od walącego się wraku, licznik głębokości pędzi z `1350 m` na `150 m`, kamera pokazuje daleką, świecącą rafę, ekran gaśnie i pojawia się podsumowanie etapu.
* **Początek Etapu 3 („Zgaszona latarnia”, kilka sekund):** Sonda z zapalonym reflektorem mija krawędź kanionu. Z ciemności uderza murena i miażdży reflektor razem z nadajnikiem, więc ABYSS traci ślad. Sonda klinuje się w skałach, a Oktuś ląduje na półce w Legowisku.
* **Zmiana wizualna:** Ciemność zostaje w Legowisku i słabnie w Skałkach. Pełne światło dnia pojawia się na `100 m`, wewnątrz Etapu 3.

### 2.3. Etap 3 → Koniec gry (`20 m`: Brama Rafy → Dom)
* **Wyzwalacz:** Wejście w wielki prąd wznoszący po zawaleniu sklepienia Bramy Rafy ([Etap 3](level3-rafa/opis-eventow-mechanik.md)).
* **Czas trwania:** ok. 6 s, poza czasem przejścia.
* **Przebieg fizyczny i kamerowy:** Prąd wynosi Oktusia nad koronę rafy, świat zwalnia, a on łagodnie osiada w wolnym miejscu między koralami, obok innych ośmiornic.
* **Zmiana wizualna:** Woda jaśnieje do pełnego słońca, promienie, ławica rybek. Potem podsumowanie z [ekranu końcowego](ekran-startowy-i-koncowy.md) i powrót do menu.
