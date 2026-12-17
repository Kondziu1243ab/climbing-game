# Ucieczka z Głębin — Główna Fizyka i Rdzeń Mechanik Rozgrywki

> **Dokument projektowy (Core Gameplay & Physics Design)**  
> **Dokumenty powiązane:** [start-idea.md](file:///c:/dev/climbing-game/designs/start-idea.md), [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md)  
> **Platforma docelowa:** Web (mobile-first, orientacja pionowa, dotyk i mysz)  
> **Zakres dokumentu:** Założenia i „odczucie” uniwersalnej fizyki, sterowania i systemów rozgrywki wspólnych dla całej gry. **Konkretne wartości liczbowe (siły, czasy, promienie, progi) nie są częścią designu — ustala się je w implementacji i strojeniu w piaskownicy.** Przeszkody, przeciwnicy i eventy etapów opisują pliki `opis-eventow-mechanik.md` w folderach poziomów.

---

## 1. Filozofia Fizyki i „Game Feel”

Fizyka ma dawać wrażenie **responsywnego, zręcznościowego pływania pod wodą**, a nie ciężkiej symulacji płynów:
* **Czytelność ponad realizm:** Gracz ma intuicyjnie przewidywać tor lotu z pierwszego rzutu oka.
* **Kontrola jednym palcem:** Celowanie działa w dowolnym miejscu ekranu, aby kciuk nie zasłaniał bohatera ani trasy nad nim.
* **Rytm „Przyssanie → Celowanie → Wystrzał → Korekta w locie”:** Prosty do opanowania w pierwszych sekundach, pozwalający na płynne łączenie skoków, zarządzanie atramentem i reagowanie na siły otoczenia.
* **Powtarzalność:** Trajektorie mają być identyczne niezależnie od wydajności urządzenia (symulacja niezależna od częstotliwości odświeżania).

---

## 2. Świat i Głębokość

* Gra to pionowa wspinaczka z dna (`3000 m`) na powierzchnię (`0 m`); wspinaczka w górę to ruch w górę ekranu.
* Kanał rozgrywki jest wąski i wycentrowany; na szerszych ekranach po bokach widać oprawę (ściany szybu), nie dodatkową przestrzeń gry.
* Licznik głębokości jest mapowany na długość i trudność poszczególnych etapów, tak by tempo „zdobywania metrów” było spójne z odczuciem trasy.

---

## 3. Stany Bohatera

1. **`ATTACHED` (przyssana):** Bohater stoi nieruchomo na powierzchni, dopasowany wizualnie do jej normalnej. Atrament odnawia się natychmiast (lub niemal natychmiast). Wystrzał prowadzi do `SWIMMING`.
2. **`SWIMMING` (pływanie):** Działają łagodna grawitacja, opór wody i pola sił otoczenia. Gracz może strzelić ponownie w locie, jeśli ma atrament. Z tego stanu bohater trafia do `ATTACHED` (bezpieczna ściana), `HURT_KNOCKBACK` (zagrożenie) lub stanu nadpisanego przez event etapu.
3. **`HURT_KNOCKBACK` (odrzut po obrażeniu):** Utrata punktu życia, krótka utrata kontroli, odrzut w bezpiecznym kierunku i chwilowa nietykalność, by jedna kolizja nie zabrała kilku punktów życia. Po krótkiej chwili powrót do `SWIMMING`.

---

## 4. Model Ruchu Podwodnego

* Na bohatera działają: **delikatna grawitacja** (opadanie jest wolne, daje czas na ocenę sytuacji), **opór wody** (wygasza impuls startowy, ruch jest płynny, a nie „kamienny”) oraz **zewnętrzne pola sił** aktywowane przez poziom.
* Ruch ma górny limit prędkości, a kolizje muszą być odporne na „tunelowanie” przez cienkie przeszkody (przy dużych prędkościach krok symulacji jest dzielony).
* Mechaniki etapów mogą tymczasowo modyfikować ruch (np. spowolnienie, wzmocnienie impulsu) przez ogólne mnożniki, bez zmian w rdzeniu.

---

## 5. Sterowanie: Proca i Celowanie

* **Dotyk gdziekolwiek:** Gest zaczyna się w dowolnym punkcie ekranu. Kierunek wystrzału jest przeciwny do przeciągnięcia (klasyczna proca).
* **Martwa strefa:** Zbyt krótkie przeciągnięcie anuluje strzał bez kosztu — gracz może bezpiecznie się wycofać.
* **Siła strzału:** Rośnie z długością przeciągnięcia (liczoną względem szerokości ekranu, by sterowanie było takie samo na różnych telefonach) po krzywej, która ułatwia średnie skoki bez naciągania palca do krawędzi.
* **Ze ściany:** Wystrzał krótko blokuje ponowne przyssanie, by bohater nie przykleił się od razu do tej samej ściany.
* **W locie:** Nowy strzał **zastępuje** bieżącą prędkość (nie dodaje się do opadania), co daje pełną kontrolę przy ratowaniu skoku.
* **Celowanie w locie (bullet-time):** Naciąganie procy w locie wyraźnie spowalnia czas na ograniczony okres; na ścianie limitu nie ma. Spowolnienie dotyczy świata gry — **mechaniki pościgowe nie mogą dzięki niemu dawać graczowi darmowej przewagi** (pościg biegnie w czasie, na który spowolnienie nie wpływa, lub spowolnienie jest w nim ograniczone).
* **Podgląd trajektorii:** Łuk kropek liczony tą samą fizyką co ruch. Na ścianie kąt strzału jest ograniczony do kierunków wychodzących ze ściany.

---

## 6. Zasoby: Atrament i Krewetki

* **Atrament** to paliwo ruchu: ogranicza liczbę strzałów wykonanych bez dotknięcia bezpiecznej ściany. Pełny zbiornik ma wystarczać na **kilka strzałów** (mniej przy pełnej sile, więcej przy krótkich korektach).
* Koszt strzału rośnie nieznacznie z jego siłą. Zbiornik i koszty muszą być zestrojone tak, by deklarowana liczba „pełnych strzałów” była prawdziwa (ewentualny słabszy ostatni strzał opisuje reguła przebaczenia poniżej).
* **Reguła przebaczenia:** Jeśli atrament jest niski, ale niezerowy, gracz może wykonać ostatni, proporcjonalnie słabszy strzał za całą resztę. Przy zerze strzał jest zablokowany, z wyraźnym sygnałem wizualnym i dźwiękowym.
* **Rezerwa po utknięciu:** Jeśli bohater stoi w miejscu bez atramentu (np. na szkle), po chwili dostaje rezerwę na jeden strzał, sygnalizowaną pulsowaniem paska atramentu i blaskiem ciała. Gracz nigdy nie utyka bez wyjścia.
* **Odnowienie:** przyssanie do bezpiecznej ściany (pełne), odbicie od membrany (w etapach, które tak ustalają, np. w Etapie 1) oraz **krewetki** — zjedzone w locie przywracają sporą część zapasu i na chwilę podtrzymują lot, nagradzając ryzykowne i precyzyjne trasy.
* Etapy mogą nadać atramentowi dodatkowe role środowiskowe (światło, odstraszanie, ogłuszanie).

---

## 7. Powierzchnie, Hitboxy i Pola Sił

### 7.1. Hitboxy („Fair Arcade”)
Bohater ma trzy współśrodkowe strefy o różnych rozmiarach:
* **Strefa kolizji z otoczeniem** — ściany, platformy, odbicia.
* **Strefa obrażeń** — wyraźnie mniejsza niż wygląd postaci, by otarcia nie bolały (zasada wspólna: strefy zagrożeń też są nieco mniejsze niż ich efekty wizualne).
* **Strefa zbierania** — większa niż postać, dla płynnego zbierania krewetek w locie.

### 7.2. Klasy powierzchni

| Typ | Przyssanie | Atrament | Zachowanie |
| :--- | :---: | :---: | :--- |
| **`SAFE_STICKY`** | Tak | Odnawia w pełni | Bohater przyssany do ściany |
| **`NON_STICKY`** | Nie | Nie | Sprężyste odbicie bez obrażeń |
| **`BOUNCE_PAD`** | Nie | Zależnie od etapu | Aktywne, mocne odbicie wzdłuż normalnej, bez kosztu atramentu |
| **`HAZARD`** | Nie | Nie | Utrata punktu życia i odrzut od przeszkody |

### 7.3. Pola Sił
Poziomy budują własne zjawiska bez zmian w rdzeniu fizyki dzięki ogólnym polom: **kierunkowym** (prądy, strumienie, wyporność), **radialnym i wirowym** (przyciąganie, odpychanie, wiry) oraz jednorazowym impulsom.

### 7.4. Zasada Ostrzegania (Telegraphing)
Każde dynamiczne zagrożenie ma czytelne ostrzeżenie wizualne **i** dźwiękowe przed fazą aktywną, a czas ostrzeżenia jest na tyle długi, by gracz zdążył zareagować. Ostrzeżenie nie może polegać wyłącznie na kolorze (kształt, ruch, ikona, dźwięk).

---

## 8. Zdrowie, Obrażenia i Kamera

* **Zdrowie:** Mała liczba punktów życia na podejście. Trafienie daje krótkie zatrzymanie symulacji, wstrząs kamery, odrzut i okres nietykalności z migotaniem postaci.
* **Porażka:** Utrata całego zdrowia albo dogonienie przez zagrożenie pościgowe etapu.
* **Kamera:** Bohater trzymany w dolnej części ekranu, by widać było przeszkody powyżej. Kamera podąża sprężyście (bez szarpnięć przy impulsach), przy celowaniu lekko wysuwa się do przodu, a w sekcjach pościgowych jej dolna krawędź jest blokowana względem zagrożenia.

---

## 9. Dostępność i Komfort

* **Ograniczenie błysków:** Bez osobnej opcji w grze: gra respektuje systemowe ustawienie ograniczenia ruchu (`prefers-reduced-motion`) i wtedy łagodzi stroboskopowe alarmy, błyski łuków i wstrząsy kamery (ruch ekranu, migotanie czerwieni).
* **Nie tylko kolor:** Typy powierzchni i ostrzeżenia odróżniają się także kształtem, fakturą, ikoną lub dźwiękiem (wsparcie dla osób z zaburzeniami widzenia barw).
* **Audio:** Niezależna głośność muzyki i efektów; każde ostrzeżenie dźwiękowe ma odpowiednik wizualny i odwrotnie.

---

## 10. Strojenie

Wszystkie parametry (grawitacja, opór, siły strzału, koszty atramentu, promienie, czasy nietykalności, skala spowolnienia, limity) ustala się w implementacji, w piaskownicy fizyki, według zasad powyżej. Dokument nie narzuca wartości — narzuca **odczucie** opisane w sekcji 1.

---

## 11. Powiązania z Mechanikami Etapów

* Etap 1 — [level1-laboratorium/opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-eventow-mechanik.md)
* Etap 2 — [level2-row-oceaniczny/opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-eventow-mechanik.md)
* Etap 3 — [level3-rafa/opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level3-rafa/opis-eventow-mechanik.md)
* Etap 4 — [level4-statki/opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level4-statki/opis-eventow-mechanik.md)
