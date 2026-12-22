# Etap 3: Rafa Koralowa — Mechaniki i Eventy

> **Dokument nadrzędny:** [fizyka i rdzeń](../physics-main-mechanics.md)
> **Powiązane:** [struktura trasy](struktura-trasy-pacing-ekonomia.md), [mieszkańcy i zagrożenia](opis-przeciwnikow.md)
> Liczby: plan [`13-poziom3-basic.md`](../../implementation-plans/13-poziom3-basic.md).

---

## 1. Światło jako przynęta (Legowisko, Brama Rafy)

* Oktuś świeci zawsze. **Rozbłysk atramentu, który zostaje po strzale, świeci jaśniej niż on.** Murena wybiera najjaśniejsze widoczne światło.
* Skutek: murena uderza w miejsce, **z którego** padł strzał, a nie w lecącego bohatera. Kto strzela i leci dalej, jest bezpieczny. Kto stoi na widoku i się zastanawia, sam jest celem.
* **Kryjówki** (nisze w skale i dym czarnych kominów) ukrywają światło Oktusia. Murena nie atakuje, gdy nic nie widzi. Strzał z kryjówki zostawia rozbłysk, więc zdradza kryjówkę na chwilę. Kryjówka to krótki oddech, nie miejsce do czekania: tam też się rozżarza, tylko wolniej.
* Cel ataku jest ustalony, gdy zapalają się oczy. Od tej chwili gracz ma stały, czytelny czas na ucieczkę.
* **Słońce:** murena nigdy nie wpływa do jasnej wody ani w snop słońca.
* **Kruszenie skał (Brama Rafy):** uderzenie mureny rozbija popękane miejsce. Wciąga ją tam **tylko rozbłysk atramentu** tuż przy pęknięciu, nie sam Oktuś. Nie trzeba celować co do piksela. Przez otwór wpada snop słońca, który zostaje na stałe i zmniejsza jej teren. Aktywne jest zawsze jedno pęknięcie: to, przez które sączy się światło.

### 1.1. Rozżarzanie — nie stój w miejscu
* Gdy murena poluje, a Oktuś zostaje w jednym miejscu, jego plamki po chwili zaczynają pulsować i jaśnieć, a poświata rośnie.
* Gdy rozżarzy się w pełni, murena **od razu** go atakuje, bez zwykłej przerwy. Ostrzeżenie przed atakiem zostaje uczciwe.
* Gaśnie po odskoczeniu w inne miejsce. Podskok i powrót na tę samą półkę nie pomaga.
* Działa tylko na terenie mureny. W reszcie poziomu można stać do woli.

### 1.2. Murena niszczy chwyty
* Półka trafiona paszczą pęka. W pościgu na stałe, na arenie odrasta po kilku sekundach (skała osuwa się z góry).
* Żaden punkt kontrolny i żadna jedyna droga nie może zostać zniszczona.

### 1.3. Ryk (tylko arena, od fazy ②)
* Murena zatrzymuje się i rozwiera paszczę, a woda wokół niej drży. To ostrzeżenie.
* Rozchodzi się widoczny pierścień fali. **Strąca każdego, kto w tej chwili trzyma się skały. W locie nie robi nic.** Nie zabiera serca.
* Nigdy nie nakłada się na atak: gracz dostaje jedno zadanie naraz.

### 1.4. Woda z bąblami — ciążenie w górę (Grota Bąbli, faza ③)
* W gęstych, jasnych bąblach wszystko **spada w górę**. Oktuś chwyta się spodu półek i sufitu, a skacze w dół.
* Zasada jest jedna i ta sama w całym poziomie: **bąble = w górę**. Granicę strefy widać wyraźnie, a podgląd strzału już ją uwzględnia.
* Obraz się nie obraca i sterowanie się nie zmienia: strzał leci tam, gdzie zawsze.

## 2. Mieszkańcy, którzy pomagają (Ogród)

* **Rozdymka:** straszy ją bliskość albo rozbłysk atramentu. Nadęta jest sprężystą piłką, odbija ze wszystkich stron i odnawia atrament. Nie rani.
* **Małża-katapulta:** wnętrze jest przyczepne. Po przyssaniu muszla drży, zamyka się i wystrzeliwuje bohatera w kierunku, w który jest zwrócona, dalej niż najmocniejszy strzał z procy. Można wyskoczyć wcześniej. Nie rani.
* **Żółw:** rusza, gdy bohater wsiądzie. Płynie stałym torem. Gdy pasażer spadnie, zatrzymuje się i czeka, a po dłuższej chwili wraca na początek.
* **Manta** (Prądy): krąży stałym torem i na nikogo nie czeka. Trzeba wymierzyć lądowanie.

## 3. Prądy

* Prąd to **widoczna wstęga wody o stałym torze i prędkości**. Wewnątrz woda niesie bohatera z prędkością nurtu, utrzymuje go blisko środka i znosi opadanie.
* Prąd nie wyrywa sterowania: strzał przez chwilę działa z pełną siłą, więc zawsze da się wyskoczyć.
* Podgląd trajektorii uwzględnia prąd.
* Brzeg nurtu wciąga miękko, bez szarpnięcia.

## 4. Eventy

| Event | Kiedy | Co się dzieje |
| :-- | :-- | :-- |
| **Zgaszona latarnia** | Początek etapu | Murena miażdży reflektor sondy, zapada ciemność, zostaje światło Oktusia |
| **Pierwszy atak** | Ściana nor | Dymek (raz): „Murena atakuje światło. Strzel i leć dalej!” |
| **Pierwsze rozżarzenie** | Ściana nor | Dymek (raz): „Gdy stoisz, świecisz coraz mocniej. Ruszaj!” |
| **Pościg** | Od połowy Legowiska | Wstrząs, murena rusza za graczem. Po wejściu w szczelinę uderza w skałę i zawala wejście |
| **Grota Bąbli** | Skałki | Dymek (raz): „Bąble niosą w górę” |
| **Okno** | Koniec Skałek | Zalew białego światła, z którego wyłania się kolorowa rafa |
| **Pierwsze wejście na żółwia** | Tunel | Żółw ogląda się na pasażera i rusza |
| **Laguna** | Przed Bramą | Cisza, punkt kontrolny, czerwone światełko w ciemności |
| **Starcie** | Arena | Każde uderzenie w pęknięcie daje błysk słońca i rozjaśnia jaskinię. Po drugim bucha gaz i ciążenie się odwraca |
| **Odejście mureny** | Po trzecim uderzeniu | Obroża pęka i gaśnie, murena patrzy na Oktusia i odpływa |
| **Wielki prąd** | Szczyt rafy | Skryptowany lot do domu: korona rafy w słońcu, inne ośmiornice, Oktuś osiada obok nich. Koniec gry |

Restart z punktu kontrolnego odtwarza stan świata: ciemność albo światło, murenę w odpowiedniej fazie, żółwia na początku tunelu.

## 5. Poziomy trudności

* **Łatwy:** dłuższe ostrzeżenia mureny, więcej czasu między atakami, wolniejsze rozżarzanie, bez drugiego ataku w fazie ②, upadek w toń nic nie kosztuje.
* **Łatwy i Normalny:** paszcza zabiera serce. Rozbite pęknięcia zostają rozbite aż do porażki.
* **Trudny:** paszcza kończy podejście, krótsze przerwy między atakami, szybsze rozżarzanie, krócej nadęte rozdymki, gęstsze kraby.
* Czas ostrzeżenia nigdy nie spada poniżej granicy czytelności, także na Trudnym.
