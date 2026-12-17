# Etap 1: Podwodne Laboratorium — Opis Przeciwników i Zagrożeń

> **Dokument projektowy zagrożeń (Enemies & Hazards)**  
> **Dokumenty nadrzędne:** [start-idea.md](file:///c:/dev/climbing-game/designs/start-idea.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [struktura-trasy-pacing-ekonomia.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/struktura-trasy-pacing-ekonomia.md), [opis-animacji.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-animacji.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-eventow-mechanik.md)  
> **Uwaga:** Czasy, zasięgi i rozmiary ustala się w implementacji; poniżej zasady i charakter.

---

## 1. Filozofia Zagrożeń

W laboratorium nie ma jeszcze dzikich drapieżników — przeciwnikiem jest **zautomatyzowany system zabezpieczeń stacji „ABYSS” i jego awarie**. Każde zagrożenie spełnia trzy zasady:
1. **Rytm i przewidywalność:** Działa w czytelnych cyklach, bez losowych ataków z zaskoczenia.
2. **Telegraphing:** Faza aktywna jest zawsze poprzedzona wyraźnym ostrzeżeniem **wizualnym i dźwiękowym**, dość długim, by gracz zdążył zareagować, i nie opartym wyłącznie na kolorze.
3. **Sprawiedliwe hitboxy:** Strefa obrażeń jest nieco mniejsza niż jej efekt wizualny, by otarcia na ekranie dotykowym nie bolały.

---

## 2. Siatka Przechwytująca na Wysięgniku

* **Rola:** Pierwsze rytmiczne zagrożenie, uczące obserwacji timingu przed skokiem wzdłuż ściany. Pojawia się w Sekcji 2.
* **Wygląd:** Stalowa obudowa w ścianie, z której wysuwa się teleskopowe ramię z obręczą i napiętą siatką oraz diodą alarmową.
* **Cykl:** spoczynek (dioda spokojna, obudowa jest bezpieczna) → ostrzeżenie (dioda miga, ramię drga, pojawia się przerywany obrys zasięgu) → szybkie wysunięcie → faza aktywna (siatka blokuje pas przy ścianie) → płynny powrót (bez obrażeń).
* **Kolizja:** Głowica siatki to `HAZARD` — odrzuca bohatera w stronę środka kanału, nie więzi go. Trzon ramienia za głowicą zachowuje się jak bezpieczne, odbijające `NON_STICKY`.
* **Rytm:** Jeden spójny rytm dla standardowej siatki w całym etapie, dobrany tak, by w oknie spoczynku starczało czasu na skok.
* **Warianty:** standardowa (Sekcje 2–3); parami, naprzemiennie, tworząc slalom (Sekcja 4); **ramiona robotyczne Hali Maszyn** (Sekcja 3b) — gęsto, na całej wysokości hali, w śliskich obudowach maszyn (nie do chwycenia).
* **Kontra gracza:** skok w oknie spoczynku albo przejście środkiem / drugą ścianą.

### 2.4. Czujnik Grupowy i Atrament jako Narzędzie
* Siatki nie mają własnych oczu. **Jeden czujnik z soczewką steruje całą grupą ramion** i jest z nimi połączony widocznymi kablami. Stoi w strategicznym miejscu — przy półce, z której da się strzelić tuż obok niego (a nie pod łapą siatki).
* **Atrament rozbryźnięty przy czujniku zwiera go**: wszystkie ramiona grupy chowają się i gasną do restartu od punktu kontrolnego, a prądy napędzane maszynami (zasysanie w Hali Maszyn) zamierają. Panel naukowców w tle pokazuje brak sygnału.
* To **opcjonalna nagroda za odwagę**, nie wymóg: każdą siatkę nadal da się ominąć rytmem. Użycie atramentu kosztuje paliwo ruchu, więc gracz sam waży ryzyko.
* Pierwszy czujnik (Sekcja 2) uczy mechaniki w bezpiecznych warunkach, z podpowiedzią w zatrzymanym kadrze (dymek wskazujący czujnik). Drugi (Hala Maszyn, ~2/3 wysokości) jest nagrodą za dotarcie do niego: wyłącza całą halę. W Etapie 2 ta sama idea (atrament jako światło i broń) rozwija się w pełni.

---

## 3. Uszkodzony Przewód Pod Napięciem

* **Rola:** Kontroluje trajektorię lotu w środku kanału i nad dyszami. Pierwszy raz pojawia się pod koniec Sekcji 1, w bardzo łatwym układzie.
* **Wygląd:** Czarno-żółte kable zwisające lub rozpięte między ścianami, z odsłoniętym miedzianym rdzeniem.
* **Cykl:** bezpieczny spoczynek (kabel całkowicie nieszkodliwy) → ładowanie (iskry, wibracja, biegnący impuls) → wyładowanie (łuk elektryczny: `HAZARD`, porażenie i odrzut).
* **Warianty:** zwisający pojedynczy (Sekcje 1–3); poziomy lub skośny „bramką” (Sekcje 3–4); wahadłowy (Sekcja 4, rzadki — tylko kilka sztuk w etapie).
* **Kontra gracza:** przelot w fazie spoczynku; nad dyszą — szybki strzał w bok w bullet-time.

---

## 4. Dysza Wentylacyjna z Bąbelkami

* **Rola:** Modyfikator ruchu będący jednocześnie narzędziem i zagrożeniem — oszczędza atrament, ale brak kontroli nad kierunkiem może wepchnąć gracza w kabel lub siatkę powyżej. Pierwsza dysza w Sekcji 1 jest w pełni bezpieczna.
* **Zachowanie:** Nie zadaje obrażeń. Tworzy strefę sił zmieniającą kierunek i tempo lotu. Gracz może w każdej chwili wystrzelić się z procy i opuścić strumień.
* **Warianty:** ciągła (Sekcje 1, 3, 5, także w pościgu); pulsacyjna (Sekcje 3–4) z wyraźnym ostrzeżeniem przed włączeniem (pojedyncze bąbelki, drżąca kratka).
* **Uwaga projektowa:** Pęd po wyjściu ze strumienia jest większy niż sama strefa — ustawiając zagrożenia nad dyszami trzeba to uwzględnić.

---

## 5. Grodzie Odcinające (Finał, Sekcja 5)

* **Rola:** Zbiorowy „boss pościgowy” kończący Etap 1.

### 5.1. Zamykające się Grodzie
* Ciężkie dwuskrzydłowe grodzie zamykają się od dołu jedna po drugiej, a za nimi posuwa się ciągła strefa odcięcia z czerwonym światłem.
* **Tempo:** Niższe od tempa płynnie wspinającego się gracza, ale na tyle bliskie, by każde zawahanie było odczuwalne. Pościg nie może być trywialny.
* **Rubber-banding:** lekkie przyspieszenie, gdy gracz ucieknie zbyt daleko; chwilowe zwolnienie po obrażeniu.
* **Czas:** Pościg jest odporny na bullet-time (nie daje on przewagi nad grodziami).
* **Kontakt:** Natychmiastowa porażka etapu (*„Złapana w śluzie!”*) i szybki restart.

### 5.2. Boczne Zaciski Śluzowe
* Kilka par rygli, które okresowo zwężają kanał. Zawsze zostawiają wyraźny, bezpieczny prześwit pośrodku.
* Cykl: otwarte → ostrzeżenie (czerwone koguty i przerywana linia) → przymknięte.
* Czoło rygla to `HAZARD`; odrzut kieruje w górę i do środka, **nigdy w dół, w pościg**. Górna i boczna powierzchnia rygla nie blokuje drogi.

---

## 6. Podmioty Neutralne i Narracyjne

* **Naukowcy projektu „ABYSS”:** Zawsze w warstwie tła, za pancernym szkłem, bez hitboxów. Sygnalizują uruchamianie pułapek i rosnącą panikę.
* **Krewetki (bio-pokarm):** Pasywne, unoszą się lekko w miejscu. Zebranie przywraca część atramentu i na chwilę podtrzymuje lot.
