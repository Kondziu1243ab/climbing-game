# Ucieczka z Głębin – Koncepcja Gry

**Gatunek:** Zręcznościowa / Wspinaczkowa (Vertical Climber)  
**Platforma:** Web (zoptymalizowana pod urządzenia mobilne – orientacja pionowa)  
**Bohater:** Mała ośmiornica uciekająca z podwodnego laboratorium na powierzchnię oceanu.

---

## Etapy Gry

### Etap 1: Podwodne Laboratorium (Głębokość: 3000m – 2000m)
* **Atmosfera i wizualia:** Zimne, sterylne światło neonów, szklane rury w tle, bąbelki z filtrów oraz sylwetki naukowców w fartuchach obserwujących Cię zza szyb.
* **Główna mechanika strefy:** **Przyczepność i odbicia.** Ściany są gładkie (szkło i metal), więc ośmiornica może się do nich przyssać na chwilę, wycelować i wystrzelić w górę.
* **Przeszkody:**
  * **Siatki na wysięgnikach:** Wysuwają się ze ścian co kilka sekund, próbując złapać gracza (wymagają wyczucia rytmu).
  * **Przewody pod napięciem:** Kable zwisające z sufitów — co chwilę przeskakuje po nich iskra, rażąc wszystko w pobliżu.
  * **Dysze z bąbelkami:** Tworzą pionowe strumienie powietrza, które gwałtownie wypychają postać w górę — mogą pomóc, ale też wepchnąć prosto w przeszkodę.
* **Finał etapu (Mini-Boss / Wyzwanie):** Ucieczka przez główny szyb wentylacyjny, podczas gdy system alarmowy zamyka kolejne grodzie od dołu.

---

### Etap 2: Rów Oceaniczny (Głębokość: 2000m – 1000m)
* **Atmosfera i wizualia:** Niemal całkowita ciemność. Ośmiornica emituje delikatną bioluminescencję, a jedynym źródłem światła w otoczeniu są świecące organizmy głębinowe i stare wraki.
* **Główna mechanika strefy:** **Ograniczona widoczność i strzał atramentem.** Wystrzelenie chmury atramentu nie tylko daje odrzut, ale też chwilowo rozświetla lub ogłusza drapieżniki w pobliżu.
* **Przeszkody:**
  * **Świecące meduzy:** Poruszają się powoli w górę i w dół. Dotknięcie ich parzy (odbiera życie i spowalnia), ale są głównym źródłem światła w ciemności.
  * **Żabnice (ryby głębinowe):** Wiszą w bezruchu, wabiąc gracza swoim światełkiem — gdy podpłyniesz za blisko, gwałtownie rzucają się w bok.
  * **Spadające kamienie i złom:** Odłamki ze starych wraków statków, które osuwają się ze ścian skalnych.
* **Finał etapu (Mini-Boss / Wyzwanie):** Przepłynięcie przez wąski kanion, w którym z dołu goni Cię gigantyczna, świecąca murena (wymaga szybkiej wspinaczki bez zatrzymywania się).

---

### Etap 3: Rafa Koralowa (Głębokość: 1000m – 200m)
* **Atmosfera i wizualia:** Eksplozja kolorów. Przez wodę zaczynają przebijać się pierwsze promienie słońca, wokół pływają ławice małych rybek, a ściany pokrywają kolorowe koralowce. Tempo gry wyraźnie rośnie.
* **Główna mechanika strefy:** **Prądy morskie i elastyczne odbicia.** Pojawiają się boczne prądy znoszące postać oraz miękkie ukwiały, które działają jak trampoliny.
* **Przeszkody:**
  * **Rozdymki:** Pływają spokojnie, ale gdy gracz się zbliży, gwałtownie nadymają się do ogromnych rozmiarów, blokując przejście i wystawiając kolce.
  * **Ostre koralowce:** Niektóre fragmenty ścian nie nadają się do przyczepienia — dotknięcie ich rani postać.
  * **Małże-pułapki:** Co kilka sekund otwierają się i zamykają z ogromną siłą, tworząc falę uderzeniową w wodzie.
* **Finał etapu (Mini-Boss / Wyzwanie):** Strefa silnych wirów wodnych, gdzie trzeba przeskakiwać z jednego prądu w drugi, omijając ławicę krabów spadających z półek skalnych.

---

### Etap 4: Strefa Fal i Statków (Głębokość: 200m – 0m / Powierzchnia)
* **Atmosfera i wizualia:** Bardzo jasno, widać falującą taflę wody nad głową i kadłuby statków. Woda staje się bardziej burzliwa, a kolory są żywe i nasycone.
* **Główna mechanika strefy:** **Wyporność i fale.** Im bliżej powierzchni, tym bardziej woda „ciągnie” gracza w górę, ale fale rzucają nim na boki, utrudniając precyzyjne celowanie.
* **Przeszkody:**
  * **Kotwice i łańcuchy:** Opadają z hukiem z góry, tworząc falę bąbelków przed uderzeniem (ostrzeżenie dla gracza).
  * **Sieci rybackie:** Dryfują powoli na boki — wpadnięcie w nie wymaga szybkiego klikania w ekran, żeby się uwolnić.
  * **Mewy nurkujące z góry:** Na ostatnich metrach przed powierzchnią ptaki przebijają taflę wody, próbując złapać ośmiornicę (widać ich cień na powierzchni tuż przed atakiem).
* **Finał gry:** Wyskoczenie ponad taflę wody w zwolnionym tempie (bullet-time), lądowanie na małej, bezludnej wysepce z palmą i podziwianie zachodu słońca.

---

## Podstawowa Pętla Sterowania (Mobile)
* **Przeciągnij i puść (Slingshot):** Naciągnięcie palcem w dowolnym miejscu ekranu (jak z procy) wystrzeliwuje ośmiornicę w wybranym kierunku.
* **Atrament (Zasób):** Każdy skok zużywa energię/atrament. Przyczepienie się do bezpiecznej ściany lub zjedzenie małej krewetki po drodze natychmiast odnawia zapas.