# Ucieczka z Głębin — Ekran Startowy i Ekran Końcowy

> **Dokument projektowy UI / UX Flow**  
> **Dokumenty powiązane:** [start-idea.md](file:///c:/dev/climbing-game/designs/start-idea.md), [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md), [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md)  
> **Założenie ergonomiczne:** Orientacja pionowa (`9:16` / `9:19.5`), obsługa jedną ręką — kluczowe przyciski akcji w dolnej strefie kciuka.

---

## 1. Ekran Startowy (Title Screen & Płynny Start)

Ekran startowy nie jest oderwanym od gry menu — od pierwszej sekundy wprowadza w klimat **Podwodnego Laboratorium na głębokości `3000 m`**.

### 1.1. Żywa Scena w Tle
* **Centrum kadru:** Szklany zbiornik izolacyjny w laboratorium, w którym unosi się spokojnie mała ośmiornica.
* **Detale otoczenia:** Powolne bąbelki z filtra, chłodne światło neonów, oznaczenie głębokości `3000 m` oraz okazjonalna sylwetka naukowca za szybą w tle.
* **Reakcja na dotyk:** Delikatne poruszenie palcem po ekranie przed startem sprawia, że ośmiornica ciekawie wodzi oczami za punktem dotyku.

### 1.2. Układ Interfejsu (UI)
* **Górna strefa:**
  * Logo i tytuł gry: **„Ucieczka z Głębin”** (czytelna, lekko organiczno-techniczna typografia z subtelnym połyskiem wody).
  * Opcjonalnie mała plakietka z najlepszym wynikiem / najniższą osiągniętą głębokością (np. `Rekord: 420 m` lub `Ukończono`).
* **Dolna strefa (strefa kciuka):**
  * Główny przycisk CTA: **„Uciekaj”** (wyraźny, wysoki kontrast, delikatna animacja pulsowania).
  * Drugorzędne, kompaktowe przyciski pod spodem lub w rogach:
    * **Wybór etapu** (odblokowane etapy `1–4`, aby gracz mógł wrócić do ulubionej strefy),
    * **Ustawienia** (głośność efektów/muzyki, wibracje, kierunek sterowania procą: *Klasyczna proca* / *Bezpośredni*).

### 1.3. Sekwencja Rozpoczęcia Gry (Seamless Transition)
* Po kliknięciu **„Uciekaj”** UI płynnie znika, w laboratorium zapala się czerwone światło alarmowe, pokrywa zbiornika uchyla się z falą bąbelków, a kamera płynnie przejmuje kontrolę i oddaje graczowi pierwszy strzał procy w Etapie 1 — bez czarnego ekranu ładowania.
* Przy pierwszym uruchomieniu pojawia się minimalistyczna, przezroczysta podpowiedź gestu: **„Przeciągnij i puść”**, która znika automatycznie po pierwszym wykonanym skoku.

---

## 2. Ekran Porażki (Game Over / Szybkie Powtórzenie)

Ponieważ gra jest dynamicznym *vertical climberem*, powrót do rozgrywki po porażce (utrata `3 HP` lub dogonienie w pościgu) musi być błyskawiczny.

### 2.1. Układ i Informacje
* **Tło:** Przyciemniona, lekko rozmyta klatka z miejsca zakończenia podejścia.
* **Karta podsumowania (środek ekranu):**
  * Nagłówek zależny od sytuacji (np. *„Złapana!”* / *„Koniec sił”*).
  * **Pionowy pasek trasy (`3000 m → 0 m`)** z wyraźnym znacznikiem miejsca, do którego dotarł gracz (buduje motywację typu *„byłem tak blisko!”*).
  * Osiągnięta głębokość (np. `1 140 m`) oraz nazwa aktualnego etapu.
* **Przyciski (dolna strefa):**
  * Główny przycisk CTA: **„Spróbuj ponownie”** (natychmiastowy restart od początku bieżącego etapu lub ostatniego punktu kontrolnego — bez długiego czekania).
  * Drugorzędny przycisk: **„Menu główne”** (powrót do ekranu startowego / wyboru etapu).

---

## 3. Ekran Końcowy (Zwycięstwo na `0 m` — Wysepka o Zachodzie Słońca)

Ekran końcowy jest nagrodą emocjonalną za całą ucieczkę z głębokości trzech kilometrów.

### 3.1. Przejście z Finału Rozgrywki
* Po przebiciu tafli wody na `0 m` w zwolnionym tempie (*bullet-time*) ośmiornica ląduje na mokrym piasku małej, bezludnej wysepki z samotną palmą.
* Muzyka zmienia się z dynamicznej na ciepłą, spokojną melodię z szumem fal i dalekimi odgłosami mew.
* Dopiero po krótkiej pauzie (`~1.5–2 s`) na podziwianie sceny pojawia się półprzezroczysty panel podsumowania, który **nie zasłania** postaci ani zachodzącego słońca.

### 3.2. Układ Interfejsu i Statystyki
* **Górna / środkowa strefa (nad sceną lub kompaktowy panel):**
  * Nagłówek: **„Wolność! 0 m”** (lub *„Udało się! Powierzchnia osiągnięta”*).
  * Czytelna siatka statystyk z całego podejścia:
    * **Czas ucieczki** (format `MM:SS`),
    * **Wykonane skoki** (liczba strzałów procy),
    * **Zjedzone krewetki**,
    * **Otrzymane obrażenia** (opcjonalnie z odznaką za bezbłędne przejście etapu/gry).
* **Dolna strefa (przyciski akcji):**
  * **„Zagraj ponownie”** — start nowej ucieczki (lub próba pobicia czasu),
  * **„Wybór etapu”** — szybki powrót do dowolnej z 4 stref,
  * **„Ukryj interfejs”** (mała ikona oka w rogu) — pozwala schować panel i spokojnie podziwiać wysepkę oraz animację zachodu słońca.
