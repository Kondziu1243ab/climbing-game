# 17 — Żywszy Oktuś, ślady strojów i rysunki rafy

> **Status:** zbudowany (2026-12-22), czeka na test gracza. Trasy, trudność, czasy i rankingi bez zmian.

## 1. Żywszy Oktuś (`render/hero/heroIdle.ts`, `PlayerView`, `HeroRig`)

- Zostawiony w spokoju na półce: po 2,5 s rozgląda się, po 9 s ziewa (usta, zamknięte oczy), potem ziewa co 16 s. Nie robi tego w scenkach, przy celowaniu ani obok zagrożenia.
- Śledzi wzrokiem najbliższe zagrożenie do 190 px (wrogowie, siatki, kable, żabnice, skorupiaki, spadające kamienie, goniąca grodź). Murena, celowanie i dotyk mają pierwszeństwo.
- Na punkcie kontrolnym cieszy się: podskok, uśmiech, macki w górę i rozbłysk plamek.

## 2. Ślady strojów (`OctopusSkin.trail`, `vfx/heroTrail.ts`)

Każdy strój zostawia w wodzie coś innego, gęściej przy większej prędkości. Cząsteczki mieszczą się w budżecie jakości, a przy ograniczonym ruchu jest ich o połowę mniej.

| Strój | Ślad |
| :-- | :-- |
| Oktuś | małe bąbelki |
| Uciekinier #08 | limonkowe i turkusowe iskierki |
| Kapitan Głębin | złote drobinki |
| Strażnik Rafy | różowo-złoto-fioletowy pył |
| Postrach Głębin | czerwony żar w smudze atramentu |
| Odkrywca | duże bąble z hełmu |

## 3. Rysunki Etapu 3 (`assets/drawn/creature/`, `assets/drawn/reefbg/`)

Murena (ciało, głowa, szczęka, oko, obroża), żółw, rozdymka, małż, krab, skrzydlica, krewetka, perła oraz trzy korale tła (szarości barwione w widoku). Ramki i kotwice jak w wersji z kodu, która zostaje zapasowa. Rysunek skrzydlicy obejmuje promień 20, czyli jedyny używany na mapie.

Z kodu zostają: skały i półki, nory, kryjówki, sonda, jeżowce i ukwiały, filary, łuki i kości w tle.
