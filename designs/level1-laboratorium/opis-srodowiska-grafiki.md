# Etap 1: Podwodne Laboratorium — Opis Środowiska i Grafiki

> **Dokument wizualno-artystyczny poziomu (Environment & Art Direction)**  
> **Dokumenty nadrzędne:** [start-idea.md](file:///c:/dev/climbing-game/designs/start-idea.md), [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [opis-fabuly-poziomu.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-fabuly-poziomu.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-animacji.md)  
> **Styl:** czytelna grafika 2D vector / crisp stylized, orientacja pionowa. **Dokładne kolory, wymiary i parametry warstw ustala się w produkcji grafiki.**

---

## 1. Kierunek Artystyczny i Czytelność (Mobile-First)

Środowisko to **sterylny, industrialny kompleks badawczy pod wodą**. Kluczem jest natychmiastowa separacja trzech planów:
1. **Tło:** ciemniejsze, wygaszone, niski kontrast, delikatna mgła wodna i poświaty neonów.
2. **Warstwa rozgrywki:** wysoki kontrast krawędzi i wyraźne kodowanie powierzchni (`SAFE_STICKY`, `NON_STICKY`, `BOUNCE_PAD`, `HAZARD`).
3. **Bohater i krewetki:** ciepły koralowo-łososiowy kolor Oktusia i jasna bioluminescencja odcinają się od chłodnej, niebiesko-stalowej palety stacji.

---

## 2. Paleta i Ewolucja Światła

Kolorystyka zmienia się płynnie wraz ze wzrostem stanu alarmowego stacji:

| Sekcja | Nastrój | Tło | Akcenty | Konstrukcje |
| :--- | :--- | :--- | :--- | :--- |
| **1 Kwarantanna** | Sterylny chłód, nocna cisza | Głęboki granat do ciemnego błękitu | Chłodny cyjan, kliniczna biel | Grafitowa stal, gumowane uchwyty |
| **2 Akwaria** | Wykryta ucieczka, stan ostrzegawczy | Granat, nieco jaśniejszy | Cyjan i pulsujący bursztyn | Ciemna stal, półprzezroczyste pancerne szkło |
| **3 Wieża Filtracji** | Przeciążenie, para i iskry | Ciemny błękit ze stalą | Elektryczny błękit, żółć BHP, awaryjny pomarańcz | Rury miedziano-stalowe, miedziane zawory |
| **4 Węzeł Blokady** | Pełny alarm, napięcie | Granat przechodzący w fiolet | Dominująca czerwień alarmowa, zimne odbicia | Wzmocniony pancerz, żółto-czarne pasy |
| **5 Szyb Wentylacyjny** | Pęd, klaustrofobia | Prawie czerń z granatem | Szkarłat pościgu z dołu, chłodna poświata oceanu u góry | Ciemny, żebrowany szyb i stalowe grodzie |

---

## 3. Warstwy Sceny i Paralaksa (PixiJS)

Głębia szybu powstaje z kilku wyraźnych warstw, bez zasłaniania trasy:
1. **Dalekie tło kompleksu:** rozmyty gradient głębinowej wody widoczny przez ogromne szyby oraz ledwo zarysowane kratownice wieży „ABYSS”. Najwolniejsza paralaksa.
2. **Korytarze obserwacyjne i naukowcy:** oświetlone wnętrza za szkłem — biurka z monitorami, szafy serwerowe, kolumny zbiorników. Sylwetki naukowców w jasnych kitlach, przyciemnione przez „filtr szyby”, by nie konkurowały z bohaterem. Subtelne skośne refleksy na szkle.
3. **Bliska infrastruktura szybu:** rury, wiązki kabli, kładki, wentylatory, tablice z oznaczeniami głębokości i sektorów, dekoracyjne bąbelki.
4. **Warstwa kolizyjna i interaktywna:** zbiornik startowy, ściany, platformy, obudowy siatek, puszki przewodów, dysze, membrany, krewetki.
5. **Aktorzy, przeszkody i VFX:** Oktuś, aktywne ramiona siatek, łuki elektryczne, kolumny bąbelków, chmury atramentu, iskry, zamykające się grodzie.
6. **Oświetlenie, alarm i efekty ekranowe:** stożki światła lamp, delikatna pulsująca czerwona winieta w alarmie i pościgu (nigdy nie zasłania krawędzi ścian). Na szerszych ekranach po bokach ciemne ramy pancerza szybu stylizowane na nitowaną stal z rurami.

---

## 4. Język Wizualny Powierzchni

Gracz musi **w ułamku sekundy** rozpoznać, co się stanie po dotknięciu powierzchni. Kodowanie opiera się na materiale, fakturze i kształcie, a nie wyłącznie na kolorze (dostępność).

* **`SAFE_STICKY` — gumowane panele techniczne:** matowa stal z fakturą nitów i prążkowanych nakładek w przygaszonym tealu, z jasną krawędzią od strony grywalnej i wyraźnym, „gumowym” rantem. Przy przyssaniu w miejscu styku zapala się subtelny turkusowy pierścień.
* **`NON_STICKY` — pancerne szkło:** gładkie, półprzezroczyste tafle w chromowanych ramach, z ukośnym połyskiem i mikro-kroplami. Odbija światło i „ślizga się” pod wzrokiem.
* **`BOUNCE_PAD` — membrany ciśnieniowe:** wypukłe, poduszkowate amortyzatory w żywym turkusie/limonce, z ciemną gumową opaską i strzałkami kierunku. Lekko „oddychają”.
* **`HAZARD` — elementy pod napięciem i zaciski:** żółto-czarne opaski BHP, jaskrawy rdzeń iskry, czerwona lub pomarańczowa obwódka zagrożenia na krawędziach grodzi i zaczepów.
* **Telegraphing:** element, który zaraz stanie się zagrożeniem, ma dedykowany wskaźnik: diodę zmieniającą stan (zielona → migająca żółta → czerwona) oraz cienką przerywaną linię zasięgu — zawsze także zmianą kształtu lub ruchu, nie tylko koloru.

---

## 5. Architektura Otoczenia w Sekcjach

1. **Zbiornik startowy:** zaokrąglony cylinder z grubego szkła na podstawie z rurami tlenowymi, półotwarta stalowa pokrywa ze strużkami bąbelków, nadruk `ABYSS // 08` i dioda zmieniająca się z cyjanu w migający pomarańcz.
2. **Kwarantanna i kolumna akwariów:** ściany naprzemiennie ze stali i wysokich okien pancernych akwariów; na „wyspach” pośrodku szybu moduły filtrów z gumowanymi bokami jako bezpieczne punkty przesiadkowe.
3. **Wieża filtracji:** grube rury przecinające tło pod kątem, zbiorniki z manometrami, dysze jako stalowe kielichy z kratką i podświetlonym na błękitno wnętrzem.
4. **Węzeł blokady i główny szyb:** szyb zwęża się wizualnie przez masywne żebra i szyny grodzi, na ścianach regularnie rozmieszczone koguty alarmowe omiatające je czerwonymi smugami. Na szczycie monumentalny okrągły **Awaryjny Zawór Odpływowy** z żółto-czarnym pierścieniem i napisem `PURGE // EXT`, a za szczelinami widać czerń oceanu.

---

## 6. Ekosystem i Rekwizyty

* **Krewetki:** małe, półprzezroczyste, w ciepłym różowo-pomarańczowym odcieniu z jasną obwódką i smugą bąbelków; muszą odcinać się od chłodnego laboratorium i nie kojarzyć się z zagrożeniem (brak ostrej czerwieni i kolców).
* **Podajniki `FEED`:** przezroczyste rurki z krewetkami, tłumaczące ich obecność w stacji.
* **Ekrany statusowe w tle:** proste matryce z 1–2 słowami i prostą ikoną (wykrzyknik, piorun, kłódka).

---

## 7. HUD w Etapie 1

Interfejs ma być lekki i czytelny na tle jasnych neonów i czerwonych alarmów:
* **Górny pasek:** licznik głębokości na ciemnej, półprzezroczystej pigułce, ikony zdrowia (małe świecące ośmiorniczki) i pasek atramentu w jasnym turkusie. Gdy gracz utknie bez atramentu, pasek pulsuje (rezerwa na jeden strzał). Obok przycisk ↻: restart od punktu kontrolnego (telefon nie ma klawisza `R`).
* **Podgląd trajektorii:** kropki z jasnym rdzeniem i ciemną obwódką, widoczne na ciemnej stali, szkle i czerwonym alarmie.
* **Wskaźnik pościgu:** dyskretny czerwony trójkącik z ikoną grodzi przy dolnej krawędzi, gdy grodzie się zbliżają.
* **Blackout (Sekcja 4):** Tło mocno przyciemnione, ale krawędzie ścian i zagrożenia zachowują czytelność własnym światłem; bohater jest wyraźnie najjaśniejszym elementem kadru.
* **Czujnik siatki:** Okrągła soczewka z czerwonym „okiem”, wyraźnie odróżniająca się od obudowy — gracz ma ją zauważyć jako cel. Po oślepieniu soczewka jest ciemna i zalana atramentem.
* **Ograniczenie błysków:** przy systemowym ograniczeniu ruchu (`prefers-reduced-motion`) gra wygasza pulsujące winiety, błyski łuków i ostre migotanie lamp (bez osobnej opcji w ustawieniach).
