# Etap 3: Rafa Koralowa — Struktura Trasy, Pacing i Ekonomia

> **Powiązane:** [fabuła](opis-fabuly-poziomu.md), [mechaniki](opis-eventow-mechanik.md), [mieszkańcy i zagrożenia](opis-przeciwnikow.md)
> Dokładne współrzędne, prędkości i czasy są w planie [`13-poziom3-basic.md`](../../implementation-plans/13-poziom3-basic.md) i stroimy je w grze.

---

## 1. Założenia

* **Każda sekcja jest innym miejscem z innym sposobem ruchu.** Nie powtarzamy szybu „ściana – półka – ściana” z Laboratorium.
* **Długość:** około 4–5 minut dla gracza, który zna mechaniki. Pierwsze przejście trwa dłużej.
* **Nowa mechanika zawsze ma trzy kroki:** bezpieczne poznanie → użycie na trasie → połączenie z czymś innym.
* **Nie ma ślepych zaułków:** zwierzę, które odpłynęło, wraca. Wir sam wyrzuca bohatera. Z każdego miejsca da się iść dalej bez atramentu.

| # | Sekcja | Głębokość | Sposób ruchu | Rola atramentu |
| :-- | :-- | :-- | :-- | :-- |
| 1 | **Legowisko Mureny** | `1350 → 1000 m` | Od kryjówki do kryjówki | **Wabik** |
| 2 | **Żywy Ogród** | `1000 → 600 m` | Odbicia, katapulty, jazda na żółwiu | **Straszak**: nadyma rozdymki |
| 3 | **Prądy i Wiry** | `600 → 200 m` | Długie loty z nurtem, prawie bez ścian | **Paliwo** do zmiany prądu |

---

## 2. Sekcja 1 — Legowisko Mureny

* **A. Półka pod sondą.** Spokojnie. Wrak sondy, pierwsza nisza, w oddali przesuwa się świecąca obroża.
* **B. Ściana nor.** Dwie nory i jedna kryjówka: tu gracz pierwszy raz widzi atak w miejsce, z którego wystrzelił. Dalej więcej nor i czarne kominy, których dym ukrywa światło Oktusia.
* **C. Przejazd cielska.** Ciało mureny przesuwa się w poprzek kanionu i na chwilę zamyka przejście. Trzeba wyczekać w kryjówce, a potem zdążyć.
* **D. Pobudka.** Kanion się rozszerza, murena pływa swobodnie. Każdy strzał jest skokiem i wabikiem naraz. **To główna próba sekcji.**
* **E. Pas błękitu.** Ostatni długi skok w jasną wodę, scenka z mureną na granicy światła.

## 3. Sekcja 2 — Żywy Ogród

* **A. Próg światła.** Bez zagrożeń. Duże ukwiały i widok w górę. Oddech po polowaniu.
* **B. Rozdymki.** Pierwsza nad szeroką półką: gracz strzela, rybka się nadyma, można się odbić. Potem łańcuch dwóch i trzech, na końcu rozdymka zatykająca przejście jak korek (trzeba poczekać, aż się skurczy).
* **C. Małże-katapulty.** Pierwsza strzela prosto na bezpieczną półkę. Następne strzelają pod kątem nad pasem ognistych koralowców. Rozwidlenie: szybka droga przez małże albo spokojna po wapiennych półkach.
* **D. Żółw.** Długi, kręty tunel koralowy. Żółw płynie powoli, a gałęzie zmuszają do zeskoczenia i powrotu na skorupę. **To główna atrakcja sekcji.**

## 4. Sekcja 3 — Prądy i Wiry

* **A. Pierwszy nurt.** Szeroki, łagodny prąd wciąga bohatera i wypuszcza przy półce. Nic nie grozi.
* **B. Autostrada.** Kilka prądów w różne strony, przeskoki w locie, manta jako ruchomy przystanek. Krewetki leżą w miejscach przesiadek.
* **C. Pierwszy wir.** Bezpieczne koło z jednym oczywistym wyjściem, potem dwa wiry kręcące się przeciwnie.
* **D. Laguna.** Spokojna grota, pełny atrament, punkt kontrolny.
* **E. Korona rafy.** Trzy wiry, między nimi tory spadających krabów, nisze do przeczekania. **Bez pościgu.** Na końcu wielki prąd wznoszący.

---

## 5. Pacing

```
Napięcie
5 │            ╭D╮                                              ╭─E─╮
4 │        ╭C──╯ │                                       ╭─C─╮  │   ╰▶ 200 m
3 │    ╭B──╯     │              ╭─C─╮  ╭─D─╮       ╭─B───╯   │  │
2 │ ╭A─╯         │        ╭─B───╯   ╰──╯   ╰─╮ ╭A──╯         ╰D─╯
1 │─╯            ╰─E─╮─A──╯                  ╰─╯
  └─────── Legowisko ──────── Żywy Ogród ────────── Prądy i Wiry ──────
```

Dwa szczyty różnią się rodzajem trudności: w Legowisku liczy się **decyzja**, w Koronie **wyczucie chwili**.

## 6. Ekonomia

* **Punkty kontrolne:** na początku każdej sekcji, przed każdą nową trudnością i przed oboma finałami. Porażka cofa najwyżej o jeden odcinek (30–40 s gry).
* **Krewetki:** w Legowisku w kryjówkach (nagroda za skradanie), w Ogrodzie na torach odbić i w małżach, w Prądach w miejscach przesiadek. Poziom da się przejść bez żadnej.
* **Atrament** odnawia: przyczepna skała, ukwiał, nadęta rozdymka, wnętrze małży, grzbiet żółwia i manty, krewetka. **Nie odnawiają:** prąd i wir.
* **Upadek** w otwartej wodzie wraca bohatera na ostatni chwyt i kosztuje serce (na Łatwym nic), tak samo jak w Otchłani Etapu 2.
* **Sekret:** jeden ukryty przedmiot w Legowisku, w norze opuszczonej przez murenę: stara plakietka okazu ABYSS.
