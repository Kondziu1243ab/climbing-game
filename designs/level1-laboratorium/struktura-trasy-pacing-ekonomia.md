# Etap 1: Podwodne Laboratorium — Struktura Trasy, Pacing i Ekonomia

> **Dokument level designu (Layout, Pacing & Economy)**  
> **Dokumenty nadrzędne:** [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md), [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md)  
> **Powiązania poziomowe:** [opis-fabuly-poziomu.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-fabuly-poziomu.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-przeciwnikow.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-eventow-mechanik.md)  
> **Uwaga:** Opisujemy kolejność lekcji, rytm i proporcje. Dokładne wymiary, współrzędne i liczby obiektów ustala się przy budowie poziomu.

---

## 1. Założenia Ogólne

* Etap obejmuje głębokości `3000 m → 2000 m`, podzielone na **6 sekcji** o rosnącej trudności (5 podstawowych + rozszerzenie: **Sekcja 3b — Śluza i Hala Maszyn**).
* **Czas czystego przejścia:** orientacyjnie od półtorej do dwóch minut dla biegłego gracza; pierwsze podejście będzie realnie dłuższe (powtórki, nauka).
* Kanał rozgrywki jest **najszerszy na początku** (przyjazny pierwszym strzałom) i **zwęża się ku finałowi**.
* Jedna sekcja uczy jednej rzeczy — nowe elementy wprowadzane są w bezpiecznych warunkach, zanim zostaną połączone.

| Sekcja | Strefa | Głębokość | Rola w krzywej nauki |
| :--- | :--- | :--- | :--- |
| **1** | Zbiornik Izolacyjny i Kwarantanna | `3000 – 2850 m` | Onboarding: proca, przyssanie, krewetki, pierwsza dysza i pierwszy przewód |
| **2** | Kolumna Akwariów i Lab Badawcze | `2850 – 2600 m` | Nie każda ściana jest przyczepna (szkło), pierwsze siatki i przewody |
| **3** | Strefa Filtracji i Wieża Ciśnień | `2600 – 2350 m` | Flow pionowy: dysze, membrany, kable; łączenie pędu z korektą w locie |
| **3b** | Śluza i Hala Maszyn *(rozszerzenie)* | `2350 – 2270 m` | Duża hala z wieloma ramionami: łatwo spaść na dół; czujnik grupowy na 2/3 wysokości wyłącza wszystkie maszyny |
| **4** | Węzeł Alarmowy i Korytarz Blokady | `2270 – 2180 m` | Wielozadaniowość pod presją, bezpieczna kieszeń przed finałem |
| **5** | Główny Szyb Wentylacyjny | `2180 – 2000 m` | Pościg grodzi, szybki rytm, wylot przez zawór |

---

## 2. Struktura Sekcji

### Sekcja 1: Zbiornik Izolacyjny i Kwarantanna
* **Prolog:** Zbiornik w centrum, uchylona pokrywa. Zero zagrożeń; pierwszy strzał na boczną ścianę z bezpiecznej stali.
* **Czysta wspinaczka:** Dwie przyczepne ściany z naprzemiennymi półkami uczą celowania pod kątem. Krewetki na torze lotu zachęcają do strzału w locie.
* **Pierwsza dysza:** Bezpieczny strumień między dwiema przyczepnymi ścianami, bez zagrożeń w strefie wylotu.
* **Pierwszy przewód:** Jeden krótki przewód na środkowej wyspie z dużym zapasem miejsca po obu stronach — uczy cyklu iskry w całkowicie bezpiecznych warunkach.

### Sekcja 2: Kolumna Akwariów i Lab Badawcze
* **Lekcja:** *Nie do każdej ściany można się przyssać.*
* **Szkło:** Jedna ściana z pancernego szkła, przeciwległa i środkowa wyspa ze stali — gracz widzi, że odbicie od szkła nadal pozwala na korektę.
* **Pierwsza siatka:** Pojedyncza, o wyraźnym rytmie; potem dwie naprzemienne z przesunięciem faz.
* **Pierwszy czujnik (grupowy):** Czujnik nie siedzi pod łapą siatki, tylko w **strategicznym miejscu** — przy półce, na której gracz i tak się zatrzymuje, tuż przed naprzemienną parą siatek. Strzał wykonany obok niego (chmura atramentu) wyłącza **wszystkie ramiona tej części laboratorium** naraz. Gra zatrzymuje się raz, a dymek z animacją wskazuje czujnik i tłumaczy zasadę. Lekcja jest opcjonalna: siatki da się też ominąć rytmem.
* **Rozwidlenie:** *Tor bezpieczny* (szerszy, więcej stali, jedna siatka) kontra *tor szybki i ryzykowny* (szkło + przewód, ale krewetki w linii lotu pozwalające przelecieć odcinek bez przyssania).

### Sekcja 3: Strefa Filtracji i Wieża Ciśnień
* **Lekcja:** *Łączenie pędu dysz i membran z szybką korektą w locie.*
* **Membrany:** Para ukośnych odbijaczy działających jak „flipery” — zygzakiem przerzucają gracza nad poziomymi kablami, odnawiając atrament i budując poczucie prędkości.
* **Dysze + przewody:** Strumienie z okresowo iskrzącym przewodem nad jednym z nich — wymaga strzału w bok w bullet-time.
* **Komora wyrównawcza:** Naprzemienne dysze pulsacyjne i siatki, dużo przestrzeni manewrowej.

### Sekcja 3b: Śluza i Hala Maszyn (rozszerzenie)
* **Lekcja:** *Czujnik grupowy to klucz do całej hali — warto zrobić zwiad.*
* **Śluza (przejście 3 → 3b):** Wąska komora ze stalowymi ścianami. Gdy Oktuś do niej wpłynie, dolne drzwi zatrzaskują się za nim, pompy wyrównują ciśnienie (bąbelki, krótka blokada sterowania), górne drzwi odsuwają się, a kamera **mocno się oddala** — gracz widzi naraz dużą część hali i to, jak daleko może spaść.
* **Hala Maszyn:** Wysoka, szeroka hala pełna robotycznych ramion z siatkami (parami i naprzemiennie, na całej wysokości). Obudowy ramion to śliskie kadłuby maszyn — **nie da się ich chwycić**, przyssać można się tylko do półek i ścian.
* **Lekko inna fizyka:** Maszyny pracują z zasysaniem — w całej hali działa **prąd ciągnący w dół** (cięższy opad). Nietrafiony skok albo trafienie siatką łatwo zrzuca gracza na sam dół, do śluzy (bez utraty życia, tylko czasu).
* **Czujnik grupowy na ~2/3 wysokości:** Na lewej ścianie, nad półką. Strzał z tej półki (chmura atramentu) wyłącza **wszystkie ramiona i prąd zasysający** do końca podejścia. Reszta hali staje się prosta — nagroda za dotarcie do czujnika.
* **Wyjście:** Na szczycie hali kamera wraca do normalnego przybliżenia; dalej Sekcja 4.
* **Punkty kontrolne:** w śluzie (przed halą) i na początku Sekcji 4 (po hali).
* **Uczciwość:** Halę da się przejść także bez czujnika, samym rytmem i półkami — czujnik tylko ułatwia.

### Sekcja 4: Węzeł Alarmowy i Korytarz Blokady
* **Strefa mieszana:** Szkło, przewód wahadłowy i rytmiczna siatka; atrament wymaga świadomego zarządzania (krewetka w środku odcinka).
* **Kaskada odbić:** Dwie membrany i ciągła dysza prowadzą stromo w górę wzdłuż czerwonych lamp.
* **Blackout:** Krótka sekwencja półmroku (Event 2b) w środku sekcji, gdy gracz leci w świetle własnej bioluminescencji i diod zagrożeń. Wymaga uważności, ale nie wprowadza nowych niebezpieczeństw.
* **Bezpieczna kieszeń:** Krótka, całkowicie bezpieczna komora ze ścianami przyczepnymi i krewetkami. To **moment oddechu** tuż przed alarmem `LOCKDOWN` i otwarciem szybu. Tu leży drugi checkpoint.

### Sekcja 5: Główny Szyb Wentylacyjny
* **Konstrukcja trasy pościgowej:**
  * Ściany boczne są niemal w całości przyczepne (bez frustrującego ślizgania się na szkle w trakcie ucieczki).
  * W regularnych odstępach pojawiają się ciągłe dysze wznoszące lub skośne membrany, premiujące płynny rytm.
  * Przeszkody (pojedyncze kable o długim bezpiecznym oknie, boczne zaciski z wyraźnym prześwitem) da się minąć **bez zatrzymywania się na ścianie**.
* **Pościg:** Tempo grodzi jest niższe od tempa płynnie wspinającego się gracza, ale na tyle bliskie, by każde zawahanie było odczuwalne (zob. [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-eventow-mechanik.md)).
* **Finał:** Ostatni długi ciąg bąbelków wprost w Awaryjny Zawór Odpływowy, który otwiera się przy kontakcie.

---

## 3. Pacing (Napięcie vs Tempo)

```
Napięcie
  ▲
5 │                                                                               ╭──────────────
4 │                                    ╭──────────╮            ╭────────╮         │
3 │                  ╭────────╮        │          │            │        │         │
2 │         ╭────────╯        │        │          ╰────────────╯        ╰─────────╯
1 │╭────────╯                 ╰────────╯
0 └┴───────────────────────────────────────────────────────────────────────────────────────────────► Postęp
    Sek.1    Sek.2    Sek.3    Śluza    Hala 3b    po czujniku  Sek.4    Kieszeń   Sek.5 pościg
```

* Śluza przed Halą Maszyn i bezpieczna kieszeń przed pościgiem to dwa zaplanowane oddechy; hala po oślepieniu czujnika też staje się spokojna.
* Po każdej intensywniejszej sekwencji następuje odcinek o niższym zagęszczeniu przeszkód: czas na odnowienie atramentu i ocenę trasy.
* **Zasada „nie ma ślepych zaułków”:** W każdym miejscu gracz ma co najmniej dwie drogi ominięcia zagrożenia lub bezpieczną ścianę w zasięgu jednego pełnego skoku.

---

## 4. Ekonomia Zasobów

### 4.1. Krewetki
* Rozmieszczone w całym etapie ze stałą, umiarkowaną gęstością; więcej w sekcjach 2–3 (przelot obok szkła, łańcuchy dashów nad dyszami) i w finale (sprint bez przyssania).
* **Reguła uczciwości:** Cały etap **da się przejść bez jednej krewetki**, korzystając wyłącznie z przyczepnych ścian i membran. Krewetki nagradzają płynny, odważny styl i ratują po błędnym strzale.

### 4.2. Zdrowie i Punkty Kontrolne
* Gracz zaczyna z pełnym zdrowiem; w Etapie 1 nie ma leczenia (każdy punkt życia ma wartość przed finałem). Po powrocie z punktu kontrolnego zdrowie jest pełne.
* Punkty kontrolne: początek Sekcji 3, śluza przed Halą Maszyn, początek Sekcji 4 (po hali) i bezpieczna kieszeń przed pościgiem (zob. [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-eventow-mechanik.md)).

## Aktualizacja: plan 05 (dłuższe sekcje, ruchome platformy)

Poziom 1 ma teraz ok. 24 200 px (wcześniej 16 400): Kwarantanna 3000, Akwaria 4600, Wieża 4600, Hala+śluza 3400, Węzeł 3400, Szyb 5200. Dłuższe odcinki wstawiamy szczelinami (`level1Gaps.ts`, zawartość w `level1Extensions.ts`). Nowe elementy: ruchome platformy (wózek `shuttle`, winda `lift`), pękające szkło w Akwariach, pływaki w Wieży, dodatkowe ramiona i suwnica w Hali, drugi odcinek mieszany i spokojne półki w Węźle, zygzak wąskich półek w Szybie. Dodatkowe checkpointy: `cp-aquariums-mid`, `cp-filtration-mid`. Tempo mierzy `npm run pacing` (raport `perf-output/pacing.md`): bot przechodzi całość w ok. 170 s, człowiek potrzebuje 1,5–2× więcej.
