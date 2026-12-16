# Ucieczka z Głębin — Design Głównego Bohatera

> **Dokument projektowy postaci (Character Design Doc)**  
> **Dokumenty powiązane:** [start-idea.md](file:///c:/dev/climbing-game/designs/start-idea.md), [glowny-opis-fabuly.md](file:///c:/dev/climbing-game/designs/glowny-opis-fabuly.md), [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)

---

## 1. Koncepcja i Tożsamość Postaci

* **Kim jest:** Mała, młoda ośmiornica głębinowa (w dokumentacji laboratoryjnej oznaczona jako *Obiekt #08*, roboczo *Oktuś*).
* **Rola w grze:** Zwinny, miękki i zdeterminowany uciekinier. Nie jest wojownikiem — jej siłą jest spryt, przyczepność, refleks oraz atrament.
* **Charakter:** Ciekawska, chwilami przestraszona w ciemnościach, ale nieustępliwa. Jej emocje powinny być widoczne w ułamku sekundy bez użycia słów.

---

## 2. Wygląd, Proporcje i Czytelność (Mobile Portrait)

Ponieważ gra działa w orientacji pionowej na ekranach telefonów (`WORLD_WIDTH = 450 px`), bohater musi być natychmiast czytelny na tle zarówno jasnego laboratorium, jak i ciemnego rowu oceanicznego.

### 2.1. Sylwetka (Silhouette First)
* **Rozmiar wizualny:** Około `32–36 px` średnicy głównego korpusu (dopasowane do `physicsRadius = 16 px` oraz mniejszego `hurtboxRadius = 11 px` z [physics-main-mechanics.md](file:///c:/dev/climbing-game/designs/physics-main-mechanics.md)).
* **Kształt:** Wyraźnie zaokrąglona, lekko kroplista głowa (płaszcz) + **4–6 widocznych, elastycznych macek** (zamiast pełnych 8 w jednej płaszczyźnie, co na małym ekranie mobilnym zapobiega wizualnemu „bałaganowi” i zachowuje czytelną sylwetkę).
* **Oczy:** Duże, wysoko skontrastowane oczy z wyraźną źrenicą — to główny nośnik charakteru i kierunku patrzenia podczas celowania.

### 2.2. Paleta Barw i Kontrast w Biomach
* **Kolor bazowy korpusu:** Ciepły koralowo-brzoskwiniowy / jasno-łososiowy z delikatnym fioletowym cieniowaniem. Taki odcień odcina się wyraźnie od:
  * zimnych cyanów i stali w Etapie 1 (Laboratorium),
  * głębokiej czerni i granatu w Etapie 2 (Rów Oceaniczny),
  * nasyconych zieleni, błękitów i żółci w Etapie 3 (Rafa),
  * jasnego błękitu i białej piany w Etapie 4 (Fale i Statki).
* **Bioluminescencja:** Na grzbiecie głowy oraz końcówkach macek znajdują się drobne świecące plamki w kolorze jasnego turkusu/cyjanu, które w ciemniejszych strefach tworzą delikatną, przyjazną poświatę wokół bohatera.

---

## 3. Diegetyczny Interfejs na Ciele Bohatera (Feedback bez odrywania wzroku)

Gracz w trakcie szybkiej wspinaczki patrzy przede wszystkim na ośmiornicę i przestrzeń nad nią. Dlatego stan zasobów warto komunikować **bezpośrednio na samej postaci** (jako uzupełnienie klasycznego HUD):

1. **Poziom Atramentu:**
   * **Pełny zbiornik (`70–100%`):** Bioluminescencyjne plamki świecą pełnym, żywym blaskiem, a ciało ma nasycony kolor.
   * **Niski poziom (`1–35%`):** Blask słabnie i delikatnie pulsuje, sygnalizując ostatni możliwy strzał.
   * **Brak atramentu (`0%`):** Świecące plamki gasną, a korpus lekko blednie do momentu przyssania się do ściany lub zjedzenia krewetki.
2. **Celowanie (Slingshot):**
   * Gdy gracz naciąga procę, ciało ośmiornicy ulega lekkiemu ściśnięciu (**squash**) w stronę przeciwną do wektora strzału, a oczy kierują się dokładnie w stronę planowanego lotu.
3. **Klatki nieśmiertelności po obrażeniach:**
   * Wyraźne migotanie przezroczystości oraz chwilowy czerwony/błyskowy obrys przez `1.2 s`.

---

## 4. Stany Animacji i Ekspresji (Powiązanie z Maszyną Stanów)

| Stan | Zachowanie Wizualne i Animacja | Ekspresja Oczu |
| :--- | :--- | :--- |
| **`ATTACHED` (Przyssana)** | Ciało lekko spłaszczone do ściany, macki rozłożone i przylegające przyssawkami do powierzchni, delikatne pulsowanie oddechu. | Spokojne, czujne; podczas naciągu patrzą w stronę celu. |
| **`AIMING` (Naciąg procy)** | Elastyczne ugięcie/rozciągnięcie proporcjonalne do siły naciągu (`power`), macki napięte jak cięciwa. | Skupione, lekko zmrużone. |
| **`SWIMMING` (Lot w wodzie)** | W momencie wystrzału mocne wydłużenie (**stretch**) wzdłuż osi ruchu, wyrzut małej chmurki atramentu i bąbelków. Macki falują miękko za głową w trakcie lotu. | Szerokie, dynamiczne; przy dużym opadaniu w dół lekkie zaniepokojenie. |
| **`HURT_KNOCKBACK` (Obrażenie)** | Gwałtowne skurczenie sylwetki, krótki rozbłysk, odrzut w powietrzu. | Szeroko otwarte, przestraszone (lub klasyczne „X / zmrużenie” na ułamek sekundy). |
| **`FINALE` (Wysepka `0 m`)** | Spokojny siad na mokrym piasku, powolne opadanie i unoszenie korpusu, macki ułożone swobodnie. | Ciepłe, szerokie, wpatrzone w zachód słońca. |

---

## 5. Wytyczne Techniczne i Efekty Towarzyszące (pod PixiJS)

* **Warstwowanie grafiki bohatera:**
  1. Warstwa poświaty (bioluminescencja — łatwa do skalowania jasności w zależności od etapu i ilości atramentu),
  2. Warstwa macek (animacja klatkowa lub proceduralne wyginanie wzdłuż wektora prędkości, np. przez `MeshRope` lub segmenty),
  3. Warstwa korpusu (obsługująca płynny *squash & stretch* przy strzale i lądowaniu),
  4. Warstwa oczu (osobny sprite/kontener, by łatwo obracać spojrzenie w stronę celu bez zniekształcania całej głowy).
* **Cząsteczki (VFX):**
  * Wystrzał: krótki stożek ciemnego atramentu + 3–6 drobnych bąbelków powietrza.
  * Przyssanie do ściany: delikatny pierścień wody / bąbelków w punkcie styku.
  * Zebranie krewetki: szybki błysk turkusowego światła uzupełniającego atrament.
