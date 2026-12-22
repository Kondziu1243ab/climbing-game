# Plan 08 — Przebudowa Poziomu 2 (Rów Oceaniczny): 3 sekcje, 3 środowiska, 3 sposoby ruchu

> **Aktualizacja (2026-12-22):** §4 (Legowisko Mureny) przeniesione do Poziomu 3, aktualny opis w planie [`13`](13-poziom3-basic.md).

> **Aktualizacja 2026-12-19:** po pierwszym playteście wraku kolejność i układ zmienia plan [`09`](09-poziom2-otchlan-wrak-murena.md) (Otchłań → Wrak → Murena).
> **Status:** propozycja do akceptacji (2026-12-19). Po akceptacji przepisujemy pliki w `designs/level2-row-oceaniczny/` i zastępujemy mapę z planu 07.
> **Zastępuje:** układ 5 sekcji z planu [`07`](07-poziom2-row-oceaniczny.md) (logika mechanik z planu 07 w dużej części zostaje, zmienia się trasa i rola elementów). Plan oprawy Poziomu 2 przesuwa się na numer 09.
> **Zakres głębokości bez zmian:** `2000 m → 1000 m`. Długość jak dotąd elastyczna (ok. 20 tys. px, człowiek 4–5 min).

---

## 0. Co jest nie tak z obecną wersją

Obecny Poziom 2 to w praktyce **ten sam szyb co Poziom 1 w ciemniejszych kolorach**:

| Poziom 2 (plan 07) | Odpowiednik w Poziomie 1 | Problem |
| :-- | :-- | :-- |
| Pionowy korytarz między dwiema ścianami, półki na zmianę lewo–prawo | Każda sekcja Laboratorium | Ten sam rytm skakania przez 5 sekcji |
| Kominy hydrotermalne (ciągłe i pulsacyjne) | Dysze z bąbelkami | Ta sama mechanika w nowym kolorze |
| Gąbki i boje (`BOUNCE_PAD`) | Membrany | j.w. |
| Wisząca płyta wraku (`shuttle`) | Wózek z planu 05 | j.w. |
| Rdzawa gródź | Pękające szkło | j.w. |
| Pościg mureny od dołu | Pościg grodzi w szybie | Ten sam finał |

Nowe są tylko ciemność, meduzy, żabnice i kamienie — a i one leżą na tym samym szkielecie „ściana–półka–ściana”.

**Cel przebudowy:** 3 sekcje, z których **każda jest innym miejscem i każda zmienia sposób poruszania się**. Gracz ma od pierwszych sekund czuć, że jest gdzie indziej niż w Laboratorium i gdzie indziej niż w poprzedniej sekcji.

---

## 1. Pomysł na cały poziom: trzy oblicza światła

Akt II to „Próba Ciemności”. Każda sekcja pokazuje światło (i atrament) w innej roli:

| # | Sekcja | Głębokość | Środowisko | Rola światła | Sposób poruszania |
| :-- | :-- | :-- | :-- | :-- | :-- |
| 1 | **Wrak Konwoju ABYSS** | `2000 → 1700 m` | Wnętrze zatopionego statku zaopatrzeniowego stacji, ciasne pokłady | **Narzędzie** — błysk odsłania drogę i płoszy padlinożerców | Pokój po pokoju: w bok, pod sufitem, przez włazy; **huśtanie na łańcuchach** |
| 2 | **Toń Otchłani** | `1700 → 1300 m` | Otwarta czarna woda **bez ścian** | **Pokusa** — jedyne „lądowiska” to świecące stworzenia, ale część świateł to pułapki | **Skoki z żywej platformy na żywą platformę**, długie loty, atrament jako paliwo |
| 3 | **Legowisko Mureny** | `1300 → 1000 m` | Wąski kanion z norami w ścianach, kości, czarne kominy | **Broń i zagrożenie** — murena poluje na światło, chmura atramentu to wabik | **Skradanie i wabienie**: od kryjówki do kryjówki, wybór: atrament na skok czy na wabik |

Łuk dla gracza: *uczę się świecić → uczę się nie ufać światłu → sam staję się wabikiem* (odwrócenie lekcji z żabnicą). Wątek ABYSS: wrak konwoju stacji (sekcja 1), dryfujące kontenery z jego ładunku (sekcja 2), świecąca obroża-nadajnik ABYSS na szyi mureny (sekcja 3) — stacja kiedyś próbowała ją złapać.

---

## 2. Sekcja 1 — Wrak Konwoju ABYSS (`2000 → 1700 m`)

### 2.1. Tematyka i fabuła
Rura odpływowa stacji kończy się tuż przy wraku statku zaopatrzeniowego ABYSS, który dawno temu spadł do rowu i **utknął pionowo w szczelinie, rufą w dół**. Jedyna droga w górę prowadzi przez jego wnętrze: ładownia, maszynownia, kajuty, mostek. Ostatnie ślady ludzi: oznaczenia ABYSS, puste klatki na okazy, dogasające lampy awaryjne. Statek jęczy i osiada — w środku jest niestabilnie.

### 2.2. Środowisko i światło
- Ciemność średnia: część pomieszczeń ma jeszcze **mrugające lampy awaryjne** (żółte), reszta jest czarna.
- Ściany z blachy (przyczepne, z pąklami) i śliskie, zaolejone płyty (nieprzyczepne). Podłogi i sufity to pokłady — po raz pierwszy w grze **sufit jest normalną powierzchnią trasy**.
- Kamera: zwykły zoom, ale każdy pokład to „pokój” mniej więcej na jeden ekran — gracz widzi cały pokój i szuka wyjścia.

### 2.3. Sposób poruszania (co nowego)
1. **Pokój po pokoju zamiast szybu.** Wyjście z pokładu (właz) nie jest nad graczem — bywa w drugim rogu, czasem trzeba przejść w bok albo zejść kawałek w dół. Mało zygzaka ściana–ściana, dużo krótkich, precyzyjnych skoków, przyssań do sufitu i strzałów z sufitu w bok.
2. **Huśtanie na łańcuchach** (nowa mechanika): w ładowni zwisają łańcuchy z hakami dźwigów. Przyssanie do haka = bujamy się po łuku razem z nim; strzał w dobrym momencie wyrzuca dalej niż ze ściany (część pędu huśtawki zostaje). Kilka haków po kolei = „małpi gaj” przez dużą ładownię.
3. **Pochylone pokłady:** w jednej części wrak jest przekrzywiony — podłogi i ściany są ukośne, co zmienia kąty strzałów i lądowań.
4. **Koła włazów** (interakcja): przyssanie do koła zaworu na chwilę obraca je i otwiera właz nad nim. Prosta interakcja z otoczeniem, której w Poziomie 1 nie było (tam drzwi otwierał skrypt).

### 2.4. Przeszkody i przeciwnicy
- **Równonogi-padlinożercy** (nowy przeciwnik, wielkie głębinowe „prosionki”): pełzają powoli po ścianach i sufitach, dotyk rani. **Boją się światła** — błysk atramentu blisko nich sprawia, że zwijają się w kulkę na ok. 2 s. Zwinięty równonóg jest niegroźny i śliski (można się od niego odbić). Lekcja: błysk to narzędzie.
- **Spadający złom**: gdy statek jęczy, z góry sypie się rdza i spadają części (logika `FallingRock` z planu 07, ostrzeżenie widoczne w ciemności).
- **Ostre, poszarpane krawędzie** blach (strefy obrażeń) przy rozdarciach kadłuba.
- **Małe meduzy** wpływające przez dziury w burcie (pojedyncze, jako latarnie i ostrzeżenie przed sekcją 2).

### 2.5. Układ (od dołu)
- **A. Rufa i dziura w burcie:** wejście z rury odpływowej do maszynowni przez rozdarcie kadłuba. Spokojnie, pierwsze strzały w ciemności, pierwszy błysk pokazuje drogę. Pierwsze koło włazu w bezpiecznym miejscu.
- **B. Maszynownia:** gęsto, ciasno, sufity i rury. Pierwszy równonóg w miejscu, gdzie można go ominąć albo spłoszyć błyskiem.
- **C. Wielka ładownia:** wysoka, szeroka hala (jak hala z Poziomu 1, ale bez maszyn): łańcuchy z hakami, kontenery ABYSS, puste klatki. Trasa „po hakach” (szybka) albo po półkach regałów (wolna i bezpieczna). Złom spada z góry.
- **D. Przechylony pokład kajut:** ukośne ściany, ciasne korytarze, kilka równonogów na sufitach. **Checkpoint w połowie sekcji** przed tym odcinkiem.
- **E. Mostek:** zbite szyby (pękające jak szkło w Poziomie 1), wyjście na zewnątrz — patrz przejście 2.6.

### 2.6. Przejście do sekcji 2 — „Wrak się zsuwa”
Gdy Oktuś dotrze na mostek, statek głośno jęczy, przechyla się i **zaczyna zsuwać się w głąb rowu**. Złom leci, światła gasną jedna po drugiej, a gracz ma kilka sekund, żeby **rozbić okno mostka** (2 mocne uderzenia) i wyskoczyć. Po wyskoku kamera mocno się oddala: kadłub odpada w dół i znika w czerni, a **ściany po bokach znikają** — dookoła jest tylko pustka i kilka dalekich świateł. Kontenery z ładowni wypadają razem z wrakiem i powoli opadają (będą platformami w sekcji 2). Jeśli gracz nie zdąży, wrak go zabiera (porażka, powrót na checkpoint w kajutach) — na poziomie Łatwy czasu jest więcej.

### 2.7. Trudności
- Orientacja w pokojach: gdzie jest wyjście? Łagodzimy: nad każdym włazem słaba lampa awaryjna widoczna przez ciemność.
- Precyzja krótkich skoków i strzałów z sufitu (nowe kąty).
- Wyczucie momentu puszczenia haka.
- Brak presji czasu poza krótkim finałem na mostku.

### 2.8. Ekonomia
Krewetki: ok. 7 (kilka w kątach pokojów jako nagroda za zwiedzanie, kilka na torze huśtawek). Atrament odnawia się na każdej przyczepnej blasze, więc nie jest problemem — tu uczymy się poruszania, nie oszczędzania. Checkpointy: start sekcji, przed kajutami.

---

### 2.9. Stan wdrożenia (2026-12-19) — sekcja 1 zrobiona w greyboxie

- **Poziom 2 ma tymczasowo tylko sekcję „wreck”** (0 → -7000 px, 2000 → 1700 m). Stare 5 sekcji z planu 07 usunięte; sekcje 2 i 3 dojdą później i zastąpią obecny finał (wyskok przez świetlik → `complete`).
- **Logika** (`game/wreck/`): `SwingHook` (wahadło, przyczepny okrąg, niesie bohatera `delta`, rozpęd `HOOK_CARRY` dodaje się do strzału i do podglądu celowania), `ValveWheel` (trzymanie `VALVE_HOLD_S` otwiera właz-drzwi, postęp zostaje między podejściami, sygnał `valve:<id>`; restart powyżej włazu otwiera go od razu), `Isopod` (pełza a↔b i rani; strzał w promieniu `ISOPOD_SCARE_R` zwija go w śliską kulkę na `ISOPOD_CURL_S`, drganie przed rozwinięciem). Skrypt: akcja `timer` (odliczanie, `timeout` = porażka; na Łatwym dłużej), sygnał `glass:<id>` po rozbiciu szyby.
- **Mapa** (`level2Map.ts`): rufa (zawór → właz), maszynownia (śliski silnik, przejście pod ramą, równonogi na silniku i ścianie), ładownia (regały, zawalony odcinek ze **śliskimi ścianami** — przejście tylko po 3 hakach; bot sprawdzał trasę z hakami jako stałymi uchwytami), przechylone kajuty (5 ukośnych pokładów-kapsuł, równonogi, meduza), mostek (zawalenie: odliczanie 20 s, świetlik do rozbicia 2 uderzeniami, złom). Punkty kontrolne: start, ładownia, kajuty, mostek.
- **Widoki**: `render/world/WreckGreyboxView` (haki z łańcuchem, koła z postępem, równonogi) nad ciemnością + ich światła w `collectLights`; odliczanie w UI `Level2Trench`; finał przesuwa warstwy scenografii w dół (`GameplayScene.sceneryLayers()`).
- **Dla użytkownika (poza zakresem):** boty przejezdności nie znają haków ani zaworów (`level2Map.route.slow.test.ts` ich nie przejdzie), smoke `scripts/smoke/level2.mjs` dalej otwiera stare sekcje `#level2-s1..s5`. Oprawa docelowa wraku jeszcze nie istnieje (tryb Docelowa pokazuje greybox wraku pod ciemnością).

## 3. Sekcja 2 — Toń Otchłani (`1700 → 1300 m`)

### 3.1. Tematyka i fabuła
Najbardziej samotne miejsce w grze. Rów rozszerza się tak bardzo, że ściany są daleko poza zasięgiem — **nie ma się czego trzymać**. Jedyne punkty oparcia to wielkie, powolne stworzenia głębin i opadające szczątki wraku. Wszystko, co świeci, może być ratunkiem albo paszczą.

### 3.2. Środowisko i światło
- Ciemność największa w grze. Widać tylko światła: własną aurę, stworzenia, wabiki żabnic.
- **Brak ścian bocznych** w kanale gry (kanał ma niewidzialne krawędzie, po bokach tło z dalekimi sylwetkami). Kamera lekko oddalona, żeby było widać więcej pustki i świateł.
- Morski śnieg i daleka, ogromna sylwetka czegoś przepływającego w tle (tylko klimat).

### 3.3. Sposób poruszania (co nowego)
1. **Żywe platformy zamiast ścian.** Lądujemy na stworzeniach, które same się ruszają. Trzeba **celować z wyprzedzeniem** (strzelać tam, gdzie stworzenie będzie) i liczyć się z tym, że platforma niesie gracza.
2. **Długie loty i korekty w powietrzu.** Odległości między lądowiskami są większe niż w Poziomie 1; częściej trzeba poprawić lot drugim strzałem w spowolnieniu.
3. **Atrament jako paliwo.** Nie ma ściany co 200 px — atrament odnawia się tylko na „bezpiecznych” stworzeniach i z krewetek. Pierwszy raz w grze gracz naprawdę planuje, ile strzałów mu zostało.
4. **Spadanie ma znaczenie.** Pod graczem nie ma podłogi. Kto spadnie za daleko, „ginie w otchłani” (patrz 3.7).

### 3.4. Elementy (lądowiska)
- **Olbrzymie meduzy-parasole** (nowe): wielkie, wolne, bez parzydełek na górze — **szczyt kapelusza jest przyczepny i odnawia atrament**, spód z mackami parzy. Powoli unoszą się i opadają — działają jak żywe windy. To główne, „bezpieczne” lądowiska.
- **Opadające kontenery ABYSS** (z ładowni wraku): przyczepne, ale **powoli opadają w dół** — można na nich odpocząć, ale nie za długo.
- **Żywa drabina — syfonofor** (nowe, punkt kulminacyjny sekcji): kilkudziesięciometrowa, świecąca kolonia w kształcie sznura, która wolno faluje w toni. Ma kilkanaście małych węzłów, do których można się przyssać. Dotknięcie węzła puszcza falę światła w górę sznura i na chwilę pokazuje dalszą drogę. Wspinaczka po falującym sznurze to osobny, zręcznościowy odcinek.
- **Ławice latarników** (nowe, tylko światło): stadka drobnych świecących rybek krążących w miejscu. Oświetlają okolicę, ale **uciekają przed błyskiem atramentu** — strzał tuż przy nich gasi to światło. Lekcja: czasem lepiej nie świecić.

### 3.5. Przeszkody i przeciwnicy
- **Żabnice** (z planu 07) — tutaj mają najlepszy kontekst: gracz **szuka świateł, na których wyląduje**, a wabik żabnicy wygląda jak jedno z nich. Klasyczna pułapka: obok trasy jest „lądowisko”, które okazuje się paszczą. Ogłuszenie atramentem działa jak dotąd.
- **Małe meduzy** (z planu 07) — parzą i spowalniają, dryfują między lądowiskami.
- **Macki pod olbrzymimi meduzami** — kto podleci od dołu, oberwie; trzeba lądować z boku lub z góry.

### 3.6. Układ (od dołu)
- **A. Pierwszy krok w pustkę:** zaraz po wyskoku z wraku kilka opadających kontenerów blisko siebie i pierwsza olbrzymia meduza. Uczymy celowania w ruchomy cel w spokojnych warunkach.
- **B. Ogród parasoli:** kilka olbrzymich meduz na różnych wysokościach i w różnych fazach ruchu (czasem trzeba poczekać, aż następna podpłynie). Pierwsza ławica latarników.
- **C. Fałszywe latarnie:** wśród meduz pierwsze żabnice. Wabik jest wyraźnie inny niż lądowiska (złota pulsująca kulka, ciemny zarys pod nią) — ale w ruchu łatwo się pomylić. **Checkpoint w połowie sekcji** na dużej meduzie przed tym odcinkiem (checkpoint „jedzie” z meduzą albo stoi na kontenerze zaczepionym o skałę — do ustalenia przy budowie).
- **D. Żywa drabina:** wspinaczka po falującym syfonoforze, z małymi meduzami obok.
- **E. Cisza przed kanionem:** wszystkie światła w okolicy **naraz gasną i uciekają** (coś dużego jest blisko). Z ciemności wyłania się ściana skalna, a w niej brama z ogromnych żeber wieloryba — wejście do sekcji 3.

### 3.7. Spadanie w otchłań
Jeśli gracz spadnie wyraźnie poniżej ostatniego lądowiska, ekran przygasa i Oktuś wraca na ostatnie bezpieczne stworzenie (albo najbliższe, jeśli tamto odpłynęło) z utratą 1 punktu życia. Na poziomie Łatwy bez utraty życia. Gracz nigdy nie spada o całą sekcję.

### 3.8. Trudności
- Celowanie w ruchomy cel i ocena odległości w ciemności.
- Planowanie atramentu (pierwszy raz w grze naprawdę ważne).
- Odróżnianie dobrego światła od wabika pod presją.
- Brak pościgu i brak licznika czasu — trudność wynika z precyzji i decyzji, nie z pośpiechu.

### 3.9. Ekonomia
Krewetki: ok. 9 — więcej niż gdzie indziej, bo to tu atrament jest paliwem; część krewetek stoi w powietrzu na torze długich lotów (zjedzenie w locie pozwala „dociągnąć” do dalszego lądowiska). Reguła uczciwości jak dotąd: da się przejść bez krewetek, ale z krewetkami jest szybciej i pewniej. Checkpointy: start sekcji, przed fałszywymi latarniami.

---

## 4. Sekcja 3 — Legowisko Mureny (`1300 → 1000 m`)

### 4.1. Tematyka i fabuła
Za bramą z żeber zaczyna się wąski kanion — **dom gigantycznej, świecącej mureny**. Ściany są podziurawione jej norami, wszędzie kości i wyślizgane od łusek kamienie. Na szyi mureny świeci stara obroża-nadajnik ABYSS (stacja kiedyś ją oznaczyła). Murena **poluje na światło** — a Oktuś świeci. Nie da się z nią walczyć ani jej prześcignąć; trzeba ją przechytrzyć.

### 4.2. Środowisko i światło
- Kanion węższy niż reszta poziomu, z powrotem są ściany (przyczepna skała) — ale nie ma tu zwykłego zygzaka, bo **ściany są pełne nor**, z których coś wychodzi.
- **Czarne kominy** (zmiana roli kominów hydrotermalnych z planu 07): zamiast wyrzucać w górę, wypuszczają **gęsty, mętny dym**. W dymie aura Oktusia jest niewidoczna dla mureny — to kryjówki. Słabo grzeją wodę (lekko drga obraz), ale nie pchają.
- **Szczeliny-kryjówki** w ścianach: wąskie nisze, do których murena nie sięga.
- Na samej górze — pierwszy, blady błękit z wyższych wód.

### 4.3. Sposób poruszania (co nowego)
1. **Skradanie: od kryjówki do kryjówki.** Rytm sekcji to: przyczaj się w kryjówce → obserwuj murenę → przeskocz do następnej kryjówki w dobrym momencie.
2. **Wabienie atramentem** (nowe, sedno sekcji): murena atakuje **najjaśniejsze światło w pobliżu**. Chmura atramentu po strzale świeci jaśniej niż aura Oktusia — więc strzał oddany w odpowiednim miejscu ściąga głowę mureny w chmurę, a nie w gracza. Gracz uczy się strzelać tak, żeby chmura została tam, gdzie chce mieć murenę.
3. **Decyzja o atramencie:** każdy strzał to jednocześnie skok i wabik. Czasem opłaca się zrobić krótki strzał „na wabik”, a potem dopiero skok. Atrament odnawia się na ścianach, ale w otwartej części kanionu ścian jest mniej.

### 4.4. Przeszkody i zagrożenia
- **Nory z głową mureny:** w ścianach są otwory. Przed atakiem w otworze rozbłyskują oczy (ostrzeżenie widoczne przez ciemność), potem głowa wystrzeliwuje w poprzek kanionu i wraca. **Murena wybiera norę najbliżej najjaśniejszego światła** — wabikiem można ją „przestawić” do innej nory.
- **Ciało mureny przesuwające się przez kanion:** długie, świecące cielsko przepływa z nory do nory w poprzek trasy jak pociąg. Ciało nie rani, ale jest śliskie (nie da się przyssać) i spycha — zamyka i otwiera przejścia.
- **Paszcza = obrażenia**, nie natychmiastowa porażka (poza finałem, patrz niżej).
- Kilka kamieni strącanych ruchem cielska (logika z planu 07), rzadko.

### 4.5. Układ (od dołu)
- **A. Brama z żeber:** spokojne wejście, kości, wyślizgane ściany. Murena śpi — widać tylko jej ciało przesuwające się powoli przez daleką norę. Pierwszy czarny komin jako kryjówka.
- **B. Ściana nor:** pierwsze ataki z nor w przewidywalnym rytmie. Podpowiedź (raz): „Murena atakuje światło — strzel obok, żeby ją zwabić”. Pierwszy wabik w bezpiecznym układzie (dwie nory, jedna kryjówka).
- **C. Przejazd cielska:** odcinek, w którym ciało mureny przepływa przez kanion w kilku miejscach; trzeba wyczekać i przeskoczyć, gdy przejście się otworzy. **Checkpoint w połowie sekcji** w szczelinie przed finałem.
- **D. Pobudka (finał):** murena budzi się na dobre i **wypływa z nor do kanionu** — pływa swobodnie wyżej i niżej, krąży i poluje na najjaśniejsze światło (to nie jest linia goniąca od dołu jak gródź w Poziomie 1). Kanion się rozszerza, kryjówek jest mniej, trzeba łączyć wabiki, kominy i szybkie przeskoki. Tu złapanie przez paszczę to porażka (*„Złapana przez murenę!”*).
- **E. Pas błękitu:** ostatni odcinek oświetla blady błękit z góry. Murena nie wpływa w jasną wodę — kto do niej dotrze, jest bezpieczny. Ostatni długi skok przez krawędź kanionu.

### 4.6. Przejście do Poziomu 3 — „Murena cofa się przed światłem”
Oktuś przelatuje nad krawędzią kanionu. Murena wyskakuje za nim aż do granicy światła, mruży oczy przed błękitem, obroża ABYSS błyska ostatni raz, i murena z sykiem cofa się w czerń. Ciemność gaśnie, kamera oddala się, z góry wpadają pierwsze promienie — zapis, odblokowanie Rafy (zgodnie z `przejscia-pomiedzy etapami.md` §2.2).

### 4.7. Trudności
- Czytanie zachowania drapieżnika i wybór momentu (inna trudność niż refleks w pościgu).
- Strzelanie „na wabik”: gdzie zostawić chmurę, żeby głowa poszła w złą stronę.
- Zarządzanie atramentem między skokiem a wabikiem.
- Finał to jedyny moment presji w poziomie — krótszy i bardziej taktyczny niż szyb z Poziomu 1.

### 4.8. Ekonomia
Krewetki: ok. 6 — głównie w kryjówkach (nagroda za skradanie) i 1–2 w ryzykownych miejscach przy norach. Checkpointy: start sekcji, szczelina przed pobudką.

---

## 5. Przejścia — podsumowanie

| Moment | Co widzi gracz | Co się zmienia w rozgrywce |
| :-- | :-- | :-- |
| Poziom 1 → S1 | Rura odpływowa wyrzuca Oktusia przez rozdarcie w burcie wraku; łuna stacji gaśnie w dole | Z laboratorium do ludzkiej ruiny; ciemność, ciasne pokoje |
| S1 → S2 | Wrak zsuwa się w otchłań, okno mostka pęka, ściany znikają, kamera się oddala | Ze ścian i pokojów w pustkę bez ścian |
| S2 → S3 | Wszystkie światła naraz gasną i uciekają; z czerni wyłania się ściana z bramą z żeber wieloryba | Z otwartej toni z powrotem do ścian, ale w legowisku drapieżnika |
| S3 → Poziom 3 | Murena cofa się przed błękitem, ciemność gaśnie | Koniec Aktu II |

Każde przejście to krótka scena (1,5–3 s) z przejęciem kontroli tylko tam, gdzie to konieczne; w S1 → S2 gracz sam rozbija okno, więc przejście jest też akcją.

---

## 6. Czego unikamy (różnice z innymi poziomami)

| Unikamy | Bo jest w | Zamiast tego w Poziomie 2 |
| :-- | :-- | :-- |
| Dysze / strumienie wznoszące jako główny „silnik” | Poziom 1 (dysze) | Huśtawki (S1), żywe windy (S2), brak — kominy to kryjówki (S3) |
| Membrany / gąbki odbijające | Poziom 1, Poziom 3 (ukwiały) | Odbicie tylko od zwiniętego równonoga (S1) |
| Pościg od dołu | Poziom 1 (gródź) | Murena-łowca, która pływa swobodnie i idzie za światłem |
| Prądy boczne, wiry | Poziom 3 | — |
| Wyporność, fale, sieci | Poziom 4 | — |
| Ten sam zygzak ściana–ściana | Poziom 1 | Pokoje i sufity (S1), brak ścian (S2), nory i kryjówki (S3) |

---

## 7. Co z obecną implementacją (plan 07)

**Zostaje bez zmian (logika i greybox):** ciemność i światło (`game/light`, `DarknessView`, warstwa nad ciemnością), rozbłysk i ogłuszenie atramentem, meduza, żabnica, spadające kamienie/złom, pękające szkło (okna mostka), drzwi (włazy), lampy mrugające, kłapnięcie mureny jako podstawa ataku głowy.

**Zmienia rolę:**
- Kominy hydrotermalne → czarne kominy-kryjówki (dym zasłania aurę, bez siły w górę).
- Ruchome platformy → opadające kontenery (S2) i podstawa olbrzymich meduz-parasoli.
- Pościg mureny (`BulkheadChase`) → zastąpiony murena-łowcą (nowa logika); kłapnięcie zostaje jako atak głowy.

**Wylatuje z Poziomu 2:** gąbki/boje, kominy wynoszące w górę, wisząca płyta `shuttle`, rdzawa gródź, mapa 5 sekcji (`level2Map.ts` piszemy od nowa), pościg od dołu.

**Nowe elementy do zbudowania** (każdy: logika w `game/` z testami → widok greybox → pokój w poligonie):
1. Hak na łańcuchu (huśtawka: przyssanie do punktu poruszającego się po łuku + część pędu przy strzale).
2. Koło włazu (przyssanie przez chwilę otwiera drzwi).
3. Równonóg (patrol po powierzchni, zwijanie się od błysku).
4. Olbrzymia meduza-parasol (ruchoma platforma: przyczepny szczyt, parzący spód).
5. Syfonofor — żywa drabina (łańcuch falujących węzłów, fala światła po dotknięciu).
6. Ławica latarników (światło, ucieka przed błyskiem).
7. Spadanie w otchłań (powrót na ostatnie bezpieczne stworzenie).
8. Nory mureny (atak głowy z wyborem nory wg najjaśniejszego światła) i ciało mureny jako ruchoma, śliska ściana.
9. Czarne kominy i szczeliny jako kryjówki (aura niewidoczna dla mureny).
10. Murena-łowca w finale (pływa swobodnie, idzie za światłem, nie wpływa w jasną wodę).
11. Sceny przejść: zsuwanie się wraku, gaszenie świateł przed kanionem, odwrót mureny.

---

## 8. Kolejność prac

1. **Akceptacja tego planu** i przepisanie plików `designs/level2-row-oceaniczny/` pod 3 sekcje.
2. **Poligon mechanik** (pokój na każdy nowy element z listy w §7) — grywalne w Basic, z wpisami na liście testów, zanim powstanie trasa.
3. **Sekcja 1** (mapa + skrypt + przejście do S2) → testy ręczne.
4. **Sekcja 2** → testy ręczne.
5. **Sekcja 3** z finałem → testy ręczne.
6. Boty przejezdności i raport tempa dla całego poziomu, smoke `level2`.
7. Dopiero potem oprawa docelowa (plan 09).

Każdą sekcję budujemy i testujemy osobno, zanim zaczniemy następną — tak, żeby po każdej był grywalny, zamknięty kawałek.

---

## 9. Testy

**Lista testów (Playground → Lista testów → Poziom 2):**
- `feature` (Basic): huśtawka na hakach; koło włazu; równonóg i błysk; lądowanie na meduzie-parasolu; opadające kontenery; żywa drabina; ławica latarników; spadanie w otchłań; nory mureny i wabik; przejazd cielska; kryjówki w dymie; murena-łowca.
- `stage` (oba tryby): każda z 3 sekcji osobno + cały poziom od wyjścia z Poziomu 1 do krawędzi kanionu.
- Opisy prostym językiem, np. „Czy wiedziałaś, gdzie jest wyjście z pokoju?”, „Czy pomyliłaś wabik żabnicy z meduzą, na której chciałaś wylądować?”, „Czy rozumiałaś, dlaczego murena zaatakowała tam, a nie w ciebie?”.

**Boty:** sekcja 1 jak w Poziomie 1 (ściany), z dodatkiem haków i włazów. Sekcja 2 wymaga nowego podejścia (ruchome lądowiska) — bot odgrywa trasę w prawdziwym czasie i czeka na właściwą fazę stworzenia; to największe ryzyko techniczne planu. Sekcja 3: bot ma przejść z wabikami (strzał obok nory przed przeskokiem).

---

## 10. Decyzje do podjęcia (proste pytania)

1. **Czy pasują te trzy miejsca** (wnętrze wraku → otwarta pustka → legowisko mureny)?
2. **Spadanie w Toni Otchłani:** czy kosztuje 1 punkt życia (proponuję tak, na Łatwym nie), czy tylko cofa do ostatniego stworzenia?
3. **Finał z mureną:** czy zostajemy przy murenie-łowcy, która pływa i poluje na światło (propozycja), czy jednak chcesz klasyczną ucieczkę w górę, ale w innej formie?
4. **Długość:** zakładam ok. 1,5 min na sekcję dla sprawnego gracza (cały poziom 4–5 min przy pierwszym podejściu). Czy tak?
