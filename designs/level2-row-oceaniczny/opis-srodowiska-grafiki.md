# Etap 2: Rów Oceaniczny — Opis Środowiska i Grafiki

> **Aktualne głębokości (2026-12-22):** Otchłań `2000 → 1500 m`, Wrak `1500 → 1350 m`, potem lot na sondzie `1350 → 150 m`. Gra ma trzy etapy i kończy się na rafie. Liczby niżej pochodzą z pierwszej wersji.

> **Dokument wizualno-artystyczny poziomu (Environment & Art Direction)**  
> **Dokumenty nadrzędne:** [start-idea.md](file:///c:/dev/climbing-game/designs/start-idea.md), [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [opis-fabuly-poziomu.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-fabuly-poziomu.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-animacji.md)  
> **Kanał rozgrywki:** `WORLD_WIDTH = 450 px`, orientacja pionowa (`9:16` / `9:19.5`), styl **czytelny 2D vector / crisp stylized graphic** pod silnik PixiJS.

---

## 1. Kierunek Artystyczny i Zasada Czytelności w Ciemności (Mobile-First)

Środowisko Etapu 2 to **głębinowy uskok tektoniczny oraz cmentarzysko zatopionych wraków** — świat niemal pozbawiony światła słonecznego. Największym wyzwaniem artystycznym jest pogodzenie **klimatu otchłani** z **bezbłędną czytelnością na małym ekranie telefonu**:

1. **Nigdy „czarny ekran” (Zasada Czytelnej Sylwetki):** Nawet poza zasięgiem głównych źródeł światła bazowa ciemność wody nie jest stuprocentową czernią (`#000000`), lecz głębokim atramentowym granatem (`#040812`), a krawędzie ścian rozgrywki mają delikatny, chłodny kontur (`~12–16%` kontrastu). Gracz zawsze wyczuwa zarys korytarza, natomiast **dynamiczne światło** odsłania faktury, przeciwników i dalekie trasy.
2. **Hierarchia Światła (3 Źródła):**
   * **Latarnia Bohatera:** Miękka, turkusowa aura wokół Oktusia (promień `~170 px` przy pełnym atramencie, kurczący się płynnie do `~95 px` przy `0%` atramentu — nigdy nie gaśnie całkowicie).
   * **Rozbłysk Atramentu (Bioluminescencyjny Krzyk):** Wystrzelenie chmury atramentu zostawia w toni świecącą plamę (`promień ~140 px` przez `~2.0 s`), działającą jak tymczasowa flara oświetlająca półki i wrogów.
   * **Światła Środowiska:** Meduzy (chłodny fiolet/cyjan), wabiki żabnic (zwodnicze ciepłe złoto), dogasające reflektory wraków, żar kominów hydrotermalnych oraz oczy/pasy mureny.
3. **Separacja Planów:** Tło jest zgaszone i miękkie, natomiast elementy kolizyjne (`SAFE_STICKY`, `NON_STICKY`, `BOUNCE_PAD`, `HAZARD`) reagują wyraźnie na światło bohatera i atramentu.

---

## 2. Paleta Barw i Ewolucja Światła (`2000 m → 1000 m`)

Czerń rowu stopniowo zmienia charakter — od technicznych pozostałości przy stacji, przez wraki i absolutny mrok, aż po żar kominów i pierwszy błękit u wylotu kanionu:

| Sekcja / Głębokość | Nastrój Świetlny | Tło Bazowe (Gradient) | Akcenty Świetlne (Bioluminescencja / Żar) | Konstrukcje / Ściany |
| :--- | :--- | :--- | :--- | :--- |
| **Sekcja 1: Próg Otchłani**<br>`2000 m – 1850 m` | Pustka po ucieczce, gasnący ślad „ABYSS” | `#040812` → `#071020` | Turkus Oktusia `#2CE8F5`, fiolet meduz `#A86BFF`, daleki cyjan stacji w dole | Ciemny bazalt `#162030`, krawędź `#2C435E` |
| **Sekcja 2: Cmentarzysko Wraków**<br>`1850 m – 1600 m` | Chłodny rdzawy mrok, stare lampy | `#040710` → `#09111E` | Słabe żółte reflektory `#E8B84B`, iskry rdzy, turkusowy atrament | Zardzewiała stal `#2D2624`, pąkle `#3B4D54`, śliskie płyty `#1A2D3D` |
| **Sekcja 3: Strefa Świateł Złudnych**<br>`1600 m – 1350 m` | Najgłębsza czerń, zwodnicze punkty światła | `#02040A` → `#050914` | Złote wabiki żabnic `#FFBA42`, neonowy róż/cyjan meduz `#7C6BFF` / `#4BF2FF` | Surowa czarna skała `#121926`, porowate półki `#25374D` |
| **Sekcja 4: Kominy Hydrotermalne**<br>`1350 m – 1180 m` | Ciepły kontrast wulkaniczny w ciemności | `#080912` → `#121322` | Żar magmy/minerałów `#FF6B35`, złote bąbelki gazu `#FFC15E`, kryształy `#5EEBFF` | Bazalt wulkaniczny `#1E1B24`, osad siarkowy `#4A3B2C` |
| **Sekcja 5: Kanion Mureny**<br>`1180 m – 1000 m` | Klaustrofobiczny pęd, prześwit błękitu u góry | `#050914` → `#0E2C4D` | Elektryzujący limonkowo-cyjanowy blask mureny `#38FFB3`, u szczytu czysty błękit `#3BA8E8` | Ciasne ściany kanionu `#1A2436`, u wylotu jaśniejszy kamień `#325275` |

---

## 3. Warstwy Sceny i Paralaksa (Rendering Layers pod PixiJS)

Scena Etapu 2 korzysta z **7 warstw** (dodana dedykowana warstwa maski ciemności względem Etapu 1):

1. **Warstwa 0 — Daleka Otchłań (`parallax: 0.10x`):**
   * Głęboki gradient wody z bardzo subtelnym, powoli dryfującym „morskim śniegiem” (drobinki organiczne opadające w dół z prędkością `8–15 px/s`).
   * W Sekcji 1 (na dole) gasnąca sylwetka stacji „ABYSS”; w Sekcji 5 (u szczytu) rosnąca łuna dziennego błękitu.
2. **Warstwa 1 — Dalekie Formacje Skalne i Wraki Tła (`parallax: 0.35x`):**
   * Potężne, rozmyte granie uskoku tektonicznego, zarysy zatopionych kadłubów statków, zwisające kotwice i łańcuchy w oddali, szkielety wielorybów w Sekcji 4.
3. **Warstwa 2 — Bliska Infrastruktura Natury i Wraków (`parallax: 0.70x`):**
   * Pęknięte maszty, kable starych boi, kolonie rurkowców przy kominach hydrotermalnych, pęki głębinowych wodorostów i drobne ławice mikro-planktonu.
4. **Warstwa 3 — Warstwa Kolizyjna i Interaktywna (`parallax: 1.0x`):**
   * Grywalne ściany uskoku, skalne wyspy, kadłuby wraków, powierzchnie `SAFE_STICKY`, `NON_STICKY`, `BOUNCE_PAD`, gniazda spadających kamieni oraz krewetki.
5. **Warstwa 4 — Aktorzy, Przeciwnicy i Świecący Atrament (`parallax: 1.0x`):**
   * Oktuś, świecące meduzy, żabnice, spadające kamienie/złom, gigantyczna murena, a także **świecące chmury atramentu** zostawione przez wystrzały gracza.
6. **Warstwa 5 — Dynamiczna Maska Ciemności (Lightmap / Darkness Overlay, `parallax: 1.0x`):**
   * Półprzezroczysta warstwa zaciemnienia (`opacity: 0.78–0.88` zależnie od sekcji, stopniowo słabnąca do `0.25` na ostatnich `300 px` przed `1000 m`), w której „wycinane” są miękkie koła światła wokół Oktusia, aktywnych chmur atramentu, meduz, lamp wraków, kominów i oczu/zębów mureny.
7. **Warstwa 6 — Addytywne Poświaty (Bloom/Add) i HUD (`parallax: 1.0x / Screen Space`):**
   * Miękkie poświaty bioluminescencji (`blendMode: add`), delikatny szum głębinowy, czerwono-turkusowa winieta ostrzegawcza podczas pościgu mureny oraz ciemne skalne obramowanie kanału na ekranach szerszych niż `450 px`.

---

## 4. Język Wizualny Powierzchni (Kodowanie Mechanik w Ciemności)

W warunkach ograniczonej widoczności rozpoznanie powierzchni musi być natychmiastowe (`< 100 ms`), gdy tylko znajdzie się w kręgu światła:

### 4.1. `SAFE_STICKY` — Porowaty Bazalt i Burty Porośnięte Pąklami
* **Wygląd:** Chropowata, fakturowana skała wulkaniczna lub matowa burta wraku pokryta drobnymi pąklami i porowatym osadem (`#22354A` z delikatnie jaśniejszą, matową krawędzią `#40688A`).
* **Detal komunikujący przyczepność:** Wyraźna, nieregularna linia krawędzi (mikro-ząbki i pąkle) bez połysku. Przy kontakcie z Oktusiem wokół przyssawek pojawia się krótki turkusowy błysk.

### 4.2. `NON_STICKY` — Śliskie Płyty Wraków, Szlam i Gładki Obsydian
* **Wygląd:** Gładkie, lekko wyoblone tafle czarnego szkła wulkanicznego (obsydianu) lub pokryte tłustym śluzem/olejem blachy batyskafów (`#1C3B4D`) z wyraźnym, jasnym ukośnym refleksem (`#6EC6E8`, `opacity: 0.45`).
* **Kontrast wobec `SAFE_STICKY`:** Nawet w słabym świetle gładka tafla łapie ostry, lustrzany błysk — gracz od razu widzi „śliską” powierzchnię, po której przyssawki się ześlizgną.

### 4.3. `BOUNCE_PAD` — Gąbki Głębinowe i Sprężyste Boje Wrakowe
* **Wygląd:**
  * *Wariant naturalny (Sekcje 1, 3, 4, 5):* Mięsiste, półkuliste gąbki/pęcherze głębinowe w kolorze świecącego seledynu/turkusu (`#2EE8B5`) z subtelnymi pulsującymi prążkami.
  * *Wariant wrakowy (Sekcja 2):* Okrągłe, gumowe odbijacze/boje techniczne z zachowaną żółto-turkusową obwódką.
* **Zasada czytelności:** Posiadają własną delikatną bioluminescencję, więc są widoczne nawet na skraju mroku jako bezpieczne, „miękkie” punkty odbicia.

### 4.4. `HAZARD` — Parzydełka, Ostre Wraki i Ataki Drapieżników
* **Wygląd:**
  * Parzące ukwiały/macki meduz: jaskrawy kontrastowy odcień koralowo-fioletowy lub magentowy (`#FF4D8D` / `#FF3864`) z jasnym rdzeniem, wyraźnie odróżniający się od przyjaznego turkusu Oktusia.
  * Zardzewiałe, postrzępione krawędzie wraków: ostre kolce z ciepłym pomarańczowo-czerwonym ostrzegawczym obrysem (`#FF5A36`) widocznym w świetle.
* **Zasada Telegraphing:** Wszystkie ruchome zagrożenia (szarża żabnicy, spadający kamień/złom, wypad mureny) sygnalizują atak przez minimum `0.70 s` jaskrawym punktem/linią widoczną **nawet przez warstwę ciemności** (renderowane nad Warstwą 5).

---

## 5. Architektura Otoczenia w Kolejnych Sekcjach

1. **Próg Otchłani (`2000 m – 1850 m`):**
   * Na samym dole kadru zaokrąglona stalowa kopuła z zamkniętym zaworem stacji „ABYSS”. Wyżej ściany szybko przechodzą w surowe, pionowe skały uskoku z pierwszymi zwisającymi koralowcami głębinowymi (białymi i bladoniebieskimi).
2. **Cmentarzysko Wraków (`1850 m – 1600 m`):**
   * Skośne, wbite w skały fragmenty kadłubów statków, porzucony okrągły batyskaf z pękniętym wizjerem (w środku słabo miga stara lampka), zerwane sieci i liny kotwiczne w tle.
   * Wąskie półki nad wrakami posiadają wyraźne pęknięcia — miejsca osuwisk kamieni i złomu.
3. **Strefa Świateł Złudnych (`1600 m – 1350 m`):**
   * Najszersze i najciemniejsze komory rowu. Ściany boczne cofają się miejscami na `360–380 px`, tworząc uczucie zawieszenia w czarnej pustce.
   * W przestrzeni unoszą się grupy meduz pełniących rolę „żywych latarni”, pomiędzy którymi czają się nieruchome żabnice.
4. **Kominy Hydrotermalne (`1350 m – 1180 m`):**
   * Ze szczelin skalnych u podstawy półek wydobywają się ciemne smugi ciepłej wody z tysiącami złotych i białych bąbelków. Wokół kominów rosną krystaliczne narośla odbijające światło.
   * Na `12,000 – 12,300 px` znajduje się zaciszna **Grota Przedkanionowa** z kośćmi dawnych morskich stworzeń w tle i głębokimi rysami na skale.
5. **Kanion Pradawnej Mureny (`1180 m – 1000 m`):**
   * Ściany zacieśniają się do `270–300 px`. Skały są gładko wyszlifowane przez ruch gigantycznego ciała.
   * Od `1060 m` w górę ciemność zaczyna rzednąć: przez wodę przebija się coraz jaśniejszy, czysty błękit (`#1D6A9E` → `#3BA8E8`), tworząc spektakularny kontrast z neonowo-zieloną łuną mureny goniącej z dołu.

---

## 6. Elementy Ekosystemu i Rekwizyty Czytelne w Locie

* **Krewetki Głębinowe (Bio-pokarm):**
  * W ciemności mają wyraźny, ciepły łososiowo-różowy korpus (`#FF9E7D`) z jasną cyjanową obwódką bioluminescencyjną (`#72F7FF`) i krótką smugą bąbelków.
  * **Kluczowa różnica wizualna wobec wabika żabnicy:** Krewetka jest podłużna, porusza się lekko w górę/dół i świeci równym, chłodno-turkusowym konturem; **wabik żabnicy** to pojedyncza, hipnotycznie pulsująca **złoto-pomarańczowa kulka** zawieszona na cienkiej łodyżce przed ciemnym zarysem otwartej paszczy.
* **Świecące Plamy Atramentu:**
  * Po każdym strzale w miejscu startu (lub w punkcie dasha w locie) zostaje półprzezroczysty, falujący kleks turkusowego atramentu (`#2CE8F5`), który stopniowo gaśnie przez `2.0 s`, dając graczowi punkt orientacyjny w przestrzeni.

---

## 7. Specyfika HUD na Tle Etapu 2

* **Górny pasek:** Licznik głębokości (`2000 m` → `1000 m`), `3 HP` i pasek atramentu pozostają spójne z Etapem 1, lecz ramka pigułki ma subtelniejszą jasną obwódkę (`rgba(44, 232, 245, 0.25)`), aby dobrze odcinać się od ciemnego tła.
* **Asysta celowania (Trajectory Dots):** W Etapie 2 kropki trajektorii mają własną lekką poświatę (`add`), dzięki czemu są w 100% widoczne nawet w najciemniejszej części rowu, pokazując dokładnie łuk lotu w mrok.
* **Wskaźnik pościgu Mureny (Sekcja 5):** Jeśli murena zbliży się na mniej niż `200 px` od dolnej krawędzi ekranu, przy dolnej ramce pojawia się pulsująca limonkowo-czerwona ikona paszczy oraz delikatne drganie krawędzi obrazu.
