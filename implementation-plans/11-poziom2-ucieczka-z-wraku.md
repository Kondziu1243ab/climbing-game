# Plan 11 — Poziom 2: ucieczka z rozpadającego się wraku

Stan na 2026-12-21, wersja po przeglądzie. **Gotowe: ukryte zawalanie (§3), oprawa szczątków i etapy A–E; zostaje strojenie po testach gracza.** Prośba gracza: więcej rzeczy się rozwala, walka z czasem, dłuższa
ucieczka i etap z obróconym ekranem, w którym unikamy spadających fragmentów statku.

## 1. Decyzje gracza

- **Bez fali goniącej i bez licznika ucieczki.** Czas jest ukryty, czuć go przez rozpadający się statek.
  Gdy statek zawali się do końca: czarny ekran i przegrana. (Zwykły zegar przebiegu w HUD, ten do
  rankingu, zostaje: nie pokazuje, ile czasu do zawalenia.)
- **Wyjście na pokład główny kończy ucieczkę**, trzęsienia ustają.
- **Maszt, sonda i finał są poza zakresem.** Dotyczy to też mureny przy maszcie: zostaje.
- **Etap bokiem jest między mostkiem a pokładem głównym.** Na końcu statek **wraca do pionu**, bo zaraz
  potem gracz wspina się po stojącym maszcie.
- **Oko mureny w bulajach znika**, ucieczka zaczyna się od pęknięcia kadłuba.
- **Ranking Poziomu 2 dostaje nową tabelę**, gdy etap bokiem wydłuży poziom.
- **Śliskie bloki:** silnik z olejem w maszynowni, kontener ze szlamem w ładowni.
- Boty przejezdności i smoke Poziomu 2 robi gracz.

## 2. Przebieg po zmianach

```
Korytarz załogi   pęka kadłub (nowa scenka zamiast oka mureny) → rusza ukryty czas
A1–A6             jak teraz, ale więcej się sypie
Mostek            wybite okna → statek przewraca się na burtę → ekran się obraca
NOWE: bokiem      ok. 2500 px przez leżącą nadbudówkę, fragmenty lecą z góry ekranu
Koniec bokiem     statek osuwa się na skałę i z hukiem wraca do pionu → ekran wraca
Pokład główny     cisza, koniec ucieczki; dalej maszt i sonda bez zmian
```

## 3. Zrobione

- `WreckCollapse`: ukryty czas na odcinki (Normalny): pierwszy wstrząs → klatka schodowa 75 s, klatka →
  mostek 160 s, mostek → pokład 60 s. Łatwy dłużej, Trudny krócej. Restart daje odcinkowi pełny czas.
- Wstrząsy coraz częstsze, mocniejsze i o większym zasięgu; jęki kadłuba przy 50/75/90%; pył, migające lampy.
- Koniec czasu: wygaszenie do czerni i „WRAK ZAWALIŁ SIĘ — NIE ZDĄŻYŁEŚ UCIEC!”.
- Złom z sufitów ma oprawę: dźwigar, bulaj, deski, wywietrznik, lampa.

## 4. Etapy do zrobienia

### Etap A — Śliskie bloki (oprawa)
- [x] Maszynownia: czarny blok silnika, olej z tęczowym połyskiem, zacieki.
- [x] Ładownia: śliska gródź i burta jako kontener / blacha oblepiona szlamem.
- [x] Wspólny znak śliskości: mokry połysk z ukośnymi refleksami. W Otchłani zostaje obsydian.
- [x] Sprawdzić czytelność w ciemności: niebieskiego konturu już nie ma. Odbijanie bez zmian.

### Etap B — Więcej rzeczy się sypie (A1–A6)
- [x] **Pęknięcie kadłuba** zamiast scenki `moray-eye`: huk, rysa biegnie po ścianie, gasną lampy, pierwszy
      wstrząs. Poprawić komentarze i playtesty, które mówią o uderzeniach mureny.
- [x] **Płyty sufitu:** szersze niż złom (2–3 tory), dłuższe ostrzeżenie, zawsze zostaje wolny tor.
- [x] **Pęknięte rury:** `BubbleJet` już umie dmuchać w bok i nie rani. Nowe jest włączanie dyszy wstrząsem.
- [x] **Podłogi zapadające się za plecami:** nowa logika. `goneAbove` działa dziś tylko przy restarcie;
      potrzebne jest pęknięcie, gdy gracz minie daną wysokość.
      Zasada: nic nie znika pod graczem ani na jedynej drodze w górę, a spadek kończy się na
      całym pokładzie albo powrotem na ostatni chwyt. Nigdy w miejscu bez wyjścia.
- [x] Oprawa: rosnące rysy, pył, odłamki.
- Wycięte: szafy i grodzie zasłaniające drogę. Przy ukrytym czasie byłyby niesprawiedliwe.

### Etap C — Etap bokiem, najpierw w Basic
**Wejście i wyjście**
- [x] Wejście po wybiciu okien mostka: wstrząs, przewrót, obrót widoku i grawitacji (+X) według wzoru z
      rzeki: `turnView`, sygnał `viewTurned`, zamknięcie drogi powrotnej i siatka bezpieczeństwa dla
      gracza, który przeleci wyzwalacz.
- [x] Wyjście: statek osuwa się na skałę i wraca do pionu, grawitacja i widok też, gracz ląduje pod pokładem
      głównym. Dopiero wyjście na pokład zatrzymuje wstrząsy i ukryty czas (`wreck-escaped`).
- [x] Monit obrotu telefonu jest dziś związany z `river-exit`: uogólnić go na dowolny etap bokiem.

**Mapa**
- [x] Ok. 2500 px między mostkiem a pokładem. Pokład, maszt i sonda są liczone od `MAIN_DECK`, więc przesuną
      się same. `LEVEL_TOP` (−13600) i strefy oprawy trzeba przesunąć ręcznie, a głębokości sprawdzić.
- [x] Leżąca nadbudówka: leżące grodzie i przyczepne półki, trasa z samych półek. Okna i drzwi leżących
      pomieszczeń dojdą z oprawą (etap D).
- [x] Punkt kontrolny na początku etapu, już po obrocie. Własny pas ratunkowy z `side: true`: spadek cofa
      na ostatni chwyt, a nie na początek etapu.

**Fragmenty lecące na głowę**
- [x] `FallingRock` spada dziś tylko w dół mapy. Dodać kierunek zgodny z grawitacją: ruch, tor ostrzeżenia,
      odrzut i oba widoki (Basic i Docelowa).
- [x] Ostrzeżenie co najmniej 0,8 s, rytm gęstnieje z ukrytym czasem, zawsze jest bezpieczne miejsce.
      Trafienie zabiera serce.

**Ukryty czas**
- [x] Osobny odcinek z pełnym czasem od punktu kontrolnego (start: 90 s Normalny, do strojenia); odcinek
      „mostek → pokład” skraca się do „mostek → przewrót”.
- [x] Ukryty czas i wstrząsy stoją podczas scenek i czekania na obrót telefonu. Dziś płyną.

**Telefon z blokadą obrotu**
- [x] Etap musi dać się przejść bez obrotu ekranu, jak rzeka. Obrócić tylko głębokość i serca
      (zaległość z planu 10 §9).

### Etap D — Oprawa i dźwięk etapu bokiem
- [x] Wnętrze leżącej nadbudówki, większe fragmenty statku, pył, bąble, skrzypienie kadłuba.
- [x] Scenki przewrotu i powrotu do pionu, ze spokojniejszą wersją przy ograniczonym ruchu.

### Etap E — Ranking
- [x] Razem z publikacją etapu C: nowy klucz Poziomu 2 (np. z dopiskiem `-v2`). Obecny format w bazie na to
      pozwala, więc stare wyniki zostają nietknięte w starej tabeli.
- [x] Tak samo lokalny rekord czasu, bez cofania ukończenia poziomu i odblokowań.

## 5. Kolejność

1. A — śliskie bloki.
2. B — więcej rozpadu.
3. C — etap bokiem w Basic. Na `main` razem z E, bo `main` od razu trafia do graczy.
4. D — oprawa, po akceptacji mechaniki przez gracza.

## 6. Testy

- Jednostkowe: podłogi za plecami (także po restarcie), dysza włączana wstrząsem, fragmenty przy grawitacji
  w bok, wejście i wyjście z obrotu, postój ukrytego czasu, start z nowego punktu kontrolnego, klucz rankingu.
- Przed mergem: `npm run typecheck`, `npm test`, a przy zmianach mapy lub fizyki `npm run test:slow`.
  Dwa testy botów Poziomu 2 już wcześniej nie przechodziły.
- `playtests.ts`: wpis dla każdego etapu i jeden dla całej ucieczki, z pytaniem o długość odcinków.
- Po stronie gracza: boty, `scripts/smoke/level2.mjs`, próba na telefonie z blokadą obrotu i bez.

## 7. Ryzyka

- Poziom będzie miał dwa etapy bokiem, czyli do czterech obrotów telefonu. Jeśli to męczy, etap można
  skrócić albo grać go bez obracania telefonu.
- Ukryty czas może zaskakiwać. Ostatnie 10% musi być wyraźnie gorsze od reszty.
- Dużo spadających rzeczy naraz obciąża telefon: ograniczyć liczbę widocznych fragmentów i pyłu.
