# Etap 2: Rów Oceaniczny — Opis Fabuły Poziomu

> **Aktualne głębokości (2026-12-22):** Otchłań `2000 → 1500 m`, Wrak `1500 → 1350 m`, potem lot na sondzie `1350 → 150 m`. Gra ma trzy etapy i kończy się na rafie. Liczby niżej pochodzą z pierwszej wersji.

> **Uwaga (2026-12-22):** dokumenty tego folderu opisują pierwszą wersję etapu. W grze Etap 2 to Otchłań i Wrak Konwoju ABYSS, kończy się lotem na sondzie (plany 08–11). Finał z mureną przeszedł do [Etapu 3](../level3-rafa/opis-fabuly-poziomu.md).

> **Dokument narracyjny poziomu (Level Narrative Design)**  
> **Dokumenty nadrzędne:** [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md), [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md), [start-idea.md](file:///c:/dev/climbing-game/designs/start-idea.md)  
> **Zakres głębokości:** `2000 m → 1000 m` (Akt II — *Próba Ciemności: Samotność i własne światło*)  
> **Powiązania poziomowe:** [opis-srodowiska-grafiki.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-srodowiska-grafiki.md), [struktura-trasy-pacing-ekonomia.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/struktura-trasy-pacing-ekonomia.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-przeciwnikow.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-animacji.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-eventow-mechanik.md)

---

## 1. Założenie Narracyjne i Kontekst Świata

Po wydostaniu się przez Awaryjny Zawór Odpływowy stacji „ABYSS” na głębokości `2000 m`, Oktuś po raz pierwszy w życiu znajduje się poza murami stworzonymi przez ludzi. Nie ma już krat, pancernych szyb ani syren alarmowych — jest tylko bezkresny, miażdżący mrok **Rowu Oceanicznego**.

Ten etap opowiada historię **samotności, nieufności i odkrywania własnej siły**. W laboratorium światło było wrogiem, który zdradzał pozycję uciekiniera; w rowie oceanicznym światło staje się walutą przetrwania — ale też pułapką. Każda poświata w ciemności może być ratunkiem albo przynętą drapieżnika.

---

## 2. Zasada Opowiadania w Ruchu (Cisza i Światło zamiast Tekstu)

Zgodnie z filozofią z [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md), narracja w Etapie 2 działa bez przerywania rozgrywki i opiera się na czterech środkach wyrazu:

1. **Samotność i skala otchłani:** Za plecami bohatera szybko znika daleka łuna stacji „ABYSS”, a gracz zostaje sam na sam z czernią uskoku tektonicznego.
2. **Ślady dawnych ekspedycji:** Zatopione wraki batyskafów, zerwane boje badawcze i pęknięte reflektory w tle opowiadają historię innych ludzkich prób podboju głębin — prób, które zakończyły się na dnie rowu na długo przed Projektem „ABYSS”.
3. **Dramaturgia światła (Zaufanie vs Zdrada):** Własna bioluminescencja Oktusia oraz chmury świecącego atramentu kontrastują ze zwodniczym światłem meduz i żabnic.
4. **Język ciała bohatera:** W ciemnościach Oktuś jest bardziej czujny i spięty — jego oczy szeroko skanują mrok podczas celowania, a po wyrzucie atramentu widać ulgę i determinację, gdy okolica na chwilę rozbłyska.

---

## 3. Rola Środowiska jako Antagonisty: Obojętna Otchłań

W przeciwieństwie do Etapu 1, gdzie za każdą pułapką stali naukowcy, w Etapie 2 nie ma celowej ludzkiej złośliwości. Przeciwnikiem jest **surowy, pierwotny ekosystem głębin**:

| Głębokość | Motyw Otoczenia | Przekaz Fabularny i Emocjonalny |
| :--- | :--- | :--- |
| **`2000 m – 1850 m`** | **Próg Otchłani** | Zamknięty zawór „ABYSS” znika w dole. Oktuś uczy się polegać na własnym turkusowym blasku i „krzyku” atramentu rozświetlającym mrok. |
| **`1850 m – 1600 m`** | **Cmentarzysko Wraków** | Zardzewiałe kadłuby dawnych statków i starych batyskafów ułożone w skalnej rozpadlinie. Przypomnienie, że ocean potrafi pokonać nawet stalowe maszyny ludzi. |
| **`1600 m – 1350 m`** | **Strefa Świateł Złudnych** | Gęstsza, niemal absolutna czerń, w której unoszą się meduzy i czają żabnice. Każde światło w oddali budzi jednocześnie nadzieję i ostrożność. |
| **`1350 m – 1180 m`** | **Kominy Hydrotermalne** | Uskok tektoniczny żyje — z pęknięć w skale biją gorące prądy i unoszą się kryształy mineralne. To naturalna energia, która pcha bohatera wyżej, ale też zwiastuje bliskość legowiska pradawnego drapieżnika. |
| **`1180 m – 1000 m`** | **Kanion Pradawnej Mureny** | Wąska gardziel skalna budzi gigantyczną, świecącą murenę. Ostatnia próba instynktu przetrwania — ucieczka ku pierwszemu, blademu błękitowi wody z góry. |

---

## 4. Przebieg Fabularny Etapu (5 Beatów Narracyjnych)

### Beat 1 — Pierwsza Cisza Poza Laboratorium (`2000 m – 1850 m`)
* **Wydarzenia:** Zaraz po sekwencji przejścia z Etapu 1 zawór odpływowy stacji „ABYSS” zatrzaskuje się głucho w dole, a jego czerwono-cyjanowa łuna gaśnie w oddali. Nad Oktusiem otwierają się surowe, bazaltowe ściany uskoku.
* **Detale fabularne:** Własna bioluminescencja bohatera staje się głównym źródłem światła. Pierwsze strzały procy ujawniają nową właściwość w ciemności: rozpylony atrament rozświetla na moment pobliskie skały, pozwalając wypatrzeć drogę. Pojawiają się pierwsze powolne, świecące meduzy — piękne, lecz bolesne przy dotyku.

### Beat 2 — Echa Dawnych Wypraw (`1850 m – 1600 m`)
* **Wydarzenia:** Uskok rozszerza się w skalną dolinę usłaną szczątkami ludzkich konstrukcji: przewróconym kadłubem starego batyskafu, zerwanymi kablami kotwicznymi i wygasłym reflektorem okrętowym.
* **Detale fabularne:** Widać, że Projekt „ABYSS” nie był pierwszy. Stare wraki są pokryte rdzą i pąklami — ocean powoli wchłania je w skałę. Niestabilne półki zrzucają odłamki kamieni i zardzewiałego złomu, zmuszając Oktusia do ciągłego ruchu i obserwacji góry kadru.

### Beat 3 — Zdradzieckie Latarnie (`1600 m – 1350 m`)
* **Wydarzenia:** Wraki zostają w dole. W najciemniejszej części rowu jedynym światłem są żywe organizmy. Oktuś napotyka żabnice głębinowe, których ciepłe wabiki przypominają bezpieczne światło lub krewetki.
* **Detale fabularne:** To moment narastającej paranoi i czujności. Bohater uczy się, że w otchłani nie można ufać żadnemu obcemu blaskowi — a chmura własnego atramentu staje się nie tylko paliwem do skoku, lecz także bronią obronną, która oślepia i ogłusza drapieżnika w krytycznej chwili.

### Beat 4 — Oddech Ziemi (`1350 m – 1180 m`)
* **Wydarzenia:** Ze szczelin tektonicznych wydobywają się ciepłe strumienie kominów hydrotermalnych, niosące pęcherzyki gazu i drobne krewetki żerujące wokół minerałów.
* **Detale fabularne:** Woda staje się niespokojna. Tuż przed zwężeniem prowadzącym do górnego kanionu znajduje się cicha, naturalna grota skalna (Bezpieczna Kieszeń) — w tle widać w skale gigantyczne zadrapania i wyślizgane od łusek krawędzie, zwiastujące obecność znacznie większego stworzenia.

### Beat 5 — Finał Aktu II i Przejście: Kanion Pradawnej Mureny (`1180 m – 1000 m`)
* **Kulminacja:** Gdy Oktuś wpływa w wąski skalny kanion, z bocznej rozpadliny poniżej wyłania się potężne, wężowate cielsko **gigantycznej świecącej mureny** o jarzących się ślepiach i rzędzie bioluminescencyjnych zębów. Głęboki ryk rezonujący w wodzie wybudza cały kanion — rozpoczyna się bezlitosny pościg w górę.
* **Wyjście z Rowu (`1000 m`):** Oktuś pędzi od ściany do ściany, korzystając ze sprężystych gąbek i ciepłych kominów hydrotermalnych. W miarę zbliżania się do `1000 m`, czerń nad głową zaczyna ustępować pierwszemu, blademu, chłodno-błękitnemu światłu wody z wyższych warstw oceanu.
* **Klamra emocjonalna (Przejście do Aktu III):** W momencie przekroczenia krawędzi kanionu (`1000 m`) strumień czystego błękitu oblewa skalny próg. Gigantyczna murena, rażona jaśniejszą wodą z wyższych stref, zatrzymuje się gwałtownie na progu cienia, syczy bezradnie i wycofuje się z powrotem w głąb rowu. Oktuś na `2–3 sekundy` zatrzymuje wzrok na rozjaśniającej się toni nad sobą — przed nim otwiera się kolorowy świat **Rafy Koralowej**.

---

## 5. Elementy Narracji Środowiskowej (Lista Kontrolna dla Grafiki i Level Designu)

Aby historia etapu była czytelna bez ani jednego słowa dialogu, na trasie powinny znaleźć się poniższe detale (szczegóły wizualne w [opis-srodowiska-grafiki.md](file:///c:/dev/climbing-game/designs/level2-row-oceaniczny/opis-srodowiska-grafiki.md)):
* **Oddalająca się stacja „ABYSS” (`2000 m – 1920 m`):** W dolnej części tła przez pierwsze kilkadziesiąt metrów widać gasnącą w mroku cyjanową poświatę zaworu stacji badawczej.
* **Sylwetka starego batyskafu (`~1780 m`):** Pęknięty okrągły kadłub z jednym lekko mrugającym, niemal wyczerpanym reflektorem skierowanym w pustkę.
* **Tabliczka / wrak boi (`~1680 m`):** Zardzewiały korpus ze startym napisem ekspedycyjnym (`EXP-04` / `2000M`) zarośnięty pąklami.
* **Ślady łusek i kości (`1220 m – 1180 m`):** Gładko wytarte ściany przed wejściem do kanionu oraz gigantyczne żebra jakiegoś wieloryba w tle groty — ciche ostrzeżenie przed mureną.
* **Pierwszy błękit z góry (`1060 m – 1000 m`):** Stopniowe przejście z absolutnej czerni w głęboki, przejrzysty granat i pierwsze rozproszone smugi światła zwiastujące Etap 3.
