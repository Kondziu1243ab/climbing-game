# Etap 1: Podwodne Laboratorium — Opis Animacji i VFX

> **Dokument animacji i efektów specjalnych (Animation & VFX)**  
> **Dokumenty nadrzędne:** [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md), [ekran-startowy-i-koncowy.md](file:///c:/dev/climbing-game/designs/ekran-startowy-i-koncowy.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)  
> **Powiązania poziomowe:** [opis-srodowiska-grafiki.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-srodowiska-grafiki.md), [opis-przeciwnikow.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-przeciwnikow.md), [opis-eventow-mechanik.md](file:///c:/dev/climbing-game/designs/level1-laboratorium/opis-eventow-mechanik.md)  
> **Uwaga:** Opisujemy charakter i „odczucie” ruchu. Dokładne czasy, amplitudy i krzywe easingu ustala się przy implementacji animacji.

---

## 1. Animacje Bohatera Specyficzne dla Etapu 1

Bazowe stany animacji definiuje [design-bohatera.md](file:///c:/dev/climbing-game/designs/design-bohatera.md). W Etapie 1 dochodzą kontekstowe reakcje:
1. **Idle w zbiorniku:** Delikatne unoszenie, miękkie falowanie macek, oczy śledzące punkt dotyku przed naciśnięciem **„Uciekaj”**.
2. **Wyjście ze zbiornika:** Krótkie zdziwienie (szeroko otwarte oczy, drżenie macek), po czym natychmiastowa gotowość do celowania.
3. **Odbicie od szkła:** Krótki *squash* przy uderzeniu, szybkie odbicie z wyrazem zaskoczenia; na tafli na chwilę zostaje ledwo widoczny ślad przyssawek lub krąg bąbelków.
4. **Surfowanie w strumieniu dyszy:** Lekka wibracja ciała, macki falują szybciej, wokół płaszcza wirują drobne bąbelki.
5. **Porażenie prądem:** Na początku odrzutu postać owinięta błyskającymi niebiesko-białymi iskrami (kontrast z czerwonym błyskiem zwykłych obrażeń).
6. **Wyrzut przez zawór:** Mocny *stretch* w górę w chmurze białej piany, potem zwolnienie i spokojne rozejrzenie się po ciemności.

---

## 2. Naukowcy za Szybą (warstwa tła)

Animacje zapętlone lub wyzwalane, gdy kamera mija sekcję:
* **Sekcja 1 (obserwator przy konsoli):** idle — kiwanie głową nad notatnikiem; reakcja — gwałtowny obrót głowy ku szybowi, odłożenie notatnika, kilka kroków do szyby.
* **Sekcja 2 (galeria, dwie osoby):** jedna stuka w szybę, druga naciska podświetlony panel — wizualnie zsynchronizowane z uruchomieniem siatek.
* **Sekcja 3 (technik na kładce):** bieg wzdłuż schodów za bulajami, szarpanie czerwonego zaworu.
* **Sekcja 2 (młody badacz):** odkłada notatki, cofa się o krok od panelu z rękami przy ciele i patrzy na Oktusia szeroko otwartymi oczami.
* **Sekcja 4 (młody badacz):** próbuje chwycić rękę głównego badacza i zostaje odsunięty.
* **Sekcja 4 (główny badacz):** podniesienie osłony przycisku, mocne uderzenie w czerwony przycisk — w tej samej chwili zapalają się koguty w całym szybie.

---

## 3. Animacje Zagrożeń

### 3.1. Siatka Przechwytująca
* **Spoczynek:** Spokojnie pulsująca dioda.
* **Ostrzeżenie:** Dioda przyspiesza i zmienia kolor z bursztynu w czerwień, obudowa drży, rośnie przerywany obrys zasięgu.
* **Wysunięcie:** Szybkie, z lekkim *overshootem* dla wrażenia masy i sprężystości.
* **Powrót:** Gładkie wsunięcie.
* **Oślepiony czujnik (grupowy):** Soczewka przestaje skanować i zostaje zalana atramentem, iskra biegnie kablami do ramion grupy, ramiona po kolei gasną i opadają bezwładnie do obudów; prąd zasysający w hali zwalnia i zamiera. Na tle panel z napisem braku sygnału.
* **Śluza:** Ciężkie drzwi przesuwają się z drganiem, pompy wypuszczają bąbelki z kratek, lampka cyklu zmienia kolor (żółta → zielona); Oktuś na chwilę przywiera do ściany i rozgląda się, gdy kamera się oddala.

### 3.2. Przewód pod Napięciem
* **Spoczynek:** Kabel kołysze się lekko w prądzie wody.
* **Ładowanie:** Wzdłuż kabla biegnie coraz szybszy błyszczący impuls, końcówka sypie drobnymi iskrami.
* **Wyładowanie:** Łamana linia błyskawicy odświeżana klatkowo, otoczona półprzezroczystą błękitną poświatą (tryb addytywny). Przy ograniczonych błyskach (zob. dostępność) łuk ma łagodniejszy, mniej migotliwy wariant.

### 3.3. Dysza z Bąbelkami
* Kratka drga podczas wyrzutu, a z otworu bije ciągła smuga bąbelków w dwóch rozmiarach, przyspieszających w strefie siły i rozpraszających się na jej końcu.
* Wariant pulsacyjny: przed włączeniem kilka większych, powolnych bąbelków i rozjaśnienie diody.

### 3.4. Grodzie
* **Zamykanie:** Dwa ciężkie skrzydła zjeżdżają do środka, na styku sypią się iskry; każde zamknięcie słyszalne tuż pod kamerą daje mikro-wstrząs.
* **Zaciski boczne:** Płynne wysunięcie, przed zamknięciem pulsujące czerwone światło na szynie.

---

## 4. Animacje Otoczenia i Ekosystemu

* **Krewetki:** Szybkie ruchy odnóży i łagodna pionowa lewitacja. Zebranie: znikają w rozbłysku turkusowego pierścienia, a drobne iskry bioluminescencji lecą ku bohaterowi.
* **Membrany (`BOUNCE_PAD`):** Idle — subtelne „oddychanie”; odbicie — wyraźne wgniecenie i sprężysty wyskok z pierścieniem wody.
* **Oświetlenie alarmowe:** Obrotowe lampy rzucają okresowe czerwone i bursztynowe rozbłyski po ścianach szybu.
* **Blackout:** Lampy migoczą coraz mocniej i gasną; widoczne zostają diody zagrożeń i błękitny blask Oktusia, który na chwilę mocniej pulsuje. Powrót zasilania jest czerwony, z lekkim „rozbłyskiem” lamp.
* **Zbiornik startowy:** Pokrywa odskakuje, uwalniając jednorazową kolumnę bąbelków.

---

## 5. Przejście Wyjściowe (Etap 1 → Etap 2)

1. **Otwarcie zaworu:** Masywne zapadki rozsuwają się promieniście, pojawia się biała fala ciśnienia i zasłona bąbelków.
2. **Wyrzut:** Krótki automatyczny lot w górę, kamera płynnie się oddala i pokazuje za plecami bohatera oddalającą się, jarzącą cyjanem i czerwienią kopułę stacji „ABYSS”.
3. **Cisza:** Zawór zatrzaskuje się z dalekim błyskiem, czerwona poświata alarmu znika, tło przechodzi w głęboką czerń Rowu, a wokół Oktusia miękko rozświetla się jego własna błękitna bioluminescencja. Kontrola wraca do gracza na początku Etapu 2.
