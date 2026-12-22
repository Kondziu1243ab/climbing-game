# Ucieczka z Głębin — Główny Opis Fabuły i Narracji

> **Dokument nadrzędny (Narrative Design Document)**  
> **Stanowisko bazowe:** [start-idea.md](file:///c:/dev/climbing-game/designs/start-idea.md)  
> **Gatunek:** Zręcznościowy Vertical Climber (Web / Mobile-first, orientacja pionowa)  
> **Zakres wertykalny:** `3000 m` (laboratorium na dnie rowu) → `20 m` (słoneczna korona rafy, dom Oktusia). Trzy etapy

---

## 1. Logline i Premisa

Mała, bioluminescencyjna ośmiornica budzi się ze stanu uśpienia w tajnym laboratorium na dnie rowu oceanicznego (`3000 m` pod powierzchnią). Zamiast spędzić życie jako obiekt badań nad przetrwaniem w ekstremalnym ciśnieniu, wykorzystuje usterkę zabezpieczeń i rozpoczyna szaleńczą wspinaczkę ku światłu, którego nigdy nie widziała. Nie wie, że to światło prowadzi do domu: na rafę, na której żyją inne ośmiornice.

---

## 2. Filozofia Narracji i Ton Gry

Gra jest dynamiczną produkcją zręcznościową na urządzenia mobilne, dlatego fabuła **nie może zatrzymywać rozgrywki długimi ścianami tekstu**. Opowieść realizowana jest przez:

1. **Narrację środowiskową (Environmental Storytelling):** Tło zmienia się z każdym metrem — od sterylnych laboratoriów i obserwujących naukowców, przez wraki dawnych ekspedycji, aż po tętniącą życiem rafę.
2. **Grę światła i kolorów:** Podróż jest jednocześnie przejściem emocjonalnym — od zimnego neonu i mroku otchłani, przez ciepłe promienie przebijające wodę, aż po słoneczną koronę rafy na mecie.
3. **Mikro-reakcje i język ciała:** Ośmiornica nie mówi, ale wyraża strach, determinację, zmęczenie i ulgę poprzez ekspresję oczu, ruchy macek oraz drobną bioluminescencję.
4. **Licznik głębokości jako niemy narrator:** Odliczanie (`3000 m → 20 m`) w górnej części ekranu buduje poczucie skali podróży. Nie musi iść równo: gdy sonda wiezie Oktusia ku rafie, licznik w kilka sekund przeskakuje z `1350 m` na `150 m`.

**Ton:** Lekko baśniowy, emocjonalny, momentami pełen napięcia (pościgi i ciemność), ale przystępny, ciepły i pełen uroku. Inspiracje klimatyczne: *Podróż bohatera w pionie* — połączenie surowego napięcia samotnej ucieczki z magią podwodnego świata.

---

## 3. Główny Bohater i Świat Przedstawiony

### 3.1. Bohater: Mała Ośmiornica (*Obiekt #08* / roboczo *Oktuś*)
*(Szczegóły wizualne i animacyjne rozwija dokument [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md))*

* **Pochodzenie:** Młody osobnik niezwykłego gatunku głębinowego, schwytany i umieszczony w kompleksie badawczym na głębokości trzech kilometrów.
* **Cechy szczególne:**
  * Niewielki rozmiar, duża zwinność i plastyczność ciała.
  * **Naturalna bioluminescencja:** Delikatny, błękitno-turkusowy blask, który w głębinach działa jak mała latarnia — cecha, która zafascynowała badaczy, ale też stała się narzędziem jej przetrwania.
  * **Instynkt wolności:** Nigdy nie widziała słońca ani rafy, ale czuje nieodparte wezwanie, by płynąć w górę. Dopiero na końcu okazuje się, że ciągnęło ją do domu.

### 3.2. Świat: Projekt „ABYSS” i Piętra Oceanu
* **Kompleks Badawczy (3000 m):** Głębinowa stacja ukryta w uskoku tektonicznym, badająca organizmy odporne na miażdżące ciśnienie oraz właściwości ich atramentu i świecenia. W kompleksie naukowcy zachowują dystans — są sylwetkami za grubym szkłem, symbolami bezdusznej kontroli.
* **Dzika Otchłań i Ocean (2000 m – 20 m):** Świat poza ścianami stacji nie jest przyjazną pocztówką — jest dziki, nieprzewidywalny i obojętny. Ośmiornica musi nauczyć się nie tylko uciekać przed technologią ludzi, ale także przetrwać w naturalnym łańcuchu pokarmowym oceanu.

---

## 4. Struktura Fabularna (3 Akty Wspinaczki)

Każdy z trzech etapów gry reprezentuje odrębny **rozdział emocjonalny** oraz zmianę relacji między bohaterem a otoczeniem.

### Prolog: Przebudzenie w Zbiorniku (`3000 m`)
* **Wydarzenie inicjujące:** W laboratorium dochodzi do nocnej awarii zasilania / mikro-wstrząsu sejsmicznego (lub rutynowego testu ciśnieniowego, który wymyka się spod kontroli). Pokrywa zbiornika izolacyjnego uchyla się z sykiem bąbelków.
* **Pierwszy wybór gracza:** Bohater wykonuje pierwszy instynktowny strzał procy z pękniętego akwarium prosto w szyb techniczny. Alarm zaczyna pulsować czerwonym światłem — ucieczka się rozpoczęła.

---

### Akt I — Etap 1: Podwodne Laboratorium (`3000 m – 2000 m`)
**Motyw przewodni:** *Ucieczka z klatki (Człowiek vs Instynkt)*

* **Kontekst fabularny:** Bohater wspina się pionowymi szybami technologicznymi, kanałami transportowymi i kolumnami akwariów wzdłuż głównej wieży stacji badawczej.
* **Środowiskowe opowiadanie historii:**
  * Za grubymi, pancernymi szybami pojawiają się sylwetki naukowców w białych fartuchach. Początkowo tylko obserwują i robią notatki; wyżej stukają w szyby, włączają procedury zabezpieczające i obserwują z narastającym niedowierzaniem.
  * Zimne neony, rury filtracyjne i etykiety ostrzegawcze budują klimat klaustrofobicznej, sztucznej przestrzeni.
  * Zagrożenia są mechaniczne i sterylne: wysuwające się siatki przechwytujące, uszkodzone przewody pod napięciem oraz gwałtowne dysze wentylacyjne z bąbelkami.
* **Kulminacja etapu (Finał Aktu I):** System bezpieczeństwa uruchamia procedurę pełnego odcięcia sekcji. Bohater musi wydostać się przez główny szyb wentylacyjny, gdy ciężkie stalowe grodzie zamykają się jedna po drugiej tuż pod nim.
* **Przejście do Aktu II:** Przebicie lub wyrzucenie przez awaryjny zawór odpływowy poza zewnętrzny pancerz laboratorium — sterylne światło gaśnie za plecami, a przed ośmiornicą otwiera się bezkresna ciemność oceanu.

---

### Akt II — Etap 2: Rów Oceaniczny (`2000 m – 1350 m`)
**Motyw przewodni:** *Próba Ciemności (Samotność i własne światło)*

* **Kontekst fabularny:** Poza zasięgiem reflektorów stacji nie ma już ścian z metalu i szkła — są surowe ściany skalne uskoku oraz cmentarzysko starych, zatopionych wraków i porzuconego sprzętu.
* **Środowiskowe opowiadanie historii:**
  * Niemal całkowita ciemność sprawia, że jedynym stałym punktem odniesienia staje się własna, delikatna bioluminescencja ośmiornicy oraz zwodnicze światła głębinowych stworzeń.
  * Świecące meduzy są jednocześnie pięknym źródłem światła i bolesnym zagrożeniem; żabnice wykorzystują zaufanie do światła jako pułapkę.
  * Spadające odłamki skalne i resztki wraków przypominają, że to miejsce pochłonęło niejedną ludzką konstrukcję.
  * W tej pustce atrament bohatera nabiera nowego znaczenia: staje się sposobem na „krzyk” w ciemności — rozbłyskuje lub ogłusza drapieżniki, pozwalając odzyskać orientację.
* **Kulminacja etapu (Finał Aktu II):** Wrak Konwoju ABYSS rozpada się podczas wspinaczki przez jego pokłady. Oktuś ucieka na maszt, a gdy ten zaczyna się przewracać, przeskakuje na grzbiet głębinowej sondy.
* **Przejście do Aktu III (`1350 m → 150 m`):** Sonda unosi Oktusia z zapalonym reflektorem ku dalekiej rafie. W ciemności po drodze czeka jednak ktoś, kto poluje na światło.

---

### Akt III — Etap 3: Rafa Koralowa (`150 m – 20 m`)
**Motyw przewodni:** *Od polowania do domu (Ocean, który odpowiada)*

* **Legowisko Mureny (`150 – 120 m`):** Gigantyczna murena z obrożą ABYSS miażdży reflektor sondy, a razem z nim nadajnik. Stacja traci ostatni ślad po Oktusiu, a on spada w głąb jej kanionu. Murena poluje na światło, więc można ją zwabić chmurą atramentu. Im dłużej Oktuś stoi, tym mocniej świeci, więc musi uciekać bez przerwy, aż do szczeliny, w której murena się nie zmieści.
* **Skałki (`120 – 100 m`):** Ciasny labirynt, w którym małe i miękkie ciało jest przewagą. Chwila ulgi, grota pełna bąbli, w której spada się w górę, i pierwsze smugi światła dnia.
* **Żywy Ogród (`100 – 60 m`):** Pełne światło i pierwsi sprzymierzeńcy: rozdymki, od których można się odbić, małże wystrzeliwujące w górę i stary żółw, który czeka na pasażera.
* **Prądy (`60 – 40 m`):** Oktuś uczy się płynąć z oceanem i skacze z prądu w prąd.
* **Kulminacja etapu (Finał Aktu III):** Brama Rafy (`40 – 20 m`), ciemna jaskinia tuż pod słońcem, i drugie spotkanie z mureną. Oktuś wabi ją tak, żeby sama rozbiła sklepienie. Wpada słońce, obroża ABYSS pęka, a murena, już wolna, odpływa.
* **Finał gry i epilog (`20 m`):** Potężny prąd wznoszący niesie Oktusia nad słoneczną koronę rafy, świat zwalnia. Spomiędzy korali wyglądają **inne ośmiornice**, a między nimi czeka wolne miejsce. Oktuś osiada obok nich. Jest w domu.

---

## 4a. Wątek Przewodni „ABYSS” (spójność między etapami)

Projekt „ABYSS” nie znika po opuszczeniu laboratorium — jego ślady towarzyszą Oktusiowi do końca:
* **Etap 1:** Puste zbiorniki innych okazów (`#04`, `#06`, `#07`) — Oktuś nie jest pierwszy.
* **Etap 2:** Wraki i porzucony sprzęt z oznaczeniami ABYSS; to, co stacja zgubiła lub poświęciła.
* **Etap 3:** Rozbita sonda ABYSS z martwym nadajnikiem i obroża na szyi mureny, która pęka w finale. W skałkach, ogrodzie i prądach śladów ludzi nie ma.
* **Epilog:** Nikt nie przypłynie. Murena zniszczyła nadajnik sondy i straciła obrożę, więc projekt ABYSS nie wie, gdzie szukać. Na rafie nie ma już żadnego śladu ludzi.
* **Atrament i światło** jako motyw: w Etapie 1 atrament oślepia czujniki, w Etapie 2 rozświetla drogę, w Etapie 3 wabi murenę, kieruje jej ciosem i straszy rozdymki.

---

## 5. Łuk Emocjonalny Gracza i Podsumowanie Etapów

| Etap | Głębokość | Paleta i Światło | Dominująca Emocja | Kluczowa Relacja Bohatera |
| :--- | :--- | :--- | :--- | :--- |
| **1. Laboratorium** | `3000 m – 2000 m` | Zimne cyjany, stal, czerwone alarmy | Pośpiech, klaustrofobia, determinacja | Ucieczka przed kontrolą ludzi |
| **2. Rów Oceaniczny** | `2000 m – 1350 m` | Czerń, atrament, bioluminescencja | Napięcie, niepokój, czujność | Samotność i poleganie na własnym świetle |
| **3. Rafa Koralowa** | `150 m – 20 m` | Od czerni legowiska po nasycone kolory i złote słońce | Napięcie, potem zachwyt, pęd, flow | Ucieczka przed drapieżnikiem, zaufanie do oceanu i powrót po zwycięstwo |
| **Finał: Dom** | `20 m` (korona rafy) | Pełne słońce, żywe kolory korali | Ulga, wzruszenie, spokój | Pierwsze spotkanie z innymi ośmiornicami |

---

## 6. Nośniki Narracji w Interfejsie i Rozgrywce (Wytyczne dla Dalszych Dokumentów)

Aby narracja działała bez przerywania płynnej gry mobilnej:
* **Mikro-komunikaty wizualne zamiast dialogów:** W Etapie 1 krótkie ikony/piktogramy na panelach w tle (np. `BREACH`, czerwone światło alarmowe) oraz animacje obserwujących naukowców.
* **Krewetki jako element świata:** Małe krewetki wzdłuż drogi nie są tylko „bateriami atramentu” — tworzą naturalny ekosystem dający poczucie, że ośmiornica poluje i przetrwa dzięki drobnym organizmom oceanu.
* **Przejścia między etapami (`przejscia-pomiedzy etapami.md`):** Każde przejście pełni rolę 2–4 sekundowego „oddechu” narracyjnego (krótka sekwencja bez zagrożeń lub efektowne przejście kamery, pokazujące zmianę biomu i głębokości).
* **Ekran startowy i końcowy (`ekran-startowy-i-koncowy.md`):**
  * Ekran startowy może ukazywać bohatera w spokojnym jeszcze zbiorniku na dnie (`3000 m`), zanim pierwsze dotknięcie/kliknięcie „Uciekaj” pęknie szybę lub otworzy pokrywę.
  * Koniec gry to scenka na rafie, a po niej podsumowanie Etapu 3 z tytułem „Oktuś jest w domu!” i przyciskiem „Menu”.

---

## 7. Powiązania z Dokumentacją Szczegółową

Ten dokument wyznacza ramę fabularną dla następujących plików projektowych:
* Bohater i jego ekspresja: [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md)
* Sekwencje przejść i ekranów: [przejscia-pomiedzy etapami.md](file:///c:/dev/climbing-game/designs/przejscia-pomiedzy%20etapami.md), [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md)
* Rozwinięcia fabularne poziomów:
  * [level1-laboratorium/opis-fabuly-poziomu.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-fabuly-poziomu.md)
  * [level2-row-oceaniczny/opis-fabuly-poziomu.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-fabuly-poziomu.md)
  * [level3-rafa/opis-fabuly-poziomu.md](file:///c:/dev/climbing-game/designs/level3-rafa/opis-fabuly-poziomu.md)
