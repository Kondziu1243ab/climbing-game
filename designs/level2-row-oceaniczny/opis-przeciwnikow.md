# Etap 2: Rów Oceaniczny — Opis Przeciwników i Zagrożeń

> **Aktualne głębokości (2026-12-22):** Otchłań `2000 → 1500 m`, Wrak `1500 → 1350 m`, potem lot na sondzie `1350 → 150 m`. Gra ma trzy etapy i kończy się na rafie. Liczby niżej pochodzą z pierwszej wersji.

> **Dokument projektowy zagrożeń (Enemies & Hazards Spec)**  
> **Dokumenty nadrzędne:** [start-idea.md](file:///c:/dev/climbing-game/designs/start-idea.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [struktura-trasy-pacing-ekonomia.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/struktura-trasy-pacing-ekonomia.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-animacji.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-eventow-mechanik.md)

---

## 1. Filozofia Zagrożeń w Etapie 2

W Rowie Oceanicznym sterylne automaty z Etapu 1 zastępują **drapieżniki głębinowe oraz zjawiska geologiczne**. Ze względu na ograniczoną widoczność obowiązują trzy żelazne reguły projektowe:
1. **Ostrzeżenie przebija ciemność:** Każdy atak lub spadający obiekt w fazie `TELEGRAPH` (`≥ 0.70 s`) emituje sygnał wizualny renderowany **ponad maską ciemności**, dzięki czemu gracz nigdy nie dostaje obrażeń z niewidocznego źródła.
2. **Atrament jako narzędzie przetrwania (Ink Flash & Stun):** W Etapie 2 każda chmura atramentu uwolniona przy strzale procy nie tylko daje odrzut, ale też:
   * rozświetla okolicę w promieniu `140 px` przez `2.0 s`,
   * ogłusza/oślepia pobliskie drapieżniki (żabnice) w promieniu `110 px` na `1.5 s`.
3. **Sprawiedliwe hitboxy:** Strefy obrażeń (`HAZARD`) są o `15–25%` mniejsze od warstwy wizualnej (poświaty meduz, zarysów skał czy płetw żabnic).

---

## 2. Świecąca Meduza (Bioluminescent Jellyfish)

* **Rola:** Dwufunkcyjny element poziomu — **naturalna latarnia w ciemności** oraz powolne, parzące zagrożenie.
* **Pierwsze pojawienie się:** Sekcja 1 (`1,350 px` / `~1910 m`).
* **Wygląd:** Półprzezroczysty, dzwonkowaty kapelusz w chłodnym fiolecie/cyjanowym błękicie z jaskrawymi, różowo-magentowymi parzydełkami pod spodem.

### 2.1. Zachowanie i Parametry
* **Ruch:** Spokojna, płynna oscylacja pionowa (`±45–75 px`, prędkość `28–42 px/s`) lub łagodny patrol po małym łuku. Brak nagłych przyspieszeń.
* **Strefa Światła:** Generuje bezpieczną, miękką aureolę światła o promieniu `~125 px` w warstwie ciemności — gracz może bezpiecznie zbliżyć się do krawędzi jej blasku, by zobaczyć pobliskie ściany.
* **Hitbox (`HAZARD`):** Okrąg/kapsuła obejmująca środek kapelusza i parzydełka (`r_hurt = 20–24 px`, wyraźnie mniejszy niż wizualny blask).
* **Efekt trafienia:** `-1 HP`, `HURT_KNOCKBACK` oraz **parzące spowolnienie** (`speedMultiplier = 0.65` przez `1.0 s`, dające odczucie jadu bez blokowania sterowania).

### 2.2. Warianty i Kontra Gracza
* **Meduza Patrolująca (Sekcje 1, 3, 5):** Klasyczny powolny ruch góra–dół.
* **Para Meduz (Sekcja 3):** Dwie meduzy poruszające się w przeciwfazie, tworzące ruchome „okno światła” między sobą.
* **Kontra:** Ominięcie bokiem lub górą po wykorzystaniu jej światła do oceny trasy. Jeśli gracz wystrzeli chmurę atramentu w pobliżu (`≤ 110 px`), meduza lekko zwalnia ruch (`50%` na `1.5 s`), ale nie traci światła.

---

## 3. Żabnica Głębinowa (Deep-Sea Anglerfish)

* **Rola:** Drapieżnik zasadzki testujący czujność gracza w ciemności i uczący aktywnego użycia atramentu jako broni obronnej.
* **Pierwsze pojawienie się:** Sekcja 3 (`6,300 px` / `~1580 m`).
* **Wygląd:** Ciemna, krępa sylwetka głębinowej ryby z rzędem ostrych zębów oraz **ciepłym, złoto-pomarańczowym wabikiem** zawieszonym na wygiętej łodyżce przed pyskiem.

### 3.1. Cykl Zachowania i Parametry
1. **Zasadzka (`IDLE / LURE`):** Żabnica unosi się niemal w bezruchu (`±6 px` falowania płetw). W ciemności widać wyraźnie jej złoty wabik oraz słaby zarys oka.
   * *Strefa detekcji gracza:* `135 px` (lub `160 px` w linii przed pyskiem).
2. **Ostrzeżenie (`TELEGRAPH`, `0.70 s`):** Gdy Oktuś wejdzie w strefę detekcji, oczy żabnicy rozbłyskują ostro na żółto-czerwono, paszcza szeroko się otwiera, a przed nią pojawia się krótka przerywana strzałka kierunku szarży (widoczna ponad ciemnością).
3. **Szarża (`DASH`, `0.35 s`):** Gwałtowny rzut w bok (lub lekko skośnie w stronę pozycji Oktusia zapisanej w momencie zakończenia `TELEGRAPH` — **bez śledzenia w trakcie lotu!**) na dystans `140–170 px`.
   * **Kolizja (`HAZARD`):** `-1 HP` i `HURT_KNOCKBACK` odrzucający gracza od drapieżnika.
4. **Regeneracja (`RECOVER`, `1.40 s`):** Żabnica hamuje po szarży, jest niegroźna i powoli wraca na swoje stanowisko (`1.2 s`).

### 3.2. Kontra Gracza (w tym Ogłuszenie Atramentem)
* **Ogłuszenie Atramentem (`Ink Stun`):** Wystrzelenie procy w promieniu `110 px` od żabnicy natychmiast **przerywa jej `TELEGRAPH` lub `IDLE`** i ogłusza ją na `1.5 s` (wabik gaśnie, pojawiają się gwiazdki/bąbelki dezorientacji), otwierając bezpieczny przelot.
* **Unik w locie:** Ponieważ kierunek `DASH` blokuje się na końcu `0.70 s` ostrzeżenia, pojedynczy strzał procy w poprzek lub w górę pozwala czysto minąć szarżę.

---

## 4. Spadające Kamienie i Złom z Wraków (Falling Rocks & Wreck Debris)

* **Rola:** Dynamiczne zagrożenie pionowe z góry, wymuszające ciągłe obserwowanie górnej krawędzi światła i niepozostawanie zbyt długo pod niestabilnymi nawisami.
* **Pierwsze pojawienie się:** Sekcja 2 (`3,400 px` / `~1773 m`).
* **Wygląd:**
  * *Odłamki skalne:* Ostre, ciemne bryły bazaltu z subtelną ostrzegawczą krawędzią.
  * *Złom wrakowy:* Zardzewiałe koła zębate, fragmenty blach i śruby z wyraźnym rdzawym zarysem.

### 4.1. Cykl Zachowania i Parametry
1. **Spoczynek (`IDLE`, `2.2 – 3.0 s`):** Odłamek jest niewidoczny/schowany przy górnym nawisie lub zespole wraków.
2. **Ostrzeżenie (`TELEGRAPH`, `0.80 s`):** Z góry sypie się drobny pył, żwir i płatki rdzy; u góry pojawia się pulsujący trójkąt ostrzegawczy oraz cienka przerywana linia pionowego toru spadania (przebijająca warstwę ciemności).
3. **Spadek (`FALL`):** Obiekt spada pionowo (prędkość `480–580 px/s`) przez `700–900 px`, po czym znika w głębinach poniżej.
   * **Kolizja (`HAZARD`):** `-1 HP` i `HURT_KNOCKBACK` w bok od osi spadania (nigdy nie wgniata gracza pionowo w dół!). Hitbox jest o `~20%` mniejszy niż obrys bryły.

---

## 5. Komin Hydrotermalny (Hydrothermal Vent — Strefa Siły)

* **Rola:** Naturalny odpowiednik dysz z Etapu 1 — bezpłatny impuls w górę (`0 HP`), który przyspiesza wspinaczkę w Sekcji 4 i 5, ale może wrzucić gracza w wyższe zagrożenie, jeśli nie skoryguje lotu.
* **Pierwsze pojawienie się:** Sekcja 4 (`9,850 px` / `~1343 m`).
* **Zachowanie Fizyczne (`Force Zone`):**
  * Prostokątna strefa siły: szerokość `60–72 px`, długość `300–360 px`, przykładająca przyspieszenie wznoszące `≈ 1100 px/s²`.
  * **Wariant Ciągły (Sekcja 4 i 5):** Aktywny bez przerwy (idealny w pościgu mureny).
  * **Wariant Pulsacyjny (Sekcja 4):** `1.5 s` spoczynku (`OFF`) → `0.7 s` ostrzeżenia (`TELEGRAPH`: z krateru bije ciepły pomarańczowy żar i kilka dużych bąbelków) → `1.8 s` silnego wyrzutu (`ACTIVE`).

---

## 6. Gigantyczna Świecąca Murena (Giant Bioluminescent Moray Eel — Finał Sekcji 5)

* **Rola:** Żywy „Boss Pościgowy” kończący Etap 2 w **Kanionie Pradawnej Mureny** (`12,300 – 15,000 px`).
* **Wygląd:** Masywna, wężowata sylwetka o szerokiej paszczy pełnej świecących zębów, jarzących się na limonkowo-cyjanowo oczach i długim ciele z pulsującymi pasami bioluminescencji wzdłuż grzbietu.

### 6.1. Mechanika Pościgu (Dolna Granica Śmierci)
* **Przebudzenie:** Na wysokości `12,450 px` murena wyłania się z dolnej jaskini i zaczyna wić się w górę kanionu, blokując dolną krawędź kamery.
* **Prędkość i *Rubber-Banding*:**
  * Bazowa prędkość wznoszenia: `145 px/s` (sprawny gracz wspina się z prędkością `195–255 px/s` dzięki gąbkom `BOUNCE_PAD` i kominom).
  * Jeśli gracz oddali się na ponad `680 px`, murena przyspiesza do `175 px/s`, utrzymując napięcie.
  * Jeśli gracz straci HP i spadnie blisko paszczy (`< 180 px`), murena zwalnia na `2.0 s` do `110 px/s`, dając szansę na ucieczkę.
* **Konsekwencja kontaktu:** Natychmiastowa porażka etapu (*„Złapana przez murenę!”*).

### 6.2. Wypad Kłapnięcia (Lunge Bite — Atak w Pościgu)
* Raz na `~4.5 s`, jeśli murena znajduje się w odległości `180–260 px` pod Oktusiem, sygnalizuje krótki atak:
  1. `TELEGRAPH` (`0.80 s`): Paszcza mureny rozbłyska jaskrawo, a woda w dole kanionu wibruje.
  2. `LUNGE` (`0.30 s`): Szybkie szarpnięcie głową o `~110 px` w górę (wciąż zostawia czas na skok w bok/górę), po którym murena płynnie wraca do swojego bazowego rytmu wspinaczki.

---

## 7. Podmioty Neutralne (Bio-pokarm)

* **Krewetki Głębinowe:** Pasywne, przyjazne stworzenia o ciepłym różowo-łososiowym ciele i wyraźnej turkusowej obwódce bioluminescencji (`PLAYER_PICKUP_R = 24 px`). Zebranie odnawia `+45 pkt` atramentu (czyli także **zwiększa promień własnego światła bohatera** i daje paliwo do kolejnego rozbłysku/ogłuszenia).
