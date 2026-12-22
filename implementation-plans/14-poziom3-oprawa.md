# 14 — Poziom 3 „Rafa Koralowa”: grafika Docelowa, przejścia i animacje

> **Zmiana (2026-12-22, plan [15](15-trzy-etapy-i-porzadki.md)):** głębokości to teraz `150 → 20 m`, rafa jest domem Oktusia i końcem gry (bez cienia statku i Etapu 4), a Playground, listy testów, Studio i poligony zostały usunięte. Treść niżej opisuje stan sprzed tej zmiany.
> **Status:** zaakceptowany (2026-12-22). Pilot zaakceptowany, etapy A–I zbudowane i na `main`; zostaje ocena na telefonie, lista „Niezrobione” w §6. Poziom otwarty dla graczy 2026-12-22.
> **Poprzednie plany:** [`13`](13-poziom3-basic.md) (cały poziom w Basic), [`10`](10-poziom2-oprawa.md) i [`12`](12-poziom2-spojnosc-oprawy.md) (oprawa Poziomu 2, wzór i lekcje), [`06`](06-poziom1-rysowana-oprawa.md) (rysunki SVG).
> **Design:** [środowisko](../designs/level3-rafa/opis-srodowiska-grafiki.md), [animacje](../designs/level3-rafa/opis-animacji.md), [mieszkańcy](../designs/level3-rafa/opis-przeciwnikow.md), [przejścia między etapami](<../designs/przejscia-pomiedzy etapami.md>).
> **Bez zmian:** mapa, kolizje, trudność i tryb Basic. Widoki tylko czytają stan gry. Wyjątki to scenki z §4: zmieniają czas kroków skryptu i blokadę sterowania.

---

## 0. Stan wyjściowy

| Co | Dziś |
| :-- | :-- |
| Poziom | Grywalny od początku do końca w Basic, ukryty przed graczami. W trybie Docelowa wygląda tak samo |
| Murena, nory, pęknięcia, kryjówki, ryk | `MorayGreyboxView` (kółka i kreski rysowane co klatkę) |
| Prądy, bąble, rozdymki, małże, żółw, perły, rozżarzenie | `ReefGreyboxView` |
| Kraby, pękające półki | `TrenchGreyboxView`, `AbyssGreyboxView` (wspólne z Poziomem 2) |
| Efekty ekranu | `ScreenFx`: błysk słońca, białe światło, czerwony puls. Gotowe, zostają |
| Bohater | Gotowy rig, ale bez póz tego poziomu (żółw, prąd, małża, bąble, kryjówka) |
| Początek poziomu | Sonda leży w miejscu, jest tylko błysk i wstrząs. Przylotu i ataku mureny z designu nie ma |
| Koniec poziomu | Ściemnienie do czerni, choć design mówi o białej pianie i cieniu statku |
| Zmiana poziomu | Twarde cięcie (`Engine.setScene`) po podsumowaniu, we wszystkich poziomach |
| Brakuje | `art/`, widoków oprawy, `studio.ts`, `preload.ts`, `smoke:level3` |

**Zmiany względem designu:** manty nie ma (wypadła z rzeki po teście gracza), a „Prądy” to dwa nurty rozdzielone rafą z oknami.

---

## 1. Zasady

Większość to lekcje z Poziomów 1 i 2, za które zapłaciliśmy poprawkami w planie 12.

1. **Pięć miejsc, pięć obrazów.** Sekcję poznaje się po jednym zrzucie: własne światło, skała i kształty (§2).
2. **Za trasą zawsze jest coś.** Każda sekcja od razu dostaje tło z głębią, żeby półki nie wisiały w pustce.
3. **Chwyt poznaje się po jednym znaku** w całym poziomie: jasna, chropowata góra półki. Śliskie ma mokry, ukośny połysk. Bez świecących ramek.
4. **Okrągłe pomaga, ostre rani.** Szkarłat jest tylko dla rzeczy, które ranią. Tło go nie używa.
5. **Rysunek ma rozmiar kolizji.** Duże jeżowce (promień 42 i 58) wypełniają dokładnie swój okrąg, a kolce wystają najwyżej o 4 px.
6. **W półmroku świeci tylko to, co jest światłem.** Ciało leży pod ciemnością, świecenie i ostrzeżenia nad nią.
7. **Ostrzeżenie zawsze wygrywa** z ozdobą i efektem ekranu. Przejście nie może wypaść w chwili ataku.

---

## 2. Wygląd sekcji

| Sekcja | Światło i woda | Skała | Tło i życie |
| :-- | :-- | :-- | :-- |
| **1. Legowisko** | Zielonkawy półmrok, czerwony puls obroży | Czarna, wyślizgana; półki chropowate | Żebra i kości, tunele, wrak sondy, dym czarnych kominów |
| **2. Skałki** | Półmrok, cienkie smugi światła, perłowa Grota Bąbli | Piaskowiec, mech, ciasne szczeliny | Mchy, kraby w szparach, coraz jaśniejsza góra |
| **3. Żywy Ogród** | Turkusowy dzień, promienie | Kremowy wapień, masa perłowa na śliskich ścianach | Gęste korale, gąbki, błazenki, ławice uciekające przed Oktusiem |
| **4. Rzeka** | Złote słońce, jasna woda | Wapienne filary, środkowa rafa z oknami | Dużo pustki, dalekie łuki, plankton |
| **5. Brama Rafy** | Cień; po każdym pęknięciu wpada kolejny snop słońca | Ogromne, popękane sklepienie z koralowca | Czerwona lampka w głębi, pył w świetle |

**Skąd rysunki:** skały, tła, woda i efekty powstają w kodzie (warianty bez powtarzającego się kafla). Postacie i rekwizyty powstają jako SVG z zapasem z kodu: murena, żółw, rozdymka, małża, skrzydlica, krab, jeżowiec, ukwiał, sonda.

---

## 3. Animacje

**Kto czym rusza:**
- **Pozycja i stan** zawsze z logiki gry, nigdy z osobnej animacji. Inaczej obraz rozjedzie się z kolizją.
- **Ruch wtórny** (oddech, płetwy, falowanie): sinusy w `update(dt)`.
- **Zdarzenia jednorazowe i scenki:** GSAP na `worldClock`, więc stają przy pauzie i dymku.
- **Długie ciała** (murena, czułki ukwiału): `MeshRope`.

### 3.1. Murena (`MorayRig`, jeden dla całego poziomu)

| Moment | Animacja |
| :-- | :-- |
| Nora | Oczy otwierają się w ciemności → głowa wystrzela → kłapnięcie → chwila bezruchu → powolny powrót |
| Wybicie ze ściany | Pęknięcia w skale w miejscu ataku, odłamki, potem jak wyżej |
| Pościg | Cielsko sunie w tunelu za skałą, czerwona lampka obroży. Raz na jakiś czas wielki cień z boku kadru, nigdy na drodze gracza |
| Arena: krążenie | Fala biegnie od głowy do ogona, skręty po łuku |
| Arena: celowanie i atak | Zwinięcie jak sprężyna, linia ataku jaśnieje, wyprost |
| Ogłuszenie | Głowa opada, oczy przymknięte, ciało wiotkie |
| Ryk | Paszcza szeroko, skrzela stają dęba, pierścień wody |
| Odejście | Obroża pęka, lampka gaśnie, spojrzenie na Oktusia, spokojne odpłynięcie |

### 3.2. Pozostali mieszkańcy

| Kto | Animacja |
| :-- | :-- |
| Rozdymka | Drgnięcie → szybkie nadęcie z przerostem → ugięcie przy odbiciu → drżenie → strużka bąbelków |
| Małża | Oddech wieka → drżenie narastające z czasem → trzask i pierścień wody w kierunku strzału |
| Żółw | Spokojne płetwy, przechył na zakręcie, ugięcie przy lądowaniu, spojrzenie za siebie, gdy ktoś wsiada, spada lub stoi na półce |
| Skrzydlica | Wachlarz kolców faluje, obrót na końcu toru |
| Krab | Piasek z sufitu (ostrzeżenie) → spadanie z machaniem szczypcami |
| Ukwiał | Czułki falują, przy odbiciu uginają się i prostują |
| Pękająca półka | Rysy rosną z licznikiem gry, odłamki spadają, półka odrasta z piasku |
| Jeżowiec | Kolce lekko się ruszają; przy trafieniu krótkie zjeżenie |

### 3.3. Oktuś

| Sytuacja | Poza |
| :-- | :-- |
| Rozżarzony (za długo stoi) | Plamki pulsują coraz szybciej, wzrok ucieka na boki, po skoku smuga iskier |
| W kryjówce | Kuli się, przygasa, oczy śledzą murenę |
| Murena blisko | Szerokie oczy, podwinięte macki |
| W bąblach i pod sufitem | Macki unoszą się w górę, odwraca się razem z ciążeniem |
| W prądzie | Wyciągnięty z nurtem, macki za nim |
| Na żółwiu | Siedzi swobodnie, macki powiewają zgodnie z ruchem |
| W małży | Zapada się z zaskoczeniem, po wystrzale leci jak strzała |
| Wyjście na światło | Patrzy w górę, mruży oczy, jego blask blednie |

Pozy wybiera czysta funkcja `heroMood(runtime)` z testami. `PlayerView` miesza je płynnie, więc nic nie przeskakuje. Bohater jest wspólny, dlatego pozy widać też w Basic.

### 3.4. Woda

- **Rzeka:** wstęga smug i planktonu płynie dokładnie z prędkością nurtu. Granica prądu jest wyraźna, a okna w rafie mają jasne brzegi. Przed jeżowcem woda się burzy, więc zatkany prąd widać wcześniej.
- **Trafienie w rzece:** krótki wir i bąble niosą Oktusia z powrotem na półkę, zamiast nagłego przeskoku.
- **Bąble:** perłowa woda z gęstymi bąblami w górę, żeby nie pomylić jej z prądem.
- **Wielki prąd:** słup białej piany na całą wysokość kadru.

---

## 4. Przejścia

### 4.1. Między poziomami

| Przejście | Przebieg |
| :-- | :-- |
| **Wspólna kurtyna** (wszystkie poziomy) | Zamiast twardego cięcia: fala bąbelków zakrywa ekran (ok. 0,35 s) → zmiana sceny i wypiekanie tekstur pod zasłoną → fala odsłania ekran (ok. 0,45 s). Także przy „Zagraj ponownie” i wyjściu do menu |
| **Poziom 2 → 3** „Zgaszona latarnia” | Ciemność, stożek reflektora → sonda wlatuje na półkę z Oktusiem → błysk zębów → trzask, światło gaśnie → plamki Oktusia rozświetlają się → sterowanie. Najwyżej 5 s, dotyk pomija |
| **Poziom 3 → 4** „Wylot nad rafę” | Wielki prąd wynosi Oktusia w białej pianie, kamera się oddala, rafa zostaje w dole, z góry nasuwa się cień statku ze snopem światła → biel → podsumowanie. Ok. 4 s |

### 4.2. Między sekcjami

| Granica | Co widać | Jak |
| :-- | :-- | :-- |
| Legowisko → Skałki | Szczelina: Oktuś wciska się w skałę, paszcza uderza tuż za nim, głazy zamykają wejście. Zieleń ustępuje chłodnemu błękitowi | Scenka ≤ 2 s ze zwolnieniem czasu, `DoorArt` z głazów |
| Skałki → Ogród | Okno światła: biały zalew, a potem kolory wracają od środka w ok. sekundę | Istniejący `whiteOut`, narastające promienie od `-6400`, tło nasyca się po błysku |
| Ogród → Rzeka | Ostatni metr na żółwiu: ściany się rozchodzą, wchodzi złote światło, kamera lekko się oddala. Żółw ogląda się i odpływa w tło | Bez zatrzymania gry |
| Rzeka → Brama | Laguna cichnie, z góry nasuwa się cień sklepienia, w głębi zapala się i gaśnie czerwona lampka | Bez zatrzymania gry |
| Gardziel → arena | Podłoga zamyka się za Oktusiem, kamera się oddala, oczy mureny otwierają się w mroku | `DoorArt`, istniejący `zoom` |
| Koniec starcia | Sklepienie się wali, słońce zalewa jaskinię, obroża pęka, murena odpływa, rusza wielki prąd | Scenka ≤ 4 s, sterowanie zablokowane, prąd startuje po niej |

### 4.3. Wspólne reguły przejść

- **Kolory wody, skał i światła** mieszają się płynnie na ok. 500 px, liczone z wysokości. Działa to też po upadku i restarcie.
- **Restart z punktu kontrolnego** od razu ustawia stan końcowy każdej scenki. Scenka gra raz na podejście.
- **Kontrola:** poza czterema scenkami (początek, szczelina, koniec starcia, wylot) przejście nigdy nie zabiera sterowania.
- **Ograniczony ruch w systemie:** bez drgań, przechyłów i zniekształceń, zamiast błysku łagodne rozjaśnienie, zamiast fali bąbelków zwykłe przenikanie.

---

## 5. Architektura

```
levels/level3-rafa/
  art/    reefPalette · surfaceTextures · backdropTextures · floraTextures
          morayTextures · creatureTextures · waterTextures · propTextures
  view/   ReefScenery (jest; łączy widoki)
          ReefSurfacesView (SurfacesArt)   ReefBackdropView
          MorayRig · MorayArtView          ReefCreaturesView
          ReefWaterView (prądy, bąble)     ReefDoorArt (głazy, podłoga, sklepienie)
          ReefTransitions (granice sekcji) ReefCutscenes (sonda, odejście, wylot)
  data/level3Look.ts   strefy wyglądu wg wysokości
  studio.ts · preload.ts
render/hero/heroMood.ts     pozy bohatera (wspólne)
app/SceneCurtain.ts         kurtyna między scenami (wspólna)
```

- **Oprawa wchodzi po kawałku.** Widoki greybox dostają listę `skip` (np. `moray`, `puffers`, `streams`): co ma już oprawę, przestaje się rysować, reszta zostaje. Tak samo zrobiliśmy w Poziomie 2.
- **Poligon mureny** korzysta z `ReefScenery`, więc dostaje oprawę razem z poziomem.
- **Kurtyna** wymaga małej zmiany w `Engine.setScene`: podmiana sceny w połowie animacji. Kolejne dotknięcie w tym czasie jest ignorowane.
- **`fade` w skrypcie** dostaje kolor, bo wylot kończy się bielą, a nie czernią.
- **Koniec starcia:** odejście mureny rysuje widok po sygnale `roofBroken`; w skrypcie zmienia się tylko blokada sterowania i moment startu prądu.
- **HUD, dymki i kropki strzału** dostają ciemną obwódkę, bo od Ogrodu tło jest jasne. Dotyczy wspólnego UI, więc sprawdzamy też Poziomy 1–2.

**Wydajność (S20 FE, cel 60 kl./s):** bez `Graphics` rysowanych co klatkę w oprawie, ukrywanie poza kadrem, 3 warstwy paralaksy, plankton ≤ 80, bąble ≤ 90, wielki prąd ≤ 150 cząsteczek. Zniekształcenie wody przy ryku to pierścień z tekstury, a nie filtr całego ekranu.

---

## 6. Etapy

Po każdym etapie: `typecheck`, testy, zrzuty kontrolne, wpis na liście testów, merge do `main`. Poziom pozostaje ukryty. `test:slow` tylko przy zmianie danych poziomu lub fizyki.

**A. Fundament**
- [x] `reefPalette` z testem kontrastów, `level3Look`, `preload`, `studio`, `skip` w widokach greybox.
- [x] `smoke:level3` (każdy punkt kontrolny w obu trybach) i pomiar płynności (`npm run perf -- --level=3`, z `--basic` dla porównania).

**B. Pilot stylu** — *punkt decyzji gracza*
- [x] Dwa krótkie kawałki w pełnej oprawie: początek Legowiska z mureną w norze oraz pierwsze ekrany Ogrodu z rozdymką i ukwiałem.
- [x] Przejście przez okno światła, bo to największy kontrast w poziomie.
- [x] **Do oceny na telefonie:** czy styl się podoba, czy widać, co jest chwytem, a co rani. Reszta rusza po akceptacji.

**C. Skały i tła całego poziomu**
- [x] Powierzchnie i tła pięciu sekcji, płynne mieszanie kolorów, ogólne granice sekcji z §4.2.

**D. Legowisko**
- [x] Pełny `MorayRig`, nory, wybicie ze ściany, pościg, kryjówki, dym, pękające półki.
- [ ] Scenki: „Zgaszona latarnia” i szczelina.

**E. Skałki**
- [x] Grota Bąbli, kraby, szczeliny z mchem, perły.

**F. Żywy Ogród**
- [x] Rozdymki, małże, skrzydlice, jeżowce, żółw z całą jazdą, życie w tle.

**G. Rzeka**
- [x] Dwa nurty, okna w rafie, jeżowce, zabranie przez wodę na półkę, laguna.

**H. Brama Rafy**
- [x] Gardziel, arena, pęknięcia i snopy słońca, ryk, odwrócone ciążenie.
- [ ] Scenki: odejście mureny i wylot nad rafę.

**I. Oktuś, HUD i kurtyna**
- [x] Pozy z §3.3, obwódki HUD, wspólna kurtyna między poziomami.

**J. Całość**
- [ ] Przegląd zrzutów całej trasy w obu trybach, pomiar płynności, pełny test `stage` na telefonie.
- [x] Po zgodzie gracza: `available: true` (2026-12-22, razem z wyzerowaniem rankingów).

**Kolejność a testy mechaniki:** żółw i rzeka są świeżo przerobione i jeszcze nieocenione przez gracza. Ich etapy (F, G) są celowo późno, a pilot omija oba miejsca. Zmiana układu po teście nie zepsuje więc gotowej oprawy.

**Po pilocie (A i B):**
- Skały, tło i ukwiały powstały od razu dla całego poziomu, bo widok powierzchni przejmuje wszystkie naraz. Etap C to więc dopracowanie pięciu miejsc i granic sekcji.
- W nowym wyglądzie są: skały, tło, ukwiały, jeżowce, rozdymki, nory z mureną i wnęki. Pościg, arena, małże, żółw, prądy, bąble, kraby, kruche półki, drzwi i skrzydlice wyglądają jak w Basic.
- Rysunki SVG postaci powstaną po akceptacji sylwetek.
- Pomiar w kontenerze bez karty graficznej: czas pracy procesora na klatkę bez zmian, samo rysowanie jest cięższe. Płynność trzeba potwierdzić na telefonie.

---

**Niezrobione względem planu** (stan 2026-12-22):
- „Zgaszona latarnia” jako scenka między poziomami: jest fala bąbelków, a na starcie Poziomu 3 spadająca sonda i atak paszczy.
- Osobne scenki na granicach Ogród→Rzeka, Rzeka→Brama i gardziel→arena: działają tylko mieszanie kolorów, przybliżenia kamery i czerwona lampka.
- Koniec walki: pęka obroża i rusza biała kolumna prądu, ale sklepienie się nie zawala.
- Wylot nad rafę bez widoku rafy z góry (oddalenie, cień statku, biel).

## 7. Testy

- **Jednostkowe:** kontrasty palety, mieszanie stref, punkty ciała mureny (bez przerw i skoków), `heroMood`, rozmiar rysunku względem kolizji, kolejność kurtyny.
- **Skrypt:** stan po restarcie z każdego punktu kontrolnego, pominięcie scenek, sterowanie zawsze oddane.
- **Przeglądarka:** `smoke:level3`, Studio (tekstury i animacje), zrzuty granic sekcji.
- **Lista testów:** po każdym etapie wpis `stage` w obu trybach, a na końcu wpis z samymi przejściami.

## 8. Ryzyka

| Ryzyko | Co robimy |
| :-- | :-- |
| Kolorowa rafa zasłania trasę | Tło przygaszone i bez ostrych konturów; ocena już w pilocie |
| Koralowy Oktuś ginie na tle | Ciemny obrys bohatera od Ogrodu |
| Murena wygląda sztywno | `MorayRig` powstaje w pilocie, zanim oprze się na nim pościg i arena |
| Scenki nudzą przy powtórkach | Pomijane dotykiem, raz na podejście |
| Spadek płynności w Ogrodzie i na arenie | Pomiar po C, F i H; najpierw ubywa roślin i cząsteczek, nigdy ostrzeżeń |
| Kurtyna psuje Poziomy 1–2 | Osobny etap, smoke wszystkich poziomów |

## 9. Poza planem

Docelowe dźwięki i muzyka Poziomu 3 (do tego czasu grają zastępcze), Poziom 4, zmiany trudności i układu mapy.
