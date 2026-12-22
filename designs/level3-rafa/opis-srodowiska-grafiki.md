# Etap 3: Rafa Koralowa — Środowisko i Grafika

> **Powiązane:** [fabuła](opis-fabuly-poziomu.md), [animacje](opis-animacji.md)
> Dotyczy grafiki **Docelowej**. Pierwsza wersja poziomu powstaje w **Basic** (plan [`13`](../../implementation-plans/13-poziom3-basic.md)). Kolory trafią do palety poziomu.

---

## 1. Kierunek: pięć miejsc, pięć obrazów

Gracz ma rozpoznać sekcję po jednym zrzucie ekranu.

| | Światło | Tło | Skała i kształty |
| :-- | :-- | :-- | :-- |
| **Legowisko** | Zielonkawy półmrok, skały widać; czerwony puls obroży | `#0A1E2A → #14404A` | Czarna, wyślizgana, kości |
| **Skałki** | Półmrok, cienkie smugi światła, perłowa Grota Bąbli | `#0A2233 → #0E3A52` | Ciasne szczeliny, piaskowiec, mchy |
| **Żywy Ogród** | Turkusowy dzień, promienie | `#0C3A56 → #1A7C98` | Kremowy wapień, okrągłe kształty, gęsto |
| **Prądy** | Złote słońce, jasna woda | `#1F86AB → #6CCBE6` | Rzadkie iglice i łuki, dużo pustki |
| **Brama Rafy** | Cień, w który wpadają kolejne snopy słońca | `#0E3448`, jaśnieje po każdym pęknięciu, po starciu `#6CCBE6` | Ogromne popękane sklepienie z koralowca |

Najmocniejsze kontrasty w grze to wyjście ze Skałek w pełny kolor Ogrodu oraz chwila, gdy sklepienie Bramy się wali i słońce zalewa jaskinię.

**Ile ciemności:** czerń była bohaterką Etapu 2. Tutaj gracz zawsze widzi ściany i półki, a półmrok ma tylko sprawić, że rozbłyski i poświata Oktusia są wyraźne.

## 2. Hierarchia kontrastu

1. **Tło:** przygaszone, bez ostrych konturów. Bogactwo rafy pokazujemy kształtem i ruchem, nie jaskrawością.
2. **Trasa:** wapień z jasną krawędzią chwytu, pomocnicy w turkusie, limonce i ciepłej żółci.
3. **Zagrożenia:** szkarłat `#FF2E54` z jasnym czubkiem. **Tylko dla rzeczy, które ranią.**
4. **Oktuś i krewetki:** Oktuś dostaje ciemny obrys, bo jego koral jest blisko barw rafy. Krewetki są złote.

Kształt zawsze powtarza informację koloru (okrągłe pomaga, ostre rani).

## 3. Powierzchnie

* **Przyczepna:** porowaty wapień i gąbki. W Legowisku chropowata skała.
* **Śliska:** kamień wyślizgany przez murenę (Legowisko) i masa perłowa (Ogród). Oba z mokrym, ukośnym połyskiem, spójnie z Etapem 2.
* **Odbijająca:** ukwiał i nadęta rozdymka.
* **Raniąca:** ogniste koralowce, jeżowce, kolce skrzydlic.

## 4. Kluczowe elementy

* **Wrak sondy:** rozbity reflektor i nadajnik. Jedyny ślad człowieka w poziomie poza obrożą.
* **Nory:** ciemny owal z wygładzonym brzegiem. Muszą się odróżniać od nisz-kryjówek, które mają jasny, porośnięty brzeg.
* **Dym czarnych kominów:** gęsty, miękki kłąb o wyraźnej granicy, bo granica decyduje o bezpieczeństwie.
* **Woda z bąblami:** jasna, perłowa, gęste bąble płynące w górę, wyraźna granica. Nie może się mylić z prądem (wstęga smug).
* **Popękane sklepienie:** jaśniejsza pajęczyna pęknięć z sączącym się światłem. Musi być czytelna z drugiego końca areny.
* **Snop słońca:** wyraźna krawędź, bo wyznacza bezpieczne miejsce.
* **Obroża ABYSS:** czerwona lampka widoczna w ciemności przed samą mureną.
* **Prąd:** wstęga smug i planktonu. Kierunek i prędkość widać z ruchu, bez strzałek interfejsu.
* **Korona rafy** w ostatnim kadrze: najjaśniejsze miejsce w grze, żywe korale, promienie, ławica i trzy inne ośmiornice w swoich kolorach.

## 5. Warstwy i HUD

* Paralaksa jak w Etapach 1–2: dalekie sylwetki, ogród, bliska flora, trasa. W Prądach tło ma dużo pustki, żeby lot był czytelny.
* Dalekie sylwetki nie mogą wyglądać jak manta, na której da się wylądować. Tło nie używa jej kształtu na wysokości trasy.
* HUD i podgląd strzału dostają ciemną obwódkę, bo od Ogrodu tło jest jasne.
