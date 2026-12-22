# Etap 4: Strefa Fal i Statków — Struktura Trasy, Pacing i Ekonomia

> **Powiązane:** [fabuła](opis-fabuly-poziomu.md), [mechaniki](opis-eventow-mechanik.md), [zagrożenia](opis-przeciwnikow.md)
> Współrzędne i liczby powstaną w planie implementacji tego poziomu.

---

## 1. Założenia

* **Długość:** około 4 minut. To finał, więc jest krótszy i gęstszy niż Etapy 2 i 3.
* **Trudność rośnie do sieci, a potem spada.** Ostatnie metry mają dawać radość.
* **Woda pomaga coraz bardziej:** wyporność rośnie z każdą sekcją, opadanie jest coraz wolniejsze.
* Zasady nauki mechanik i brak ślepych zaułków jak w Etapie 3.

| # | Sekcja | Głębokość | Sposób ruchu | Główny pomysł |
| :-- | :-- | :-- | :-- | :-- |
| 1 | **Cień statku** | `200 → 135 m` | Od boi do boi, za osłonami | Reflektor i zasłona z atramentu |
| 2 | **Kotwice i dno statku** | `135 → 65 m` | Jazda na łańcuchach, przejście pod kadłubem | Kotwica jako winda, wir jako proca |
| 3 | **Wielka sieć** | `65 → 18 m` | Szybka droga w kurczącej się przestrzeni | Szarpanie sieci procą |
| 4 | **Ostatnie metry** | `18 → 0 m` | Długie, lekkie loty z falą | Wyskok nad taflę |

---

## 2. Sekcje

### 1 — Cień statku
* **A. Lekka woda.** Bez zagrożeń: boje, liny, odbijacze. Gracz czuje, że opada wolniej.
* **B. Reflektor.** Nasuwa się kadłub. Pierwszy przejazd światła jest przy szerokiej osłonie, a zauważenie kończy się tylko małą siecią obok.
* **C. Skradanie w świetle.** Trasa między osłonami (boje, wodorosty, skrzynie). Krótszą drogę da się przejść z zasłoną z atramentu.

### 2 — Kotwice i dno statku
* **A. Pierwsza kotwica.** Spada po jednej stronie szerokiego kanału, zatrzymuje się i zaczyna wracać. Chwyt za łańcuch wywozi gracza wyżej.
* **B. Szyb łańcuchów.** Kilka kotwic w różnym rytmie, przesiadka z łańcucha na łańcuch.
* **C. Pod dnem.** Droga **w bok** pod kadłubem: śliska farba, pasy pąkli do chwytania. Bulaj z naukowcem.
* **D. Wiry za śrubą.** Pierwszy wir jest otoczony pąklami i ma jedno oczywiste wyjście. Potem dwa kręcące się przeciwnie i przeskok między nimi, na końcu trzy z kotwicą opadającą obok. **Szczyt zręcznościowy sekcji.**
* **E. Zatoczka za sterem.** Oddech i punkt kontrolny.

### 3 — Wielka sieć
* **A. Małe sieci.** Bezpieczna nauka szarpania: jedna sieć, dużo czasu.
* **B. Zaciskanie.** Wielka sieć otacza kanał. Przestrzeń maleje od dołu i z boków, trasa w środku ma boje i skrzynie do odbicia oraz jeden wir, który wyrzuca prosto ku rozdarciu.
* **C. Rozdarcie.** Na szczycie sieci widać rozdarte oczko. Trzeba się go złapać i kilka razy szarpnąć procą na zewnątrz. **Kulminacja poziomu.**

### 4 — Ostatnie metry
* **A. Cisza.** Fale unoszą, dwie boje, krewetki prowadzą w górę.
* **B. Mewy.** Jedna, potem dwie na zmianę. Atakują dopiero wtedy, gdy tafla jest widoczna na ekranie.
* **C. Wyskok.** Tuż pod taflą nic już nie przeszkadza.

---

## 3. Pacing

```
Napięcie
5 │                                       ╭──B──C╮
4 │                       ╭─B──╮          │      │
3 │         ╭─C──╮  ╭─A───╯    ╰─C──╮     │      │
2 │    ╭─B──╯    ╰──╯               ╰D─A──╯      ╰╮  ╭B╮
1 │─A──╯                                          ╰A─╯ ╰──★ 0 m
  └── Cień statku ─── Kotwice i dno ─── Sieć ─── Ostatnie metry
```

## 4. Ekonomia

* **Punkty kontrolne:** początek każdej sekcji, pod dnem statku, przed wirami, przed zaciskaniem sieci.
* **Atrament** odnawiają: boje, pąkle, łańcuchy, odbijacze, krewetki. Zasłona z atramentu powstaje z każdego strzału i nie kosztuje dodatkowo.
* **Wir nie odnawia atramentu**, ale sam wyrzuca bohatera, więc nie da się w nim utknąć.
* **Szarpanie sieci nie zużywa atramentu.**
* **Krewetki:** ok. 25, w Sekcji 4 ułożone w linię ku światłu. Poziom da się przejść bez żadnej.
* **Sekret:** tabliczka `#08` z pustego pojemnika pod burtą.
