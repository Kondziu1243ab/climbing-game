# 13 — Poziom 3 „Rafa Koralowa” w grafice Basic

> **Status:** plan do realizacji (2026-12-22). Kodu jeszcze nie ma.
> **Design:** [`designs/level3-rafa/`](../designs/level3-rafa/opis-fabuly-poziomu.md) (wersja 3). Design mówi *co i dlaczego*, ten plan *jak i z jakimi liczbami*.
> **Zastępuje:** [`08`](08-poziom2-przebudowa-trzy-sekcje.md) §4 (Legowisko Mureny jako trzecia sekcja Poziomu 2).
> **Zakres:** cały poziom grywalny w Basic. Oprawa Docelowa, rysunki i muzyka dostaną osobny plan.
> Wszystkie liczby to **punkt startowy do strojenia** w grze.

---

## 1. Decyzje

| Temat | Decyzja |
| :-- | :-- |
| Sekcje | 5: Legowisko Mureny, Skałki, Żywy Ogród, Prądy i Wiry, Brama Rafy |
| Murena | Na początku (krótko) i w finale (starcie). Trzy środkowe sekcje bez niej — pomysł użytkownika z 2026-12-22 |
| Głębokość | `1350 → 200 m`. Koniec Poziomu 2 w metadanych zmienia się z `1000` na `1350` (mapa Poziomu 2 już tam kończy) |
| Długość | ok. 23 800 px, 13 punktów kontrolnych. Dla porównania Poziom 2 w grze: ok. 21 550 px i 11 punktów. Cel 5–6 minut |
| Kolejność prac | Najpierw dwa prototypy: **murena** i **prądy z wirem**. Od nich zależy, czy poziom jest fajny. Mapę budujemy dopiero po ich akceptacji |
| Finał | Starcie, nie pościg: gracz wabi murenę, żeby sama rozbiła sklepienie w 3 miejscach. Nie ma paska życia ani zadawania obrażeń |
| Atrament | Odnawia go każdy chwyt i każde odbicie (tak działa dziś `BOUNCE_PAD`). Nie odnawia prąd ani wir |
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
| **1. Legowisko** (`lair`) | `0 → -3800` | `1350 → 1180 m` | szer. 330 px, od D 410 px |
| 1A Półka pod sondą | `0 → -600` | | wrak sondy, pierwsza nisza, krewetka |
| 1B Ściana nor | `-600 → -2000` | | 2 nory + nisza, potem 3 nory i 2 kominy z dymem. **CP2** na `-1200` |
| 1C Przejazd cielska | `-2000 → -2900` | | 2 przejazdy, między nimi nisza. Sekret w opuszczonej norze |
| 1D Ucieczka | `-2900 → -3800` | | **CP3**. Wolna murena, 4 półki, 1 kłąb dymu, szczelina na `-3750` |
| **2. Skałki** (`rocks`) | `-3800 → -7000` | `1180 → 1000 m` | korytarze 90–150 px, bez mureny |
| 2A Oddech | `-3800 → -4300` | | **CP4**, zawalone wejście |
| 2B Labirynt | `-4300 → -5800` | | 3 rozwidlenia, kruche półki, sekret |
| 2C Osypisko | `-5800 → -6700` | | **CP5**. Szer. 260 px, 3 serie krabów |
| 2D Okno | `-6700 → -7000` | | ciemność gaśnie |
| **3. Żywy Ogród** (`garden`) | `-7000 → -13400` | `1000 → 650 m` | szer. 360 px |
| 3A Próg światła | `-7000 → -7700` | | **CP6**, 2 ukwiały, bez zagrożeń |
| 3B Rozdymki | `-7700 → -9300` | | nauka, łańcuch 2 i 3, korek |
| 3C Małże | `-9300 → -11100` | | **CP7**. 4 małże, rozwidlenie (szybka i spokojna droga) |
| 3D Żółw | `-11100 → -13400` | | **CP8**. Tor ok. 2600 px, 5 gałęzi do ominięcia |
| **4. Prądy i Wiry** (`currents`) | `-13400 → -19800` | `650 → 350 m` | szer. 450 px, prawie bez ścian |
| 4A Pierwszy nurt | `-13400 → -14300` | | **CP9**, 1 łagodny prąd |
| 4B Autostrada | `-14300 → -16500` | | 5 prądów, 1 manta |
| 4C Pierwszy wir | `-16500 → -17700` | | **CP10**. 1 wir z półkami dookoła, potem para |
| 4D Korona wirów | `-17700 → -19300` | | 3 wiry, 2 serie krabów, 2 nisze |
| 4E Laguna | `-19300 → -19800` | | **CP11**, spokój |
| **5. Brama Rafy** (`gate`) | `-19800 → -23800` | `350 → 200 m` | jaskinia 410 px |
| 5A Wejście w cień | `-19800 → -20400` | | ciemność wraca |
| 5B Gardziel | `-20400 → -21800` | | **CP12**. 3 nory, 1 rozdymka, 1 wir |
| 5C Arena | `-21800 → -23000` | | **CP13**. Wolna murena, 3 pęknięcia (przy półce, nad rozdymką, przy wirze) |
| 5D Wielki prąd | `-23000 → -23800` | | scenka, wylot |

* **Punkty kontrolne:** 13 (CP1 = start).
* **Krewetki:** 36 (5 / 7 / 10 / 10 / 4). Sekrety: 2. Bez nich poziom musi być przechodni.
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

**Nory (`MorayBurrows`, odcinki 1B, 1C i 5B).** Jeden wspólny mózg dla wszystkich nor, żeby nigdy nie atakowały dwie naraz.

| Faza | Czas | Opis |
| :-- | --: | :-- |
| `prowl` | 1,6–2,2 s | nic nie rani |
| `telegraph` | 0,85 s | oczy w norze najbliższej światłu (maks. 260 px w pionie), **cel ustalony** |
| `strike` | 0,20 s | głowa leci do celu, najdalej do przeciwległej ściany; paszcza rani (−1) |
| `hold` | 0,40 s | paszcza zamknięta, nie rani |
| `retreat` | 0,60 s | powrót |

Głowa to kapsuła `HAZARD` tylko w `strike`. Trafienie bohatera przyssanego odrzuca go od ściany do środka kanionu, nie w paszczę.

**Cielsko (`MorayBody`, odcinek 1C).** Na `CycleTimeline`: spokój 2,4 s → drżenie i pył 0,8 s → przejazd 2,2 s. W przejeździe pas wysokości 70 px przez całą szerokość jest śliską, stałą przeszkodą i spycha w bok (90 px/s). Nie rani. Jeżeli bohater jest przyssany w pasie, zostaje odepchnięty w stronę bliższej krawędzi (istniejące `resolveAttachedOverlap`).

**Swobodna (`MorayHunter`, odcinki 1D i 5C).** Głowa z kapsułą paszczy i ciałem jako śladem pozycji (tylko widok, bez kolizji).

| Faza | Czas | Opis |
| :-- | --: | :-- |
| `circle` | 1,4 s | krąży 200–260 px od celu, 220 px/s, zawsze w obrębie ekranu |
| `aim` | 0,75 s | zatrzymuje się, pokazuje linię ataku, cel ustalony |
| `lunge` | maks. 0,65 s | 900 px/s po prostej, 120 px za cel |
| `recover` | 1,1 s | zawraca, nie rani |

* Złapanie: −1 serce i odrzut. Trudny: koniec podejścia (`FailReason 'caught'`). Utrata ostatniego serca od paszczy też pokazuje „Złapana przez murenę!”.
* Nigdy nie wchodzi w ściany (przesuwanie celu do wnętrza kanału) ani w jasne strefy (`brightZones`). Atak zatrzymuje się na ich krawędzi.
* Obudzenie i koniec sterowane skryptem (`morayWake`, `morayLeave`). W 1D kończy ją wejście bohatera w szczelinę.
* Brak widocznego światła przez 3 s: murena wraca na środek kanionu. Kryjówka nie jest rozwiązaniem na stałe, bo po 6 s w tej samej kryjówce krąży bliżej, ale nie atakuje na ślepo.

**Arena (`CrackedRoof`, odcinek 5C).** Trzy pęknięcia (`cracks`), każde z chwytem w pobliżu.

* Jeżeli rozbłysk będący celem leży do 110 px od pęknięcia, atak jest kierowany dokładnie w nie. Uderzenie je rozbija, murena jest oszołomiona przez 1,6 s.
* Rozbite pęknięcie tworzy trwałą jasną strefę szerokości ok. 90 px (snop słońca), w której bohater jest bezpieczny.
* Kolejność jest dowolna. Sam bohater świecący przy pęknięciu też działa jako cel, ale musi zdążyć odskoczyć.
* Po 1. i 2. pęknięciu: `circle` ×0,85, `aim` ×0,9 (nadal min. 0,6 s).
* Czekanie w słońcu niczego nie daje, bo wyjście otwiera dopiero trzecie pęknięcie. Snop nie obejmuje żadnego nierozbitego pęknięcia ani chwytu przy nim.
* Po trzecim: `morayLeave`, sklepienie (drzwi w `LevelDef`) znika, obroża opada, rusza wielki prąd.
* Porażka cofa do CP13 i odtwarza wszystkie pęknięcia. Całe starcie powinno trwać 40–60 s.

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
| Bez pasażera | staje; po 6 s wraca (160 px/s), także gdy bohater jest poza ekranem | płynie dalej |
| Grzbiet | 76 × 18 px, `SAFE_STICKY` | 100 × 14 px, `SAFE_STICKY` |

* Zwierzę nie zderza się ze ścianami, więc test mapy sprawdza prześwit wzdłuż toru.
* Zakleszczenie: gdy ściana dotknie pasażera, zsuwa go, bez obrażeń.
* W tunelu żółwia co ok. 400 px jest zwykła półka, żeby upadek nie oznaczał powrotu na początek.

### 3.6. Prądy (`StreamZone`)

Dotychczasowe strefy dodają stałą siłę o ostrej krawędzi. To daje szarpnięcie i prędkości trudne do przewidzenia (siła 680 px/s² to ok. 380 px/s w bok). Prąd dostaje **prędkość nurtu** jako parametr.

* Dane: `points` (łamana), `halfWidth` 60, `speed` 300–520 px/s, `edge` 18 px.
* Wewnątrz: `a = k · w · (v_nurtu + v_do_środka − v)`, gdzie `k = 4 1/s`, a `w` rośnie od 0 do 1 na szerokości `edge`. Grawitacja jest skalowana przez `1 − w`.
* **Po strzale** bohatera `k` spada do 0,8 na 0,35 s i wraca płynnie. Dzięki temu da się wyskoczyć w bok.
* Nowy rodzaj `ForceZone` w `PhysicsWorld` (`kind: 'stream'`). Zmienia `integrateVelocity`, z którego korzystają `step` i `predict`, więc podgląd strzału zgadza się sam. `predict` musi dostać czas osłabienia `k` jako parametr.
* Nakładające się prądy: działa ten o większym `w`, nie suma.
* Wielki prąd na końcu to ten sam mechanizm: 660 px/s, szerokość całego kanału.

### 3.7. Wiry (`Whirlpool`)

Strefa `radial` się nie nadaje: siła 240 px/s² nie utrzyma bohatera na kręgu przy prędkości kilkuset px/s, więc wir by go po prostu wyrzucał. Wir **prowadzi** bohatera sam, jak hak.

1. Środek bohatera wchodzi w krąg `catchR` 95 → w 0,2 s przejście na tor `orbitR` 70.
2. Obrót 3,2 rad/s (2,0 s na okrążenie, ok. 225 px/s), kierunek `cw` albo `ccw`.
3. Strzał: prędkość strzału + 0,8 × prędkość obrotu. Podgląd liczy to tak samo jak `hookCarry`.
4. Po 2 okrążeniach samoczynny wyrzut 760 px/s w kierunku `eject`. Ostatnie 0,8 s jest zapowiedziane.
5. Po wyjściu ten sam wir nie łapie przez 0,6 s.

Trafienie przerywa obrót. Rozbłysk i atrament działają normalnie, strzał kosztuje jak zwykle, wyrzut nic. **Każdy `eject` musi trafiać na chwyt lub w następny wir**, co sprawdza test (§7).

### 3.8. Kraby, skrzydlice, jeżowce

* **Kraby:** istniejący `FallingRock` z nowym `kind: 'crab'`. Seria to kilka wpisów z różnym `offset`. Ostrzeżenie 0,8 s, prędkość 420 px/s przez nowe opcjonalne pole `speed`.
* **Kruche półki (Skałki):** istniejący `CrumbleFloor`.
* **Skrzydlice:** istniejący `PatrolEnemy`, promień 20, 45 px/s.
* **Jeżowce i ogniste koralowce:** zwykłe bryły `HAZARD`.

---

## 4. Pliki

```
src/game/moray/     lightHunt.ts  MorayBurrows.ts  MorayBody.ts  MorayHunter.ts  CrackedRoof.ts  morayConstants.ts
src/game/reef/      ReefSystems.ts  HideZone.ts  Pufferfish.ts  ClamCatapult.ts
                    RideAnimal.ts  Whirlpool.ts  polyline.ts  reefConstants.ts
src/physics/        streamForce.ts            (+ rodzaj 'stream' w PhysicsWorld i types)
src/render/world/   MorayGreyboxView.ts  ReefGreyboxView.ts  StreamView.ts
src/levels/level3-rafa/
  index.ts  Level3Reef.ts  playtests.ts
  data/     level3Map.ts (składa)  level3Lair.ts  level3Rocks.ts  level3Garden.ts  level3Currents.ts
            level3Gate.ts  level3Script.ts
  polygon/  ReefPolygon.ts            — stanowisko do prób mechanik
```

**`ReefSystems`** (tworzony, gdy poziom ma któreś z pól poniżej): `update`, `onLaunch(origin)`, `onAttached(collider)`, `onDetached`, `onHit`, `reset`, `carry(collider)`, `launchBonus()`. `GameplayRuntime` tylko przekazuje te zdarzenia, a wartość z `launchBonus()` dodaje w tych samych dwóch miejscach co `hookCarry` (`aimPreview`, `applyRelease`).

**`LevelDef`** dostaje opcjonalne pola: `hides`, `moray { burrows, bodies, hunters, brightZones, cracks }`, `puffers`, `clams`, `rides`, `streams`, `whirlpools`. Istniejące `darkness`, `lights`, `rocks`, `enemies`, `abyss`, `zones` zostają bez zmian.

**Uwaga:** rozbłyski i ciemność są w `TrenchSystems`. Powstaje on tylko wtedy, gdy poziom ma ciemność, światła itp. Poziom 3 ma ciemność w Legowisku, Skałkach i Bramie, więc warunek jest spełniony, ale poligon mechanik też musi ją zdefiniować.

**Skrypt**, nowe akcje: `probeCrash`, `morayWake`, `morayLeave`. Reszta (`darkness`, `aura`, `controls`, `cameraPan`, `zoom`, `shake`, `tip`, `launchPlayer`, `fade`, `complete`) istnieje.

| Wyzwalacz | Kroki |
| :-- | :-- |
| Start | blokada sterowania → sonda wjeżdża z dołu → `probeCrash` (błysk, wstrząs, ciemność) → bohater na półce → oddanie sterowania, razem ≤ 5 s, do pominięcia |
| Pierwsza nora | dymek (raz): „Murena atakuje światło. Strzel i leć dalej!” |
| `-2900` | wstrząs, `morayWake` |
| Szczelina `-3750` | uderzenie, zawalone wejście (drzwi), murena znika, ≤ 2 s |
| `-6700` | `darkness → 0` |
| `-19800` | `darkness` wraca, w głębi czerwona lampka |
| CP13 | `morayWake`, lekkie oddalenie kamery, dymek (raz): „Zwab ją pod popękane sklepienie!” |
| Trzecie pęknięcie | `morayLeave`, drzwi sklepienia, `darkness → 0`, scenka ≤ 4 s |
| Pierwsza rozdymka / małża / wir | po jednym dymku (raz) |
| `-23100` | wielki prąd, blokada sterowania, zanikanie, `complete` |

Restart z punktu kontrolnego powtarza skutki wcześniejszych akcji natychmiast (`instant`). Trzeba to sprawdzić osobno dla CP3 i CP13 (murena rusza dopiero po pierwszym strzale), CP4 (zawalone wejście, mureny nie ma), CP6 (jasno) i CP12 (znów ciemno).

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
| Wir | dwa okręgi, obracające się łuki, strzałka wyrzutu pulsująca przez ostatnie 0,8 s |
| Kraby | pomarańczowe kółka, tor jak przy spadających skałach |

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

- [ ] `lightHunt`: rozbłysk wygrywa z Oktusiem, kryjówka go ukrywa, ale nie ukrywa rozbłysku; brak światła = brak celu.
- [ ] `MorayBurrows`: jedna nora naraz, cel nie zmienia się po ostrzeżeniu, rani tylko w `strike`, minimum 0,6 s na Trudnym.
- [ ] `MorayHunter`: nie wchodzi w ściany ani w jasne strefy, po chybieniu ma `recover`, złapanie zależnie od trudności.
- [ ] `CrackedRoof`: rozbłysk do 110 px kieruje atak w pęknięcie, dalszy nie; trzecie otwiera wyjście; restart odtwarza wszystkie.
- [ ] `Pufferfish`: wyzwalacze, odnowienie rozbłyskiem, brak zakleszczenia przy rośnięciu.
- [ ] `ClamCatapult`: wystrzał po czasie, wcześniejszy strzał gracza, brak ponownego przyssania.
- [ ] `RideAnimal`: przeniesienie bohatera bez dryfu, czekanie i powrót żółwia, pętla manty.
- [ ] `StreamZone`: prędkość dąży do nurtu, miękka krawędź, wyskok w bok możliwy przy każdej prędkości, `predict` zgadza się z symulacją.
- [ ] `Whirlpool`: promień stały, wyrzut po 2 okrążeniach przy zerowym atramencie, podgląd zgodny ze strzałem.
- [ ] `ReefSystems.reset`: po restarcie stan początkowy.

**Mapa:** `validateLevel` plus reguły poziomu: 13 punktów kontrolnych na przyczepnych półkach poza zasięgiem zagrożeń; prześwit wzdłuż torów zwierząt; każdy `eject` i każda małża (symulacja `predict`) trafia na chwyt lub w wir; przy każdym przejeździe cielska jest kryjówka; przy każdym pęknięciu jest chwyt poza snopami słońca, a z każdego takiego chwytu jest dokąd uciec; kraby nie lecą przez punkty kontrolne.

**Boty i testy w przeglądarce:** boty nie znają wabienia, jazdy, prądów ani wirów. Przy Poziomie 2 użytkownik wziął je na siebie; zakładam to samo i ich nie rozbudowuję. Zmiana w `PhysicsWorld` wymaga jednak uruchomienia `npm run test:slow` dla Poziomów 1 i 2, żeby sprawdzić, że nic się nie zepsuło.

---

## 8. Etapy

Po każdym etapie: `npm run typecheck`, `npm test`, wpis w liście testów, merge do `main` (poziom wciąż ukryty).

**A. Szkielet**
- [ ] Moduł, scena, pięć pustych sekcji z półkami, ciemność w Legowisku, `preview`, poligon mechanik.
- [ ] Metadane Poziomu 2: koniec na `1350 m`.

**B. Prototyp mureny** (poligon) — *punkt decyzji*
- [ ] `lightHunt`, `HideZone`, `MorayBurrows`, `MorayHunter`, `CrackedRoof`, widok.
- [ ] Test 1: ściana z 3 norami. Test 2: arena z wolną mureną i trzema pęknięciami. Arena to finał poziomu, więc sprawdzamy ją jako pierwszą.
- [ ] **Pytanie do sprawdzenia w grze:** czy gracz sam zauważa, że murena uderza w miejsce strzału, i czy wabienie daje satysfakcję.

**C. Prototyp prądów** (poligon) — *punkt decyzji*
- [ ] `StreamZone`, `Whirlpool`, widok, `test:slow`.
- [ ] Test: 3 prądy i 2 wiry w jednym ciągu.
- [ ] **Pytanie do sprawdzenia w grze:** czy przeskoki są płynne i czy wiadomo, kiedy puścić się z wiru.

**D. Legowisko i Skałki** — mapa 1A–1D i 2A–2D, `MorayBody`, kraby, kruche półki, scenki, dymek, 2 sekrety, testy obu sekcji.

**E. Żywy Ogród**
- [ ] `Pufferfish`, `ClamCatapult`, `RideAnimal` (żółw), każda najpierw w poligonie.
- [ ] Mapa 3A–3D, skrzydlice, test sekcji.

**F. Prądy i Wiry** — mapa 4A–4E, manta, test sekcji.

**G. Brama Rafy** — mapa 5A–5D, starcie na docelowym układzie, scenka odejścia, wielki prąd i zakończenie, test sekcji.

**H. Całość i premiera w Basic**
- [ ] Trudności (tabela niżej), krewetki, teksty EN, dźwięki zastępcze z istniejących.
- [ ] Usunięcie mureny z Poziomu 2.
- [ ] Test całego poziomu na telefonie, pomiar czasu przejścia i płynności.
- [ ] Po zgodzie użytkownika: `available: true`.

| | Łatwy | Normalny | Trudny |
| :-- | :-- | :-- | :-- |
| Ostrzeżenia mureny | ×1,3 | ×1 | ×0,85 (min. 0,6 s) |
| Przerwy mureny | ×1,3 | ×1 | ×0,8 |
| Paszcza wolnej mureny | −1 serce | −1 serce | koniec podejścia |
| Rozdymka nadęta | 4,0 s | 3,0 s | 2,4 s |
| Przerwy w seriach krabów | ×1,3 | ×1 | ×0,85 |

Prędkości prądów, wirów, żółwia i manty są takie same na każdym poziomie, bo gracz uczy się ich na wyczucie.

**Wpisy w liście testów:** `feature` (Basic): nory, wolna murena, prądy, wiry, rozdymki, małże, żółw. `stage`: pięć sekcji i cały poziom; do czasu oprawy z dopiskiem, że Docelowa wygląda jak Basic.

---

## 9. Ryzyka i otwarte sprawy

| Ryzyko | Co robimy |
| :-- | :-- |
| Gracz nie rozumie, że strzał wabi murenę | Pierwsza nora jest w układzie, w którym chybienie widać z bliska. Jeżeli nie wystarczy: ślad łączący oczy z rozbłyskiem |
| Starcie jest niejasne albo za długie | Prototyp areny w etapie B. Jeżeli gracz nie wie, co robić: jaśniejsze pęknięcia; jeżeli trwa za długo: dwa pęknięcia zamiast trzech |
| Druga walka powtarza pierwszą | W Legowisku tylko ucieczka, pęknięcia pojawiają się dopiero w finale |
| Gracz przeczekuje wszystko w kryjówce | Krewetki poza kryjówkami; pojemność kryjówek pozwala czekać, ale nie iść do przodu |
| Długi lot nudzi albo gubi kamerę | Każdy lot ma decyzję co 1–1,5 s; kamera patrzy przed siebie zgodnie z nurtem |
| Zmiana fizyki psuje Poziomy 1–2 | Nowy rodzaj strefy zamiast zmiany istniejących, `test:slow` w etapie C |
| Za dużo nowości naraz | Poziom ma 8 nowych mechanik. Jeżeli któraś nie zadziała w poligonie, wypada: najłatwiej usunąć mantę, potem korek z rozdymki |

**Do decyzji użytkownika, bez blokowania prac:** czy zostawić w Otchłani Poziomu 2 daleki błysk obroży jako zapowiedź mureny. Propozycja: **zostawić** i usunąć tylko scenkę przy maszcie. Ładnie zapowiada Poziom 3, ale odbiega od wcześniejszej decyzji o usunięciu wszystkiego.

**Poza planem:** oprawa Docelowa, `MorayRig`, muzyka i docelowe dźwięki, wpis w Studio, Poziom 4.
