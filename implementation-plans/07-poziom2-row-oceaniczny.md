# Plan implementacji 07 — Etap 2: Rów Oceaniczny (`2000 m → 1000 m`), greybox

> **Źródła:** komplet [`designs/level2-row-oceaniczny/`](../designs/level2-row-oceaniczny/) (fabuła, trasa/pacing/ekonomia, przeciwnicy, eventy, animacje, grafika), [`physics-main-mechanics.md`](../designs/physics-main-mechanics.md), [`przejscia-pomiedzy etapami.md`](../designs/przejscia-pomiedzy%20etapami.md) §2.1–2.2.
> **Wzór:** Poziom 1 — plany [`02`](02-poziom1-laboratorium.md) (rozgrywka), [`04`](04-refaktor-struktura-studio-narzedzia.md) (kontrakt `LevelModule`), [`05`](05-poziom1-dluzsze-sekcje-przejscia-platformy.md) (długość, platformy, boty, tempo).
> **Cel:** grywalny od początku do końca Etap 2 w grafice **Basic** (greybox): 6 sekcji, ciemność i światło, rozbłysk/ogłuszenie atramentem, meduzy, żabnice, spadające kamienie i złom, kominy hydrotermalne, gąbki/boje, pościg gigantycznej mureny, punkty kontrolne, wejście z Etapu 1 i wyjście ku Rafie.
> **Poza zakresem:** oprawa docelowa (tekstury, rigi, paralaksa, muzyka docelowa) — osobny plan 08. W trybie Docelowa Poziom 2 pokazuje na razie greybox + ciemność.
> **Zasady przekrojowe (jak w Poziomie 1):** jedna sekcja uczy jednej rzeczy, nowy element najpierw w bezpiecznym układzie; brak ślepych zaułków; **cały etap przechodzi bez krewetek**; każde zagrożenie ma telegraph ≥ 0,7 s **widoczny ponad ciemnością**; po trudnym odcinku luźniejszy; z każdej przyczepnej powierzchni następna jest w zasięgu ≤ 270 px.

---

## 0. Decyzje względem designu

| Temat | Design | Plan | Dlaczego |
| :-- | :-- | :-- | :-- |
| Długość | 15 000 px, ~90 s | **24 200 px**, czysty bieg bota ~190 s (człowiek ~4–5 min) | Poziom 1 po planie 05 ma 24 200 px; użytkownik chce poziomów ~2,5–5 min. Głębokości (2000 → 1000 m) bez zmian, zmienia się tylko px/m w `depth`. |
| Sekcje | 5 | **6** — dodana **2b. Wnętrze Frachtowca** (jak Hala Maszyn w Poziomie 1) | Wydłużenie bez rozciągania lekcji; miejsce na platformy (kontenery na łańcuchach), rdzawe grodzie i reflektor. |
| Checkpointy | 1 (Grota) | **start + 4** (2b, 3, 4, Grota) | Długość jak Poziom 1, który ma start + 4. |
| Gąbki/boje a atrament | nie odnawiają | **odnawiają** (jak membrany w Poziomie 1) | Reguła z playtestu Poziomu 1 — spójność między poziomami. Łatwo cofnąć (jedna flaga w `LevelDef`). |
| Tempo mureny | 145 / 175 / 110 px/s | start od strojenia grodzi Poziomu 1 (180 / max 420, ×0,9) i strojenie botem tempa | Design dla 145 px/s był pisany przed strojeniem pościgu w Poziomie 1 (gródź 145 okazała się za wolna). |
| Ciemność w Basic | — | **tak** (uproszczona: szara maska z dziurami) | To mechanika (widoczność), nie ozdoba. Klawisz `L` wyłącza ją do testów. |

Docelowe liczby: 28 krewetek (design: 26), 5 punktów kontrolnych, `DEPTH`: odcinkami jak niżej.

---

## 1. Przebieg poziomu w skrócie

Współrzędne jak w Poziomie 1: `y = 0` na dole, wspinaczka w stronę ujemnych `Y`. Szerokość świata 450 px.

| # | Sekcja (`id`) | Głębokość | `Y` (dół → góra) | px | Lekcja | Nowa rzecz | Event |
| :-- | :-- | :-- | :-- | --: | :-- | :-- | :-- |
| P | **Wyjście z ABYSS** | `2000 m` | `0 → -500` | — | — | ciemność, aura Oktusia | zawór stacji zatrzaskuje się w dole, łuna gaśnie, adaptacja wzroku 0,4 s |
| 1 | **Próg Otchłani** (`threshold`) | `2000 → 1850` | `0 → -3000` | 3 000 | Ciemność nie jest ślepa — strzał rozświetla drogę | **rozbłysk atramentu**, **pierwsze meduzy**, pierwsza gąbka | podpowiedź „strzał rozświetla mrok” (raz) |
| 2 | **Cmentarzysko Wraków** (`wrecks`) | `1850 → 1700` | `-3000 → -7600` | 4 600 | Patrz w górę, korzystaj z boi | **śliskie blachy**, **boje**, **spadające kamienie i złom**, wisząca płyta, rozwidlenie | reflektor batyskafu mruga; pierwsze osuwisko z wyraźnym telegraphem |
| — | **CP1** | `1700 m` | `-7600` | — | — | — | akord zapisu |
| 2b | **Wnętrze Frachtowca** (`freighter`) | `1700 → 1600` | `-7600 → -11000` | 3 400 | Łączenie: platformy + złom + ciemność | **kontenery na łańcuchach** (platformy), **rdzawe grodzie** (pękają), **reflektor omiatający ładownię** | wejście przez rozdarcie burty; skrzypienie i przechył kadłuba (shake) |
| — | **CP2** | `1600 m` | `-11000` | — | — | — | — |
| 3 | **Strefa Świateł Złudnych** (`lures`) | `1600 → 1350` | `-11000 → -15600` | 4 600 | Nie każde światło jest bezpieczne; atrament ogłusza | **żabnice**, **ogłuszenie atramentem**, para meduz w przeciwfazie, obsydian | najciemniej w grze; podpowiedź „strzał przy żabnicy ją ogłusza” (raz) |
| — | **CP3** | `1350 m` | `-15600` | — | — | — | — |
| 4 | **Kominy Hydrotermalne** (`vents`) | `1350 → 1200` | `-15600 → -19000` | 3 400 | Prądy wznoszące; korekta w locie | **kominy ciągłe i pulsacyjne** | kryształy i żar; na końcu **Grota Przedkanionowa** (ślady łusek, żebra wieloryba) |
| — | **CP4 (Grota)** | `1200 m` | `-18620` | — | — | — | cisza przed burzą |
| 5 | **Kanion Mureny** (`canyon`) | `1200 → 1000` | `-19000 → -24200` | 5 200 | Sprint bez zatrzymywania | **pościg mureny** z kłapnięciem | przebudzenie mureny, gruz zamyka grotę; od `-23400` światło z góry; wyjście ku Rafie |
| F | **Krawędź kanionu** | `1000 m` | `-24150` | — | — | — | murena cofa się przed błękitem, ciemność gaśnie, zapis i odblokowanie Etapu 3 |

Krzywa napięcia: 1 → 2 → **3 (2b)** → 3 → **4** → 2 (Grota) → **5**. Po każdym odcinku z żabnicą lub osuwiskiem: 250–350 px spokojnej półki ze źródłem światła.

---

## 2. Sekcje — mechaniki, fizyka, eventy, układ, interakcje

Każda sekcja startuje na środkowej półce lądowania 40 px nad swoim dołem (jak w Poziomie 1). „Półka” = `SAFE_STICKY` (bazalt lub burta z pąklami). Liczby to punkt startowy, stroimy w poligonie i botem tempa.

### Sekcja 1 — Próg Otchłani (`0 → -3000`, 2000 → 1850 m)

- **Szerokość grywalna:** 320 px (`x = 65..385`), bazaltowe ściany po obu stronach.
- **Mechaniki:** ciemność (maska 0,78), aura Oktusia (170 px, maleje przy < 35 % atramentu do 95 px), **rozbłysk atramentu** (140 px, 2 s), meduza patrolująca, pierwsza gąbka `BOUNCE_PAD`.
- **Fizyka:** bez zmian względem rdzenia; gąbka `bounceSpeed = 780`, odbicie wzdłuż normalnej.
- **Eventy:** `intro` (sterowanie zablokowane 1,2 s): kopuła stacji na dole, zawór (drzwi `abyss-valve`) zamyka się z hukiem, łuna stacji gaśnie przez 0,4 s, aura rośnie od 60 do 170 px, odblokowanie + podpowiedź „Przeciągnij i puść” tylko gdy gracz zaczyna od Etapu 2 w nowej sesji. `s1-flash-tip` (raz w sesji, nad `-560`): dymek „Strzał rozświetla mrok” wskazujący ciemną półkę.
- **Układ:**
  - **A. Kopuła ABYSS (`0..-500`):** podłoga = stalowa kopuła (`SAFE_STICKY`), w niej zamknięty zawór (drzwi, nie do przejścia). Półka startowa na środku (`y = -40`). Pierwsza półka na lewej ścianie `-300`, druga na prawej `-520` — **poza** promieniem aury, widać ją dopiero po pierwszym strzale.
  - **B. Bazaltowy korytarz (`-500..-1500`):** naprzemienne półki co 190–230 px. 2 krewetki tuż poza kręgiem światła startowego (≈ 180–200 px od półek) — zachęta do strzału w ciemność. Na `-1300` gąbka na lewej ścianie, nad nią półka po prawej (pierwsze odbicie w bezpiecznym układzie).
  - **C. Pierwsze meduzy (`-1500..-2300`):** 2 meduzy na środku kanału (`x = 225`), ruch pionowy ±60 px, 32 px/s. Po obu stronach półki z prześwitem ≥ 115 px. Światło meduz (125 px) odsłania półki — gracz uczy się ich używać jako latarni. 1 krewetka nad drugą meduzą (opcjonalna, ryzyko).
  - **D. Ciemna przeprawa (`-2300..-3000`):** szersza komora z bazaltową wyspą pośrodku; z prawej ściany wyspa widoczna tylko po rozbłysku. 1 krewetka. Na krawędziach półek drobne świecące pąkle (statyczne światła 30 px) jako orientacja.
- **Interakcje:** strzał → chmura → światło; zbliżenie do meduzy → widać okolicę, dotyk = obrażenia + spowolnienie; krewetka → +45 atramentu i większa aura.
- **Krewetki:** 4.

### Sekcja 2 — Cmentarzysko Wraków (`-3000 → -7600`, 1850 → 1700 m)

- **Szerokość:** 330–360 px (`x = 45..405`), miejscami dzielona wrakami.
- **Mechaniki:** `NON_STICKY` (śliska blacha, `restitution 0,55`), boje `BOUNCE_PAD`, **spadające kamienie/złom**, **wisząca płyta** (platforma wahadłowa `shuttle`), rozwidlenie, światło reflektora (statyczne, mrugające).
- **Fizyka:** kamień spada pionowo 480–580 px/s przez 700–900 px; trafienie −1 HP i odrzut **w bok od osi spadania** z lekką składową w górę (nowa reguła `sideways`), nigdy w dół.
- **Eventy:** `s2-enter` (nad `-3050`): pierwszy pył z góry bez kamienia (ostrzeżenie „na sucho”), lekki shake. `s2-first-rock`: pierwsze osuwisko zawsze nad pustą wodą, nie nad półką.
- **Układ:**
  - **A. Kadłub batyskafu (`-3000..-4100`):** batyskaf wbity w lewą ścianę: kula `NON_STICKY` r ≈ 70 px z mrugającym reflektorem (światło 110 px). Pod nim boja `BOUNCE_PAD` wyrzucająca skośnie (`bounceDirection`) na przyczepną burtę po prawej. Po prawej spokojna ścieżka półek (bez boi) — boja jest skrótem.
  - **B. Strefa osuwisk (`-4100..-5500`):** 3 emitery kamieni nad półkami środkowymi, rytm 2,2–3,0 s spoczynku + 0,8 s telegraphu; każdy zostawia ≥ 160 px wolnej szerokości z boku. Półki pod nawisami z pęknięciami. 1 krewetka w bocznej niszy (bezpiecznej od kamieni).
  - **C. Wisząca płyta (`-5500..-6400`):** szeroka rozpadlina; płyta wraku na łańcuchu jeździ poziomo (`shuttle`, 70 px/s) między dwiema ścianami — **konieczna** do przejścia (jak platformy w planie 05). Nad nią rdzawa blacha (`BreakableGlass` jako „zardzewiała gródź”) zasłania niszę z krewetką: 2 mocne uderzenia ją rozbijają.
  - **D. Rozwidlenie wrakowe (`-6400..-7600`):**
    - *Tor lewy (wnętrze wraku):* korytarz 145 px, dach kadłuba chroni przed kamieniami, 2 przyczepne ściany, 1 krewetka. Wolniej, bezpiecznie.
    - *Tor prawy (otwarta rozpadlina):* szeroki, cykliczne osuwisko, śliska płyta, 2 boje i 2 krewetki pozwalające przelecieć bez zatrzymania.
    - Oba łączą się na półce lądowania sekcji 2b.
- **Interakcje:** obserwacja góry kadru (telegraph ponad ciemnością: trójkąt + przerywana linia), wybór toru, odbicia z boi, czekanie na płytę.
- **Krewetki:** 5.

### Sekcja 2b — Wnętrze Frachtowca (`-7600 → -11000`, 1700 → 1600 m)

Zatopiony frachtowiec stoi dziobem do góry w rozpadlinie; Oktuś wspina się przez jego ładownię i komin. Odpowiednik Hali Maszyn: test mieszany znanych rzeczy + platformy.

- **Szerokość:** 300–340 px wewnątrz kadłuba (`x ≈ 70..380`), ściany burt `NON_STICKY` (gładka blacha), przyczepne są **wręgi** (żebra kadłuba: poziome i pionowe listwy `SAFE_STICKY`).
- **Mechaniki:** platformy (kontenery na łańcuchach: `lift` i `shuttle`), złom z górnego pokładu (spadające obiekty, wariant złomu), rdzawe grodzie (pękają), **reflektor omiatający** (ruchome światło, tylko widoczność), meduza w ciasnym szybie.
- **Fizyka:** platforma niesie przyczepionego gracza (mechanika z planu 05); grodzie z `BreakableGlass` (2 uderzenia z prędkością > progu).
- **Eventy:** `s2b-breach` (nad `-7650`): wejście przez rozdarcie burty, kadłub skrzypi, shake 3 px, sypie się rdza. `s2b-list` (nad `-9300`): kadłub przechyla się z hukiem — jedna z grodzi pęka sama, otwierając skrót (pokazuje, że grodzie da się rozbić). Checkpoint CP1 na półce lądowania.
- **Układ:**
  - **A. Rozdarta burta (`-7600..-8200`):** drabina wręg naprzemiennie lewa/prawa, między nimi gładka blacha (ześlizg).
  - **B. Ładownia z kontenerami (`-8200..-9400`):** 2 kontenery na łańcuchach: dolny jedzie w górę i w dół (`lift` cykliczny, 300 px), górny w poprzek (`shuttle`). Złom z pokładu: 2 emitery nad ładownią. Stara lampa okrętowa (światło 120 px). Kontener górny jest konieczny.
  - **C. Maszynownia (`-9400..-10300`):** reflektor na suficie omiata komorę (stożek światła, obrót ±50°, 4 s cykl) — pokazuje półki po kolei, gracz czeka na światło albo strzela w ciemność. 2 rdzawe grodzie: za jedną skrót z krewetką. 1 meduza w pionowym szybie schodów (przelot obok, prześwit ≥ 115 px).
  - **D. Komin statku (`-10300..-11000`):** pionowa rura 200 px szerokości, wręgi co 220 px, na górze wylot na półkę lądowania sekcji 3 (koniec wraków, ciemność gęstnieje).
- **Interakcje:** jazda na kontenerze, rozbijanie grodzi, czekanie na reflektor, unik złomu.
- **Krewetki:** 4.

### Sekcja 3 — Strefa Świateł Złudnych (`-11000 → -15600`, 1600 → 1350 m)

- **Szerokość:** 350–380 px (`x = 35..415`), najszersze i najciemniejsze komory (maska 0,88).
- **Mechaniki:** **żabnica** (zasadzka → telegraph 0,7 s → szarża 0,35 s → regeneracja 1,4 s → powrót 1,2 s), **ogłuszenie atramentem** (strzał w promieniu 110 px: żabnica `STUNNED` 1,5 s, meduza zwalnia o 50 % na 1,5 s), para meduz w przeciwfazie, obsydian (`NON_STICKY`).
- **Fizyka:** szarża w kierunku zapisanym na końcu telegraphu (bez śledzenia), 140–170 px; trafienie −1 HP + odrzut od żabnicy. Hitboxy 15–25 % mniejsze niż wygląd.
- **Eventy:** `s3-dark` (nad `-11050`): maska ciemności przechodzi 0,82 → 0,88 przez 1,5 s, cichnie tło. `s3-angler-tip` (raz w sesji, przy pierwszej żabnicy): zamrożenie + dymek „Strzał przy żabnicy ją ogłusza”. Checkpoint CP2 na półce lądowania.
- **Układ:**
  - **A. Pierwsza żabnica (`-11000..-12200`):** żabnica na `-11300`, 150 px od przyczepnej ściany; trasa po ścianie mija ją **poza** strefą wykrycia (135 px), więc można ją ominąć łukiem. Obok, na innej wysokości, prawdziwa krewetka — porównanie: krewetka podłużna, turkusowa, rusza się; wabik = pulsująca złota kulka przed ciemną paszczą.
  - **B. Galeria meduz i zasadzki (`-12200..-13800`):** 3 meduzy wyznaczają środkowy szlak (dwie w przeciwfazie tworzą ruchome „okno”), w bocznych niszach 2 żabnice pilnują skrótów z krewetkami. Szlak główny po ścianach jest bezpieczny i dłuższy.
  - **C. Mroczna przeprawa (`-13800..-15000`):** szeroka pustka z bazaltowymi wyspami (odstępy ≤ 270 px) i jedną śliską wyspą obsydianową. Żabnica pod jedną z wysp (atak z dołu w bok). Świecące pąkle na krawędziach wysp.
  - **D. Fałszywa latarnia (`-15000..-15600`):** na końcu ciemnego komina złote światełko w miejscu, gdzie „powinna być” krewetka — to wabik żabnicy w niszy. Obok, wyżej, bezpieczna półka z prawdziwą krewetką. Lądowanie sekcji 4.
- **Interakcje:** rozróżnianie świateł, ogłuszanie strzałem, unik szarży strzałem w bok, nawigacja po kropkach trajektorii (kropki świecą ponad ciemnością).
- **Krewetki:** 6.

### Sekcja 4 — Kominy Hydrotermalne (`-15600 → -19000`, 1350 → 1200 m)

- **Szerokość:** 300–340 px (`x = 60..390`).
- **Mechaniki:** **komin ciągły** i **komin pulsacyjny** (`BubbleJet`: 1,5 s off → 0,7 s telegraph → 1,8 s active), kamienie nad wylotem, gąbka, żabnica przy wyjściu, światła kryształów i żaru.
- **Fizyka:** strefa 60–72 × 300–360 px, przyspieszenie 1100 px/s² w górę (netto ~680), centrowanie 1,5/s (słabe), strzał nadpisuje prędkość.
- **Eventy:** `s4-warm` (nad `-15650`): maska ciemności 0,88 → 0,80 (żar rozjaśnia), drgania wody. `s4-grotto` (nad `-18620`): CP4, wyciszenie, dalekie dudnienie (zapowiedź mureny), krótki beat slow-mo 0,3 × 1,0 s z kamerą na rysach w skale.
- **Układ:**
  - **A. Pierwsze kominy (`-15600..-16900`):** komin 1 w 100 % bezpieczny (wynosi pod szeroką półkę). Komin 2 wynosi w pobliże pasa spadających kamieni — trzeba skorygować lot strzałem (slow-mo celowania).
  - **B. Kaskada (`-16900..-18000`):** dwa kominy pulsacyjne naprzemiennie (przesunięcie pół cyklu) + gąbka; żabnica przy wyjściu z kaskady (ominięcie lub ogłuszenie).
  - **C. Komin pod nawisem (`-18000..-18500`):** ciągły komin prowadzi pod nawis z emiterem kamieni — wyskok w bok przed telegraphem.
  - **D. Grota Przedkanionowa (`-18500..-19000`):** zaciszna komora, obie ściany przyczepne, ciepłe światło kryształów, 2 krewetki. Checkpoint na jej dnie. Ślady łusek i żebra wieloryba w tle (greybox: napisy/kształty dekoracji).
- **Interakcje:** wejście w komin, korekta w locie, czekanie na telegraph komina pulsacyjnego.
- **Krewetki:** 5 (w tym 2 w Grocie).

### Sekcja 5 — Kanion Mureny (`-19000 → -24200`, 1200 → 1000 m)

- **Szerokość:** 270–300 px (`x = 85..365`), ściany prawie wyłącznie `SAFE_STICKY` (brak śliskich pułapek na głównym torze).
- **Mechaniki:** **pościg mureny** (dolna granica śmierci jak gródź z Poziomu 1), **kłapnięcie** (`TELEGRAPH 0,8 s` → `LUNGE 0,3 s`, głowa +110 px, co ~4,5 s gdy dystans 180–260 px), gąbki i kominy ciągłe co 420–520 px, 2 meduzy przy krawędziach, 2 pojedyncze osuwiska z prześwitem ≥ 140 px.
- **Fizyka:** pościg w czasie rzeczywistym (odporny na slow-mo), rubber-banding (przyspiesza powyżej 680 px dystansu, zwalnia na 2 s po trafieniu gracza lub gdy dystans < 180 px), w strefie pościgu odrzut nigdy w dół (`noDownwardKnockback`). Kontakt z paszczą = porażka „Złapana przez murenę!” → restart od CP4.
- **Eventy:**
  - `s5-wake` (nad `-19150`, po wyjściu z groty): shake 6 px, ryk, gruz (drzwi `grotto-rubble`) zamyka wejście do groty pod graczem, z dolnej rozpadliny wynurza się murena (start pościgu 450 px pod graczem), na dole ekranu limonkowa poświata + wskaźnik bliskości.
  - `s5-light` (nad `-23400`): ciemność rzednie 0,80 → 0,25 do `-24100`, z góry błękit.
  - `finale` (przyssanie do półki krawędzi kanionu = `finish`): pościg staje, sterowanie zablokowane, wyrzut nad próg, ciemność 0,25 → 0, zoom 0,92, murena dopływa do progu światła i cofa się (greybox: pas mureny opada), zoom 1,0, `complete` → ekran ukończenia, zapis, odblokowanie Etapu 3 (na razie zaślepka).
- **Układ (rytm sprintu):** `-19000..-20200` rozbieg (ściany + gąbka + komin), `-20200..-21400` zwężenie z meduzami przy ścianach (środek wolny), `-21400..-22600` osuwiska i druga gąbka, `-22600..-23400` kominy ciągłe naprzemiennie, `-23400..-24200` jaśniejsza woda, potężny komin + gąbka wyrzucają na półkę krawędzi (`-24150`).
- **Interakcje:** sprint bez zatrzymywania, krewetki na torze lotu (6) utrzymują pęd, kłapnięcie wymusza skok w bok/górę.
- **Krewetki:** 6.

---

## 3. Specyfikacja mechanik (design → kod)

Wszystkie nowe mechaniki to czysta logika w `game/` (bez PixiJS), z testami Vitest, i widok greybox w `render/world/` lub w module poziomu.

### 3.1. Ciemność i światło (`game/light/LightField.ts` + `render/world/DarknessView.ts`)
- **Logika:** `LightField` co klatkę zbiera źródła światła `{ x, y, r, strength, kind }`: aura gracza (`r = lerp(95, 170, ink/0.35)` gdy atrament < 35 %, inaczej 170; oddech ±6 px / 2,2 s w `ATTACHED`), rozbłyski atramentu (rośnie 0 → 140 px w 0,15 s, gaśnie 2 s), meduzy (125), lampy i reflektory poziomu (`LevelDef.lights`: statyczne, mrugające, omiatające stożki), kominy aktywne (90), krewetki (40), gąbki (60), oczy mureny. Gęstość ciemności z `LevelDef.darkness` (przystanki `{ y, opacity }`, interpolacja), skrypt może ją nadpisać akcją `darkness`. Trudność: Łatwy × 0,85.
- **Widok:** wspólny dla Basic i Docelowej. `RenderTexture` w ¼ rozdzielczości ekranu: wypełnienie ciemnością, światła wycinane sprite’ami radialnego gradientu z `blendMode: 'erase'`, wynik rozciągnięty na świat. Limit 24 świateł (najbliższe kamerze). Basic: szara ciemność `0x05080c`; Docelowa (plan 08): granat `#040812` i kolorowe poświaty `add`.
- **Nad ciemnością:** nowa warstwa `worldOverDark` w `GameplayScene` (telegraphy, wabiki, oczy, kropki trajektorii, krewetki dostają obrys). Zasada: wszystko, co ostrzega przed obrażeniami, rysuje się tutaj.
- **Debug:** `L` przełącza ciemność; w overlayu debug liczba świateł.
- **Wydajność (S20 FE):** jeden `RenderTexture` 103×229 px przy 412×915, ≤ 24 sprite’ów — mierzymy `npm run perf` po etapie B.

### 3.2. Rozbłysk i ogłuszenie atramentem (`InkCloud` + `LevelDef.ink`)
- `LevelDef.ink?: { cloudRadius, life, flashRadius, flashS, stunRadius, stunS }`; Poziom 1 bez zmian (domyślne wartości z `labConstants`).
- Przy strzale runtime sprawdza promień 110 px od punktu wystrzału: żabnica → `stun(1.5)` (przerywa `IDLE`/`TELEGRAPH`), meduza → `slow(0.5, 1.5)`. Zdarzenie `stunned` (widok gwiazdek, dźwięk).

### 3.3. Świecąca meduza (`game/enemies/Jellyfish.ts`)
- Ścieżka: oscylacja pionowa (±45–75 px, 28–42 px/s, łagodne zwroty) lub mały łuk; para w przeciwfazie = `phase: 0.5`. Kolider `HAZARD` koło r 20–24, tag nowy `sting`.
- Trafienie: −1 HP, odrzut od środka, **spowolnienie** `body.speedMultiplier = 0.65` na 1,0 s (pole jest już w `PhysicsBody`, a `PhysicsWorld` stosuje je przy całkowaniu i limicie prędkości).
- Ogłuszenie atramentem: tempo ruchu × 0,5 na 1,5 s. Źródło światła 125 px.

### 3.4. Żabnica głębinowa (`game/enemies/Anglerfish.ts`)
- Stany: `idle` (±6 px falowania, wabik) → wykrycie (135 px, 160 px w stożku przed pyskiem) → `telegraph` 0,7 s → `dash` 0,35 s (kierunek zablokowany na końcu telegraphu, 140–170 px) → `recover` 1,4 s → `return` 1,2 s; `stunned` 1,5 s z każdego stanu poza `dash`. Mnożnik trudności skraca `idle`/`recover`, **nigdy telegraphu** (jak w Poziomie 1).
- Kolider `HAZARD` koło r ≈ 22 tylko w `telegraph` (paszcza) i `dash`; w `idle` dotyk też rani (ciało), ale hitbox mniejszy.
- Widok greybox: ciemne koło, złota kropka wabika (nad ciemnością), w telegraphie czerwone oczy i przerywana strzałka kierunku szarży (nad ciemnością), w ogłuszeniu 3 kropki krążące nad głową.

### 3.5. Spadające kamienie i złom (`game/hazards/FallingRock.ts`)
- Emiter na `CycleTimeline`: `rest` 2,2–3,0 s → `telegraph` 0,8 s (pył, trójkąt, linia toru — nad ciemnością) → `active` = spadek 480–580 px/s przez 700–900 px → koniec. Przesunięcie startu `offset`. Wariant `rock` / `scrap` (tylko wygląd).
- Kolider `HAZARD` (koło r 14–18 lub prostokąt blachy), hitbox ~20 % mniejszy niż obrys.
- Nowa reguła odrzutu `sideways`: poziomo od osi spadania + składowa w górę (`KNOCKBACK_MIN_UP`), nigdy w dół.

### 3.6. Komin hydrotermalny (= `BubbleJet` ze strojeniem poziomu)
- `trenchConstants.ts`: `VENT_STRENGTH = 1100`, `VENT_HALF_WIDTH = 33`, `VENT_CENTERING = 1.5`, `VENT_PULSE = { rest: 1.5, telegraph: 0.7, active: 1.8, recover: 0 }`. `BubbleJetDef` ma już `strength`, `halfWidth`, `pulse` — dodajemy tylko `centering`.
- Jeśli 1100 w poligonie okaże się za słabe (w Poziomie 1 dysze potrzebowały 1500), podnosimy i zapisujemy w uwagach.
- Widok greybox: jak dysza, ale pomarańczowy krater i światło w `LightField`.

### 3.7. Gąbki i boje (`BOUNCE_PAD`), blachy i obsydian (`NON_STICKY`)
- Istniejące powierzchnie; `bounceSpeed = 780`, `bounceDirection` dla skośnych boi. Odnawianie atramentu jak w Poziomie 1 (decyzja w §0).

### 3.8. Rdzawe grodzie (= `BreakableGlass`)
- Ten sam kod, inna nazwa w danych i widoku (`kind: 'rust'`): `NON_STICKY`, pęka po 1. mocnym uderzeniu, rozpada po 2. Akcja skryptu `breakGlass` (nowa) dla grodzi, która pęka sama w evencie `s2b-list`.

### 3.9. Kontenery na łańcuchach (= `MovingPlatform`)
- Bez zmian w logice; boty już jeżdżą na platformach. Widok greybox: prostokąt z łańcuchem do góry.

### 3.10. Reflektor omiatający (`LevelDef.lights`, rodzaj `sweep`)
- Tylko światło: stożek (kąt, zasięg 300 px, obrót ±50°, cykl 4 s) jako kilka kół wzdłuż osi stożka w `LightField` (prosto i tanio). Bez kolizji.

### 3.11. Pościg mureny (rozszerzenie `BulkheadChase` → wspólny `Chase`)
- `ChaseDef` dostaje pełne strojenie (`baseSpeed`, `farGap`, `catchupPerPx`, `maxSpeed`, `hitSlowFactor`, `hitSlowS`, `nearGap`) z domyślnymi z `labConstants` — Poziom 1 bez zmian.
- Nowe: `mercyGap` (dystans < 180 px → zwolnienie jak po trafieniu) i `lunge?: { telegraph: 0.8, active: 0.3, reach: 110, cooldown: 4.5, minGap: 180, maxGap: 260 }`. Linia śmierci = `lineY − lungeOffset(t)`; faza i postęp kłapnięcia publiczne dla widoku i dźwięku.
- `FailReason 'caught'` bez zmian; komunikat porażki z hooka `onFail` sceny („Złapana przez murenę!”).
- Widok greybox: zielony pas z zębami (jak gródź, inny kolor), w telegraphie miga i rozszerza się, w kłapnięciu skacze o 110 px; oczy mureny jako światło.

### 3.12. Systemy poziomu w runtime (`game/trench/TrenchSystems.ts`)
- `GameplayRuntime` ma już ~740 linii, więc meduzy, żabnice, emitery kamieni, ogłuszenie i `LightField` trzyma osobna klasa, którą runtime tworzy, gdy `LevelDef` ma te pola (`jellyfish?`, `anglers?`, `rocks?`, `lights?`, `darkness?`, `ink?`). Runtime woła `build / update / reset / onLaunch` i przekazuje kolidery do fizyki. Ta sama klasa obsłuży Poziomy 3–4, jeśli użyją tych stworzeń.
- Nowe zdarzenia runtime: `stunned(target)`, `rockTelegraph(rock)`, `rockFall(rock)`, `anglerTelegraph(angler)`, `lunge(phase)`.
- Nowe akcje skryptu: `darkness { to, duration }`, `aura { to, duration }` (adaptacja wzroku), `breakGlass { id }`, `tip` z id `inkFlash` / `angler`.

### 3.13. Przejście z Etapu 1 i do Etapu 3
- „Dalej” na ekranie ukończenia Poziomu 1 już otwiera kolejny poziom z rejestru — po podmianie zaślepki trafia do Poziomu 2, `intro` gra adaptację do ciemności.
- Ukończenie Poziomu 2: `recordCompletion('level2-row-oceaniczny', …, { next: 'level3-rafa' })`; „Dalej” → zaślepka Rafy.

---

## 4. Struktura plików

```
src/
  game/
    enemies/Jellyfish.ts, Anglerfish.ts          (+ __tests__)
    hazards/FallingRock.ts, trenchConstants.ts   (+ __tests__)
    hazards/BulkheadChase.ts                     strojenie z ChaseDef, mercyGap, lunge
    light/LightField.ts                          źródła światła, gęstość ciemności (+ __tests__)
    trench/TrenchSystems.ts                      meduzy, żabnice, kamienie, ogłuszenie, światło
    level/LevelDef.ts                            + jellyfish, anglers, rocks, lights, darkness, ink
    level/knockback.ts                           + reguła 'sideways'
    script/LevelScript.ts                        + darkness, aura, breakGlass, tipy
    bots/reachability.ts, routeReplay.ts         + nowe zagrożenia (patrz §6)
  render/world/
    DarknessView.ts                              maska ciemności (Basic i Docelowa)
    TrenchGreyboxView.ts                         meduzy, żabnice, kamienie, lampy, reflektor
  scenes/gameplay/GameplayScene.ts               + warstwa worldOverDark, hook darkness
  levels/level2-row-oceaniczny/
    index.ts                                     LevelModule
    Level2Trench.ts                              scena (podklasa GameplayScene)
    data/level2Map.ts, level2Script.ts           mapa i skrypt (+ __tests__: map, script, route.slow, pacing)
    polygon/TrenchPolygonScene.ts, trenchMechanicsMap.ts
    playtests.ts
  levels/registry.ts                             zaślepka → LEVEL2_MODULE
  i18n/index.ts                                  nazwy sekcji, porażka, podpowiedzi
```

Mapa Poziomu 2 pisana od razu we współrzędnych końcowych (bez szczelin). `studio.ts` i `preload.ts` dopiero w planie 08 (pola opcjonalne w `LevelModule`).

---

## 5. TODO — etapy

### Etap A — Fundament
- [ ] A1. Moduł `level2-row-oceaniczny`, `Level2Trench` (greybox), wpis w rejestrze, mapa-szkielet: ściany 6 sekcji, półki lądowania, `sections`, `depth`, checkpointy, finish na krawędzi; start z Playground i z listy testów, „Dalej” z Poziomu 1.
- [ ] A2. Rozszerzenia `LevelDef` (pola opcjonalne), `TrenchSystems` (pusty), nowe akcje skryptu, `noDownwardKnockback`. Poziom 1 bez zmian (testy zielone).
- [ ] A3. Test mapy (`validateLevel`, spawny poza zagrożeniami, liczba krewetek ≥ 26).

### Etap B — Mechaniki (każda: logika → test → widok greybox → pokój w poligonie)
- [ ] B1. `LightField` + `DarknessView` + warstwa `worldOverDark` + klawisz `L`; pomiar wydajności.
- [ ] B2. Rozbłysk i ogłuszenie (`LevelDef.ink`, `onLaunch`).
- [ ] B3. Meduza (+ spowolnienie po oparzeniu).
- [ ] B4. Żabnica.
- [ ] B5. Spadające kamienie/złom + odrzut `sideways`.
- [ ] B6. Kominy (strojenie `BubbleJet`, `centering`).
- [ ] B7. Pościg mureny (strojenie z `ChaseDef`, `mercyGap`, kłapnięcie).
- [ ] B8. Lampy, mrugające reflektory, reflektor omiatający.
- [ ] B9. Poligon Poziomu 2 (pokój na mechanikę), otwierany z listy testów.

### Etap C — Trasa (sekcja po sekcji, od razu grywalna, bot po każdej)
- [ ] C1. Próg Otchłani. - [ ] C2. Cmentarzysko Wraków. - [ ] C3. Wnętrze Frachtowca. - [ ] C4. Strefa Świateł Złudnych. - [ ] C5. Kominy + Grota. - [ ] C6. Kanion Mureny.

### Etap D — Eventy i narracja
- [ ] D1. Intro (zawór, adaptacja wzroku). - [ ] D2. Progresja ciemności i światła per sekcja. - [ ] D3. Eventy wraków (pył, przechył kadłuba, grodź pęka sama). - [ ] D4. Podpowiedzi (rozbłysk, żabnica). - [ ] D5. Grota i przebudzenie mureny. - [ ] D6. Finał przy krawędzi i zapis.

### Etap E — Integracja
- [ ] E1. i18n (PL/EN): nazwy sekcji, karty sekcji, porażka, podpowiedzi. - [ ] E2. Dźwięki: hooki na istniejących efektach (`sfxSynth`), tymczasowa muzyka `level2_trench` (ciemne pady). - [ ] E3. `smoke:level` dla Etapu 1 Poziomu 2. - [ ] E4. `npm run pacing` dla Poziomu 2.

### Etap F — Weryfikacja i strojenie
- [ ] F1. Boty przejezdności 6/6 sekcji (bez krewetek). - [ ] F2. Raport tempa: każda sekcja ≥ 20 s bota, brak odcinka > 1000 px bez zagrożenia. - [ ] F3. Wpisy na liście testów (niżej). - [ ] F4. Uwagi z implementacji w tym planie; `CLAUDE.md` (nowe foldery `game/light`, `game/trench`) **po zgodzie użytkownika**.

---

## 6. Boty przejezdności i tempo

- `reachability` (jak w Poziomie 1): strzały tylko z przyssania, pełny atrament, bez krewetek. Nowe zagrożenia traktujemy zachowawczo: kamienie, meduzy i żabnice pomijane w wyszukiwaniu, kominy ciągłe włączone, pulsacyjne wyłączone, platformy jak w planie 05.
- `routeReplay` odgrywa trasę w prawdziwym runtime i czeka na bezpieczny moment: dodajemy czekanie na przelot kamienia (emiter w `rest`) i meduzy (poza torem lotu). Żabnice: test geometryczny w `level2Map.test` — z każdej półki trasy głównej co najmniej jedna kolejna półka osiągalna strzałem, którego tor nie wchodzi w strefę wykrycia (albo bot strzela obok żabnicy, co ją ogłusza — replay to dopuszcza).
- Pościg: replay jak w szybie Poziomu 1 (bot sprintuje, test sprawdza, że murena nie łapie bota przy strojeniu normalnym).
- `level2Pacing.pacing.test.ts` z progami jak w Poziomie 1.

---

## 7. Lista testów ręcznych (wpisy w `levels/level2-row-oceaniczny/playtests.ts`)

**feature** (Basic): ciemność i rozbłysk atramentu; meduza (oparzenie i spowolnienie); żabnica (ominięcie, unik szarży, ogłuszenie); spadające kamienie (czy ostrzeżenie widać w ciemności); kominy ciągłe i pulsacyjne; kontenery i rdzawe grodzie; pościg mureny i kłapnięcie.
**stage** (oba tryby): każda z 6 sekcji osobno + cały poziom od wejścia z Etapu 1 do krawędzi kanionu. Opisy prostym językiem: co zrobić, na co patrzeć, co zgłosić (np. „czy kiedykolwiek dostałaś obrażenia od czegoś, czego nie było widać?”).

---

## 8. Ryzyka

- **Czytelność w ciemności na telefonie:** zasada „ostrzeżenie przebija ciemność” + kropki trajektorii nad maską + świecące pąkle na krawędziach półek. Jeśli playtest powie „za ciemno”, stroimy `darkness` (dane), nie kod.
- **Wydajność maski:** ¼ rozdzielczości, limit świateł; fallback: `BlackoutOverlay` z jednym kołem (tylko aura).
- **Żabnice a boty:** zasadzka zależy od pozycji gracza — test geometryczny + replay z ogłuszeniem.
- **Murena za łatwa/za trudna:** strojenie z `ChaseDef` i trudności (`chaseSpeedMultiplier`), raport tempa.
- **Rozrost `GameplayRuntime`:** nowe systemy w `TrenchSystems`, runtime tylko deleguje.

## 9. Pytania do akceptacji

1. Długość 24 200 px (jak Poziom 1) zamiast 15 000 px z designu — OK?
2. Dodatkowa sekcja **2b. Wnętrze Frachtowca** (kontenery na łańcuchach, rdzawe grodzie, reflektor) — OK, czy wolisz 5 sekcji z designu, tylko dłuższych?
3. Ciemność także w grafice Basic (z klawiszem `L` do wyłączenia) — OK?
4. Gąbki i boje odnawiają atrament jak membrany w Poziomie 1 — OK?

## 10. Uwagi z implementacji

(uzupełniane w trakcie)
