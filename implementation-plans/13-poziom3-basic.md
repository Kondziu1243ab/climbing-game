# 13 — Poziom 3 „Rafa Koralowa” w grafice Basic

> **Zmiana (2026-12-22, plan [15](15-trzy-etapy-i-porzadki.md)):** głębokości to teraz `150 → 20 m`, rafa jest domem Oktusia i końcem gry (bez cienia statku i Etapu 4), a Playground, listy testów, Studio i poligony zostały usunięte. Treść niżej opisuje stan sprzed tej zmiany.
> **Status:** cały poziom zbudowany w Basic (2026-12-22), ukryty przed graczami. Zostało: testy gracza (lista testów Poziomu 3) i zgoda na `available: true`. Różnice względem planu są w §8.
> **Design:** [`designs/level3-rafa/`](../designs/level3-rafa/opis-fabuly-poziomu.md) (wersja 4). Design mówi *co i dlaczego*, ten plan *jak i z jakimi liczbami*.
> **Zastępuje:** [`08`](08-poziom2-przebudowa-trzy-sekcje.md) §4 (Legowisko Mureny jako trzecia sekcja Poziomu 2).
> **Zakres:** cały poziom grywalny w Basic. Oprawa Docelowa, rysunki i muzyka dostaną osobny plan.
> Wszystkie liczby to **punkt startowy do strojenia** w grze.

---

## 1. Decyzje

| Temat | Decyzja |
| :-- | :-- |
| Sekcje | 5: Legowisko Mureny, Skałki, Żywy Ogród, Prądy, Brama Rafy |
| Wiry | Nie w tym poziomie. Przeniesione do designu Poziomu 4 (decyzja użytkownika z 2026-12-22) |
| Murena | Na początku (pościg) i w finale (starcie). Trzy środkowe sekcje bez niej — pomysł użytkownika z 2026-12-22 |
| Głębokość | `1350 → 200 m`. Koniec Poziomu 2 w metadanych zmienia się z `1000` na `1350` (mapa Poziomu 2 już tam kończy) |
| Długość | ok. 20 500 px, 12 punktów kontrolnych. Dla porównania Poziom 2 w grze: ok. 21 550 px i 11 punktów. Cel 4–5 minut. Skrócone na prośbę użytkownika: miejsca po wirach nie wypełniamy |
| Kolejność prac | Najpierw dwa prototypy: **murena** i **prądy**. Od nich zależy, czy poziom jest fajny. Mapę budujemy dopiero po ich akceptacji |
| Uwagi gracza po teście (2026-12-22) | Arena za prosta: wystarczy przykleić się do ściany, naciągnąć procę i wystrzelić. Pościg fajny, ma być dłuższy, murena ma wymuszać szybsze skoki. Dodać utrudnienia na arenie, zmianę orientacji i efekt ekranu, ale **nie dokładać ciemności** |
| Dłuższy pościg a długość poziomu | Pościg rośnie z 900 do 2500 px. W zamian wypada osobny przejazd cielska (1C), a Skałki i Gardziel są krótsze. Całość nie rośnie |
| Zmiana orientacji | Odwrócone ciążenie (`BubbleZone`), bez obrotu ekranu. Obrót o 90° z telefonem w poziomie jest już w Poziomie 2 |
| Ciemność | Maksymalnie 0,65 w Legowisku i 0,55 w Bramie (Poziom 2: 0,93–0,97) |
| Finał | Starcie w 3 fazach: gracz wabi murenę, żeby sama rozbiła skałę w 3 miejscach. Nie ma paska życia ani zadawania obrażeń |
| Atrament | Odnawia go każdy chwyt i każde odbicie (tak działa dziś `BOUNCE_PAD`). Nie odnawia prąd |
| Upadek w toń | Jak w Otchłani: powrót na ostatni chwyt, −1 serce (Łatwy: bez straty) |
| Logika | Poza `GameplayRuntime` (plik ma już ok. 1400 linii): nowy `ReefSystems` na wzór `TrenchSystems` |
| Tryb Docelowa | Do czasu oprawy pokazuje widoki Basic, więc poziom nigdy nie jest pusty |
| Publikacja | Push do `main` wdraża grę graczom, więc poziom do etapu H jest widoczny tylko w narzędziach (§6) |

---

## 2. Mapa

`Y = 0` na dole, w górę ujemne. Szerokość świata 450.

Zasięgi przy obecnej fizyce (grawitacja 420, opór 1,4 w pionie), strzał prosto w górę:

| Źródło | Prędkość | Wysokość |
| :-- | --: | --: |
| Najmocniejszy strzał | 940 px/s | ok. 365 px |
| Ukwiał / rozdymka | 900 px/s | ok. 345 px |
| Małża-katapulta | 1200 px/s | ok. 515 px |

Zwykły odstęp między chwytami to 190–260 px. Odstępy powyżej 330 px tylko tam, gdzie pomaga małża, prąd albo zwierzę.

| Odcinek | `Y` (dół → góra) | Głębokość | Zawartość |
| :-- | :-- | :-- | :-- |
| **1. Legowisko** (`lair`) | `0 → -4000` | `1350 → 1180 m` | szer. 330 px, w pościgu 370 px, półmrok 0,65 |
| 1A Półka pod sondą | `0 → -500` | | **CP1**, wrak sondy, pierwsza nisza |
| 1B Ściana nor | `-500 → -1500` | | 2 nory + nisza, nauka wabienia i rozżarzania. Sekret w opuszczonej norze |
| 1C Pościg | `-1500 → -3400` | | **CP2** na `-1500`, **CP3** w zatoczce na `-2700`. Kolejno: nory po obu stronach (6 nor), kruszące się półki i dwie drogi, zasłona z 2 kłębami dymu |
| 1D Szczelina | `-3400 → -4000` | | 4 półki, szczelina na `-3950` |
| **2. Skałki** (`rocks`) | `-4000 → -6800` | `1180 → 1000 m` | korytarze 90–150 px, bez mureny |
| 2A Oddech | `-4000 → -4300` | | **CP4**, zawalone wejście |
| 2B Szczeliny | `-4300 → -5000` | | 2 rozwidlenia, kruche półki, sekret |
| 2C Grota Bąbli | `-5000 → -5900` | | szer. 300 px, 3 strefy bąbli |
| 2D Osypisko | `-5900 → -6500` | | **CP5**. Szer. 260 px, 2 serie krabów |
| 2E Okno | `-6500 → -6800` | | półmrok gaśnie, zalew światła |
| **3. Żywy Ogród** (`garden`) | `-6800 → -13000` | `1000 → 650 m` | szer. 360 px |
| 3A Próg światła | `-6800 → -7400` | | **CP6**, 2 ukwiały, bez zagrożeń |
| 3B Rozdymki | `-7400 → -8900` | | nauka, łańcuch 2 i 3, korek |
| 3C Małże | `-8900 → -10700` | | **CP7**. 4 małże, rozwidlenie (szybka i spokojna droga) |
| 3D Żółw | `-10700 → -13000` | | **CP8**. Tor ok. 2600 px, 5 gałęzi do ominięcia |
| **4. Prądy** (`currents`) | `-13000 → -16500` | `650 → 350 m` | szer. 450 px, prawie bez ścian |
| 4A–4B Rzeka | `-13000 → -16000` | | **CP9**; dwa prądy obok siebie, rafa z oknami, 3 odcinki, 2 półki odpoczynku |
| 4C Laguna | `-16000 → -16500` | | **CP10**, spokój |
| **5. Brama Rafy** (`gate`) | `-16500 → -20500` | `350 → 200 m` | jaskinia 410 px, półcień 0,55 |
| 5A Wejście w cień | `-16500 → -17000` | | w głębi czerwona lampka |
| 5B Gardziel | `-17000 → -18200` | | **CP11**. 3 nory, 1 rozdymka |
| 5C Arena | `-18200 → -19300` | | **CP12**. Wolna murena, 3 fazy (układ w §3.1) |
| 5D Wielki prąd | `-19300 → -20500` | | scenka, wylot |

* **Punkty kontrolne:** 12 (CP1 = start).
* **Krewetki:** 31 (5 / 7 / 10 / 5 / 4). Sekrety: 2. Bez nich poziom musi być przechodni.
* **Upadek w toń:** pasy `abyss` w Prądach oraz w tunelu żółwia. W pozostałych sekcjach spada się na niższą półkę.
* Mapa jest w ostatecznych współrzędnych, bez mechanizmu szczelin z Poziomu 1. Sekcje mają osobne pliki, więc wydłużenie jednej wymaga przesunięcia stałej początku następnych: każdy plik dostaje swoje `Y0`.

---

## 3. Mechaniki i logika

### 3.1. Murena (`game/moray/`)

**Wybór celu** — czysta funkcja `brightestLight(runtimeLights, hides, reach)`:

| Światło | Siła |
| :-- | :-- |
| Rozbłysk po strzale (istniejący `flashes` w `TrenchSystems`, żyje 2,5 s) | `3 × flashStrength(wiek)` |
| Oktuś | `1` |
| Oktuś w kryjówce | `0` |

Rozbłysk **nie** jest zasłaniany przez kryjówkę. Światła dekoracyjne z mapy się nie liczą. Gdy nic nie świeci, murena czeka.

**Nory (`MorayBurrows`, odcinki 1B, 1C–1D i 5B).** Jeden wspólny mózg dla wszystkich nor, żeby nigdy nie atakowały dwie naraz.

| Faza | Czas | Opis |
| :-- | --: | :-- |
| `prowl` | 1,6–2,2 s | nic nie rani |
| `telegraph` | 0,85 s | oczy w norze najbliższej światłu (maks. 260 px w pionie), **cel ustalony** |
| `strike` | 0,20 s | głowa leci do celu, najdalej do przeciwległej ściany; paszcza rani (−1) |
| `hold` | 0,40 s | paszcza zamknięta, nie rani |
| `retreat` | 0,60 s | powrót |

Głowa to kapsuła `HAZARD` tylko w `strike`. Trafienie bohatera przyssanego odrzuca go od ściany do środka kanionu, nie w paszczę.

**Rozżarzanie (`GlowUp`, wszędzie, gdzie poluje murena).** Czysta logika, jedna dla nor, pościgu i areny.

* Kotwica = miejsce, w którym bohater się przyczepił. Licznik postoju rośnie, dopóki bohater jest do 90 px od kotwicy, także gdy podskakuje w miejscu.
* 0–1,2 s: nic. 1,2–2,6 s: poświata rośnie do ×1,5, plamki pulsują coraz szybciej. 2,6 s: pełne rozżarzenie (siła światła `4`, więcej niż rozbłysk) → murena przerywa `prowl` lub `circle` i od razu ostrzega (`telegraph` / `aim`, minimum 0,6 s nadal obowiązuje).
* Oddalenie o ponad 90 px zeruje licznik w 0,2 s. W kryjówce licznik rośnie 3× wolniej. W snopie słońca stoi.
* Trwająca podpowiedź, scenka i `waiting` nie liczą czasu.

**Pościg (`MorayChase`, odcinek 1C i 1D).** Nie ma ściany śmierci. Murena to nory + ślad.

* `trail`: wysokość mureny w tunelu za ścianą. Goni gracza z prędkością 120 px/s, najbliżej 140 px pod nim, a gdy jest dalej niż 420 px, przyspiesza do 260 px/s. Spokojne tempo skakania to ok. 170 px/s.
* Atakuje z nory najbliższej światłu, ale tylko tej, do której dopłynęła. Kto jest szybki, ma nory za sobą. Kto zwleka, ma je obok siebie.
* Przerwa między atakami: 1,5 s przy dystansie 420 px → 0,7 s przy 140 px.
* Półka w torze uderzenia rozpada się po 0,25 s (istniejący `CrumbleFloor`, wywołany z zewnątrz), nie wraca do restartu. Półki `essential` są niezniszczalne.
* Trafienie: −1 serce i wyrzut **w górę** 620 px/s w stronę środka kanału. Trudny: `'caught'`.
* Cień cielska przed kamerą i czerwony puls obroży: tylko widok, bez kolizji.
* Restart z CP3: `trail` startuje 420 px niżej, murena rusza dopiero po pierwszym strzale.

**Swobodna (`MorayHunter`, odcinek 5C).** Głowa z kapsułą paszczy i ciałem jako śladem pozycji (tylko widok, bez kolizji).

| Faza | Czas | Opis |
| :-- | --: | :-- |
| `circle` | 1,4 s | krąży 200–260 px od celu, 220 px/s, zawsze w obrębie ekranu |
| `aim` | 0,75 s | zatrzymuje się, pokazuje linię ataku, cel ustalony |
| `lunge` | maks. 0,65 s | 900 px/s po prostej, 120 px za cel |
| `recover` | 1,1 s | zawraca, nie rani |

* Złapanie: −1 serce i odrzut. Trudny: koniec podejścia (`FailReason 'caught'`). Utrata ostatniego serca od paszczy też pokazuje „Złapana przez murenę!”.
* Nigdy nie wchodzi w ściany (przesuwanie celu do wnętrza kanału) ani w jasne strefy (`brightZones`). Atak zatrzymuje się na ich krawędzi.
* Obudzenie i koniec sterowane skryptem (`morayWake`, `morayLeave`).
* Brak widocznego światła przez 3 s: murena wraca na środek kanionu. Kryjówka nie jest rozwiązaniem na stałe, bo po 6 s w tej samej kryjówce krąży bliżej, ale nie atakuje na ślepo.

**Arena (`CrackedRoof` + `ArenaPhases`, odcinek 5C).** Szer. 410 px, wys. ok. 850 px. Pęknięcia są po kolei: świeci tylko aktywne.

Zmiany wobec prototypu, które zamykają sposób „przyklej się, naciągnij, strzel”:

* **W pęknięcie wciąga tylko rozbłysk** (do 110 px), nigdy sam bohater. Atak w bohatera na półce trafia w półkę.
* Świeży rozbłysk skraca `circle` do 0,4 s, żeby przynęta nie gasła, zanim murena ruszy.
* Półka trafiona `lunge` pęka po 0,25 s i odrasta po 5 s. Na raz najwyżej dwie. Dno i zawsze jeden chwyt w zasięgu skoku zostają.
* Działa `GlowUp`.

| Faza | Pęknięcie i chwyty | Murena | Nowość |
| :-- | :-- | :-- | :-- |
| ① | Lewa ściana, `y ≈ -300` od dna, półka 70 px pod nim | `circle` 1,4 s, 1 atak | nauka, kruszenie półek |
| ② | Prawa ściana, `y ≈ -600`. Najbliższa półka 200 px dalej, poniżej rozdymka 60–80 px od ściany | `circle` ×0,9, **seria 2 ataków**: rozbłysk, potem 0,6 s i bohater. Potem `recover` 1,1 s | **ryk** po co drugiej serii |
| ③ | Środek sklepienia, dwa chwyty od spodu 170–190 px na boki, bez przyczepności bliżej | `circle` ×0,8, seria 2 ataków, ryk po każdej serii | `BubbleZone` na całą arenę: ciążenie w górę |

* **Ryk (`roar`):** 0,8 s ostrzeżenia w miejscu → pierścień 480 px/s o grubości 40 px. Bohater `ATTACHED` w pierścieniu zostaje odczepiony z prędkością 260 px/s od mureny i nie może się przyssać przez 0,25 s. Bez utraty serca. Nigdy nie nakłada się na `aim` ani `lunge`.
* **Przejście ② → ③:** oszołomienie 2,4 s, wstrząs, bąble z dna przez 1,2 s jako zapowiedź, dopiero potem strefa działa. Murena rusza po pierwszym strzale gracza.
* Rozbite pęknięcie tworzy trwały snop słońca ok. 90 px, w którym bohater jest bezpieczny. Snop nie obejmuje następnego pęknięcia ani chwytów przy nim. W ③ oba snopy zostają jako miejsca na oddech.
* Uderzenie w pęknięcie: oszołomienie 1,6 s, błysk i przechył kamery (§5).
* Po trzecim: `morayLeave`, sklepienie znika, obroża odpada, rusza wielki prąd.
* Porażka cofa do CP12 i odtwarza całość. Starcie powinno trwać 50–75 s.

**Sprawiedliwość:** `telegraph` i `aim` mają twarde minimum 0,6 s, niezależnie od poziomu trudności. Oba zatrzymują się przy pauzie i zwalniają razem ze światem przy celowaniu.

### 3.2. Kryjówki (`HideZone`)

Prostokąt lub koło, `kind: 'niche' | 'smoke'`. Bohater jest ukryty, gdy jego środek jest w środku. `hidden` wygasza jego aurę do 35 % promienia (sygnał dla gracza, że działa) przez istniejącą skalę aury. Dym kominów to `HideZone` bez siły. Szczelina kończąca ucieczkę to też nisza. Kominy z prądem z Poziomu 2 zostają osobną mechaniką i tu się nie pojawiają.

### 3.3. Rozdymka (`Pufferfish`)

`calm` → `inflating` 0,25 s → `inflated` 3,0 s → `warning` 0,6 s (drży, nadal odbija) → `deflating` 0,4 s.

* Wyzwalacz: bohater bliżej niż 85 px albo rozbłysk bliżej niż 140 px. Ponowny rozbłysk w stanie `inflated` odnawia czas.
* Spokojna: promień 14, bez kolizji. Nadęta: `BOUNCE_PAD`, promień 38, odbicie 900 px/s. Rośnięcie wypycha bohatera, nie zakleszcza go.
* Wariant `cork`: na początku nadęta, zatyka przejście, kurczy się po 2 s bez rozbłysku w pobliżu. Obok jest zawsze półka do czekania.

### 3.4. Małża-katapulta (`ClamCatapult`)

Dno jest `SAFE_STICKY`. Po przyssaniu: 0,75 s drżenia → wystrzał 1200 px/s wzdłuż `dir` → 1,2 s zamknięta → otwarta. Strzał gracza przed upływem 0,75 s działa normalnie. Wystrzał nie zużywa atramentu, ustawia prędkość tak jak odbicie i na 0,15 s blokuje przyssanie. Widok rysuje kropki przewidywanego lotu przez istniejące `physics.predict`.

### 3.5. Jazda na zwierzętach (`RideAnimal`)

Nowa klasa z torem łamanym (`points`, stała prędkość, wygładzone zakręty). `MovingPlatform` zna tylko odcinek z `from` do `to`, więc go nie rozszerzamy. Przenoszenie bohatera korzysta z tego samego wzorca `delta` co hak i meduza.

| | Żółw | Manta |
| :-- | :-- | :-- |
| Start | gdy bohater wsiądzie | zawsze w ruchu |
| Tor | w jedną stronę | pętla |
| Prędkość | 95 px/s | 130 px/s |
| Bez pasażera | w wodzie stoi; gdy bohater się przyczepi, płynie na miejsce spotkania przy jego półce (w dół 160 px/s) | płynie dalej |
| Grzbiet | 76 × 18 px, `SAFE_STICKY` | 100 × 14 px, `SAFE_STICKY` |

* Zwierzę nie zderza się ze ścianami, więc test mapy sprawdza prześwit wzdłuż toru.
* Zakleszczenie: gdy ściana dotknie pasażera, zsuwa go, bez obrażeń.
* W tunelu żółwia jest tylko jedna mała półka przy każdym jeżowcu (co 420 px). Jeżowiec jest szerszy niż skorupa, więc trzeba zeskoczyć; chybienie to upadek na ostatnią półkę i −1 serce.

### 3.6. Prądy (`StreamZone`)

Dotychczasowe strefy dodają stałą siłę o ostrej krawędzi. To daje szarpnięcie i prędkości trudne do przewidzenia (siła 680 px/s² to ok. 380 px/s w bok). Prąd dostaje **prędkość nurtu** jako parametr.

* Dane: `points` (łamana), `halfWidth` 60, `speed` 300–520 px/s, `edge` 18 px.
* Wewnątrz: `a = k · w · (v_nurtu + v_do_środka − v)`, gdzie `k = 4 1/s`, a `w` rośnie od 0 do 1 na szerokości `edge`. Grawitacja jest skalowana przez `1 − w`.
* **Po strzale** bohatera `k` spada do 0,8 na 0,35 s i wraca płynnie. Dzięki temu da się wyskoczyć w bok.
* Nowy rodzaj `ForceZone` w `PhysicsWorld` (`kind: 'stream'`). Zmienia `integrateVelocity`, z którego korzystają `step` i `predict`, więc podgląd strzału zgadza się sam. `predict` musi dostać czas osłabienia `k` jako parametr.
* Nakładające się prądy: działa ten o większym `w`, nie suma.
* Wielki prąd na końcu to ten sam mechanizm: 660 px/s, szerokość całego kanału.

### 3.7. Woda z bąblami (`BubbleZone`)

* Prostokąt, w którym ciążenie działa w górę z tą samą siłą. Technicznie to istniejąca strefa `directional` z przyspieszeniem −840 px/s² (840 − 420 = 420 w górę), więc `step` i `predict` już ją rozumieją i nie zmieniamy fizyki.
* Stan zależy tylko od miejsca, więc restart nie wymaga niczego. Na arenie strefę włącza faza ③.
* Chwyt od spodu półki działa już dziś. Do sprawdzenia: spoczynek bohatera na suficie, `PlayerView` (macki w górę), upadek w toń liczony wzdłuż ciążenia, `launchPlayer`.
* Wejście w strefę musi mieć po obu stronach chwyt albo ścianę. Na granicy bohater nie może utknąć: test puszcza ciało swobodnie z siatki punktów i sprawdza, że zawsze kończy przy chwycie.

### 3.8. Kraby, skrzydlice, jeżowce

* **Kraby:** istniejący `FallingRock` z nowym `kind: 'crab'`. Seria to kilka wpisów z różnym `offset`. Ostrzeżenie 0,8 s, prędkość 420 px/s przez nowe opcjonalne pole `speed`.
* **Kruche półki (Skałki):** istniejący `CrumbleFloor`.
* **Skrzydlice:** istniejący `PatrolEnemy`, promień 20, 45 px/s.
* **Jeżowce i ogniste koralowce:** zwykłe bryły `HAZARD`.

---

## 4. Pliki

```
src/game/moray/     lightHunt.ts  GlowUp.ts  MorayBurrows.ts  MorayChase.ts  MorayHunter.ts  CrackedRoof.ts
                    ArenaPhases.ts  Roar.ts  morayConstants.ts
src/game/reef/      ReefSystems.ts  HideZone.ts  Pufferfish.ts  ClamCatapult.ts
                    RideAnimal.ts  polyline.ts  reefConstants.ts
src/physics/        streamForce.ts            (+ rodzaj 'stream' w PhysicsWorld i types)
src/render/world/   MorayGreyboxView.ts  ReefGreyboxView.ts  StreamView.ts
src/levels/level3-rafa/
  index.ts  Level3Reef.ts  playtests.ts
  data/     level3Map.ts (składa)  level3Lair.ts  level3Rocks.ts  level3Garden.ts  level3Currents.ts
            level3Gate.ts  level3Script.ts
  polygon/  ReefPolygon.ts            — stanowisko do prób mechanik
```

**`ReefSystems`** (tworzony, gdy poziom ma któreś z pól poniżej): `update`, `onLaunch(origin)`, `onAttached(collider)`, `onDetached`, `onHit`, `reset`, `carry(collider)`. `GameplayRuntime` tylko przekazuje te zdarzenia.

**`LevelDef`** dostaje opcjonalne pola: `hides`, `moray { burrows, chase, hunters, brightZones, cracks }, bubbles`, `puffers`, `clams`, `rides`, `streams`. Istniejące `darkness`, `lights`, `rocks`, `enemies`, `abyss`, `zones` zostają bez zmian.

**Uwaga:** rozbłyski i ciemność są w `TrenchSystems`. Powstaje on tylko wtedy, gdy poziom ma ciemność, światła itp. Poziom 3 ma ciemność w Legowisku, Skałkach i Bramie, więc warunek jest spełniony, ale poligon mechanik też musi ją zdefiniować.

**Skrypt**, nowe akcje: `probeCrash`, `morayWake`, `morayLeave`. Reszta (`darkness`, `aura`, `controls`, `cameraPan`, `zoom`, `shake`, `tip`, `launchPlayer`, `fade`, `complete`) istnieje.

| Wyzwalacz | Kroki |
| :-- | :-- |
| Start | blokada sterowania → sonda wjeżdża z dołu → `probeCrash` (błysk, wstrząs, ciemność) → bohater na półce → oddanie sterowania, razem ≤ 5 s, do pominięcia |
| Pierwsza nora | dymek (raz): „Murena atakuje światło. Strzel i leć dalej!” |
| Pierwsze rozżarzenie | dymek (raz): „Gdy stoisz, świecisz coraz mocniej. Ruszaj!” |
| CP2 `-1500` | wstrząs, `morayWake` pościgu |
| Szczelina `-3950` | zwolnienie czasu 0,5 s, uderzenie, zawalone wejście (drzwi), murena znika, ≤ 2 s |
| Grota Bąbli | dymek (raz): „Bąble niosą w górę” |
| `-6600` | `darkness → 0`, zalew światła |
| `-16700` | półcień wraca, w głębi czerwona lampka |
| CP12 | `morayWake`, lekkie oddalenie kamery, dymek (raz): „Zwab ją pod popękane sklepienie!” |
| Trzecie pęknięcie | `morayLeave`, drzwi sklepienia, `darkness → 0`, scenka ≤ 4 s |
| Drugie pęknięcie | bąble z dna, `BubbleZone` areny, dymek (raz): „Ciążenie w górę! Strzelaj, mijając pęknięcie” |
| Pierwsza rozdymka / małża / prąd | po jednym dymku (raz) |
| `-19500` | wielki prąd, blokada sterowania, zanikanie, `complete` |

Restart z punktu kontrolnego powtarza skutki wcześniejszych akcji natychmiast (`instant`). Trzeba to sprawdzić osobno dla CP2, CP3 i CP12 (murena rusza dopiero po pierwszym strzale), CP4 (zawalone wejście, mureny nie ma), CP6 (jasno) i CP11 (znów ciemno).

---

## 5. Widoki Basic

Płaskie kolory, bez ozdób, ale **ostrzeżenia i granice stref są pełne**, bo należą do mechaniki.

| Element | Wygląd w Basic |
| :-- | :-- |
| Murena | zielona kapsuła głowy + łańcuch kółek. Oczy żółte w ostrzeżeniu, paszcza czerwona **tylko gdy rani** |
| Pęknięcie sklepienia | jasna pajęczyna kresek, pulsuje, gdy rozbłysk jest w zasięgu 110 px |
| Snop słońca | jasny półprzezroczysty pas z wyraźną krawędzią |
| Linia ataku | przerywana, jaśnieje w czasie `aim` |
| Kryjówka | nisza: jasna ramka; dym: szare koło z wyraźną krawędzią. Ukryty bohater jest przygaszony |
| Rozdymka | małe żółte kółko → duże limonkowe, miga przed skurczeniem |
| Małża | dwie turkusowe łopatki, strzałka kierunku, kropki lotu |
| Żółw, manta | zielony / niebieski kształt z jasną krawędzią grzbietu, cienka linia toru |
| Prąd | półprzezroczysta wstęga, kreski płynące z prędkością nurtu |
| Kraby | pomarańczowe kółka, tor jak przy spadających skałach |

| Rozżarzanie | rosnąca poświata i pierścień wokół bohatera, który się domyka i miga |
| Ryk | rozwarta paszcza, drżący okrąg, potem jasny pierścień biegnący przez arenę |
| Bąble | jasne tło strefy, kółka płynące w górę, wyraźna krawędź |
| Pękająca półka | miga na pomarańczowo, znika; na arenie wraca jako obrys, potem pełna |

**Efekty ekranu** (`scenes/gameplay/ScreenFx`, działają w obu trybach grafiki):

| Efekt | Gdzie | Wartości |
| :-- | :-- | :-- |
| Błysk słońca | rozbite pęknięcie | ciepła biel, szczyt 45 %, 0,35 s; trzecie pęknięcie 80 %, 0,8 s |
| Zalew światła | wejście do Ogrodu | biel 80 % → 0 w 1,0 s |
| Puls obroży | Legowisko, Brama | czerwony 12 %, sylwetka mureny, 0,3 s, tylko przy ruchu mureny między norami |
| Przechył | arena po uderzeniu | ±5°, wraca w 1,5 s; tylko obraz, ciążenie i kierunek strzału przeliczane jak przy obrocie w Poziomie 2 |
| Fala | ryk | w Basic sam pierścień, w Docelowej zniekształcenie wody |

Najwyżej 1 błysk na 2 s, nigdy w czasie `telegraph` i `aim`. Przy ograniczonym ruchu: rozjaśnienie do 20 % bez skoku, bez przechyłu i zniekształceń.

Widoki rejestrujemy w `ViewSlots` jako `greybox`. W trybie Docelowa pokazują się te same, dopóki nie powstanie oprawa.

---

## 6. Podłączenie do gry

* **Rejestr:** `level3-rafa` przestaje być zaślepką i staje się modułem z `sectionCount: 5`, `polygon`, `playtests`. `Level3Reef` jest podklasą `StageScene` na wzór `Level2Trench`; wspólny kod ciemności przenosimy z `Level2Trench` do pomocnika, zamiast go kopiować.
* **Widoczność przed premierą:** nowe pole `LevelModule.preview`. Poziom z `preview: true` i `available: false` jest dostępny w Playground, liście testów i przez hash `#level3`, ale na mapie poziomów nadal ma „wkrótce”. `PlaytestScene` sprawdza dziś tylko `available`.
* **Etap H** ustawia `available: true`. Kto wcześniej ukończył Poziom 2, ma `level3-rafa` zapisany jako odblokowany, więc otworzy mu się sam. Ranking działa bez zmian po stronie serwera (`courseVersion` = 1).
* **Teksty** (`i18n`, PL i EN): nazwy pięciu sekcji, dymki, `level3_complete`, `level3_fail_caught`, sekret, klawisze.
* **Pozostałości mureny w Poziomie 2** (decyzja użytkownika z 2026-12-19): usuwamy scenkę owinięcia masztu i `MorayCutsceneView` razem z akcją `moray`. Usuwamy też błysk obroży w Otchłani, chyba że użytkownik zechce go zostawić jako zapowiedź (§9). Stary pościg z wyglądem `moray` (`BulkheadChase`, `ChaseView`, `MORAY_*`, `moraryChase.test.ts`) usuwamy, jeżeli nic go już nie używa.

---

## 7. Testy

**Jednostkowe (Vitest):**

- [x] `lightHunt`: rozbłysk wygrywa z Oktusiem, kryjówka go ukrywa, ale nie ukrywa rozbłysku; brak światła = brak celu.
- [x] `MorayBurrows`: jedna nora naraz, cel nie zmienia się po ostrzeżeniu, rani tylko w `strike`, minimum 0,6 s na Trudnym.
- [x] `MorayHunter`: nie wchodzi w ściany ani w jasne strefy, po chybieniu ma `recover`, złapanie zależnie od trudności.
- [x] `CrackedRoof`: rozbłysk do 110 px kieruje atak w pęknięcie, dalszy nie; trzecie otwiera wyjście; restart odtwarza wszystkie.
- [x] `GlowUp`: rośnie tylko przy postoju, podskok w miejscu nie zeruje, kryjówka zwalnia, słońce zatrzymuje, atak zachowuje minimum 0,6 s.
- [x] `MorayChase`: bot skaczący spokojnie (co 1,4 s) przechodzi, bot stojący 4 s na każdej półce dostaje trafienie; nigdy nie niszczy półek `essential`; restart z CP3.
- [x] `CrackedRoof` v2: bohater siedzący przy pęknięciu **nie** ściąga ataku w skałę, rozbłysk tak; pęknięcia tylko po kolei.
- [x] `ArenaPhases`: siedzenie na jednej półce przez 20 s kończy się trafieniem w każdej fazie; ② i ③ nie da się wygrać samymi strzałami z chwytu; każdą fazę da się wygrać.
- [x] `Roar`: strąca tylko przyczepionego, nie nakłada się na atak, nie zabiera serca.
- [x] `BubbleZone`: spoczynek na suficie, `predict` = symulacja na granicy, brak miejsc bez wyjścia.
- [x] `Pufferfish`: wyzwalacze, odnowienie rozbłyskiem, brak zakleszczenia przy rośnięciu.
- [x] `ClamCatapult`: wystrzał po czasie, wcześniejszy strzał gracza, brak ponownego przyssania.
- [x] `RideAnimal`: przeniesienie bohatera bez dryfu, czekanie i powrót żółwia, pętla manty.
- [x] `StreamZone`: prędkość dąży do nurtu, miękka krawędź, wyskok w bok możliwy przy każdej prędkości, `predict` zgadza się z symulacją.
- [x] `ReefSystems.reset`: po restarcie stan początkowy.

**Mapa:** `validateLevel` plus reguły poziomu: 12 punktów kontrolnych na przyczepnych półkach poza zasięgiem zagrożeń; prześwit wzdłuż torów zwierząt; każda małża (symulacja `predict`) i koniec każdego prądu prowadzi do chwytu lub następnego prądu; pościg ma zawsze drogę z samych półek `essential`; pierwsze pęknięcie ma chwyt w zasięgu wabienia, drugie i trzecie go nie mają, ale z chwytów wokół da się koło nich przelecieć (`predict`); chwyty przy pęknięciach leżą poza snopami słońca; kraby nie lecą przez punkty kontrolne.

**Boty i testy w przeglądarce:** boty nie znają wabienia, jazdy ani prądów. Przy Poziomie 2 użytkownik wziął je na siebie; zakładam to samo i ich nie rozbudowuję. Zmiana w `PhysicsWorld` wymaga jednak uruchomienia `npm run test:slow` dla Poziomów 1 i 2, żeby sprawdzić, że nic się nie zepsuło.

---

## 8. Etapy

Po każdym etapie: `npm run typecheck`, `npm test`, wpis w liście testów, merge do `main` (poziom wciąż ukryty).

**A. Szkielet**
- [x] Moduł, scena, pięć pustych sekcji z półkami, ciemność w Legowisku, `preview`, poligon mechanik.
- [x] Metadane Poziomu 2: koniec na `1350 m`.

**B. Prototyp mureny** (poligon) — *punkt decyzji*
- [x] `lightHunt`, `HideZone`, `MorayBurrows`, `MorayHunter`, `CrackedRoof`, widok.
- [x] Test 1: ściana z 3 norami. Test 2: arena z wolną mureną i trzema pęknięciami. Arena to finał poziomu, więc sprawdzamy ją jako pierwszą.
- [x] **Pytanie do sprawdzenia w grze:** czy gracz sam zauważa, że murena uderza w miejsce strzału, i czy wabienie daje satysfakcję. *Odpowiedź (2026-12-22): fajne, ale arena za prosta; pościg do wydłużenia.*

**B2. Murena wersja 2** (poligon) — *punkt decyzji*
- [x] `GlowUp` w norach i na arenie; poświata, pierścień, dymek.
- [x] Arena w trzech fazach: tylko rozbłysk wabi, pękające półki, seria ataków, `Roar`, `BubbleZone`, prosta rozdymka-odbijak (docelowe zachowanie w etapie E).
- [x] `MorayChase` na odcinku ok. 1900 px w miejsce ściany nor.
- [x] Mała Grota Bąbli jako osobne stanowisko, żeby faza ③ nie była pierwszym spotkaniem.
- [x] `ScreenFx`: błysk słońca, przechył. Jaśniejszy półmrok.
- [x] Testy w liście: „Pościg”, „Arena w trzech fazach”, „Grota Bąbli”.
- [ ] **Pytanie do sprawdzenia w grze:** czy da się jeszcze wygrać, stojąc w miejscu, czy presja jest fajna, a nie męcząca, i czy odwrócone ciążenie jest zrozumiałe.

**C. Prototyp prądów** (poligon) — *punkt decyzji*
- [x] `StreamZone`, widok, `test:slow`.
- [x] Test: 5 prądów w jednym ciągu (łagodny, krzyżujące się, szybki z bramą koralowców).
- [ ] **Pytanie do sprawdzenia w grze:** czy przeskoki są płynne i czy wiadomo, kiedy przeskoczyć do następnego prądu.

**D. Legowisko i Skałki** — mapa 1A–1D i 2A–2E, dopracowany pościg, Grota Bąbli, kraby, kruche półki, scenki, dymek, 2 sekrety, testy obu sekcji.

**E. Żywy Ogród**
- [x] `Pufferfish`, `ClamCatapult`, `RideAnimal` (żółw), każda najpierw w poligonie.
- [x] Mapa 3A–3D, skrzydlice, test sekcji.

**F. Prądy** — mapa 4A–4C, manta, test sekcji.

**G. Brama Rafy** — mapa 5A–5D, starcie na docelowym układzie, scenka odejścia, wielki prąd i zakończenie, test sekcji.

**H. Całość i premiera w Basic**
- [x] Trudności (tabela niżej), krewetki, teksty EN, dźwięki zastępcze z istniejących.
- [x] Usunięcie mureny z Poziomu 2.
- [ ] Test całego poziomu na telefonie, pomiar czasu przejścia i płynności.
- [ ] Po zgodzie użytkownika: `available: true`.

| | Łatwy | Normalny | Trudny |
| :-- | :-- | :-- | :-- |
| Ostrzeżenia mureny | ×1,3 | ×1 | ×0,85 (min. 0,6 s) |
| Przerwy mureny | ×1,3 | ×1 | ×0,8 |
| Pełne rozżarzenie | 3,6 s | 2,6 s | 2,1 s |
| Drugi atak w serii | dopiero w ③ | ② i ③ | ② i ③ |
| Prędkość pościgu | ×0,8 | ×1 | ×1,15 |
| Paszcza mureny w pościgu i na arenie | −1 serce | −1 serce | koniec podejścia |
| Rozdymka nadęta | 4,0 s | 3,0 s | 2,4 s |
| Przerwy w seriach krabów | ×1,3 | ×1 | ×0,85 |

Prędkości prądów, żółwia i manty są takie same na każdym poziomie, bo gracz uczy się ich na wyczucie.

**Różnice względem planu (po budowie):**
- Poligon zawiera tylko arenę. Pozostałe mechaniki sprawdza się w poziomie, od punktu kontrolnego, przy którym się pojawiają.
- Zamiast trzech stref bąbli w Grocie są dwie.
- Po teście gracza tunel żółwia jest przerobiony: bez bocznych półek i bez przeskakiwania jeżowców, tylko „półka, skorupa, półka”. To jedyny odcinek bez drogi z samych półek, więc boty go pomijają, a przejazd sprawdza `level3Play.test.ts`.
- Murena w pościgu, gdy nie ma nory pod bohaterem, wybija się prosto ze ściany na swojej wysokości.
- Po teście gracza Prądy to jedna „rzeka”: dwa prądy, jeżowce zatykają raz jeden, raz drugi, a przeskakuje się przez okna w rafie. Trafienie w prądzie cofa na ostatnią półkę (−1 serce). Manta i ryba z tej sekcji wypadły. Przejście sprawdza `level3River.slow.test.ts`.
- W Otchłani Poziomu 2 został daleki błysk obroży, scenka mureny przy maszcie jest usunięta.

**Wpisy w liście testów:** `feature` (Basic): nory, wolna murena, prądy, rozdymki, małże, żółw. `stage`: pięć sekcji i cały poziom; do czasu oprawy z dopiskiem, że Docelowa wygląda jak Basic.

---

## 9. Ryzyka i otwarte sprawy

| Ryzyko | Co robimy |
| :-- | :-- |
| Gracz nie rozumie, że strzał wabi murenę | Pierwsza nora jest w układzie, w którym chybienie widać z bliska. Jeżeli nie wystarczy: ślad łączący oczy z rozbłyskiem |
| Starcie jest niejasne albo za długie | Prototyp areny w etapie B. Jeżeli gracz nie wie, co robić: jaśniejsze pęknięcia; jeżeli trwa za długo: dwa pęknięcia zamiast trzech |
| Druga walka powtarza pierwszą | W Legowisku tylko ucieczka, pęknięcia pojawiają się dopiero w finale |
| Gracz przeczekuje wszystko w kryjówce lub na półce | `GlowUp`, w kryjówce 3× wolniejszy, ale nie zatrzymany |
| Presja męczy zamiast bawić | Działa tylko na terenie mureny (ok. 1/4 poziomu), punkt kontrolny w połowie pościgu, Łatwy wyraźnie wolniejszy |
| Faza ③ myli gracza | Grota Bąbli uczy wcześniej na spokojnie; jeżeli to nie wystarczy, faza ③ zostaje bez drugiego ataku |
| Przechył kamery przeszkadza w celowaniu | Tylko w czasie oszołomienia mureny; do usunięcia bez wpływu na resztę |
| Długi lot nudzi albo gubi kamerę | Każdy lot ma decyzję co 1–1,5 s; kamera patrzy przed siebie zgodnie z nurtem |
| Zmiana fizyki psuje Poziomy 1–2 | Nowy rodzaj strefy zamiast zmiany istniejących, `test:slow` w etapie C |
| Za dużo nowości naraz | Poziom ma ok. 10 nowych mechanik, dlatego najpierw poligon. Jeżeli któraś nie zadziała w poligonie, wypada: najłatwiej usunąć mantę, potem korek z rozdymki |

**Do decyzji użytkownika, bez blokowania prac:** czy zostawić w Otchłani Poziomu 2 daleki błysk obroży jako zapowiedź mureny. Propozycja: **zostawić** i usunąć tylko scenkę przy maszcie. Ładnie zapowiada Poziom 3, ale odbiega od wcześniejszej decyzji o usunięciu wszystkiego.

**Poza planem:** oprawa Docelowa, `MorayRig`, muzyka i docelowe dźwięki, wpis w Studio, Poziom 4.
