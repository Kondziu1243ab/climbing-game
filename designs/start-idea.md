# Ucieczka z Głębin – Koncepcja Gry

**Gatunek:** Zręcznościowa / Wspinaczkowa (Vertical Climber)  
**Platforma:** Web (zoptymalizowana pod urządzenia mobilne – orientacja pionowa)  
**Bohater:** Mała ośmiornica uciekająca z podwodnego laboratorium do domu, na słoneczną rafę koralową.

> **Uwaga (2026-12-22):** gra ma trzy etapy i kończy się na rafie. To jest pierwszy szkic pomysłu; aktualny opis jest w [głównym opisie fabuły](glowny-opis-fabuly.md) i w folderach etapów.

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

### Etap 2: Rów Oceaniczny (Głębokość: 2000m – 1350m)
* **Atmosfera i wizualia:** Niemal całkowita ciemność. Ośmiornica emituje delikatną bioluminescencję, a jedynym źródłem światła w otoczeniu są świecące organizmy głębinowe i stare wraki.
* **Główna mechanika strefy:** **Ograniczona widoczność i strzał atramentem.** Wystrzelenie chmury atramentu nie tylko daje odrzut, ale też chwilowo rozświetla lub ogłusza drapieżniki w pobliżu.
* **Przeszkody:**
  * **Świecące meduzy:** Poruszają się powoli w górę i w dół. Dotknięcie ich parzy (odbiera życie i spowalnia), ale są głównym źródłem światła w ciemności.
  * **Żabnice (ryby głębinowe):** Wiszą w bezruchu, wabiąc gracza swoim światełkiem — gdy podpłyniesz za blisko, gwałtownie rzucają się w bok.
  * **Spadające kamienie i złom:** Odłamki ze starych wraków statków, które osuwają się ze ścian skalnych.
* **Finał etapu (Mini-Boss / Wyzwanie):** Ucieczka z rozpadającego się wraku na grzbiet sondy, która wywozi ośmiornicę z `1350 m` na `150 m` (pościg mureny przeszedł do Etapu 3).

---

### Etap 3: Rafa Koralowa (Głębokość: 150m – 20m)
* **Atmosfera i wizualia:** Eksplozja kolorów. Przez wodę zaczynają przebijać się pierwsze promienie słońca, wokół pływają ławice małych rybek, a ściany pokrywają kolorowe koralowce. Tempo gry wyraźnie rośnie.
* **Główna mechanika strefy:** **Prądy morskie i elastyczne odbicia.** Pojawiają się boczne prądy znoszące postać oraz miękkie ukwiały, które działają jak trampoliny.
* **Przeszkody:**
  * **Rozdymki:** Pływają spokojnie, ale gdy gracz się zbliży, gwałtownie nadymają się do ogromnych rozmiarów, blokując przejście i wystawiając kolce.
  * **Ostre koralowce:** Niektóre fragmenty ścian nie nadają się do przyczepienia — dotknięcie ich rani postać.
  * **Małże-pułapki:** Co kilka sekund otwierają się i zamykają z ogromną siłą, tworząc falę uderzeniową w wodzie.
* **Finał etapu (Mini-Boss / Wyzwanie):** Ostateczne starcie z mureną, którą trzeba przechytrzyć światłem.
* **Finał gry:** Wielki prąd wynosi ośmiornicę na słoneczną koronę rafy, gdzie czekają inne ośmiornice. Jest w domu.

---

## Podstawowa Pętla Sterowania (Mobile)
* **Przeciągnij i puść (Slingshot):** Naciągnięcie palcem w dowolnym miejscu ekranu (jak z procy) wystrzeliwuje ośmiornicę w wybranym kierunku.
* **Atrament (Zasób):** Każdy skok zużywa energię/atrament. Przyczepienie się do bezpiecznej ściany lub zjedzenie małej krewetki po drodze natychmiast odnawia zapas.