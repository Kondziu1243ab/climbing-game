# Plan 11 — Poziom 2: ucieczka z rozpadającego się wraku

> **Decyzje gracza (2026-12-20) — mają pierwszeństwo przed resztą planu:**
> - **Bez fali goniącej i bez widocznego zegara.** Statek się zawala; czas jest ukryty i czuć go tylko
>   przez rozpadający się statek (coraz częstsze i mocniejsze wstrząsy, dalszy zasięg, jęki kadłuba,
>   pył, gasnące lampy). Gdy zawali się do końca: **czarny ekran i przegrana**.
> - **Wyjście na pokład główny = ucieczka ukończona**, koniec trzęsień.
> - **Maszt to osobna sprawa (poza zakresem tego planu).**
> - Etap C (bokiem) zostaje bez fali; presją są spadające fragmenty i ten sam ukryty czas.
>   Śliski blok (§3 E) i start zegara (§6.4): bez odpowiedzi — przyjęte propozycje.
>
> **Zrobione:** ukryty zegar `WreckCollapse` (odcinki: od pierwszego wstrząsu do klatki schodowej
> 75 s, od klatki do mostka 160 s, od mostka do pokładu 60 s — Normalny; Łatwy dłużej, Trudny krócej;
> punkt kontrolny daje odcinkowi pełny czas od nowa), przyspieszające wstrząsy, jęki kadłuba przy
> 50/75/90%, zgaśnięcie i przegrana „WRAK ZAWALIŁ SIĘ — NIE ZDĄŻYŁEŚ UCIEC!”, koniec trzęsień po
> wyjściu przez okna mostka. Czasy do strojenia w playteście.

Stan na 2026-12-19. Prośba gracza: „więcej rzeczy się rozwala, musimy walczyć z czasem, żeby uciec;
przedłużyć etap; dodać etap z odwróconym ekranem, w którym unikamy spadających fragmentów statku;
jak nie zdążymy — przegrana”. Murena przechodzi do Poziomu 3, więc wstrząsy nie mogą już być jej
uderzeniami: **statek rozpada się sam** (kadłub pęka pod własnym ciężarem, zsuwa się po zboczu rowu).

## 1. Co jest teraz (punkt wyjścia)

- Pokłady A1–A6 (korytarz załogi, mesa, klatka schodowa, korytarz grodzi, przechylone kajuty, mostek):
  wstrząsy co 7 s (`Quakes`, sygnał `quake`), złom z sufitów (`FallingRock` kind `scrap`, teraz ze
  szczątkami statku jako oprawą), pękające kładki (`CrumbleFloor`), stoły w mesie, okna mostka.
  **Nie ma limitu czasu**: można stać i czekać.
- Pokład główny i maszt (finał z sesji gracza, d07ef51): maszt opiera się o skałę, skok z czubka na
  półkę, sonda ratunkowa. Zostaje bez zmian logiki, tylko dostaje presję czasu z etapu przed nim.
- Gotowe klocki do użycia: obrót grawitacji i kamery z rzeki (`gravity` +X, `viewTurned`, monit
  „Obróć telefon”), pościg grodzi z Poziomu 1 (`BulkheadChase`, slot `chase`), dysze bąbli
  (`BubbleJet`), spadające kamienie z ostrzeżeniem (trójkąt + przerywana linia).

## 2. Pomysł w skrócie

```
A1–A4  Pękający wrak        (jak teraz + więcej rzeczy się rozwala, bez limitu czasu: nauka)
A5–A6  Zegar startuje        („Kadłub pęka!”: licznik, podłogi zapadają się za plecami)
  ↓    Scenka: statek łamie się w pół i przewraca na burtę → ekran obraca się (jak w rzece)
NOWE   Bokiem przez burtę    (ok. 2500 px: biegniemy wzdłuż leżącego statku, z „góry” sypią się
                              fragmenty, za nami goni fala zawalenia — dogoni = przegrana)
  ↓    Wyjście przez wyrwę w dziobie → ekran wraca do pionu
Finał  Pokład i maszt        (jak teraz; zegar biegnie dalej aż do skoku na półkę)
```

## 3. Etapy

### Etap A — „Więcej rzeczy się rozwala” (pokłady A1–A6)
- Wstrząsy zostają, ale ich źródłem jest kadłub: skrzypienie, pękające nity, przechył kamery
  (bez mureny w oknach; jej oczy z `ZoneFxView` i scenki znikają przy przenosinach do Poziomu 3).
- Nowe rzeczy, które się sypią (logika istnieje, potrzebne dane + oprawa):
  - **płyty sufitu** spadające w pas (jak złom, ale szersze: 2–3 pasy obok siebie, ostrzeżenie dłuższe);
  - **pęknięte rury** pryskające bąblami w bok (`BubbleJet` z Poziomu 1, odpychają, nie ranią);
  - **zapadające się podłogi za plecami** (`CrumbleFloor` z `goneAbove`: po przejściu wyżej
    pokład pod nami pęka i znika — nie ma odwrotu);
  - **przewracające się szafy / grodzie** blokujące jedną z dwóch dróg (decyzja na szybko).
- Oprawa: animacja pęknięcia (rysa rośnie po płycie, sypie się rdza), pył przy każdym wstrząsie.

### Etap B — Zegar ucieczki
- Start przy wejściu do kajut oficerskich (A5): napis „KADŁUB PĘKA — UCIEKAJ!”, licznik w HUD
  (pod głębokością), pulsuje na czerwono w ostatnich 10 s.
- Czas na przejście: A5 + A6 + etap bokiem + maszt. Wartości startowe (do strojenia w playteście):
  Łatwy 150 s, Normalny 120 s, Trudny 100 s. Krewetka / punkt kontrolny **nie** zatrzymują zegara,
  ale punkt kontrolny zapisuje stan zegara z chwili przejścia (+15 s zapasu).
- Koniec czasu = przegrana („Wrak runął w otchłań”), restart z ostatniego punktu.

### Etap C — Bokiem przez przewracający się statek (nowy, ok. 2500 px)
- Scenka (ok. 2 s, gracz nie steruje): huk, kamera trzęsie się, statek przełamuje się za mostkiem
  i kładzie na burcie; grawitacja skręca w +X, widok obraca się o 90° (mechanizm z rzeki).
- Plansza: wnętrze nadbudówki leżące na boku — korytarze stają się szybami, sufity ścianami, okna
  podłogą. Trasa z przyczepnych krawędzi (boty muszą ją przejść bez krewetek).
- **Fragmenty statku spadają „na głowę”** (wzdłuż grawitacji, czyli z góry obróconego ekranu):
  dźwigary, bulaje, skrzynie konwoju, lampy. Każdy z ostrzeżeniem (trójkąt + przerywana linia),
  rytm coraz gęstszy. Trafienie = utrata serca (jak złom), nie natychmiastowa porażka.
- **Fala zawalenia za plecami**: ściana gruzu i wody idzie za graczem (`BulkheadChase` przerobiony
  na „front zawalenia”: kierunek wzdłuż osi trasy, prędkość wg trudności). Dogoni = przegrana.
  Front jest widoczny (pył, iskry, odgłos), żeby było jasne, przed czym uciekamy.
- Wyjście: wyrwa w dziobie → przelot w otwartą wodę → widok wraca do pionu, lądujemy na pokładzie
  głównym (punkt kontrolny tuż przed obrotem z powrotem).
- HUD przy zablokowanym obrocie telefonu: licznik zegara i serca obracają się z widokiem
  (zaległy punkt z planu 10 §9 — robimy go tu, bo bez tego zegar będzie bokiem).

### Etap D — Finał pod presją
- Maszt i skok na półkę jak teraz; zegar biegnie, w ostatnich sekundach statek osuwa się pod masztem
  (oprawa: pokład pęka, maszt drży). Skok na półkę zatrzymuje zegar.

### Etap E — Oprawa i dźwięk
- Nowe tekstury: płyta sufitu, szafa, front zawalenia (pył + gruz + bąble), pęknięcia rosnące po
  płytach, scenka łamania statku (sylwetka w tle przełamuje się w pół).
- Śliski blok w maszynowni (ten duży prostokąt): zamiast obsydianu **blok silnika** — czarny, pokryty
  olejem z tęczowym połyskiem i zaciekami (kod „śliskie” = mokry połysk, ukośne refleksy). Te same
  zasady dla śliskich grodzi w ładowni (kontener oblepiony szlamem). Do potwierdzenia — §6.

### Etap F — Testy
- Testy jednostkowe: zegar (start, zapis przy punkcie, przegrana), front zawalenia, spadające
  fragmenty w widoku bokiem, obrót tam i z powrotem.
- Boty przejezdności i smoke — **po stronie gracza** (ustalenie z planu 08); mapa ma zostawić zapas
  czasu, żeby boty dało się dopisać.
- Wpisy w `playtests.ts`: każdy etap osobno + cała ucieczka od A5 do sondy (oba tryby grafiki).

## 4. Kolejność prac
1. B (zegar + przegrana) i A (więcej rozpadu) — od razu czuć walkę z czasem w istniejącej trasie.
2. C (etap bokiem) — mapa, scenka obrotu, spadające fragmenty, front zawalenia, HUD bokiem.
3. D (presja w finale), E (oprawa), F (testy) na bieżąco przy każdym kroku.

## 5. Ryzyka
- Sesja gracza zmienia teraz finał (maszt, sonda): etap C wchodzi **przed** pokład główny, a finał
  dostaje tylko zegar — bez ruszania jego logiki.
- Zegar + front naraz mogą być za ostre: front jest główną presją, zegar to tylko bezpiecznik
  na czekanie w miejscu (do decyzji w §6).
- Przy obrocie ekranu: te same pułapki co w rzece (bezpieczne przejście, `river-skip` jako wzór).

## 6. Decyzje do podjęcia (gracz)
1. Gdzie wstawić etap bokiem: **między mostkiem a pokładem głównym** (proponuję) / zamiast części
   pokładów A / po maszcie.
2. Co oznacza „nie zdążysz”: **widoczny front zawalenia + zegar jako bezpiecznik** (proponuję) /
   tylko zegar / tylko front.
3. Śliski blok: **blok silnika z olejem w maszynowni, kontener ze szlamem w ładowni** (proponuję) /
   wszędzie jedna tekstura (np. zaślimaczona blacha) / inny pomysł.
4. Czy zegar ma startować wcześniej (od korytarza załogi A1), czyli cały wrak na czas?
