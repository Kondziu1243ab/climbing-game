# Etap 4: Strefa Fal i Statków — Mechaniki i Eventy

> **Dokument nadrzędny:** [fizyka i rdzeń](../physics-main-mechanics.md)
> **Powiązane:** [struktura trasy](struktura-trasy-pacing-ekonomia.md), [zagrożenia](opis-przeciwnikow.md)
> Liczby powstaną w planie implementacji i strojeniu.

---

## 1. Wyporność

* Woda ciągnie w górę tym mocniej, im bliżej powierzchni. Na początku różnica jest ledwo wyczuwalna, pod taflą Oktuś prawie nie opada.
* Zmiana jest płynna i uwzględniona w podglądzie trajektorii.
* Skoki są dłuższe, więc odległości między chwytami rosną razem z wypornością.

## 2. Fale

* W Sekcjach 1–3 fala lekko kołysze na boki w stałym, widocznym rytmie. Przyssany bohater jej nie czuje.
* W Sekcji 4 fala **unosi**: strzał w jej rytmie niesie wyraźnie wyżej. Strzał poza rytmem też wystarcza, żeby dojść do celu.

## 3. Reflektor i zasłona

* Snop światła ma wyraźny kształt i porusza się po stałym torze.
* Zauważenie narasta przez chwilę: snop zwęża się i żółknie. Wyjście ze światła albo za osłonę cofa ten stan.
* Po zauważeniu statek odpowiada: zrzuca kotwicę lub małą sieć w miejsce, w którym widział bohatera. **Samo światło nie rani.**
* **Zasłona:** chmura atramentu po strzale przez chwilę blokuje światło. Strzał wprost ze snopa jest więc naturalną ucieczką.

## 4. Kotwica-winda

1. Ostrzeżenie: zgrzyt i słup bąbelków w całym torze.
2. Spadanie: kotwica rani.
3. Postój na dole: kotwica i łańcuch są bezpieczne i przyczepne.
4. Wciąganie: łańcuch wiezie bohatera w górę. Na górze kotwica znika w kluzie, wcześniej widać czerwony znak „tu trzeba puścić”. Kto nie puści, zostaje delikatnie zepchnięty.

Przyczepność widać po zgaszonej czerwonej poświacie, osiadłych bąbelkach i ruchu łańcucha.

## 5. Wiry

Powstają tam, gdzie śruba albo ciągnięta sieć mąci wodę.

* Wir **łapie** bohatera na widoczny krąg i obraca nim ze stałą prędkością. Strzał z wiru dostaje część pędu obrotu, tak jak strzał z huśtającego się haka we wraku Etapu 2.
* Trudność polega na wyborze chwili. Celowanie zwalnia czas jak w każdym locie.
* **Wir nigdy nie więzi:** po około dwóch obrotach sam wyrzuca bohatera w oznaczoną stronę, zawsze ku chwytowi albo następnemu wirowi. Działa to także przy pustym atramencie.
* Sam wir nie rani i nie odnawia atramentu. Trafienie wyrywa z wiru.
* Podgląd strzału uwzględnia pęd obrotu.

> **Notatka do planu implementacji:** obecna strefa `radial` w fizyce nie utrzyma bohatera na kręgu, tylko go wyrzuci. Wir powinien sam prowadzić bohatera, jak hak. Wartości na początek: chwyt 95 px, tor 70 px, 3,2 rad/s, do strzału dodane 0,8 × prędkość obrotu, wyrzut 760 px/s zapowiedziany 0,8 s wcześniej, przerwa 0,6 s przed ponownym złapaniem.

## 6. Szarpanie sieci

* Złapany w sieć bohater zostaje w jednym miejscu, a gracz **normalnie naciąga procę**. Każde puszczenie to szarpnięcie w tę stronę.
* Kilka szarpnięć rozrywa oczko. Szarpanie w stronę widocznego rozdarcia działa szybciej, w innym kierunku wolniej, ale zawsze działa.
* Ostatnie szarpnięcie jest od razu strzałem w wybraną stronę.
* W małej sieci zbyt długie czekanie kosztuje serce i wypycha na zewnątrz.
* Dlaczego nie stukanie w ekran: cała gra używa jednego gestu, a stukanie myli się z celowaniem.

## 7. Wielka sieć

* Zamyka się od dołu i z boków w stałym tempie. Działa w czasie, którego nie spowalnia celowanie.
* Różni się od grodzi z Etapu 1: zmniejsza się **cała przestrzeń**, a wyjście trzeba sobie zrobić.
* Dotknięcie wielkiej sieci odpycha do środka i zabiera serce. Zamknięcie do końca kończy podejście („Złapany!”).
* Samo rozrywanie oczka ma zapas czasu. Trudna ma być droga do niego.

## 8. Eventy

| Event | Kiedy | Co się dzieje |
| :-- | :-- | :-- |
| **Wejście** | Początek | Prąd z rafy wygasa, sterowanie wraca szybko |
| **Kadłub** | Sekcja 1 | Cień nasuwa się na kanał, zapala się reflektor |
| **Bulaj** | Pod dnem | Naukowiec kładzie dłoń na szybie, reflektor na chwilę odjeżdża |
| **Zaciskanie** | Sekcja 3 | Łoskot kołowrotów, sieć zjeżdża dookoła |
| **Ucieczka z sieci** | Szczyt sieci | Krótkie spowolnienie, wylot, cisza |
| **Przebicie tafli** | `0 m` | Zagrożenia znikają, czas zwalnia, znika HUD, wyskok nad wodę |
| **Wyspa** | Epilog | Lądowanie, statek na horyzoncie, po chwili ekran końcowy |

## 9. Poziomy trudności

* **Łatwy:** wolniejszy reflektor, dłuższe zauważanie, wolniejsze zaciskanie.
* **Trudny:** szybszy reflektor, krótszy postój kotwic. Sekcja 4 jest prawie taka sama na każdym poziomie, bo jest nagrodą.
