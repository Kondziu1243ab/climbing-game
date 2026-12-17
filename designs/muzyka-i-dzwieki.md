# Ucieczka z Głębin — Projekt Muzyki i Dźwięków (Audio Design)

> **Dokument projektowy audio (Music, Adaptive Layers & SFX Spec)**  
> **Dokumenty nadrzędne:** [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md), [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md)  
> **Dokumenty powiązane:** [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md), [przejscia-pomiedzy etapami.md](file:///c:/dev/climbing-game/designs/przejscia-pomiedzy%20etapami.md)

---

## 1. Filozofia Audio i Architektura Techniczna (Web / Mobile-first)

Dźwięk w grze pełni dwie równorzędne role: **buduje klimat wspinaczki od mroku `3000 m` do słońca na `0 m`** oraz **wzmacnia czytelność rozgrywki na ekranie dotykowym** (każde ostrzeżenie `TELEGRAPH`, stan atramentu i kolizja mają swój natychmiastowy podpis dźwiękowy).

1. **Inicjalizacja przeglądarek mobilnych:** Odblokowanie `AudioContext` następuje przy pierwszym `pointerdown` gracza (np. dotknięcie ekranu startowego lub przycisk **„Uciekaj”**).
2. **Podwodna dynamika pasma (Dynamic Low-Pass Filter):**
   * Pod wodą (`3000 m – 0 m`) **muzyka i ambient** przechodzą przez miękki filtr dolnoprzepustowy, którego intensywność zależy od głębokości — daje to wrażenie zanurzenia. **Filtr działa wyłącznie na szynie muzyki i tła**; efekty SFX, a zwłaszcza sygnały `TELEGRAPH`, pozostają nieprzytłumione i czytelne.
   * **Bullet-Time Aim oraz finałowy bullet-time:** Chwilowe przytłumienie muzyki i tła (filtr zjeżdża niżej, delikatne zwolnienie, sub-basowy pogłos), aby skupić uwagę na celowaniu w locie.
   * **Wyjście nad powierzchnię (`0 m`):** Pełne otwarcie pasma (`LPF` wyłączony) — nagły kontrast czystego powietrza, wiatru i fal.
3. **Priorytety i Ducking:**
   * Sygnały ostrzegawcze (`TELEGRAPH`) oraz obrażenia (`HURT_KNOCKBACK`) mają najwyższy priorytet i chwilowo i krótko ściszają muzykę.
   * W Ustawieniach (zgodnie z [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md)) gracz ma niezależną kontrolę głośności **Muzyki** i **Efektów (SFX)** oraz szybkie wyciszenie.

---

## 2. Adaptacyjna Ścieżka Muzyczna (`3000 m → 0 m`)

Muzyka zmienia się płynnie między etapami i reaguje na napięcie danej sekcji (warstwy perkusyjne/basowe włączają się w pościgach i wyciszają w „bezpiecznych kieszeniach”):

| Strefa / Moment | Głębokość | Styl i Instrumentarium | Warstwy Adaptacyjne i Napięcie |
| :--- | :---: | :--- | :--- |
| **Ekran Startowy** | `3000 m` | Chłodny ambient laboratoryjny, cichy puls sonaru, szum filtra wody. | Spokojna pętla; po kliknięciu **„Uciekaj”** płynnie przechodzi w motyw Etapu 1. |
| **Etap 1: Laboratorium** | `3000 m → 2000 m` | Sterylny, mechaniczny dark-synth, metaliczne arpeggia, rytmiczne kliknięcia. | **Sekcja 1:** minimalny puls → **Sekcja 2:** wejście hi-hatu i basu → **Sekcja 4:** narastający motyw alarmowy → **Sekcja 5:** szybki, agresywny beat pościgu grodzi. |
| **Etap 2: Rów Oceaniczny** | `2000 m → 1000 m` | Głęboki dark-ambient, niski sub-bas, przestrzenne echa i szklane pady bioluminescencji. | **Sekcje 1–3:** oszczędna, samotna przestrzeń z ciszą podkreślającą dźwięki potworów → **Sekcja 4:** ciepły szum kominów → **Sekcja 5:** ciężki, organiczny motyw pościgu Mureny. |
| **Etap 3: Rafa Koralowa** | `1000 m → 200 m` | Żywa, organiczna elektronika, marimba/kalimba, ciepłe akordy i płynny rytm. | **Sekcje 1–2:** lekkie, odkrywcze brzmienie → **Sekcja 3:** dynamiczne arpeggio pod *flow* w prądach → **Sekcja 4 (Laguna):** krótkie wyciszenie → **Sekcja 5:** energetyczna kulminacja wirów (bez muzyki pościgu). |
| **Etap 4: Fale i Statki** | `200 m → 0 m` | Podnoszący na duchu, szybki motyw finałowy (połączenie głębokich bębnów z jasnymi syntezatorami). | **Sekcje 1–2:** niski pomruk silników i fal → **Sekcje 3–4:** pełna dynamika ostatniej prostej, rosnąca wysokość tonu tuż pod `0 m`. |
| **Epilog: Wysepka** | `0 m` (`FINALE`) | Ciepły, akustyczny motyw (delikatna gitara/pianino/pady), szum fal i dalekie mewy. | Podczas finałowego *Bullet-Time* muzyka akcji całkowicie cichnie, ustępując miejsca spokojnej melodii wolności. |

---

### 2.1. Motyw Przewodni „Wolności”
* Krótki, prosty motyw (kilka nut), który **przewija się przez całą grę**: w Etapie 1 brzmi sterylnie i niepewnie (synth, zimne tembry), w Rowie jako samotny, szklany dźwięk, w Rafie ciepło i kolorowo (marimba/kalimba), w Etapie 4 jako podniosły motyw finałowy, a w Epilogu na gitarze lub pianinie.
* Po ukończeniu każdej sekcji trasy może zabrzmieć krótki sting z fragmentem motywu.
* **Blackout w Etapie 1:** muzyka niemal cichnie, zostaje niski puls i pojedyncze dźwięki motywu spleciony z blaskiem Oktusia; powrót zasilania wraca w narastającym motywie alarmowym.
* **Oślepienie czujnika:** krótki, „gasnący” dźwięk soczewki i cichy sygnał braku sygnału.

## 3. Uniwersalne SFX Bohatera i Fizyki

Spójne dla całej gry, powiązane bezpośrednio z maszyną stanów z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md) i [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md):

* **Naciąg procy (`AIMING`):** Delikatny, elastyczny dźwięk napinania, którego wysokość (`pitch`) rośnie płynnie z `power ∈ [0, 1]`. Anulowanie w martwej strefie (`MIN_DRAG_PX`) kończy dźwięk cichym odpuszczeniem.
* **Bullet-Time Aim (`SWIMMING` + naciąg):** Krótki, głęboki „wdech” czasu przy wejściu w spowolnienie czasu i miękki powrót przy puszczeniu lub po osiągnięciu limitu.
* **Wystrzał (`SWIMMING`):** Zwarty, sprężysty wystrzał wody i smug bąbelków (głośność i ton zależne od `power`).
  * **Brak atramentu (`0 pkt`):** Wyraźny, krótki „pusty” klik/syk ostrzegawczy (natychmiast informuje gracza, dlaczego strzał nie wyszedł).
* **Przyssanie (`ATTACHED`):** Miękkie, przyjemne „mlasknięcie” przyssawek na `SAFE_STICKY` + delikatny, krystaliczny akcent odnowienia atramentu do `100%`.
* **Odbicie od powierzchni:**
  * `NON_STICKY`: Gładkie, śliskie stuknięcie (szkło / blacha / muszla / kadłub) bez rezonansu przyssania.
  * `BOUNCE_PAD`: Miękkie, gumowe/galaretowate „boing” z efektem wodnego bąbla (membrany, gąbki, ukwiały, odbijacze).
* **Zebranie Krewetki (`+45` atramentu):** Krótki, jasny dźwięk „chrupnięcia/błysku” (wyższy ton przy zbieraniu kilku krewetek w jednym locie).
* **Obrażenia (`HURT_KNOCKBACK`):** Głuchy podwodny impakt zsynchronizowany z `hitstop (45 ms)` + krótki, przestraszony pisk Oktusia.
* **Porażka (`0 HP` lub dogonienie):** Niski, opadający akord podwodny + bąbelki wygaszenia przed pojawieniem się karty Game Over.

---

## 4. SFX Specyficzne dla Etapów i Zagrożeń

### 4.1. Etap 1 — Podwodne Laboratorium (`3000 m → 2000 m`)
* **Tło (Ambience):** Szum pomp filtracyjnych, ciche pikanie aparatury za szybami, okazjonalne stuknięcie w pancerne szkło przez naukowców.
* **Prolog:** Mikro-wstrząs basowy, brzęk zwalnianego zamka i syk uchylającej się pokrywy zbiornika.
* **Dysza z bąbelkami:** Ciągły, bąbelkowy szum strumienia; w wariancie pulsacyjnym wyraźne drganie kratki i „nabieranie ciśnienia” w fazie `TELEGRAPH`.
* **Siatka na wysięgniku:** Trzy szybkie piknięcia alarmowe w `TELEGRAPH` → metaliczny szczęk wysunięcia (`EXTEND`) → cichy zgrzyt powrotu (`RETRACT`).
* **Przewód pod napięciem:** Rosnące syczenie i trzask drobnych iskier w `TELEGRAPH` → głośne, elektryczne buczenie łuku w fazie `ACTIVE`.
* **Pościg Grodzi i Zawór:** Jednosekundowa syrena alarmowa przed otwarciem szybu, ciężkie głuche zatrzaskiwanie stalowych grodzi w dole (głośniejsze, im bliżej jest pościg), a na mecie — metaliczny huk otwieranego zaworu i eksplozja bąbelków przy wyrzucie do Rowu.

### 4.2. Etap 2 — Rów Oceaniczny (`2000 m → 1000 m`)
* **Tło (Ambience):** Bardzo cicha, głęboka przestrzeń oceaniczna, rzadkie pomruki tektoniczne i stłumione trzeszczenie starych wraków.
* **Ink Flash & Stun (Strzał w ciemności):** Każdemu wystrzałowi towarzyszy dodatkowy, świetlisty „pogłos” rozbłysku, a przy trafieniu żabnicy w pobliżu — wyraźny dźwięk jej ogłuszenia/dezorientacji.
* **Świecąca Meduza:** Delikatne, szklane pulsowanie przy skurczach kapelusza; trafienie dodaje syczący trzask jadu (podczas spowolnienia).
* **Żabnica Głębinowa:** W `TELEGRAPH` ostry, wysoki sygnał ostrzegawczy przebijający ambient + niski warkot → w `DASH` gwałtowne kłapnięcie paszczy w wodzie.
* **Spadające Kamienie i Złom:** W `TELEGRAPH` sypanie drobnego żwiru i metaliczny brzęk z góry → w `FALL` ciężki szum spadającej masy.
* **Komin Hydrotermalny:** Głęboki, ciepły bulgot i syk gazu wznoszącego.
* **Gigantyczna Murena (Sekcja 5):** Potężny, rezonujący w kanionie ryk na starcie pościgu, wibracja wody i kłapnięcie szczęk podczas `Lunge Bite`, a na końcu trasy — ostry syk odwrotu przed światłem dziennym.

### 4.3. Etap 3 — Rafa Koralowa (`1000 m → 200 m`)
* **Tło (Ambience):** Żywy szmer wody rafowej, delikatny ruch przemykających ławic rybek (szybki „furkot” wody przy ich rozproszeniu).
* **Prądy Morskie i Wiry:** Szeroki, szumiący nurt kierunkowy (panoramowany lekko w lewo/prawo zgodnie z kierunkiem prądu); w Sekcji 5 rytmiczny, wirujący szum lejów wodnych.
* **Ognisty Koralowiec:** Ostry, krótki syk parzący przy kontakcie.
* **Nerwowa Rozdymka:** Szybkie „pompowanie” w `TELEGRAPH` → sprężyste pęknięcie/wystrzelenie kolców (`INFLATED`) → gwizd wypuszczanych bąbelków w `DEFLATE`.
* **Kłapiąca Małża:** Bulgot ostrzegawczy w `TELEGRAPH` → ciężkie, basowe klaśnięcie skorup (`SNAP`).
* **Spadające Kraby (Sekcja 5):** Wyraźne sypanie piasku z góry w `TELEGRAPH` + szybkie chrobotanie skorup podczas opadania.

### 4.4. Etap 4 — Strefa Fal i Statków (`200 m → 0 m`)
* **Tło (Ambience):** Przytłumiony, niski pomruk silników przepływających statków oraz rytmiczny szum przypowierzchniowych fal bocznych.
* **Spadająca Kotwica:** Metaliczny zgrzyt zwalnianego hamulca i szum kolumny bąbelków w `TELEGRAPH` → ciężki świst wody w `FALLING` → głuchy brzęk zatrzymanego łańcucha (`REST_STICKY`).
* **Dryfująca Sieć (`TRAPPED_IN_NET`):** Przytłumiony szelest napiętych linek przy zaplątaniu → z każdym kolejnym tapnięciem coraz głośniejszy dźwięk napinania/pękania sznura → wyraźny trzask rozerwania i plusk uwolnienia.
* **Nurkująca Mewa (Sekcja 4):** Stłumiony zza tafli okrzyk mewy i ostrzegawczy gwizd w `TELEGRAPH` → głośny, ostry plusk przebicia tafli i świst nurkowania (`DIVE`).
* **Finał (`0 m` → Wysepka):** Dramatyczne rozciągnięcie dźwięku w finałowym bullet-time przy przebiciu powierzchni, otwarcie pełnego pasma wiatru i spienionych fal, miękkie lądowanie na mokrym piasku i spokojny dźwięk morza na ekranie końcowym.

---

## 5. SFX Interfejsu Użytkownika (UI)

* **Ekran Startowy:** Reakcja na dotyk wodzenia oczami za palcem (opcjonalny, bardzo cichy dźwięk muśnięcia wody), miękkie wodne kliknięcie przy wyborze etapu/ustawień oraz mocny, zdecydowany impuls startowy przy **„Uciekaj”**.
* **Checkpoint:** Subtelny, budujący otuchę akord zapisu punktu kontrolnego (bez przerywania rytmu muzyki).
* **Ekrany Porażki i Zwycięstwa:** Ciche przejście kart podsumowania, a na ekranie końcowym kliknięcie **„Ukryj interfejs”** pozostawia wyłącznie czysty dźwięk fal, wiatru i dalekich mew.
