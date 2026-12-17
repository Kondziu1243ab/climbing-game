# Etap 1: Podwodne Laboratorium — Opis Eventów i Mechanik

> **Dokument mechanik i zdarzeń poziomu (Level Mechanics & Scripted Events)**  
> **Dokument nadrzędny:** [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [struktura-trasy-pacing-ekonomia.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/struktura-trasy-pacing-ekonomia.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-przeciwnikow.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-animacji.md)  
> **Uwaga:** Dokument opisuje zasady i odczucie. Konkretne liczby (czasy, siły, odległości) ustala się w implementacji.

---

## 1. Zakres Mechaniczny Etapu 1

Rdzeń fizyki pozostaje bez zmian. Etap 1 wprowadza:
1. Wszystkie cztery klasy powierzchni (`SAFE_STICKY`, `NON_STICKY`, `BOUNCE_PAD`, `HAZARD`).
2. Kierunkowe strefy sił — **dysze z bąbelkami**.
3. Zagrożenia o rytmie czasowym — **siatki na wysięgnikach** i **przewody pod napięciem**.
4. Skryptowane zdarzenia: **prolog w zbiorniku**, **pościg grodzi**, **wyrzut przez zawór odpływowy**.

---

## 2. Obiekty Interaktywne

### 2.1. Dysze z Bąbelkami (strefa sił kierunkowych)
* Prostokątna strefa wzdłuż osi dyszy (pionowej lub skośnej), przyspieszająca bohatera w locie ku górze.
* Siła ma być wyraźnie większa od grawitacji, tak by dysza realnie oszczędzała atrament.
* Strumień delikatnie centruje bohatera na swojej osi, ale **strzał z procy zawsze ma priorytet** — gracz może w każdej chwili opuścić strumień.
* Bohater wylatuje ze strumienia z pędem, więc zasięg dyszy jest większy niż sama strefa. **Zagrożenia nad dyszami trzeba ustawiać z uwzględnieniem tego pędu** i sprawdzać w piaskownicy.

### 2.2. Elastyczne Membrany (`BOUNCE_PAD`)
* Odbijają bohatera mocno wzdłuż swojej normalnej, bez zużycia atramentu i bez przyssania.
* W Etapie 1 **każde odbicie odnawia atrament w pełni** (zmiana po pierwszym playteście: bez tego gracz potrafił utknąć bez atramentu między membranami a szkłem). Membrana jest więc wyrzutnią i „stacją tankowania” w locie, a planowanie lądowań dotyczy szkła i zagrożeń.
* Krótka blokada ponownego odbicia zapobiega podwójnemu odbiciu w jednej kolizji.

### 2.3. Pancerne Szkło (`NON_STICKY`)
Sprężyste odbicie bez obrażeń i bez odnowienia atramentu. Jeśli bohater utknie na szkle bez atramentu, po chwili dostaje rezerwę na jeden strzał (zob. [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md) §6).

### 2.4. Oślepianie Czujników Atramentem (czujnik grupowy)
* Czujnik **nie siedzi pod łapą siatki** (nikt celowo nie wskakuje pod ramię). Stoi w **strategicznym miejscu sceny** — przy półce, na której gracz może się przyssać — i jest połączony kablami ze **wszystkimi ramionami swojej grupy** (np. całej części laboratorium albo całej hali).
* Każdy strzał zostawia w punkcie startu chmurę atramentu; chmura dotykająca czujnika **zwiera go**: wszystkie ramiona grupy chowają się i gasną, a prądy napędzane przez te maszyny (hala) zamierają. Efekt trwa **do restartu** od punktu kontrolnego.
* Efekt jest czytelny: soczewka zalana tuszem, kable i diody gasną, komunikat „CZUJNIK OŚLEPIONY — MASZYNY WYŁĄCZONE”, dźwięk wyłączania zasilania. Zawsze opcjonalny — grupę da się też ominąć rytmem.
* Pierwszy czujnik (Sekcja 2) ma podpowiedź: gra się zatrzymuje, ekran przyciemnia, pierścień pulsuje na czujniku, a dymek z animacją opisuje zasadę (raz na sesję, dalej dotknięciem).
* Mechanika jest wprowadzona w Sekcji 2 w bezpiecznym układzie, a później pojawia się jako skrót lub oszczędność w trudniejszych miejscach.

---

## 3. Skryptowane Eventy Poziomu

### Event 1: Prolog — Wyjście ze Zbiornika
* **Start:** Kliknięcie **„Uciekaj”**.
* **Przebieg:** mikro-wstrząs i zmiana oświetlenia awaryjnego → uchylenie pokrywy zbiornika i chmura bąbelków → odblokowanie sterowania. Przy pierwszym podejściu w sesji pojawia się podpowiedź **„Przeciągnij i puść”**, znikająca po pierwszym strzale.

### Event 2: Reakcje Naukowców i Stan Stacji (tło narracyjne)
Reakcje wyzwalane są **kamieniami milowymi trasy** (a nie osobnymi liczbami w kodzie):
* Początek Sekcji 1: naukowiec przy konsoli zauważa Oktusia.
* Sekcja 2: młody badacz cofa się od panelu, zamiast uruchamiać pułapki (zob. [opis-fabuly-poziomu.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-fabuly-poziomu.md)).
* Wejście do Sekcji 2: stan ostrzegawczy (bursztynowe pulsowanie), budzą się pierwsze siatki.
* Sekcja 4: stan alarmowy (czerwone koguty).
* Bezpieczna kieszeń na końcu Sekcji 4: główny badacz wciska przycisk blokady — krótka chwila napięcia (syrena, ciągły szkarłat), po czym otwiera się wejście do szybu.

### Event 2 — Prezentacja scenek z naukowcami
* Przy każdej scence z naukowcami czas na chwilę zwalnia (*beat*), a kadr lekko przesuwa się w stronę okna, żeby gracz zdążył ją zauważyć. Sterowanie nie jest blokowane.
* Dwie kluczowe decyzje ludzi — **odcięcie zasilania (blackout)** i **uderzenie w przycisk blokady (lockdown)** — dostają krótkie pełne zatrzymanie kadru z najazdem kamery na okno. Świat wtedy stoi, więc nic nie zagraża graczowi.
* Scenka nigdy nie zasłania trasy i nie zatrzymuje gry oknem dialogowym (zasada „zero tekstu blokującego”).

### Event 2a: Śluza do Hali Maszyn (przejście Sekcja 3 → 3b)
* Oktuś wpływa do wąskiej śluzy; **dolne drzwi zatrzaskują się za nim**, sterowanie jest na krótko zablokowane, pompy wyrównują ciśnienie (bąbelki), stacja pokazuje „AIRLOCK CYCLE”.
* Po chwili **górne drzwi się odsuwają** i kamera płynnie **oddala się** (duży zoom out) — hala jest widoczna w szerokim planie. Na szczycie hali kamera wraca do normalnego przybliżenia.
* Restart z punktu kontrolnego w śluzie zastaje ją już przepompowaną (dolne drzwi zamknięte, górne otwarte, kamera oddalona).

### Event 2a': Operator hali (zwarcie czujnika hali)
* **Wyzwalacz:** chmura atramentu zwiera czujnik grupowy hali (ramiona chowają się, prąd zasysający zamiera).
* **Przebieg:** krótkie zwolnienie czasu (beat), operator za szybą sterowni uderza w konsolę, ekran konsoli zapala się na czerwono, światła hali krótko przygasają; operator cofa się i bezradnie rozkłada ręce.
* **Restart:** czujnik i maszyny wracają do pracy, więc operator wraca na stanowisko; scenka zagra ponownie po kolejnym zwarciu czujnika.
* **Zasady:** scenka nie blokuje sterowania i nie zasłania trasy (okno sterowni jest w tle, poza półkami).

### Event 2b: Blackout (Sekcja 4)
* **Przebieg:** Naukowcy odcinają część zasilania, by spowolnić uciekiniera: światła migoczą i na krótką chwilę gasną. W ciemności widać głównie **bioluminescencję Oktusia** oraz własne światła ostrzegawcze zagrożeń.
* **Zasady uczciwości:** W czasie blackoutu nie pojawiają się nowe rodzaje zagrożeń, wszystkie aktywne przeszkody pozostają czytelne (ich diody i iskry świecą same), a trasa jest wcześniej zaplanowana tak, by dało się ją przejść w półmroku. Zasilanie wraca w czerwonym świetle alarmu.
* **Funkcja:** Zapowiedź ciemności Etapu 2 i pierwsze doświadczenie „własnego światła” jako przewodnika.

### Event 3: Pościg Grodzi (Sekcja 5)
* **Aktywacja:** Po wyjściu z bezpiecznej kieszeni, gdy gracz wchodzi w głąb szybu. Linia grodzi startuje poza dolną krawędzią ekranu, z bezpiecznym zapasem.
* **Zasady:**
  1. **Dolna krawędź kamery** jest blokowana względem grodzi, a gdy grodzie zbliżają się do gracza, na dole ekranu pojawia się wskaźnik bliskości.
  2. **Tempo pościgu** jest niższe od tempa sprawnego gracza, ale na tyle bliskie, by błędy (zatrzymanie, upadek, trafienie) były realnie karane. Pościg nie może być „trywialny” — gracz biegnący płynnie ma czuć oddech grodzi na plecach, a nie ucieczkę z dużą przewagą.
  3. **Rubber-banding w obie strony:** Gdy gracz ucieknie zbyt daleko, pościg lekko przyspiesza; po obrażeniu na krótko zwalnia, dając szansę na uratowanie się.
  4. **Pościg biegnie w czasie niezależnym od spowolnienia celowania** (lub spowolnienie jest w tej sekcji ograniczone), żeby bullet-time nie dawał darmowej przewagi.
  5. **Kontakt z linią grodzi** = porażka etapu (*„Złapana w śluzie!”*) z szybkim restartem od punktu kontrolnego.
* **Zasada projektowa:** Odrzut po obrażeniu w tej sekcji **nigdy nie wypycha gracza w dół, w stronę pościgu**.

### Event 4: Finał — Awaryjny Zawór Odpływowy
* Po dotarciu do zaworu pościg zatrzymuje się, alarmy cichną.
* Krótka sekwencja skryptowana (utrata kontroli): zawór otwiera się, bohater zostaje wyrzucony w górę, kamera lekko się oddala, zawór zatrzaskuje się za jego plecami, a paleta płynnie przechodzi w ciemność Etapu 2.
* Zapisanie ukończenia Etapu 1, odblokowanie Etapu 2 i oddanie kontroli na starcie kolejnej strefy.

---

## 4. Punkty Kontrolne

* **Checkpoint 1:** na początku Sekcji 3 (po lekcjach o szkle i siatkach).
* **Checkpoint 1a:** w śluzie przed Halą Maszyn (Sekcja 3b).
* **Checkpoint 1b:** na początku Sekcji 4, zaraz po Hali Maszyn.
* **Checkpoint 2:** w bezpiecznej kieszeni na końcu Sekcji 4, tuż przed pościgiem.
* W trybie pełnego biegu / rekordu czasowego (zob. [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md)) checkpointów nie ma — restart wraca na początek etapu.

---

## 5. Parametry do Ustalenia w Implementacji

Siła dysz, siła odbicia membran, rytmy siatek i przewodów (zawsze z czytelnym ostrzeżeniem), tempo pościgu i jego rubber-banding, promienie zagrożeń. Wszystkie stroimy w piaskownicy, trzymając się zasad z tego dokumentu i z [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-przeciwnikow.md).
