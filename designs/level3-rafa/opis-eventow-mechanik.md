# Etap 3: Rafa Koralowa — Mechaniki i Eventy

> **Dokument nadrzędny:** [fizyka i rdzeń](../physics-main-mechanics.md)
> **Powiązane:** [struktura trasy](struktura-trasy-pacing-ekonomia.md), [mieszkańcy i zagrożenia](opis-przeciwnikow.md)
> Liczby: plan [`13-poziom3-basic.md`](../../implementation-plans/13-poziom3-basic.md).

---

## 1. Światło jako przynęta (Legowisko)

* Oktuś świeci zawsze. **Rozbłysk atramentu, który zostaje po strzale, świeci jaśniej niż on.** Murena wybiera najjaśniejsze widoczne światło.
* Skutek: murena uderza w miejsce, **z którego** padł strzał, a nie w lecącego bohatera. Kto strzela i leci dalej, jest bezpieczny. Kto stoi na widoku i się zastanawia, sam jest celem.
* **Kryjówki** (nisze w skale i dym czarnych kominów) ukrywają światło Oktusia. Murena nie atakuje, gdy nic nie widzi. Strzał z kryjówki zostawia rozbłysk, więc zdradza kryjówkę na chwilę.
* Cel ataku jest ustalony, gdy zapalają się oczy. Od tej chwili gracz ma stały, czytelny czas na ucieczkę.
* **Granica światła:** murena nigdy nie wpływa do jasnej wody.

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

## 4. Wiry

* Wir **łapie** bohatera na widoczny krąg i obraca nim ze stałą prędkością. Strzał z wiru dostaje część pędu obrotu, tak jak strzał z huśtającego się haka we wraku.
* Trudność polega na wyborze chwili. Celowanie zwalnia czas jak w każdym locie.
* **Wir nigdy nie więzi:** po około dwóch obrotach sam wyrzuca bohatera w oznaczoną stronę, zawsze ku chwytowi albo następnemu wirowi. Działa to także przy pustym atramencie.
* Trafienie przez kraba wyrywa z wiru.

## 5. Eventy

| Event | Kiedy | Co się dzieje |
| :-- | :-- | :-- |
| **Zgaszona latarnia** | Początek etapu | Murena miażdży reflektor sondy, zapada ciemność, zostaje światło Oktusia |
| **Pierwszy atak** | Ściana nor | Dymek (raz): „Murena atakuje światło. Strzel i leć dalej!” |
| **Pobudka** | Rozszerzenie kanionu | Wstrząs, nory cichną, murena wypływa |
| **Granica światła** | Pas błękitu | Murena zatrzymuje się i cofa, ciemność gaśnie, własne światło Oktusia blednie |
| **Pierwsze wejście na żółwia** | Tunel | Żółw ogląda się na pasażera i rusza |
| **Laguna** | Przed koroną | Cisza, punkt kontrolny |
| **Wielki prąd** | Szczyt rafy | Skryptowany wylot, cień statku ze snopem światła, przejście do Etapu 4 |

Restart z punktu kontrolnego odtwarza stan świata: ciemność albo światło, murenę w odpowiedniej fazie, żółwia na początku tunelu.

## 6. Poziomy trudności

* **Łatwy:** dłuższe ostrzeżenia mureny, złapanie w Pobudce kosztuje serce, upadek w toń nic nie kosztuje.
* **Normalny:** złapanie w Pobudce kończy podejście.
* **Trudny:** krótsze przerwy między atakami, krócej nadęte rozdymki, gęstsze kraby.
* Czas ostrzeżenia nigdy nie spada poniżej granicy czytelności, także na Trudnym.
