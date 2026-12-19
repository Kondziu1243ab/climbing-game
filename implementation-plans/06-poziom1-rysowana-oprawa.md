# Plan implementacji 06 — Etap 1: rysowana oprawa (SVG + światło, warstwy, animacje)

> **Poprzednie plany:** [`03`](03-poziom1-oprawa-graficzna-animacje-audio.md) (oprawa proceduralna, szkic Etapu Q), [`04`](04-refaktor-struktura-studio-narzedzia.md) (Studio), [`05`](05-poziom1-dluzsze-sekcje-przejscia-platformy.md) (dłuższe sekcje).
> **Decyzja użytkownika (2026-12-19):** rysowane assety wchodzą już teraz (wcześniej odłożone do następnej dużej wersji). Ten plan zastępuje Etap Q z planu 03.
> **Cel:** Poziom 1 ma wyglądać „jak od grafika”. Same pliki SVG nie wystarczą: kształty dają SVG, a nastrój, czytelność i głębię dają też światło, warstwy tła, rozbicie powtarzalnych ścian i animacje, które są w kodzie.
> **Zasady bez zmian:** grafika z kodu zostaje zapasową wersją każdego klucza (brak lub błąd rysunku nigdy nie psuje gry), tryb Basic (greybox) się nie zmienia i zawsze jest grywalny, kolory rysunków z palet (`art/palette.ts`, `labPalette.ts`), kotwica = punkt (0, 0) rysunku.

---

## 0. Stan wyjściowy

- Ścieżka podmiany działa: plik `assets/drawn/<klucz>.svg` zastępuje teksturę `TextureFactory` o tym kluczu (`art/drawnAssets.ts`). Pierwszy rysunek: `fauna/shrimp`.
- Diagnoza na zrzutach (2026-12-19): krewetka z cieniowaniem i odblaskiem odstaje od reszty, która jest płaska; ściany i półki (największa część ekranu) to jednolite turkusowe płyty z tymi samymi detalami; tło jest ciemne i puste, sekcje różnią się głównie kolorem.
- **Skala:** świat ma 450 px szerokości, na telefonie ~0,92 px ekranu na px świata. Krewetka ma ok. 46×18 px. Zasada stylu: czytelna sylwetka i 2–3 tony, mocny jasny rant od strony światła; drobny detal (cieńszy niż ~1 px świata) znika.

## 1. SVG czy kod — podział pracy

| Tylko rysunek SVG pod kluczem | Kod |
| :-- | :-- |
| Półki, szkło, membrany, dysze, zaciski, drzwi, rekwizyty, okna, ekrany | Ściany z modułów i wariantów (szwy, panele), żeby nie było jednej płyty |
| Części bohatera i naukowców (kształty) | Światło: poświaty, smugi lamp, cienie pod półkami, mgła głębi, kolory sekcji |
| Elementy tła (sprzęt, kratownice, rury) | Warstwy tła i paralaksy per sekcja |
| | Animacje klatkowe (`klucz@1..n` → `AnimatedSprite`) |
| | Ładowanie: rozdzielczość rysunku z limitem GPU, później rasteryzacja przy buildzie |

## 2. Etapy

### Etap 0 — Fundament
- [x] **F1** Rozdzielczość rysunku z limitem GPU: `drawnOversample(frame, resolution)` (do ×4, ale nie więcej niż 4096 px urządzenia w dłuższym boku), żeby duże rysunki (kratownice, ściany) nie przekraczały limitu tekstury telefonu.
- [x] **F2** Przełącznik „Rysunki: włączone / wyłączone” (Playground → Ustawienia → Grafika), zapis na urządzeniu, przeładowanie strony. Do porównania pilota na telefonie.
- [ ] **F3** Lista assetów generowana z kodu (`npm run art:spec`): klucze, wymiary, kotwica, atlas, obecny wygląd jako PNG-szablon. Dokument `designs/level1-laboratorium/specyfikacja-assetow.md`.
- [ ] **F4** Rasteryzacja SVG → WebP przy buildzie (szybszy preloader, mniej pracy na telefonie), rysunki ładowane per poziom.
- [ ] **F5** Studio: podgląd kod / rysunek obok siebie na tle prawdziwego kadru sekcji.

### Etap 1 — Pilot stylu w Kwarantannie (w toku)
Jeden kadr Kwarantanny w pełnej oprawie, do zatwierdzenia stylu na telefonie, zanim narysujemy resztę.
- [x] **P1** Bohater: płaszcz pod kluczem `hero/mantle/<skórka>` (refaktor `HeroRig`, oczy i powieki zostają w kodzie, bo są animowane), rysunek płaszcza i macek domyślnej skórki.
- [x] **P2** Powierzchnie: stal (`surface/SAFE_STICKY`, 9-slice), nit, płyta z kratką; nowe moduły ścian (`surface/seam`, `surface/panel`) rozbijające długie ściany; cień kontaktowy pod półkami (`surface/shadow`).
- [x] **P3** Okno obserwacyjne: rama, konsola, monitor, szafka.
- [x] **P4** Naukowiec nocnej warty: części rigu (nogi, tułów, głowa, ramię, przedramię).
- [x] **P5** Tło: kratownica, rura, duże okno, kładka.
- [ ] **P6** Ocena na telefonie przez gracza (wpis `stage` na Liście testów), poprawki stylu, decyzja: styl zatwierdzony / zmiany.

### Etap 2 — Powierzchnie i konstrukcje całego poziomu
Szkło (`NON_STICKY`), membrany, `HAZARD`, paski BHP, warianty modułów ścian per sekcja, wykończenia krawędzi, cienie.

### Etap 3 — Tło i paralaksa per sekcja
Akwaria, wieża filtracji z rurami i manometrami, hala maszyn (suwnica, ramiona, taśmociąg), węzeł z alarmem, szyb z żebrami. Każda sekcja rozpoznawalna po samym tle.

### Etap 4 — Światło i atmosfera (kod)
Poświaty lamp i smugi, mgła głębi między warstwami, unoszące się drobiny, ewolucja kolorów sekcji (`labPalette`), winieta alarmu; wszystko w budżecie wydajności S20 FE.

### Etap 5 — Postacie
Pozostałe skórki bohatera, wszyscy naukowcy (technik, operator, szef, młody badacz), mimika.

### Etap 6 — Przeszkody i rekwizyty
Dysze, kable, siatki i ramiona, zaciski, czujniki, drzwi, grodzie, platformy ruchome, zbiornik startowy, zawór finału.

### Etap 7 — Animacje klatkowe i dopieszczenie animacji
Ścieżka `klucz@1..n` → `AnimatedSprite`; krewetki (odnóża), iskry, wybuch atramentu, mrugnięcia.

### Etap 8 — Na koniec
Wydajność na S20 FE (pamięć tekstur, czas wczytywania), testy `stage` w obu trybach grafiki, `npm run smoke`.

## 3. Ryzyka
- **Niespójny styl** (jeden bogaty rysunek wśród płaskich) — dlatego najpierw pilot całego kadru.
- **Pamięć GPU** — rysunki pieczone w wyższej rozdzielczości; limit F1, a przy wielu rysunkach F4 i budżet w Etapie 8.
- **Tinty** — część elementów jest rysowana na biało i barwiona w widoku (ekrany, lampki, refleksy); ich rysunki też muszą być białe.
- **9-slice** — środek tekstury powierzchni jest rozciągany, więc wzór w środku musi być jednolity; wzór dają osobne detale (moduły ścian).

## 4. Uwagi z implementacji
- 2026-12-19: pilot (P1–P5) w kodzie; czeka na ocenę gracza (P6, wpis `drawn-pilot-quarantine` na Liście testów).
  - Rysunki pilota (21 plików w `assets/drawn/`): `hero/mantle/oktus`, `hero/tentacle/oktus/a|b`, `surface/SAFE_STICKY|rivet|plate|seam|hatch|shadow`, `window/frame|console|monitor|cabinet`, `scientist/scientist/*` (5 części), `backdrop/truss|big-window|catwalk|pipe`.
  - Zasady stylu z pilota: światło z lewej góry, 3 tony + jasny rant, ciemna dolna/prawa krawędź; elementy tła w bieli i szarościach (barwi je widok); w 9-slice wzór tylko w narożnikach, środek i krawędzie jednolite.
  - Szwy ścian leżą w połowie między sąsiednimi kratkami (jeden moduł = jeden panel), co trzecia kratka (od drugiej) to właz.
