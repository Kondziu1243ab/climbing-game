# Plan implementacji 03 — Etap 1: oprawa graficzna, animacje, efekty, audio i UI

> **Źródła:** [`opis-srodowiska-grafiki.md`](../designs/level1-laboratorium/opis-srodowiska-grafiki.md), [`opis-animacji.md`](../designs/level1-laboratorium/opis-animacji.md), [`opis-przeciwnikow.md`](../designs/level1-laboratorium/opis-przeciwnikow.md), [`opis-fabuly-poziomu.md`](../designs/level1-laboratorium/opis-fabuly-poziomu.md), [`opis-eventow-mechanik.md`](../designs/level1-laboratorium/opis-eventow-mechanik.md), [`design-bohatera.md`](../designs/design-bohatera.md), [`muzyka-i-dzwieki.md`](../designs/muzyka-i-dzwieki.md), [`ekran-startowy-i-koncowy.md`](../designs/ekran-startowy-i-koncowy.md), [`przejscia-pomiedzy etapami.md`](../designs/przejscia-pomiedzy%20etapami.md) §2.1.
> **Skille (obowiązkowe przed kodem, zob. §2.3):** [`pixijs`](../.claude/skills/pixijs/SKILL.md) z plikami w `references/`, [`gsap-core`](../.claude/skills/gsap-core/SKILL.md), [`gsap-timeline`](../.claude/skills/gsap-timeline/SKILL.md), [`gsap-performance`](../.claude/skills/gsap-performance/SKILL.md), [`gsap-plugins`](../.claude/skills/gsap-plugins/SKILL.md), [`gsap-utils`](../.claude/skills/gsap-utils/SKILL.md). Ustalenia z nich są w §2.1–2.2.
> **Poprzedni plan:** [`02-poziom1-laboratorium.md`](02-poziom1-laboratorium.md). Rozgrywka Etapu 1 jest gotowa i przetestowana (etapy A–G). Ten plan **nie zmienia rozgrywki**: zmienia tylko to, jak ją widać i słychać.
> **Cel:** Etap 1 z docelową oprawą:
> - tła z paralaksą i światłem stanu stacji;
> - grafika powierzchni i przeszkód;
> - animacje bohatera, przeszkód i scenek z naukowcami;
> - efekty specjalne;
> - muzyka adaptacyjna i dźwięki;
> - wzbogacony interfejs.
>
> Na końcu testy wydajności i optymalizacja pod telefony.
> **Status (2026-12-18): zaimplementowany** (grafika proceduralna, animacje, efekty, muzyka i dźwięki syntezowane, cały interfejs z O8 i O9). Pozostają tylko pozycje świadomie odłożone: **Etap Q** (rysowane assety, następna duża wersja), **N7** (pliki dźwiękowe, czeka na decyzję o źródle), **R2** (playtest użytkownika) i **Z1** (pominięte, wydajność sprawdzona ręcznie).
> **Numeracja etapów** jest kontynuacją planu 02 (A–G), więc ten plan zaczyna się od etapu **H**.

---

## 0. Podsumowanie: co już powstało (stan po planie 02)

### 0.1. Etapy planu 02

| Etap | Co powstało |
| :-- | :-- |
| **A — Fundament** | `GameplayRuntime` (czysta logika rozgrywki bez PixiJS), `GameplayScene` (wspólna scena poziomów i piaskownic), `LevelDef` (poziom jako dane), mapowanie metrów odcinkami na sekcje, checkpointy, porażka i restart, wejścia (`#level1`, `#level1-sN`, Playground, „Uciekaj”), klawisze debug. |
| **B — Mechaniki** | `CycleTimeline` (fazy `rest → telegraph → active → recover`), dysze (ciągłe i pulsacyjne), membrany ze skosem, kable (zwisający, bramka, wahadło, kolizja kapsuły), reguły odrzutu, siatki na wysięgnikach, chmury atramentu, zaciski, pościg grodzi w czasie rzeczywistym, blackout. Poligon mechanik (`#lab-sandbox`). |
| **C — Trasa** | Pełny greybox sekcji, bot przejezdności (`reachability`) i odtworzenie trasy z działającymi zagrożeniami (`routeReplay`), testy danych poziomu. |
| **D — Eventy i narracja** | `LevelScript` (triggery, przerywniki, odtwarzanie stanu po restarcie), `StationState` (`NOMINAL → … → PURGE`), drzwi sterowane skryptem, prolog, lockdown, finał z wyrzutem przez zawór, zapis postępu, ekran ukończenia. Greyboxowe tło: okna z naukowcami, panele, zbiorniki, koguty. |
| **E — Integracja** | Mnożniki trudności, teksty PL/EN, **hooki audio** (`SoundId`, `hazardSounds`, akcja `sfx`). Dźwięku jeszcze nie słychać, bo `AudioManager` to zaślepka. |
| **F — Weryfikacja** | `npm run smoke` (Playwright: sekcje, pościg, finał, zrzuty ekranu), strojenie tempa pościgu. |
| **Poprawki po playteście** | Membrany odnawiają atrament, rezerwa atramentu po utknięciu, przycisk ↻, dłuższy blackout i szyb, podpowiedź w zatrzymanym kadrze (`TipBubble`), zwolnienie czasu przy scenach z naukowcami (`beat`). |
| **G — Rozszerzenie** | Czujnik grupowy (atrament wyłącza całą grupę ramion i prądów), śluza i **Hala Maszyn** (Sekcja 3b) ze zoom-outem, 5 checkpointów, stanowisko hali w poligonie. |

Zostało z planu 02 (ręcznie, równolegle z tym planem): strojenie „na czucie” (C7/F3/G6) i komentarze `TODO(animacje)` — te ostatnie rozwiązuje ten plan.

### 0.2. Przebieg poziomu — sceny do oprawienia

Współrzędne w px świata (y rośnie w dół; start na 0, meta na −16 400).

| # | Sekcja / scena | Głębokość | Zakres px | Co się dzieje | Scenka / event do animacji |
| :-- | :-- | :-- | :-- | :-- | :-- |
| P | **Prolog: zbiornik** | `3000 m` | ~0 | Oktuś w zbiorniku `ABYSS-08` | Wstrząs, przygaśnięcie, pokrywa odskakuje, kolumna bąbelków, podpowiedź „Przeciągnij i puść” |
| 1 | **Kwarantanna** | `3000–2850` | 0 … −1800 | Zygzak półek, krewetki, pierwsza dysza i kabel | **Nocna warta**: naukowiec przy konsoli zauważa Oktusia. `NOMINAL → ANOMALY` |
| 2 | **Kolumna akwariów** | `2850–2600` | −1800 … −4800 | Szkło, siatki, czujnik grupowy LAB, rozwidlenie | **Galeria**: jeden stuka w szybę, drugi klika panel (siatki ruszają), młody badacz się cofa. Podpowiedź o czujniku (zatrzymany kadr). `BREACH` |
| CP1 | Checkpoint 1 | `~2600` | −4800 | — | Akord zapisu |
| 3 | **Wieża filtracji** | `2600–2350` | −4800 … −7800 | Membrany-flipery, dysze, kable, komora wyrównawcza | **Technik** biegnie po kładce i szarpie zawory. `PRESSURE SURGE / HIGH VOLTAGE` |
| — | **Śluza** (CP) | `2350` | −7800 … −8180 | Dolne drzwi się zamykają, krótka blokada sterowania | Pompy, lampka cyklu, górne drzwi, **zoom-out do 0,62** |
| 3b | **Hala Maszyn** | `2350–2270` | −8180 … −10200 | 10 ramion robotycznych, prąd zasysający w dół, czujnik grupowy na 2/3 wysokości | Wyłączenie hali atramentem: łańcuch gaśnięcia ramion i wentylatorów. Na szczycie powrót zoomu |
| CP | Checkpoint po hali | `~2270` | −10200 | — | — |
| 4 | **Węzeł blokady** | `2270–2180` | −10200 … −12400 | Strefa mieszana, wahadło, slalom siatek, kaskada membran | Alarm (koguty). **Operator** odcina zasilanie → **blackout**, powrót na czerwono |
| CP2 | **Bezpieczna kieszeń** | `~2180` | ~−12040 | Oddech przed finałem | **Szef + młody badacz**: osłona przycisku, szarpanina, uderzenie, `LOCKDOWN`, otwarcie szybu |
| 5 | **Szyb (pościg)** | `2180–2000` | −12400 … −16400 | Dysze, membrany, zaciski, grodzie zamykające się od dołu | Pościg: łuna, zatrzaskujące się grodzie, wskaźnik bliskości |
| F | **Zawór odpływowy** | `2000 m` | −16400 | Wyrzut bez sterowania | Zapadki zaworu, fala ciśnienia, kopuła „ABYSS” za plecami, cisza, czerń Rowu, ekran ukończenia |

### 0.3. Inwentarz obiektów (dane z `LEVEL1`)

| Obiekt | Liczba | Obiekt | Liczba |
| :-- | --: | :-- | --: |
| Wysokość poziomu | **16 400 px** | Krewetki | 23 |
| Bryły (ściany, półki, szkło, membrany) | 120 | Drzwi (pokrywa, śluza ×2, gródź szybu, zawór, właz) | 6 |
| Siatki / ramiona | 21 | Czujniki grupowe | 2 |
| Kable | 11 | Strefy prądu (hala) | 1 |
| Dysze | 11 | Triggery skryptu | 18 |
| Zaciski | 4 | Naukowcy (w 5 oknach) | 8 |
| Panele statusu | 13 | Koguty alarmowe | 8 |

### 0.4. Stan wizualny dziś → docelowo

| Element | Teraz (greybox) | Docelowo | Etap |
| :-- | :-- | :-- | :-- |
| Bohater | Proceduralny Oktuś (`OctopusPreview`): squash & stretch, oczy śledzą cel, czerwony i niebieski błysk | Blask zależny od atramentu, macki reagujące na stan, efekty przyssania, dyszy i finału | I |
| Ściany i półki | Prostokąty `Graphics` w kolorach typu powierzchni | Materiały: gumowana stal, pancerne szkło, membrany, opaski BHP | J |
| Tło | Ciemny kanał, płaskie okna z sylwetkami, panele z tekstem | 3 warstwy paralaksy, wnętrza za szybą, infrastruktura, światło stanu stacji | J |
| Przeszkody | Kształty rysowane od nowa co klatkę w jednym `Graphics` | Sprite’y i części z animacją faz, telegraph kształtem i ruchem | K |
| Naukowcy | Kapsuła + koło, proste tweeny | Rig z części (głowa, tułów, ręce), pętle idle, choreografia scen | L |
| Efekty | Kółka atramentu, pojedyncze bąbelki, shake | System cząsteczek: bąbelki, atrament, iskry, piana, poświaty, efekty ekranowe | M |
| Dźwięk | Zaślepka (hooki bez dźwięku) | Web Audio: muzyka adaptacyjna, ambient, SFX, filtr podwodny, ducking | N |
| UI | Funkcjonalny HUD, proste nakładki | HUD z designu, karty sekcji, toasty, ekran porażki z paskiem trasy, pauza i ustawienia, płynne wejście z ekranu startowego | O |

### 0.5. Narzędzia, które zostają i pomagają

- **Playground**: poziom 1, piaskownica fizyki, poligon Etapu 1 (`#lab-sandbox`).
- **Klawisze debug**: `1–6` sekcje, `7` przed pościgiem, `R` restart, `D` overlay, `G`, `I`, `T`, `C`.
- **`npm run smoke`**: zrzuty każdej sekcji. Posłużą jako przegląd wizualny przed i po.
- **Testy logiki i bot trasy**: pilnują, że oprawa niczego nie zepsuła w rozgrywce.

---

## 1. Zasady oprawy

1. **Widok tylko czyta stan.** Oprawa nie zmienia `LevelDef`, fizyki ani hitboxów. Każda animacja wynika z tego samego stanu co kolizje (faza `CycleTimeline`, `extension` siatki, `lineY` pościgu). Dzięki temu wygląd i hitbox nigdy się nie rozjadą.
2. **Czytelność przed efektem.** Hitbox jest nieco mniejszy niż grafika. Telegraph zawsze jest też kształtem lub ruchem, nie tylko kolorem. Trasa i krawędzie ścian nigdy nie toną w efektach ani tle (zasada trzech planów z designu grafiki).
3. **Greybox zostaje jako przełącznik debug** (`V`). Pozwala porównać czytelność i szybko sprawdzić hitboxy.
4. **Proceduralny wektor w kodzie** (rekomendacja, patrz §7). Zgadza się ze stylem Oktusia, który już jest rysowany kodem.
   - Kształty rysujemy raz w `Graphics` i wypiekamy do tekstur (`generateTexture`, atlas).
   - Ruchome części to `Sprite`, `NineSliceSprite` i `TilingSprite`, przesuwane i obracane, a nie rysowane od nowa co klatkę.
   - Kod jest gotowy na podmianę tekstur na rysowane assety bez zmiany logiki widoków.
   - **Grafika docelowo może być rysowana** (decyzja H5, §7 pkt 1). Proceduralny wektor to szybki start i stały fallback. Każdy element ma klucz tekstury, który rysowany plik (od grafika albo z narzędzi) może podmienić, bez zmian w rozgrywce. Kolejne etapy nie mogą tego blokować: żadnych wyglądów „tylko z kodu” bez klucza, a proporcje i kotwice zapisujemy tak, żeby dało się je przekazać grafikowi (Etap Q).
   - **Co przeżyje podmianę grafiki, a co nie** (przegląd planu, §7). Animacje, VFX, światło, dźwięk, logika UI i mapowania „stan → wygląd” zostają niezależnie od źródła grafiki, więc robimy je w pełni. Wygląd zależny od assetów (tekstury powierzchni, tła, wygląd postaci) poza pionowym wycinkiem trzymamy na poziomie „ładnego greyboxu”, dopóki pilotaż stylu (R4) nie zdecyduje, co zostaje w kodzie.
5. **Paleta jako tokeny.** Kolory per sekcja i per stan stacji w jednym module (`art/palette.ts`), zgodnie z tabelą z designu grafiki. Żadnych kolorów „na sztywno” w widokach.
6. **GSAP tylko do warstwy wizualnej**, według zasad z §2.2:
   - animacje świata chodzą na wspólnym zegarze, który staje przy pauzie i podpowiedzi;
   - sprzątanie przez `gsap.context()`;
   - reduced-motion przez `gsap.matchMedia()`;
   - sekwencje jako osie czasu z etykietami, nie łańcuchy `delay`;
   - żadnych tweenów per cząsteczka.

   Nic nie może przetrwać restartu, resetu skryptu ani `destroy`.
7. **Testowalne kawałki.** Mapowania „stan → wygląd” (np. faza siatki → kolor diody i drganie obudowy, atrament → jasność blasku, stan stacji → warstwy muzyki) to czyste funkcje z testami Vitest. Widoki PixiJS sprawdzamy zrzutami w smoke.
8. **Mobile-first.** Świat ma 450 px szerokości. Wszystko musi być czytelne na telefonie, także przy zoom-oucie hali (0,62). Na szerokich ekranach i przy zoom-oucie boki wypełniają stylizowane ramy szybu, nie czarne pasy.
9. **Skille przed kodem** (zgodnie z `CLAUDE.md` i instrukcją skilla `pixijs`):
   - Przed każdym zadaniem wypisz pliki referencyjne, których ono dotyka (tabela w §2.3), i przeczytaj je w całości, nie fragmenty z wyszukiwania.
   - Po napisaniu kodu sprawdź go z listą „Pitfalls that fail silently” ze skilla `pixijs` dla każdej użytej funkcji.
   - Zadanie bez tego kroku nie jest skończone.

---

## 2. Architektura docelowa

```
src/
  art/                                  NOWY: wspólne zasoby oprawy
    palette.ts                          tokeny kolorów: sekcje, stany stacji, powierzchnie, UI
    TextureFactory.ts                   wypiekanie Graphics → Texture (cache po kluczu), atlas
    quality.ts                          presety jakości (low / high / auto): cząsteczki, filtry, rozdzielczość
  vfx/                                  NOWY: efekty specjalne
    ParticlePool.ts                     pula cząsteczek na ParticleContainer (bez alokacji w pętli)
    emitters.ts                         bąbelki, atrament, iskry, piana, pierścienie
    ScreenFx.ts                         shake, błysk, winieta, przyciemnienie
  audio/
    AudioManager.ts                     ta sama fasada; pod spodem WebAudioBackend
    WebAudioBackend.ts                  odblokowanie kontekstu, szyny music / ambient / sfx, LPF, ducking
    MusicDirector.ts                    warstwy adaptacyjne wg StationState i sekcji (czysta logika + test)
    sfxSynth.ts                         placeholdery dźwięków syntezowane w Web Audio
    soundManifest.ts                    pliki docelowe, ładowanie per poziom
  levels/level1-laboratorium/view/
    LabBackdropView.ts                  rozbudowa: 3 warstwy paralaksy, wnętrza, rekwizyty
    LabSurfacesView.ts                  ściany, półki, szkło, membrany (NineSlice / Tiling, chunki cache)
    LabLighting.ts                      tint stanu stacji, koguty ze smugami, stożki lamp, winieta
    ShaftFrames.ts                      boczne ramy szybu (szerokie ekrany, zoom-out hali)
    scientists/
      ScientistRig.ts                   postać z części: głowa, tułów, 2 ręce, nogi, rekwizyt
      scientistScenes.ts                choreografia reakcji (osie czasu GSAP, poza końcowa dla instant)
    hazards/                            widoki zagrożeń, każdy czyta jeden obiekt logiki
      JetView.ts  NetArmView.ts  SensorView.ts  WireView.ts  ClampView.ts  BulkheadView.ts
      hazardVisuals.ts                  czyste mapowania faza → wygląd (testy)
  ui/
    Hud.ts                              przebudowa wg designu (pigułka głębokości, ośmiorniczki HP, pasek atramentu)
    gameplay/…                          TipBubble, toasty, karta sekcji, overlay porażki z paskiem trasy
    PauseMenu.ts  SettingsPanel.ts      pauza i ustawienia (głośność, wibracje, jakość)
    ArtGalleryScene.ts                  NOWY: galeria oprawy w Playground (#art-gallery)
  debug/
    PerfMonitor.ts                      FPS, czasy klatek (p50 / p95 / max), liczba obiektów, wykrywanie przycięć
scripts/
  perf-level1.mjs                       NOWY: test wydajności w Playwright (CPU throttling, raport JSON)
```

**Co zostaje bez zmian:**
- `game/`, `physics/`, `entities/` (poza `PlayerView`) i dane poziomu;
- `GreyboxWorldView` i `LabHazardsView`, które zostają jako tryb debug pod `V`.

`GameplayScene` dostaje „zestaw widoków” (greybox albo art) wybierany przy starcie i przełączany klawiszem.

### 2.1. Ustalenia ze skilla PixiJS (v8)

| Temat | Ustalenie dla tego planu | Źródło w skillu |
| :-- | :-- | :-- |
| **Graphics** | `clear()` + rysowanie od nowa co klatkę ponownie tesseluje kształt. Animujemy transformacją, alfą i tintem, a złożone statyczne kształty wypiekamy do tekstury. Mały `Graphics` (< ~200 wierzchołków) batchuje się jak sprite. Dotyczy obecnego `LabHazardsView`, który rysuje wszystko od nowa co klatkę. | `scene-graphics` (keep geometry stable), `performance` (Graphics) |
| **Wypiekanie tekstur** | `renderer.generateTexture({ target, frame: new Rectangle(...) })`: `frame` musi być `Rectangle`, a pozycja i skala celu są ignorowane (skalę daje `resolution` albo opakowanie w `Container`). **Wypieczone tekstury należą do `TextureFactory`**, która je niszczy (`texture.destroy(true)`). | `core-concepts/renderers` (generating a texture) |
| **Niszczenie** | Widoki niszczymy przez `destroy({ children: true })`. **Nigdy `destroy(true)`** na obiektach ze wspólnego atlasu, bo zniszczy atlas wszystkim. Wiele tekstur niszczymy rozłożone na kilka klatek. | `scene-container` (destroy), `performance` (teardown) |
| **Świat i HUD** | Świat (przesuwany przez kamerę) i HUD jako dwie **render groups** (`isRenderGroup: true`): ruch kamery to jedna macierz. Uwaga: **blend mode nie dziedziczy się przez granicę render group**, więc `add` ustawiamy na samych dzieciach. | `scene-core-concepts/render-groups`, `blend-modes` |
| **Chunki tła** | `cacheAsTexture()` dla statycznych kawałków; `updateCacheTexture()` po każdej zmianie dzieci. **Limit tekstury na telefonach to 4096 px w każdej osi**, a przy DPR 2 kawałek 450×1024 px świata to 900×2048 px tekstury, więc chunki mają max ~1024 px wysokości. | `performance` (cacheAsTexture) |
| **Batching** | Batch zrywają: zmiana blend mode, ponad ~16 źródeł tekstur, filtry, maski, `ParticleContainer`, duże `Graphics`. Dlatego: **atlas** zamiast osobnych tekstur i **osobna warstwa addytywna** na wszystkie poświaty (nie przeplatane `normal`/`add`). | `performance` (batching), `blend-modes` |
| **Culling** | Domyślnie nic nie jest cullowane. `CullerPlugin` + `cullable` liczy bounds każdego obiektu (koszt CPU), a bez `updateTransform: true` ma jedną klatkę opóźnienia. Poziom jest pionowym pasem, więc robimy **własny culling pasmowy**: chunki i widoki włączane po zakresie Y kamery (`visible`/`renderable`), z `cullArea` tam, gdzie trzeba. | `performance` (culling), `application` (CullerPlugin) |
| **Cząsteczki** | API v8: `addParticle(...)` (opcja `particles` nic nie rysuje bez `update()`), `new ParticleContainer<Particle>` dla typów `tint`/`alpha`. W `dynamicProperties` zaznaczamy wszystko, co zmienia się co klatkę: `position`, `color` (zanikanie), `vertex` (skala), `rotation`. **Jedno źródło tekstury** (klatki atlasu). Obowiązkowy **`boundsArea`**: bez niego kontener ma puste bounds i jest cullowany. **Stała pula z recyklingiem** zamiast dodawania i usuwania (każde dodanie re-uploaduje dane wszystkich cząsteczek). | `scene-particle-container` |
| **Kable** | `MeshRope`: **stała liczba punktów** (15–30, alokowane raz), `textureScale: 0`. **Grubość = `texture.height`**, a nie `width`. | `scene-mesh/mesh-rope` |
| **Powierzchnie** | `NineSliceSprite` rozmiarem przez `width`/`height` albo `setSize()`, **nigdy `scale`**. Ramki co najmniej promień zaokrąglenia + grubość obrysu. Teksturę wypiekamy z `Graphics` z `frame: Rectangle`. `TilingSprite` **nie batchuje się**, więc tylko dla kilku długich powierzchni. | `scene-sprite/nineslice-sprite`, `scene-sprite/tiling-sprite` |
| **Filtry** | Filtry tylko na całych warstwach i w presecie `high`. Ustawiamy `filterArea` (inaczej bounds liczone co klatkę) i `padding` dla poświat. Pełnoekranowy blur z `repeatEdgePixels = true`. Domyślny renderer to WebGL, ale tryb Canvas pomija filtry, więc nic nie może od nich zależeć funkcjonalnie. | `filters`, `performance` (filters) |
| **Tekst** | Liczby w HUD (głębokość, czas) jako `BitmapText`: każda zmiana `Text` to rysowanie canvasu i upload. Fonty webowe przez `Assets.load({ src, data: { family } })` **przed** utworzeniem pierwszego `Text`. | `scene-text`, `scene-text/bitmap-text`, `assets/fonts` |
| **Ładowanie** | `Assets.init({ manifest })` przed pierwszym `load`, bundle per poziom z callbackiem postępu dla preloadera. **Pixi `Assets` nie ładuje audio**, więc dźwięk idzie przez własny `fetch` + `decodeAudioData` w `WebAudioBackend`. Przed startem poziomu `import 'pixi.js/prepare'` i `renderer.prepare.upload(...)`, żeby pierwsza klatka nie przycinała się na uploadzie tekstur. | `assets`, `assets/progress`, `assets/manifests`, `performance` (PrepareSystem) |

### 2.2. Ustalenia ze skilli GSAP

| Temat | Ustalenie dla tego planu | Źródło |
| :-- | :-- | :-- |
| **Zegar animacji świata** | GSAP ma własny ticker, niezależny od fixed-step i `TimeController`. Dziś animacje widoków biegną dalej w zatrzymanym kadrze (`TipBubble`). Wprowadzamy **dwie nadrzędne osie czasu**: `worldClock` (animacje świata: naukowcy, drzwi, maszyny; `pause()` przy podpowiedzi, `timeScale()` za slow-mo tam, gdzie ma to sens) oraz `uiClock` (UI, zawsze w czasie rzeczywistym). Animacje świata zagnieżdżamy w `worldClock`. | `gsap-timeline` (nesting, playback) |
| **Sprzątanie** | Każda scena i widok tworzy animacje wewnątrz swojego `gsap.context()`, a przy restarcie i `destroy` woła `ctx.revert()`. Test P4 liczy aktywne tweeny po 20 restartach. | `gsap-frameworks` / `gsap-react` (context i revert), `gsap-performance` (cleanup) |
| **Reduced-motion** | `gsap.matchMedia()` z warunkiem `(prefers-reduced-motion: reduce)` zamiast ręcznych sprawdzeń: krótsze lub zerowe wstrząsy i migotanie. **Nie zagnieżdżać `gsap.context()` w `matchMedia`**: matchMedia tworzy własny kontekst, sprzątamy przez `mm.revert()`. | `gsap-core` (matchMedia) |
| **Sekwencje** | Scenki z naukowcami, prolog, śluza, finał i łańcuch wyłączenia hali to `gsap.timeline({ defaults })` z **etykietami** (`addLabel`) i parametrem pozycji (`"<"`, `"+=0.2"`), nie łańcuchy `delay`. Restart od checkpointu ustawia oś czasu na koniec (`progress(1)`), co daje pozę końcową bez animacji. | `gsap-timeline` |
| **Częste aktualizacje** | Wartości zmieniane co klatkę (spojrzenie oczu, wypełnienie paska atramentu, jasność blasku, wskaźnik pościgu) przez **`gsap.quickTo()`**, a nie nowy tween w każdej klatce. | `gsap-performance` (quickTo) |
| **Cząsteczki i masowe obiekty** | **Nie animujemy cząsteczek GSAP-em** (setki równoczesnych tweenów to jank); cząsteczki liczy pula w pętli klatki. Dla grup tej samej animacji (np. gaśnięcie 10 ramion hali, koguty) `stagger` zamiast osobnych tweenów. | `gsap-performance` (many elements), `gsap-core` (stagger) |
| **Własne krzywe** | Pluginy z pakietu `gsap` (darmowe, bez tokenów), rejestrowane raz przez `gsap.registerPlugin()`:<br>– **CustomWiggle**: drżenie obudowy w telegraphie, drżenie drzwi śluzy;<br>– **CustomBounce**: bezwładne opadnięcie wyłączonego ramienia;<br>– **CustomEase**: charakterystyczne wysunięcie siatki w widoku (logika ma własny overshoot, widok tylko go odczytuje). | `gsap-plugins` (easing, registration) |
| **PixiPlugin** | Opcjonalnie do tweenów koloru i tintu obiektów Pixi (`pixi: { tint }`). W H6 sprawdzamy zgodność z Pixi v8. Jeśli są problemy, kolory interpolujemy przez `gsap.utils.interpolate` na zwykłych obiektach. | `gsap-plugins` (Pixi) |
| **Narzędzia** | **GSDevTools** w galerii oprawy do przewijania osi czasu scenek (tylko dev, nigdy w buildzie produkcyjnym). `gsap.utils` (`mapRange`, `clamp`, `interpolate`, `wrap`) w czystych mapowaniach `hazardVisuals` i `ink → glow`. | `gsap-plugins` (GSDevTools), `gsap-utils` |

### 2.3. Skille do przeczytania per etap

Przed zadaniem z danego etapu czytamy wymienione pliki (ścieżki względem `.claude/skills/`):

| Etap | PixiJS (`pixijs/references/…`) | GSAP |
| :-- | :-- | :-- |
| **H** fundament | `application.md`, `ticker.md`, `performance.md`, `core-concepts/renderers.md`, `scene-core-concepts/render-groups.md`, `assets.md`, `assets/manifests.md` | `gsap-core`, `gsap-timeline`, `gsap-performance`, `gsap-plugins` |
| **I** bohater | `scene-graphics.md`, `scene-mesh/mesh-rope.md`, `blend-modes.md`, `scene-container.md` | `gsap-core`, `gsap-performance` (quickTo) |
| **J** środowisko | `scene-sprite.md`, `scene-sprite/nineslice-sprite.md`, `scene-sprite/tiling-sprite.md`, `performance.md` (cacheAsTexture), `filters.md`, `blend-modes.md` | `gsap-utils` |
| **K** przeszkody | `scene-graphics.md`, `scene-mesh/mesh-rope.md`, `scene-sprite.md`, `blend-modes.md` | `gsap-core`, `gsap-plugins` (CustomWiggle, CustomBounce, CustomEase) |
| **L** scenki | `scene-container.md`, `scene-core-concepts/transforms.md`, `scene-core-concepts/masking.md` (szyby) | `gsap-timeline`, `gsap-core`, `gsap-plugins` (GSDevTools) |
| **M** VFX | `scene-particle-container.md`, `blend-modes.md`, `filters.md`, `filters/multi-pass.md` (bloom, jeśli w `high`) | `gsap-performance` |
| **N** audio | `assets.md` (że audio nie przez `Assets`), `assets/background.md` | `gsap-core` (crossfade’y w UI, jeśli tweenami) |
| **O** UI | `scene-text.md`, `scene-text/bitmap-text.md`, `assets/fonts.md`, `assets/progress.md`, `events.md`, `scene-sprite/nineslice-sprite.md` | `gsap-core`, `gsap-timeline`, `gsap-core` (matchMedia) |
| **P** wydajność | `performance.md` (całość), `scene-particle-container.md`, `application.md` (resolution po init) | `gsap-performance` |

---

## 3. Specyfikacja oprawy (design → kod)

### 3.1. Tła i paralaksa per sekcja

Trzy warstwy tła (z designu §3):
- **daleka**: najwolniejsza, woda i kratownice „ABYSS”;
- **środkowa**: korytarze i naukowcy za szybą;
- **bliska**: rury, kable, kładki, tablice.

Przed nimi warstwa rozgrywki, aktorzy i VFX, a na wierzchu światło i efekty ekranowe. Tło ma niski kontrast i jest wygaszone, żeby nie konkurowało z trasą.

| Sekcja | Plan daleki | Plan środkowy (za szybą) | Plan bliski | Światło i nastrój |
| :-- | :-- | :-- | :-- | :-- |
| **P + 1 Kwarantanna** | Granatowa woda za ogromnymi szybami, zarys kratownic wieży | Okno nocnej warty: konsola, monitory z krzywą bioluminescencji, kubek. Zbiorniki `#04 #06 #07` (w jednym świeci plankton) | Pionowe rury zasilające, tuby `FEED` z krewetkami, kratki z bąbelkami, tablica `3000 m / QUARANTINE`. **Zbiornik startowy**: szklany cylinder, rury tlenowe, napis `ABYSS // 08`, dioda cyjan → pomarańcz | Chłodny cyjan, kliniczna biel; `NOMINAL → ANOMALY` |
| **2 Akwaria** | Jaśniejszy granat, refleksy wody | Wysokie okna akwariów w chromowanych ramach, wirówki, ekrany. Galeria obserwacyjna (3 osoby) | Moduły filtrów na wyspach (gumowane boki), czujnik LAB z kablami do trzech ramion | Cyjan + pulsujący bursztyn; `BREACH — SECTOR 1` |
| **3 Filtracja** | Ciemny błękit ze stalą, para | Kładka techniczna ze schodami (technik), zbiorniki z drżącymi manometrami | Skośne grube rury miedziano-stalowe, zawory, nieszczelności z parą, **bulaje z czernią oceanu** (zapowiedź Etapu 2) | Elektryczny błękit, żółć BHP, awaryjny pomarańcz; `PRESSURE SURGE / HIGH VOLTAGE` |
| **Śluza** | — (ciasna komora) | — | Grube drzwi z nitami, kratki pomp, lampka cyklu, napis `AIRLOCK` | Żółta lampka → zielona |
| **3b Hala Maszyn** | Ogromna przestrzeń hali (widoczna przy zoom-oucie): suwnice, wiszące haki, linie produkcyjne | Sylwetki pracujących ramion w tle, taśmociągi, kabina sterowni | Wielkie **wentylatory zasysające** na dnie (tłumaczą prąd w dół), chevrony prądu, smugi światła z kurzem i bąbelkami. Po wyłączeniu wszystko zwalnia i gaśnie | Industrialny pomarańcz i stal; po wyłączeniu przygaszenie i cisza |
| **4 Blokada** | Granat przechodzący w fiolet | Okno operatora zasilania (dźwignia), centrum kontroli z szefem i młodym (kieszeń) | Masywne żebra, szyny grodzi, żółto-czarne pasy, koguty co kilkaset px | Czerwień alarmowa, potem blackout, potem powrót na czerwono |
| **5 Szyb** | Prawie czerń z granatem, u góry chłodna poświata oceanu | — (bulaje z czernią) | Żebrowany szyb, szyny grodzi, czerwona łuna od dołu. Na szczycie zawór `PURGE // EXT` z żółto-czarnym pierścieniem | Szkarłat pościgu z dołu, chłód z góry |

**Ramy boczne** (`ShaftFrames`): nitowana stal z rurami po bokach kanału, gdy ekran jest szerszy niż 450 px albo kamera się oddala. To rozwiązuje ciemne marginesy widoczne na wąskim telefonie przy zoomie 0,62 w hali.

### 3.2. Powierzchnie (język wizualny)

Każda bryła to `NineSliceSprite` (rozmiar przez `setSize`, nie `scale`) z wypieczonej tekstury, więc prostokąt dowolnego rozmiaru ma ostre rogi i rant. `TilingSprite` (nie batchuje się) tylko dla kilku długich ścian z powtarzalną fakturą. Statyczne bryły i tak trafiają do chunków `cacheAsTexture` (§2.1). Kodowanie fakturą i kształtem, nie tylko kolorem.

| Typ | Wygląd | Reakcja na kontakt |
| :-- | :-- | :-- |
| `SAFE_STICKY` | Matowa stal w przygaszonym tealu, nity, prążkowane nakładki, jasny „gumowy” rant od strony grywalnej | Turkusowy pierścień w miejscu przyssania |
| `NON_STICKY` (szkło) | Półprzezroczyste tafle w chromowanych ramach, ukośny połysk, mikro-krople | Krąg bąbelków i ledwo widoczny ślad przyssawek, znika po ~1 s |
| `BOUNCE_PAD` | Wypukła poduszka w turkusie/limonce, ciemna opaska, strzałka kierunku | Idle: „oddychanie”. Odbicie: wgniecenie, sprężysty wyskok, pierścień wody, błysk odnowienia atramentu |
| `HAZARD` | Żółto-czarne opaski BHP, czerwona obwódka, jaskrawy rdzeń | Błysk trafienia (czerwony) lub porażenia (niebiesko-biały) |
| Obudowy maszyn (hala) | Śliska, lakierowana obudowa z panelami i diodą | Jak szkło (odbicie) |

### 3.3. Przeszkody

Każdy widok mapuje fazę `CycleTimeline` (`rest / telegraph / active / recover` + `phaseProgress`) na wygląd. Mapowania są w `hazardVisuals.ts` i mają testy.

| Przeszkoda | Spoczynek | Telegraph | Aktywna / powrót | Dodatkowo |
| :-- | :-- | :-- | :-- | :-- |
| **Dysza** (ciągła) | — | — | Stalowy kielich z kratką, podświetlone wnętrze, kratka drga. Smuga bąbelków w 2 rozmiarach przyspiesza w strefie i rozprasza się na końcu | Oktuś w strumieniu: wibracja, szybsze macki |
| **Dysza** (pulsacyjna) | Kratka spokojna, dioda ciemna | Kilka dużych, powolnych bąbelków, dioda się rozjaśnia, kratka drży | Strumień jak wyżej, wygasa z resztką bąbelków | Dźwięk „nabierania ciśnienia” |
| **Siatka** | Dioda pulsuje spokojnie, obudowa z opaską BHP | Dioda przyspiesza (bursztyn → czerwień), obudowa drży, rośnie przerywany obrys zasięgu | Teleskopowe ramię z segmentami, obręcz z napiętą siatką. Wysunięcie z overshootem (jak w logice), gładki powrót | Przy porażce siatka „łapie” (krótkie zafalowanie oczek) |
| **Ramię robotyczne** (hala) | Jak siatka, ale przemysłowe: przegub, chwytak, kable | Jak siatka + snop światła z czujnika ramienia | Jak siatka | **Wyłączenie:** dioda gaśnie, ramię opada bezwładnie (sprężyna), iskra z obudowy (`TODO(animacje)` w `NetArm`) |
| **Czujnik grupowy** | Płyta z soczewką i czerwonym „okiem”, **wiązka skanuje** (obrót), kable do ramion grupy z płynącym światłem | — | **Trafienie atramentem:** soczewka zalewa się tuszem, wiązka gaśnie, iskra biegnie kablami kolejno do każdego ramienia, ramiona gasną jedno po drugim, panel w tle `NO SIGNAL` | Czujnik ma być widoczny jako cel (kontrast z obudową) |
| **Kabel** (zwisający / bramka / wahadło) | Czarno-żółty kabel z miedzianym rdzeniem, kołysze się w wodzie (`MeshRope`) | Wzdłuż kabla biegnie coraz szybszy impuls, końcówka sypie iskrami | Łamana błyskawica odświeżana klatkowo, błękitna poświata addytywna. Przy reduced-motion łagodniejszy łuk | Wahadło: zaczep z puszką i łańcuch |
| **Zacisk** | Rygiel schowany w szynie | Pulsujące czerwone światło na szynie, przerywana linia | Płynne wysunięcie, czoło z opaską BHP, iskry na styku | — |
| **Grodzie pościgu** | — | — | Dwa ciężkie skrzydła zjeżdżają do środka, iskry na styku, mikro-wstrząs przy zamknięciu blisko kamery. Czerwona łuna i ciągła strefa odcięcia pod linią | Wskaźnik bliskości w HUD (patrz §3.9) |
| **Prąd zasysający** (hala) | Chevrony płyną w dół, drobinki wciągane do wentylatorów | — | Po wyłączeniu chevrony zwalniają i bledną, wentylatory się zatrzymują (`TODO(animacje)` w `GreyboxWorldView`) | — |
| **Krewetki** | Półprzezroczyste, różowo-pomarańczowe, szybkie odnóża, lewitacja, smuga bąbelków | — | Zebranie: rozbłysk turkusowego pierścienia, iskry lecą do Oktusia | Kilka w jednym locie: rosnący ton |

**Drzwi** (`DoorsView` → wersja art):
- **pokrywa zbiornika** odskakuje z sykiem i kolumną bąbelków;
- **drzwi śluzy** są ciężkie, nitowane i przesuwają się z drganiem;
- **gródź szybu** chowa się w ścianę;
- **zawór** rozsuwa promieniście zapadki;
- **właz** otwiera się z pianą.

### 3.4. Bohater (Oktuś)

Bazą jest istniejący `OctopusPreview` i `PlayerView`. Dokładamy warstwy z designu bohatera: poświatę, macki, korpus i oczy.

| Stan / moment | Animacja |
| :-- | :-- |
| **Atrament na ciele** | Plamki bioluminescencji: pełny blask (70–100%), słabnące pulsowanie (1–35%), zgaszone i bledszy korpus przy 0%. Rezerwa po utknięciu: krótki „zryw” blasku |
| **Przyssany** | Spłaszczenie do ściany, macki rozłożone, oddech |
| **Celowanie** | Ściśnięcie przeciwnie do wektora strzału, proporcjonalne do siły. Macki napięte jak cięciwa, oczy zmrużone i skierowane w cel |
| **Strzał i lot** | Stretch wzdłuż ruchu (jest), stożek atramentu + 3–6 bąbelków, macki falują za głową. Macki jako `MeshRope`: naprawdę się wyginają (dziś to sztywne kształty, które się tylko obracają), nie są przerysowywane co klatkę, a rysowaną mackę z Etapu Q podajemy jako teksturę-pasek |
| **Opadanie** | Przy szybkim opadaniu lekkie zaniepokojenie: szersze oczy, macki unoszą się nad głowę (design bohatera, stan `SWIMMING`) |
| **Dysza** | Wibracja ciała, szybsze macki, wirujące bąbelki wokół płaszcza |
| **Szkło** | Squash przy uderzeniu, zaskoczone oczy, ślad przyssawek na tafli |
| **Membrana** | Mocniejszy squash, błysk odnowienia atramentu |
| **Trafienie / porażenie** | Skurczenie i czerwony błysk, albo niebiesko-białe iskry owijające ciało; oczy szeroko otwarte |
| **Beat przy scenie z naukowcem** | Macki zwalniają, Oktuś zerka w stronę okna (`TODO(animacje)` w `GameplayScene`) |
| **Idle w zbiorniku / wyjście** | Unoszenie, miękkie macki, oczy śledzą dotyk. Po otwarciu pokrywy krótkie zdziwienie (szerokie oczy, drżenie) |
| **Porażka** | Opadanie z bąbelkami wygaszenia przed overlayem |
| **Finał** | Mocny stretch w górę w pianie, potem zwolnienie, spokojne rozejrzenie się w ciemności, mocniejszy własny blask |

### 3.5. Scenki z naukowcami

**Rig** (`ScientistRig`):
- części: głowa, tułów z kitlem, 2 ręce (ramię + przedramię), nogi, rekwizyt;
- warianty: naukowiec, młody badacz, technik (kask, kombinezon), szef;
- „filtr szyby”: przygaszenie, chłodny tint, ukośny refleks na szkle, więc postaci nie konkurują z bohaterem.

Każda reakcja to oś czasu GSAP z pozą końcową. Restart od checkpointu (`instant`) ustawia pozę końcową od razu, tak jak teraz robi to skrypt. Pętle idle (oddech, kiwanie głową, pisanie) grają, gdy okno jest w kadrze.

| Scena (reakcja) | Choreografia | Synchronizacja |
| :-- | :-- | :-- |
| **Nocna warta** (`notice`) | Idle: kiwa głową nad notatnikiem, popija z kubka. Reakcja: gwałtowny obrót głowy ku szybie → odstawia kubek i notatnik → 3 kroki do szyby → dłoń na szkle, mgiełka oddechu | Panel `ANOMALY` w chwili obrotu głowy |
| **Galeria: stukający** (`tapGlass`) | Podchodzi, 3 stuknięcia palcem w szybę (kręgi na szkle, dźwięk stuknięcia) | — |
| **Galeria: klikający** (`pressPanel`) | Gwałtownie klika panel ścienny, panel zapala się na czerwono, **światło biegnie kablem do obudów siatek** | Razem z pierwszym wysunięciem siatek: widać, że to ludzie sterują pułapkami |
| **Galeria: młody** (`backAway`) | Odkłada notatki, cofa się o krok, ręce przy ciele, szeroko otwarte oczy wpatrzone w Oktusia | — |
| **Technik** (`runLevers`) | Bieg po schodach równolegle do szybu (cykl kroków), dobiega do czerwonego zaworu, 2–3 szarpnięcia, bucha para. Potem pętla szarpania | Panel `PRESSURE SURGE` |
| **Operator** (`cutPower`) | Ręka na dźwigni, mocne pociągnięcie w dół, iskra na rozdzielnicy, światło w oknie gaśnie | Start blackoutu. Przy powrocie zasilania czerwone światło na twarzy |
| **Szef + młody** (`pressButton` / `restrain`) | Szef podnosi osłonę przycisku → młody łapie go za rękę → szef go odsuwa → **uderzenie w czerwony przycisk** → młody patrzy na Oktusia (kontakt wzrokowy) | W chwili uderzenia zapalają się **wszystkie koguty w szybie naraz**, panele `LOCKDOWN`, syrena |
| **Operator hali** (`slamConsole`) | Za szybą sterowni hali (prawa ściana, na wysokości czujnika) dwa razy uderza w konsolę, ekran konsoli miga i zapala się na czerwono; cofa się i bezradnie rozkłada ręce, kręcąc głową | Sygnał skryptu `sensor:hall` (zwarcie czujnika hali). Krótki beat i przygaśnięcie świateł. W designie od H5; logika i greybox gotowe |

**Beat (zwolnienie czasu)** przy scenach już działa. Forma prezentacji (decyzja H5, §7 pkt 3): **mieszana**. Freeze z najazdem kamery tylko przy blackoucie i lockdownie; przy pozostałych scenach krótkie zwolnienie i lekkie przesunięcie kadru w stronę okna (L9).

### 3.6. Eventy skryptowane — oprawa

| Event | Sekwencja wizualna i dźwiękowa |
| :-- | :-- |
| **Prolog** | Mikro-wstrząs basowy → lampy przygasają → zamek zbiornika puszcza z sykiem → pokrywa odskakuje → kolumna bąbelków → dioda zbiornika miga na pomarańczowo. Podpowiedź „Przeciągnij i puść” z animacją ręki |
| **Podpowiedź o czujniku** | `TipBubble` w stylu UI z §3.9: przyciemnienie, pulsujący pierścień na czujniku, dymek z ogonkiem i mini-animacją: strzał obok czujnika → chmura → ramiona gasną |
| **Śluza** | Dolne drzwi zatrzaskują się z drganiem → pompy wypuszczają bąbelki z kratek, lampka żółta → zielona, panel `AIRLOCK CYCLE` → Oktuś przywiera do ściany i się rozgląda → górne drzwi się otwierają → **kamera płynnie oddala się do 0,62** i odsłania halę (`TODO(animacje)` w `level1Script`) |
| **Wyłączenie hali** | Atrament na soczewce → iskra biegnie kablami → 10 ramion gaśnie kolejno → wentylatory zwalniają → chevrony bledną → cisza. Panel `NO SIGNAL`, opcjonalnie operator hali |
| **Blackout** | Lampy migoczą coraz mocniej i gasną → zostają diody zagrożeń i blask Oktusia (mocniejszy puls) → powrót zasilania na czerwono z rozbłyskiem lamp |
| **Lockdown** | Scena szefa i młodego → koguty wszędzie → syrena → gródź szybu chowa się w ścianę → z dołu słychać pierwsze grodzie |
| **Pościg** | Łuna od dołu, grodzie zatrzaskują się pod kamerą, czerwona winieta przy bliskości |
| **Finał i przejście do Etapu 2** | Zapadki zaworu rozsuwają się → biała fala ciśnienia i zasłona bąbelków → wyrzut (stretch) → kamera oddala się i pokazuje **kopułę „ABYSS”** jarzącą się cyjanem i czerwienią → zawór zatrzaskuje się z dalekim błyskiem → alarm gaśnie → czerń Rowu i miękki blask Oktusia → ekran ukończenia |

### 3.7. Efekty specjalne (VFX)

- **System:** `ParticlePool` na `ParticleContainer` (API v8, §2.1):
  - klatki jednego atlasu (kółko, miękka plama, iskra, smuga);
  - `dynamicProperties` dla pozycji, koloru, skali i obrotu;
  - `boundsArea`;
  - stała pula z recyklingiem, bez alokacji w pętli;
  - limit cząsteczek z presetu jakości.

  Osobne kontenery dla blend mode `normal` (atrament, bąbelki) i `add` (iskry, poświaty), żeby nie zrywać batchy. Cząsteczek nie animuje GSAP.
- **Bąbelki:** otoczenie (kratki, rury), dysze, przyssanie, prolog, śluza, zawór.
- **Atrament:** stożek przy strzale, chmura dyfuzyjna (miękka plama, która rozszerza się i blednie; zamiast obecnych kółek), rozbryzg na soczewce czujnika.
- **Elektryczność:** iskry kabli, łuki, iskry porażenia na Oktusiu, iskra biegnąca kablami czujnika.
- **Mechanika:** iskry zacisków i grodzi, para z nieszczelności, kurz w smugach światła hali.
- **Światło:** poświaty addytywne (blask Oktusia, diody, łuki) jako wypieczone tekstury, nie filtry blur per obiekt. Smugi kogutów, stożki lamp.
- **Ekran:** shake (jest), błysk trafienia, czerwona winieta alarmu i pościgu (nigdy nie zasłania krawędzi ścian), przyciemnienie blackoutu (jest), fade (jest).
- **Reduced-motion:** mniej cząsteczek, łagodne łuki, brak ostrego migotania i winiety pulsującej.

### 3.8. Muzyka i dźwięk

**Silnik** (`WebAudioBackend` pod istniejącą fasadą `AudioManager`):
- odblokowanie `AudioContext` przy pierwszym `pointerdown`;
- szyny `music`, `ambient` i `sfx`;
- filtr dolnoprzepustowy (LPF) **tylko na muzyce i ambiencie**; telegraphy zostają czyste;
- ducking muzyki przy telegraphach i obrażeniach;
- efekt bullet-time: filtr zjeżdża niżej i pojawia się pogłos;
- głośności zapisane w ustawieniach.

**Muzyka adaptacyjna** (`MusicDirector`): jedna pętla Etapu 1 w warstwach (stemach) zsynchronizowanych w czasie. Stan stacji i sekcja wybierają warstwy, przejścia to crossfade na granicy taktu.

| Stan / moment | Warstwy |
| :-- | :-- |
| `NOMINAL` / Sekcja 1 | Pad + puls sonaru |
| `ANOMALY` / `WARNING` (S2–S3) | + metaliczne arpeggio, hi-hat, bas |
| Hala Maszyn | + industrialna perkusja maszyn. Po wyłączeniu hali ta warstwa zamiera razem z maszynami |
| `ALARM` (S4) | + motyw alarmowy |
| `BLACKOUT` | Prawie cisza: niski puls i pojedyncze nuty motywu wolności |
| `ALARM` (awaryjne zasilanie) | Powrót z narastaniem |
| `LOCKDOWN` | Syrena, chwila ciszy przed szybem |
| `CHASE` | Pełny, szybki beat pościgu |
| `PURGE` / finał | Cięcie → szum oceanu, motyw wolności w samotnym, szklanym brzmieniu |

**SFX:**
- istniejące hooki: 25 `SoundId`;
- nowe:
  - celowanie z tonem rosnącym z siłą naciągu;
  - wejście i wyjście z bullet-time;
  - odbicie od szkła, „boing” membrany;
  - stuknięcie w szybę, klik panelu;
  - pompy śluzy, drzwi śluzy;
  - pętla maszyn hali, wyłączanie hali;
  - kroki technika (opcjonalnie);
  - sting porażki, sting sekcji;
  - dźwięki UI;
- **ambient** per sekcja: pompy, pikanie aparatury, para, buczenie hali, łoskot szybu.

**Źródła (kolejność):**
1. Od razu **syntezowane placeholdery** (`sfxSynth.ts`), żeby gra „brzmiała” od pierwszego dnia.
2. Potem docelowe pliki (pytanie 2 w §7), opisane w `soundManifest.ts`:
   - format `.m4a` (AAC), który działa wszędzie, także na iOS; opcjonalnie `.ogg`;
   - normalizacja głośności;
   - budżet Etapu 1 ok. 3–4 MB;
   - ładowanie per poziom.

**Wibracje** (opcjonalnie): `navigator.vibrate` przy trafieniu, przyssaniu i zamknięciu grodzi. Przełącznik w ustawieniach.

### 3.9. UI

| Element | Docelowo |
| :-- | :-- |
| **HUD** | Ciemna półprzezroczysta pigułka z licznikiem głębokości, HP jako małe świecące ośmiorniczki, pasek atramentu w jasnym turkusie z podglądem kosztu strzału. Liczby w `BitmapText` (bez przeliczania tekstu co klatkę) |
| **Trajektoria** | Kropki z jasnym rdzeniem i ciemną obwódką, czytelne na stali, szkle i czerwieni. Wskaźnik siły naciągu |
| **Wskaźnik pościgu** | Czerwony trójkącik z ikoną grodzi przy dolnej krawędzi, intensywność rośnie z bliskością |
| **Karta sekcji** | Przy wejściu w sekcję: krótki pasek z nazwą i głębokością (np. „2600 m — WIEŻA FILTRACJI”), znika sam |
| **Toasty** | Checkpoint (ikona + akord), „czujnik oślepiony — maszyny wyłączone” (zamiast samego tekstu) |
| **TipBubble** | Dymek w stylu UI, animacja wejścia i wyjścia, mini-ilustracja zasady |
| **Ekran porażki** | Wg designu: przyciemniona i rozmyta klatka, nagłówek zależny od przyczyny („Złapana w śluzie!” / „Koniec sił”), **pionowy pasek całej trasy 3000 → 0 m** z powiększonym odcinkiem bieżącego etapu (znaczniki checkpointów i miejsca porażki), „Spróbuj ponownie” w strefie kciuka, „Menu główne” jako przycisk drugorzędny |
| **Ekran ukończenia** | Panel niezasłaniający sceny finału, statystyki (czas, skoki, krewetki, trafienia, rekord), animacja liczników |
| **Pauza i ustawienia** | Przycisk pauzy, panel: głośność muzyki i SFX, wyciszenie, wibracje, jakość grafiki, wyjście do menu. Bez opcji odwrócenia celowania (decyzja z przeglądu, §7) |
| **Ekran startowy → gra** | Ekran startowy to **nakładka UI na prawdziwym prologu poziomu**: ten sam zbiornik i ten sam Oktuś (idle, oczy śledzą dotyk). Zrobione w O8: `StartMenuOverlay` nad `Level1Laboratorium` (dawny `StartScreenScene` usunięty). Po „Uciekaj” UI znika, zapala się czerwone światło, pokrywa się uchyla i kamera przejmuje kontrolę: bez czarnego ekranu i bez przeskoku między dwoma zbiornikami |
| **Ładowanie** | Preloader z postępem (tekstury i audio), własne fonty serwowane z projektu |

### 3.10. Wydajność — budżety i pomiar

**Urządzenie docelowe (decyzja H5): Samsung Galaxy S20 FE** jako minimum.
- Ekran 412×915 CSS px, DPR 2,625; gra obcina rozdzielczość do 2 (preset `high`), więc bufor ma ok. 824×1830 px.
- Snapdragon 865 / Exynos 990 (Adreno 650 / Mali-G77): GPU z zapasem, ograniczeniem jest raczej CPU (JS) i fill-rate pełnoekranowych filtrów przy DPR 2.
- **Ekran 120 Hz:** `requestAnimationFrame` może tykać 120 razy na sekundę, a wtedy budżet to 8,3 ms i bateria szybciej się kończy. Fizyka i tak ma stały krok, więc ograniczamy render do 60 fps (`ticker.maxFPS = 60`, część zadania P3, robiona od razu po etapie I) i budżet liczymy dla 60 fps.
- `npm run perf` emuluje ten telefon: 412×915, DPR 2,625, CPU ×4 (od H5; pomiar H1 był na 390×844).

**Budżety (do potwierdzenia na prawdziwym S20 FE, P6):**
- 60 fps (16,7 ms na klatkę);
- **p95 czasu klatki ≤ 20 ms** przy emulacji (CPU throttling ×4, ekran 412×915, DPR 2,625 → 2);
- brak przycięć > 50 ms poza ładowaniem;
- pamięć JS i liczba tekstur stabilne po 20 restartach;
- start poziomu ≤ 3 s na „Fast 4G”;
- wzrost bundla JS ≤ +150 KB gzip;
- audio Etapu 1 ≤ 4 MB.

**Najcięższe momenty do mierzenia:**
- zoom-out hali (0,62, 1,6× więcej świata w kadrze, 10 ramion i prąd);
- blackout (overlay + światła);
- pościg (łuna, grodzie, cząsteczki);
- finał (piana, zoom);
- slalom siatek w S4.

**Narzędzia:**
- `PerfMonitor` (klawisz `F`, bo `P` to już pauza): FPS, p50/p95/max czasu klatki i czasu CPU, przycięcia, liczba obiektów (wszystkich i rysowanych), tekstur GPU i tweenów GSAP. Wystawiony jako `window.__perf` w buildach debug (dev i `perf`).
- `npm run perf` (`scripts/perf-level1.mjs`):
  - Playwright z CPU throttling przez CDP;
  - teleport do każdej sekcji i ciężkiego momentu, N sekund pomiaru;
  - raport JSON + tabela w konsoli;
  - błąd przy przekroczeniu budżetu (z tolerancją, bo maszyna CI to nie telefon);
  - zapis do `perf-output/` (w `.gitignore`).
- **Test wycieków:** 20 restartów i przejść sekcji, porównanie liczby obiektów sceny, tekstur, tweenów GSAP (`gsap.globalTimeline.getChildren().length`) i pamięci.
- **Pomiar bazowy** greyboxu na starcie (H1), żeby widzieć koszt każdej warstwy oprawy.

### 3.11. Optymalizacja — kandydaci

1. **Culling pasmowy:** widoki aktualizują i rysują tylko obiekty w zakresie Y kamery ± margines, bez liczenia bounds każdego obiektu (§2.1). Dziś `LabHazardsView` rysuje od nowa wszystkie 21 siatek, 11 kabli i 11 dysz w każdej klatce, także poza ekranem.
2. **Statyczne chunki:** ściany i tło w kawałkach do ~1024 px wysokości z `cacheAsTexture` (limit tekstury 4096 px na telefonach przy DPR 2), widoczne tylko w kadrze.
2a. **Render groups:** świat i HUD jako osobne grupy, więc ruch kamery to jedna macierz.
2b. **PrepareSystem:** `renderer.prepare.upload(...)` przed startem poziomu i po teleportach debug, żeby nie było przycięć na pierwszym renderze tekstur.
3. **Sprite’y zamiast `Graphics.clear()` co klatkę:** ruch przez transformacje; `Graphics` tylko tam, gdzie kształt naprawdę się zmienia (łuk elektryczny).
4. **Atlas tekstur i grupowanie blend mode:** ≤ 16 źródeł tekstur na batch, wszystkie poświaty `add` w jednej warstwie.
5. **Poświaty wypieczone** zamiast filtrów; filtry (np. blur tła) tylko na całych warstwach i tylko w presecie `high`.
6. **Pula cząsteczek** i limit z presetu jakości.
7. **Rozdzielczość:** dziś max DPR 2. Preset `auto` obniża do 1,5, gdy p95 przekracza budżet przez kilka sekund.
8. **Tekst:** `BitmapText` dla liczb w HUD, aktualizacja tylko przy zmianie wartości.
9. **GSAP:** `gsap.context()` + `revert()` przy resecie, `quickTo` zamiast tweenów tworzonych w pętli klatki, `stagger` zamiast wielu tweenów, animacje świata poza kadrem wstrzymane (§2.2).
10. **Audio:** dekodowanie w tle, ładowanie per poziom, limit równoczesnych głosów SFX.

---

## 4. Playground i narzędzia

1. **Galeria oprawy** (`ArtGalleryScene`, przycisk „GALERIA OPRAWY” w Playground, `#art-gallery`). To odpowiednik poligonu mechanik dla grafiki: każdy element można obejrzeć w izolacji.
   - przeszkody w każdej fazie (suwak fazy i odtwarzanie cyklu);
   - reakcje naukowców na przycisk (z `instant` i bez);
   - przyciski efektów (bąbelki, atrament, iskry, piana, shake);
   - stany stacji (tint, koguty);
   - konsola dźwięków: każdy `SoundId` i każda warstwa muzyki;
   - Oktuś w każdym stanie.
2. **Klawisze w poziomie:**
   - `V` greybox ↔ oprawa;
   - `F` monitor wydajności (`P` zostaje pauzą);
   - `Q` zmiana presetu jakości (auto → high → low), widoczna w monitorze `F`;
   - `N` wyciszenie (`M` zostaje przełącznikiem sterowania);
   - dotychczasowe klawisze bez zmian.
3. **Smoke:** zrzuty sekcji zostają, a dochodzą zrzuty kluczowych momentów (śluza, hala po wyłączeniu, blackout, lockdown, pościg, kopuła w finale) jako przegląd wizualny w każdym PR.

---

## 5. TODO — podział na etapy

Każde zadanie kończy się działającym stanem i commitem. Oznaczenia:
- `[L]` czysta logika + testy Vitest;
- `[V]` widok;
- `[A]` audio;
- `[G]` sprawdzane w galerii oprawy;
- `[S]` zrzuty w smoke;
- `[P]` pomiar wydajności.

**Co znaczy `[x]` (doprecyzowane po R2):** pierwsza wersja jest w kodzie, przechodzi testy i smoke, a autor sprawdził ją na zrzutach. **To nie jest akceptacja gracza.** Animacje i wygląd są proceduralne (wektor z kodu) i czekają na ocenę w playteście (wpisy na Liście testów) oraz na rysowane assety (Etap Q). Zadanie z uwagami z playtestu wraca jako nowy wpis w §9.

### Etap H — Fundament oprawy i pomiar bazowy
- [x] **H1** `PerfMonitor` + `npm run perf` + **pomiar bazowy greyboxu** (tabela w §9). `[P]`
- [x] **H2** `art/palette.ts` (tokeny sekcji, stanów, powierzchni, UI), `TextureFactory` (wypiekanie, cache, atlas), `quality.ts` (presety). `[L]`
- [x] **H3** Zestawy widoków w `GameplayScene` (greybox / art), przełącznik `V`, render groups świata i HUD, wspólny culling pasmowy według zakresu Y kamery. `[V]`
- [x] **H4** Galeria oprawy w Playground (`#art-gallery`): szkielet z sekcjami przeszkód, naukowców, VFX, audio. `[G]`
- [x] **H5** Decyzje z §7 (styl, źródła audio, sceny z naukowcami, urządzenie docelowe) wpisane do tego pliku. Przy okazji: scenka operatora hali w designie i w greyboxie (logika gotowa, oprawa w L11), profil `npm run perf` = S20 FE.
- [x] **H6** Porządek GSAP (§2.2):
  - `worldClock` / `uiClock`: świat staje w zatrzymanym kadrze podpowiedzi;
  - `gsap.context()` per scena i widok;
  - `gsap.matchMedia()` dla reduced-motion (zastępuje ręczne sprawdzenia);
  - rejestracja CustomWiggle / CustomBounce / CustomEase;
  - sprawdzenie PixiPlugin z Pixi v8;
  - GSDevTools tylko w dev.

  Test: po pauzie podpowiedzi animacje świata stoją, a po restarcie nie zostają aktywne tweeny. `[L][V]`

### Etap I — Bohater
- [x] **I1** Blask zależny od atramentu (plamki, korpus, rezerwa), czysta funkcja `ink → glow` z testem. `[L][V]`
- [x] **I2** Celowanie: squash przeciwnie do strzału, napięte macki, zmrużone oczy w cel. `[V][G]`
- [x] **I3** Strzał i lot: stożek atramentu, bąbelki, falowanie macek za głową. Macki jako `MeshRope` (stała liczba punktów, tekstura-pasek z `TextureFactory`, grubość z `texture.height`), żeby się wyginały i dały podmienić na rysowane (Q4). Zaniepokojenie przy szybkim opadaniu. `[V][G]`
- [x] **I4** Kontakt: pierścień przyssania, szkło (squash, ślad), membrana (squash, błysk atramentu). `[V]`
- [x] **I5** Stany specjalne: dysza, porażenie, trafienie, porażka, beat (zerkanie w okno), idle w zbiorniku i wyjście, finał. `[V][G]`

### Etap J — Środowisko i tła
- [x] **J1** Powierzchnie (`LabSurfacesView`): stal, szkło, membrany, obudowy maszyn, opaski BHP. `NineSlice` / `Tiling`, chunki z cache. `[V][S]`
- [x] **J2** Paralaksa w 3 warstwach i zawartość tła per sekcja wg §3.1 (S1 → S2 → S3 → śluza → hala → S4 → S5). `[V][S]`
- [x] **J3** Ramy boczne szybu (szerokie ekrany i zoom-out hali). `[V][S]`
- [x] **J4** Światło stanu stacji (`LabLighting`): tint, koguty ze smugami, stożki lamp, winieta. `[V][G]`
- [x] **J5** Narracja środowiskowa: zbiornik `ABYSS // 08`, zbiorniki `#04/#06/#07`, tuby `FEED`, panele z ikonami (wykrzyknik, piorun, kłódka), bulaje z czernią oceanu, tablice głębokości i sektorów. `[V]`

### Etap K — Przeszkody
- [x] **K1** `hazardVisuals.ts`: mapowania faza → wygląd dla wszystkich typów + testy. `[L]`
- [x] **K2** Dysze (ciągła, pulsacyjna) ze strumieniem cząsteczek. `[V][G]`
- [x] **K3** Siatki i ramiona hali (teleskop, obręcz, overshoot, drżenie obudowy, obrys zasięgu, wyłączenie z opadnięciem). `[V][G]`
- [x] **K4** Czujnik grupowy: skanująca wiązka, kable z płynącym światłem, łańcuch wyłączenia ramion i prądu hali. `[V][G][S]`
- [x] **K5** Kable: kołysanie (`MeshRope` ze stałą liczbą punktów, grubość z `texture.height`), impuls ładowania, łuk (jedyny `Graphics` przebudowywany co klatkę), wahadło z zaczepem. `[V][G]`
- [x] **K6** Zaciski i grodzie pościgu (skrzydła, iskry, łuna, mikro-wstrząs). `[V][G]`
- [x] **K7** Drzwi: pokrywa, śluza ×2, gródź szybu, zawór z zapadkami, właz. `[V][S]`
- [x] **K8** Krewetki (ruch, zebranie) i prąd zasysający hali (chevrony, wentylatory, wygaszanie). `[V]`

### Etap L — Scenki z naukowcami i eventy
- [x] **L1** `ScientistRig` z wariantami (naukowiec, młody, technik, szef), filtr szyby, pętle idle grane tylko w kadrze. `[V][G]`
- [x] **L2** Nocna warta (S1). `[V][G]`
- [x] **L3** Galeria (S2): stukanie, panel zsynchronizowany z siatkami (światło w kablu), młody badacz. `[V][G]`
- [x] **L4** Technik na kładce (S3). `[V][G]`
- [x] **L5** Operator i blackout (S4). `[V][G]`
- [x] **L6** Szef + młody, lockdown, koguty naraz (kieszeń). `[V][G][S]`
- [x] **L7** Prolog w pełnej oprawie (wstrząs, zamek, pokrywa, bąbelki, dioda). `[V][S]`
- [x] **L8** Śluza: drzwi, pompy, lampka, płynny zoom-out z odsłonięciem hali. `[V][S]`
- [x] **L9** Prezentacja beatów wg decyzji z §7 (pytanie 3). `[V]`
- [x] **L10** Finał i przejście: zawór, fala ciśnienia, kopuła „ABYSS”, cisza, czerń Rowu. `[V][S]`
- [x] **L11** Operator hali w pełnej oprawie (sterownia, konsola z czerwonym ekranem, rig technika). Logika, design i greybox zrobione w H5. `[V][G]`
- [x] **L12** Restart od każdego checkpointu odtwarza pozy i światło bez animacji (test skryptu + smoke). `[L][S]`

### Etap M — Efekty specjalne
- [x] **M1** `ParticlePool` (`ParticleContainer` v8, `boundsArea`, `dynamicProperties`, recykling) + emitery + limity z presetu jakości (test puli: brak alokacji po rozgrzaniu). `[L][V]`
- [x] **M2** Bąbelki otoczenia i rekwizytów (kratki, rury, tuby `FEED`). `[V]`
- [x] **M3** Atrament: chmura dyfuzyjna zamiast kółek, rozbryzg na soczewce. `[V][G]`
- [x] **M4** Elektryczność, iskry mechaniczne, para, kurz w smugach światła. `[V][G]`
- [x] **M5** Efekty ekranowe: błysk trafienia, winieta alarmu i pościgu, piana i fala finału. `[V]`
- [x] **M6** Warianty reduced-motion dla wszystkich efektów migających i wstrząsów. `[V]`

### Etap N — Muzyka i dźwięk
- [x] **N1** `WebAudioBackend`: odblokowanie, szyny, głośności w `localStorage`, limit głosów. Fasada `AudioManager` bez zmian dla reszty kodu. `[A][L]`
- [x] **N2** Placeholdery SFX syntezowane dla wszystkich `SoundId` + nowe `SoundId` z §3.8. Konsola dźwięków w galerii. `[A][G]`
- [x] **N3** Podpięcie nowych hooków (_ton celowania usunięty w R2_; celowanie, bullet-time, szkło, membrana, stuknięcie w szybę, śluza, hala, UI). `[A]`
- [x] **N4** Ambient per sekcja z crossfade’em przy przejściach. `[A]`
- [x] **N5** `MusicDirector`: warstwy wg stanu stacji i sekcji (czysta logika + testy), crossfade na granicy taktu. `[A][L]`
- [x] **N6** LPF na muzyce i ambiencie, ducking przy telegraphach i obrażeniach, efekt bullet-time. `[A]`
- [ ] **N7** Docelowe pliki: manifest, ładowanie per poziom, preloader. Zależy od decyzji o źródle. `[A]`
- [x] **N8** _(opcjonalnie)_ Wibracje. `[A]`

### Etap O — UI
- [x] **O1** HUD wg designu (pigułka, ośmiorniczki HP, pasek atramentu z podglądem kosztu, `BitmapText`). `[V][S]`
- [x] **O2** Trajektoria i wskaźnik siły, wskaźnik pościgu z ikoną grodzi. `[V]`
- [x] **O3** Karta sekcji, toasty (checkpoint, czujnik). `[V]`
- [x] **O4** `TipBubble` i podpowiedź pierwszego strzału w docelowym stylu z mini-animacją. `[V]`
- [x] **O5** Ekran porażki: nagłówek zależny od przyczyny, pasek całej trasy z powiększonym odcinkiem etapu, „Spróbuj ponownie” i „Menu główne”. `[V][S]`
- [x] **O6** Ekran ukończenia (panel niezasłaniający sceny, animowane liczniki). `[V][S]`
- [x] **O7** Pauza i ustawienia (głośność, wyciszenie, wibracje, jakość, menu; bez odwrócenia celowania). `[V]`
- [x] **O8** Ekran startowy jako nakładka UI na prologu poziomu (jeden zbiornik i jeden Oktuś zamiast osobnej sceny) i płynne przejście do gry bez czarnego ekranu. Wybór skórki, trudności, język, wyciszenie i wejście do Playground zostają w nakładce. `[V][S]`
- [x] **O9** Preloader i własne fonty, nowe klucze i18n PL/EN (test kompletności kluczy już jest). `[V][L]`

### Etap P — Testy wydajności i optymalizacja
_Zamknięty decyzją użytkownika (2026-12-18): płynność na telefonie jest bardzo dobra, a pomiar w trakcie robią `PerfMonitor`, `npm run perf` i limit 60 fps. Jedyny pozostały pomiar to **Z1** na samym końcu planu, po pełnej grafice._
- [x] **P1** Pomiar po oprawie vs bazowy (H1): tabela per sekcja i ciężki moment w §9. `[P]`
- [x] **P2** Optymalizacje z §3.11 według zysków z pomiaru (najpierw culling i chunki, potem batching, `prepare`, filtry). Przegląd kodu oprawy z listą „Pitfalls” skilla `pixijs`. `[P]`
- [x] **P3** Preset jakości `auto` (obniżanie rozdzielczości i cząsteczek przy przekroczeniu budżetu) + limit 60 fps na ekranach 120 Hz (`ticker.maxFPS`). Limit 60 fps robimy wcześniej, zaraz po etapie I, osobnym commitem (zob. kolejność): zrobiony (`FrameGate`, §9). `[L][P]`
- [x] **P4** Test wycieków: 20 restartów, stałe liczby obiektów, tekstur, tweenów i pamięci. `[P]`
- [x] **P5** Budżety rozmiaru: bundle JS, tekstury, audio. Raport w §9. `[P]`
- [x] **P6** Test na prawdziwym telefonie, minimum Samsung S20 FE (ręcznie, z `PerfMonitor`: klawisz `F` nie działa na telefonie, więc overlay włącza parametr `?perf` w adresie, w buildzie dev i `perf`): wynik w §9. To test końcowy; wstępny tą samą procedurą robimy już po wycinku (R3). `[P]`
- [x] **P7** Końcowa regresja: `npm run typecheck`, `npm test`, `npm run build`, `npm run smoke`, `npm run perf`.

### Etap Q — Rysowane assety (podmiana grafiki proceduralnej)
**Odłożony do następnej dużej wersji gry (decyzja użytkownika, 2026-12-18).** W tej wersji cała oprawa jest proceduralna (kod → `TextureFactory`). Każdy element ma jednak klucz tekstury i rig części, żeby w kolejnej wersji dało się go podmienić bez zmian w logice; dlatego Q1–Q6 zostają tu jako szkic na przyszłość, nie jako zadania tego planu.
Cel: gra może wyglądać „jak od grafika”, a grafika proceduralna zostaje fallbackiem. Etap rusza po zatwierdzeniu stylu na pionowym wycinku i może iść kawałkami (najpierw bohater i naukowcy, potem otoczenie), równolegle z P.
- [ ] **Q1** Specyfikacja dla grafika generowana z kodu (`npm run art:spec`): lista kluczy tekstur z `TextureFactory` (wymiary w px logicznych i @2x, kotwica, slot, paleta sekcji), do tego wypieczone PNG obecnej grafiki jako szablony do obrysowania. Dokument `designs/level1-laboratorium/specyfikacja-assetow.md`. `[L]`
- [ ] **Q2** Manifest assetów i ładowanie per poziom (`Assets` bundle). `TextureFactory` najpierw szuka pliku pod kluczem, a gdy go nie ma, wypieka wersję proceduralną. Brak pliku nigdy nie psuje gry. Test: klucz z plikiem, bez pliku, zły rozmiar (ostrzeżenie w dev). `[L][S]`
- [ ] **Q3** Formaty: PNG/WebP w atlasach (spritesheet JSON z packera), SVG dla prostych kształtów (ładowane jako tekstura w zadanej rozdzielczości). Kotwice i pivoty z manifestu. `[V]`
- [ ] **Q4** Animacja rysowanych postaci: rig cut-out (osobne rysunki głowy, tułowia, ramion i macek na istniejących osiach GSAP) jako domyślny, `AnimatedSprite` dla krótkich animacji klatkowych (np. mrugnięcie, wybuch atramentu). Oktuś i `ScientistRig` przyjmują tekstury części z manifestu. `[V][G]`
- [ ] **Q5** Galeria: przełącznik „proceduralne / rysowane” per klucz i podgląd świeżego pliku w buildzie dev (przeciągnij i upuść PNG na galerię). `[G]`
- [ ] **Q6** Źródło każdego assetu w manifeście (autor, narzędzie, licencja). Pilotaż narzędzi (Figma MCP: ilustracje wektorowe i obrazy; ewentualnie Blender MCP do renderów postaci z wielu klatek; generatory obrazów do tła i konceptów) na jednym elemencie, z kryteriami: spójność z paletą, czytelność na telefonie, licencja. `[G]`
- [x] **Q7** _(przeniesione do Z1)_ Budżet tekstur na S20 FE (pamięć GPU, rozmiar pobrania, kompresja WebP) i ponowny pomiar P1/P5 po podmianie. `[P]`

### Etap R — Przegląd po pionowym wycinku
Punkt kontrolny między wycinkiem (Prolog + S1–S2) a oprawą reszty poziomu (przegląd planu, §7). Sprawdzamy rozgrywkę, wydajność na telefonie i styl, zanim włożymy pracę w Sekcje 3–5.
- [x] **R1** Pomiar czasu przejścia botem po dodaniu hali (+2400 px) i wydłużeniu szybu (+1600 px). Dane z planu 02 (≈ 80 s, z celowaniem ok. 2 min) są sprzed tych zmian, a poziom ma dziś 16 400 px przy celu ok. 15 000 px i 1,5–2 min. Czasy sekcji z celowaniem i bez (jak F3 w planie 02), wynik i decyzja o ewentualnym skróceniu w §9. `[L]`
- [ ] **R2** _(w toku: dwie rundy 2026-12-18, §9)_ Playtest Sekcji 3–5 i Hali Maszyn na telefonie, zanim dostaną oprawę (ręcznie, z użytkownikiem; razem z C7/F3/G6 z planu 02). Szczególnie: ile czasu kosztuje upadek na dno hali przy prądzie zasysającym i czy potrzebne są półki „łapiące” po drodze. `[P]`
- [x] **R3** _(zamknięte: gracz ocenił płynność na telefonie jako bardzo dobrą; pomiar `?perf` w Z1)_ Wstępny test wycinka na prawdziwym S20 FE (procedura P6, `?perf`): kontener nie ma GPU, więc tylko telefon pokaże prawdziwy czas klatki. Wynik w §9; przy przekroczeniu budżetu optymalizacje z P2 przed dalszą oprawą. `[P]`
- [x] **R4** _(rozstrzygnięte 2026-12-18: wszystko dopracowujemy w kodzie, rysowane assety w następnej dużej wersji; §7)_ Decyzja o stylu: Q1–Q2 (specyfikacja dla grafika, manifest z zapasowym wyglądem z kodu) i pilotaż Q6 na elementach wycinka. Wynik w §7: które elementy dopracowujemy w kodzie, a które czekają na rysowane assety. `[G]`

**Kolejność** (zmieniona po przeglądzie, §7):
1. **H** (fundament i pomiar bazowy). Zrobione.
2. **I** (bohater). Zaraz po nim dwa tanie kroki: limit 60 fps z P3 i syntezowane placeholdery dźwięku **N1–N3** (gra jest dziś cicha, a dźwięk dużo daje w odczuciu gry).
3. **Pionowy wycinek:** Prolog + Sekcje 1–2 w pełnej oprawie, czyli J1–J2 (S1–S2), J4, K1–K3, L2–L3, L7, M1–M3, O1.
4. **R** (przegląd po wycinku): czas przejścia, playtest S3–S5 i hali, test na S20 FE, specyfikacja i manifest assetów (Q1–Q2) oraz pilotaż stylu (Q6).
5. Dalej J/K/L dla S3, śluzy, hali, S4 i S5 — w pełnej oprawie proceduralnej (R4: rysowane assety dopiero w następnej dużej wersji).
6. Równolegle reszta N (N4–N8) i O.
7. (Q — następna duża wersja.)
8. Na samym końcu **Z1**: test wydajności po ukończeniu pełnej grafiki (P i R3 zamknięte decyzją użytkownika, Q7 wchodzi w Z1).

### Etap Z — Na sam koniec

- [x] **Z1** _(2026-12-18: sprawdzone ręcznie przez użytkownika na telefonie — wydajność OK; automatycznej rundy `npm run perf` nie robimy)_ Test wydajności po ukończeniu pełnej grafiki: pomiar `npm run perf` i na prawdziwym S20 FE (`?perf`) w obu trybach grafiki, budżet tekstur i rozmiaru pobrania po podmianie na rysowane assety, test wycieków po 20 restartach, końcowa regresja (`typecheck`, `test`, `build`, `smoke`, `perf`). Optymalizacje tylko tam, gdzie pomiar pokaże przekroczenie budżetu. `[P]`

---

## 6. Ryzyka i decyzje

- **Wydajność na telefonach.** Poziom ma 16 400 px, a dziś przeszkody są rysowane od nowa co klatkę. Culling i sprite’y robimy w fundamencie (H3, K1), nie na końcu. Pomiar bazowy daje punkt odniesienia.
- **Zoom-out hali (0,62)** pokazuje 1,6× więcej świata: najcięższy kadr dla wydajności i ten, w którym widać boki. Ramy boczne (J3) i pomiar tego momentu są obowiązkowe.
- **Czytelność vs efekt.** Przełącznik greybox, zasada „hitbox mniejszy niż grafika” i przegląd zrzutów smoke w każdym PR.
- **Rozjazd wyglądu i logiki.** Widok tylko czyta stan; overshoot siatki, linia grodzi i fazy idą z logiki, nie z osobnych tweenów.
- **Wycieki przy restartach** (osie czasu GSAP, cząsteczki, tekstury): `gsap.context().revert()`, tekstury z właścicielem w `TextureFactory`, test P4.
- **Dwa zegary:** GSAP ma własny ticker, a gra ma fixed-step i `TimeController`. Bez `worldClock` (H6) animacje świata rozjadą się z pauzą i slow-mo. To pierwszy punkt fundamentu, nie poprawka na końcu.
- **Ciche błędy PixiJS** (np. puste `ParticleContainer` bez `boundsArea`, `NineSlice` skalowany przez `scale`, `destroy(true)` na atlasie): przegląd z listą „Pitfalls” skilla przy każdym zadaniu.
- **Audio na iOS:** odblokowanie kontekstu, przełącznik wyciszenia, format AAC. Testujemy na prawdziwym urządzeniu.
- **Źródła i licencje assetów** (muzyka, ewentualne grafiki): tylko własne, zamówione albo z jasną licencją (np. CC0), z zapisem źródła w manifeście.
- **Spójność grafiki z różnych źródeł** (kod, grafik, narzędzia AI): wspólna paleta z `palette.ts`, specyfikacja z Q1 i przegląd w galerii obok siebie. Jeden element w nowym stylu sprawdzamy w grze, zanim zamówimy resztę.
- **Rozrost zakresu.** Najpierw pionowy wycinek (S1–S2), potem reszta poziomu. Pomysły spoza designu (np. operator hali) tylko po akceptacji.
- **Podwójna praca przy podmianie grafiki.** Dopracowana grafika z kodu, którą potem zastąpi rysowana, to stracony czas. Dlatego specyfikacja i manifest assetów (Q1–Q2) oraz pilotaż stylu idą zaraz po wycinku (Etap R), a poza wycinkiem wygląd zależny od assetów czeka na decyzję o stylu.
- **Długość poziomu.** Po hali i wydłużeniu szybu poziom ma 16 400 px (cel ok. 15 000 px, 1,5–2 min). Pomiar R1 i playtest R2 robimy, zanim oprawimy Sekcje 3–5, żeby nie oprawiać odcinków, które może trzeba będzie skrócić.

---

## 7. Pytania do akceptacji

1. **Styl grafiki:** proceduralny wektor rysowany kodem i wypiekany do tekstur (**rekomendacja**: spójny z Oktusiem, bez zewnętrznych narzędzi, łatwy do strojenia), czy rysowane assety (SVG/PNG z programu graficznego, od grafika albo generowane), które podmienimy w `TextureFactory`?
2. **Muzyka i SFX:** (a) teraz syntezowane placeholdery, docelowe pliki później (**rekomendacja**); (b) masz własne pliki albo chcesz, żebym poszukał darmowych na licencji CC0; (c) zamówione u kompozytora.
3. **Scenki z naukowcami** (pytanie otwarte z poprzedniej rozmowy):
   - (a) dłuższe zwolnienie czasu;
   - (b) pełny freeze z najazdem kamery na naukowca;
   - (c) **mieszane** (**rekomendacja**): freeze z najazdem tylko przy blackoucie i lockdownie (dwie kluczowe decyzje ludzi), przy pozostałych krótkie zwolnienie i lekkie przesunięcie kadru w stronę okna.
4. **Urządzenie docelowe** do budżetu wydajności: na jakim telefonie grasz? Dobierzemy do niego emulację i budżet.
5. **Greybox jako przełącznik** debug (`V`) zostaje na stałe? (**rekomendacja**: tak, w buildzie dev.)
6. **Przejście do Etapu 2:** robimy już ujęcie kopuły „ABYSS” z zewnątrz (**rekomendacja**, jest w designie), czy na razie zostaje fade do czerni?
7. **Operator hali** (nowa scenka przy wyłączeniu maszyn): dopisać do designu i zrobić?

**Decyzje (H5, 2026-12-17)**; użytkownik zaakceptował rekomendacje i dodał dwie rzeczy:
1. **Styl:** hybryda. Na start proceduralny wektor wypiekany do tekstur, ale architektura otwarta na rysowane assety (od grafika albo z narzędzi), które docelowo mają podnieść jakość. Podmiana w Etapie Q, zasada w §1 pkt 4.
2. **Audio:** (a) syntezowane placeholdery teraz, docelowe pliki później (N7).
3. **Scenki:** (c) mieszane, czyli freeze z najazdem przy blackoucie i lockdownie, przy reszcie krótkie zwolnienie i przesunięcie kadru (L9).
4. **Urządzenie:** minimum **Samsung Galaxy S20 FE** (§3.10). Profil `npm run perf` przestawiony na ten telefon.
5. **Greybox `V`:** zostaje w buildzie dev (i `perf`).
6. **Kopuła „ABYSS”** w finale: tak (L10).
7. **Operator hali:** tak. Dopisany do designu (`opis-fabuly-poziomu.md`, `opis-eventow-mechanik.md`), logika i greybox zrobione w H5, oprawa w L11.

**Decyzje po przeglądzie planu i designów (2026-12-17, w trakcie etapu I)**; użytkownik przyjął propozycje poza jedną:
1. **Kolejność** (§5): po etapie I limit 60 fps i placeholdery dźwięku (N1–N3); po pionowym wycinku nowy **Etap R** (czas przejścia, playtest S3–S5 i hali, wstępny test na S20 FE, specyfikacja assetów i pilotaż stylu). Poza wycinkiem wygląd zależny od assetów czeka na decyzję o stylu (§1 pkt 4).
2. **Macki jako `MeshRope`** (I3), żeby się wyginały i dały podmienić na rysowane. Do I3 doszło zaniepokojenie przy opadaniu (design bohatera).
3. **Ekran startowy jako nakładka na prologu poziomu** (O8): jeden zbiornik i jeden Oktuś.
4. **Ekran porażki zgodnie z designem** (O5): pasek całej trasy 3000 → 0 m z powiększonym odcinkiem etapu i przycisk „Menu główne”.
5. **Bez opcji odwrócenia celowania** (decyzja użytkownika: niepotrzebna). Usunięta też z designów.
6. **Designy zsynchronizowane z grą:**
   - membrany odnawiają atrament (zmiana po playteście);
   - rezerwa atramentu po utknięciu i przycisk ↻ w HUD;
   - Sekcja 3b na wykresie pacingu i w beatach fabuły;
   - wyzwalacz przejścia 1 → 2 to zawór, nie stała wysokość;
   - prezentacja scenek z naukowcami (decyzja 3 powyżej);
   - ograniczenie błysków przez systemowe `prefers-reduced-motion` zamiast opcji (decyzja z planu 02, E4).

---

## 8. Poza zakresem tego planu

- Oprawa Etapów 2–4 i ekran końcowy z wysepką.
- Menu wyboru etapu.
- Docelowa Lightmapa Etapu 2 (tylko zapowiedź w finale).
- Zmiany rozgrywki: strojenie mechanik zostaje w planie 02 (C7/F3/G6).
- Głosy postaci i dialogi (zasada „zero tekstu blokującego”).
- **Rysowane assety (Etap Q)** — następna duża wersja. Do tego czasu zasada: nic nie blokuje podmiany (klucze tekstur, rigi części, kotwice z punktu rysowania).

## 9. Uwagi z implementacji

_(uzupełniane w trakcie: pomiar bazowy H1, decyzje z §7, wyniki P1–P6)_

### H1 — pomiar bazowy greyboxu (2026-12-17)

**Narzędzia:**
- `src/debug/frameStats.ts`: czyste statystyki klatek (bufor cykliczny, p50/p95/max, przycięcia > 50 ms), z testami.
- `src/debug/PerfMonitor.ts`: dwa listenery tickera, pierwszy przed wszystkimi (priorytet 100) i ostatni po renderze (−100). Mierzy dwie rzeczy:
  - **czas klatki**: odstęp między klatkami;
  - **czas CPU**: cała praca JS klatki, czyli update gry plus budowa i wysłanie renderu.
- Nakładka pod `F`, `window.__perf` (`snapshot()`, `reset()`).
- `npm run perf` buduje grę w trybie `perf` (kod produkcyjny z hookami debug). Opcje: `--cpu=N`, `--seconds=N`, `--compare=<raport>` (błąd przy wzroście CPU p95 o > 35 % i > 1 ms), `--strict` (błąd przy przekroczeniu budżetu).

**Ważne o środowisku:** kontener nie ma GPU. Chromium rasteryzuje WebGL programowo (SwiftShader), więc **czas klatki (~120–200 ms) mierzy rasteryzer, a nie grę**. Nie zmienia się z `--cpu` (przy ×1 wychodzi tyle samo). Miarodajne są tu kolumny **CPU** i liczniki. Budżet czasu klatki trzeba potwierdzić na telefonie (pytanie 4).

**Wyniki** (390×844, DPR 2, CPU ×4, 4 s na scenariusz):

| Scenariusz | CPU p50 | CPU p95 | Obiekty / rysowane | Tekstury GPU |
| :-- | --: | --: | --: | --: |
| przelot całego poziomu (12 s) | 25,5 | 65,5 | 278 / 233 | 69 |
| S1 kwarantanna | 16,5 | 31,3 | 278 / 225 | 69 |
| S2 akwaria | 19,1 | 30,3 | 278 / 225 | 69 |
| S3 filtracja | 17,9 | 26,4 | 278 / 225 | 69 |
| S4 hala maszyn | 17,8 | 24,6 | 278 / 225 | 69 |
| S5 lockdown | 17,7 | 23,2 | 278 / 233 | 69 |
| S6 szyb | 18,4 | 27,3 | 278 / 233 | 69 |
| hala: zoom-out | 21,4 | 30,8 | 278 / 225 | 69 |
| zaciemnienie | 20,0 | 37,5 | 278 / 233 | 69 |
| pościg | 16,6 | 28,9 | 278 / 235 | 70 |
| finał | 19,5 | 43,0 | 278 / 233 | 70 |

Start poziomu: ~0,7–1,2 s.

**Wnioski:**
1. **Sam greybox zjada przy ×4 już 16–21 ms CPU (p50)**, czyli cały budżet klatki, zanim dojdzie jakakolwiek oprawa. Bez throttlingu to ~6–10 ms p95.
2. **Najdroższy jest przelot (p95 65 ms)**: ruch kamery przez cały poziom. To potwierdza, że rysowanie od nowa wszystkich zagrożeń co klatkę (`LabHazardsView`) i brak cullingu trzeba naprawić w fundamencie: H3 (culling pasmowy, render groups) i K1 (sprite’y zamiast `Graphics.clear()`).
3. **Mała liczba obiektów (278)** przy wysokim koszcie CPU oznacza, że koszt to tesselacja `Graphics` przerysowywanych co klatkę, a nie liczba obiektów sceny.

### H6 — porządek GSAP (2026-12-17)

- **`src/anim/AnimClock.ts`, zegar świata.** Wstrzymana oś czasu GSAP, którą scena przesuwa sama o czas klatki, tylko gdy świat działa (`runtime.paused` ją zatrzymuje).
  - API: `clock.add(gsap.to(...))`, `to`, `fromTo`, `sequence()` (oś czasu), `activeCount()`, `clear()`.
  - Zakończone animacje usuwają się same (`autoRemoveChildren`), a `gsap.killTweensOf` działa dalej.
  - Wybrałem to zamiast `pause()` na osi podpiętej do tickera GSAP, bo oś pusta albo zakończona wypada z globalnej osi i wznawianie jej jest kruche. Przy ręcznym przesuwaniu czas świata to po prostu suma klatek, w których świat żył.
- **Na zegarze świata (`GameplayScene.worldClock`):**
  - drzwi (`DoorsView`), zaciemnienie (`BlackoutOverlay`), naukowcy i rekwizyty (`LabBackdropView`), tint stacji (`Level1Laboratorium`);
  - zoom kamery, fade finału, migotanie świateł, bąbelki skryptu.
  - Łańcuchy `delay` w migotaniu zamienione na parametr pozycji osi czasu.
  - Widoki świata (`worldView`, `labHazards`, `chaseView`, `playerView`, `updateExtra`) dostają `dt` świata, czyli 0 w zatrzymanym kadrze: wiązki kogutów i migotanie monitorów też stoją.
- **Na zegarze GSAP (czas rzeczywisty), czyli `uiClock` z planu:** HUD, `TipBubble`, komunikaty, podpowiedzi, przyciski, overlay ukończenia. Osobny obiekt nie był potrzebny, bo globalna oś GSAP już nim jest.
- **Jeszcze na globalnym GSAP:** squash bohatera (`PlayerView`) i puls padów greyboxu. Bohater przechodzi na zegar świata w etapie I, a greybox zostaje tylko jako tryb debug.
- **Sprzątanie:** `onExit` czyści zegar (`clear`), a `destroy` go zabija. Zamiast `gsap.context()` w każdym widoku jest jeden właściciel animacji świata na scenę, co daje ten sam efekt („nic nie przetrwa wyjścia ze sceny”) bez opakowywania każdego tweena w `ctx.add`. Test wycieków po 20 restartach (P4) policzy `activeCount()`.
- **Reduced motion:** `src/anim/motion.ts` trzyma jedną `gsap.matchMedia()` z `(prefers-reduced-motion: reduce)`. `prefersReducedMotion()` czyta stan, który zmienia się na żywo, gdy gracz zmieni ustawienie systemu w trakcie gry.
- **Pluginy:** `src/anim/gsapSetup.ts` (import w `main.ts`) rejestruje raz CustomEase, CustomWiggle i CustomBounce i tworzy nazwane easingi `EASES`:
  - `telegraph`: drżenie obudowy;
  - `rattle`: drżenie drzwi;
  - `limpDrop`: bezwładne opadnięcie ramienia;
  - `netShoot`: wystrzał siatki z przestrzeleniem.

  GSAP instaluje pluginy tylko tam, gdzie jest `window`, więc test easingów podstawia `window`.
- **PixiPlugin:** wspiera v8 (sprawdza `PIXI.VERSION ≥ 8`), ale wymaga `registerPIXI()` z całą przestrzenią nazw `pixi.js`. Nie używamy go: obiekty Pixi mają zwykłe właściwości (`x`, `alpha`, `rotation`, `scale`), a kolory interpolujemy własnym helperem palety (H2).
- **GSDevTools:** `loadDevTools()` importuje go leniwie tylko w buildzie dev (użyje go galeria H4).
- **Testy:**
  - `AnimClock.test.ts`, 8 testów: ruch tylko przy `advance`, stoi w pauzie, start w bieżącym czasie, `delay` i callbacki, etykiety, sprzątanie, niezależność od tickera GSAP, `killTweensOf`;
  - `gsapSetup.test.ts`: easingi;
  - smoke: „w zatrzymanym kadrze podpowiedzi zegar świata stoi”.

### H2 — paleta, fabryka tekstur, jakość (2026-12-17)

- **`src/art/palette.ts`** (czyste dane i funkcje, testy):
  - helpery: `lerpColor`, `shade`, `toHex`;
  - tokeny sekcji `SECTION_PALETTES` (tło, trzy plany, dwa akcenty, konstrukcje) według tabeli z designu §2;
  - `sectionPaletteAt(sections, y)` miesza palety w paśmie 400 px wokół granicy sekcji, więc kolory nie skaczą;
  - `STATION_LIGHT` (kolor, siła tintu i winiety, alarm), pochodna `STATION_LOOKS`, więc jedno źródło prawdy dla paneli;
  - `SURFACE_PALETTE` (baza, rant, cień, detal, kontakt) dla czterech typów powierzchni;
  - `HAZARD_PALETTE` (diody telegraphu, prąd, siatki, pasy BHP, łuna pościgu), `HERO_FX`, `UI_PALETTE`.
  - Odcienie są robocze: stroimy je w galerii (H4) i przy etapie J.
- **`src/art/TextureFactory.ts`** (`engine.textures`, jedna na grę):
  - `bake(key, build, frame?)`: jedna tekstura na kawałek;
  - `atlas(name, entries)`: wiele małych kawałków w jednym źródle tekstury, dzięki czemu sprite’y z jednego atlasu batchują się razem;
  - ułożenie półkowe w `atlasPacking.ts` (czysta funkcja, testy), limit 2048 px logicznych = 4096 px przy DPR 2;
  - tekstury dostają `defaultAnchor` na początku układu współrzędnych rysunku, więc sprite w (x, y) pokazuje grafikę tam, gdzie narysowałby ją `Graphics`;
  - fabryka jest właścicielem tekstur: `release(key)` / `releaseAll(prefix)`, a widoki nigdy nie robią `destroy(true)`.
- **`src/art/quality.ts`:**
  - presety `high` / `low` / `auto` (`maxResolution`, `particles`, `filters`, `parallaxLayers`);
  - `AutoQuality` schodzi o stopień, gdy p95 klatki > 20 ms przez 3 s (najpierw rozdzielczość 2 → 1,5, potem filtry i cząsteczki, na końcu `low`), z 2 s na ustalenie się. W sesji nigdy nie wraca w górę, bo przełączanie tam i z powrotem jest bardziej widoczne niż odrobinę miększy obraz.
  - Wybór zapisany w `localStorage`. `Engine.getQualitySettings()` i `setQuality()` ustawiają rozdzielczość przez `renderer.resize` (zdarzenie `resize`, więc sceny się przeliczają).
  - Smoke i `npm run perf` ustawiają `high`. Bez GPU `auto` obniżyłby rozdzielczość w trakcie pomiaru.

### H3 — zestawy widoków, render group, culling pasmowy (2026-12-17)

- **`src/ui/gameplay/viewSlots.ts`** (czysta logika, testy): sloty obrazu świata (`backdrop`, `surfaces`, `hazards`, `doors`, `chase`, `hero`, `lighting`), każdy z widokiem greybox i, gdy dojdzie, widokiem art.
  - Klawisz `V` przełącza wygląd (komunikat „Widok: oprawa / greybox”).
  - Slot bez widoku art pokazuje greybox w obu trybach, więc oprawa może przychodzić slot po slocie.
  - Ukryty widok nie jest aktualizowany.
  - Dziś zarejestrowane są greyboxy `surfaces`, `hazards` i `doors`. Widoki art dojdą w etapach I–K.
- **Render group świata:** `world = new Container({ isRenderGroup: true })`.
  - Ruch kamery i zoom to jedna macierz.
  - HUD na razie **bez** render group. Skill odradza grupy dla małych poddrzew (kilkanaście dzieci), a statyczny HUD nic nie zyskuje. Wróci w etapie O, jeśli HUD będzie wjeżdżał lub zanikał jako całość.
  - Uwaga z §2.1: blend mode nie dziedziczy się przez granicę grupy.
- **Culling pasmowy:** `worldBand.ts` (czyste funkcje, testy).
  - `visibleBand(cameraY, viewHeight, scale, playerScreenY)` daje zakres Y świata na ekranie + 160 px marginesu; scena liczy go co klatkę (`this.band`).
  - `LabHazardsView` mierzy raz pionowy zasięg każdego zagrożenia i rysuje tylko te w paśmie, chmury atramentu też. Logika zagrożeń dalej działa w runtime.
  - Panel debug (`D`) pokazuje pasmo i liczbę rysowanych zagrożeń.
- **Pomiar po H3** (×4, CPU p50 / p95 w ms, w nawiasie H1):

| Scenariusz | CPU p50 | CPU p95 |
| :-- | --: | --: |
| przelot | 15,6 (25,5) | 56,3 (65,5) |
| S1 | 7,0 (16,5) | 9,3 (31,3) |
| S2 | 7,2 (19,1) | 12,5 (30,3) |
| S3 | 8,5 (17,9) | 13,7 (26,4) |
| S4 | 11,0 (17,8) | 18,4 (24,6) |
| S5 | 9,2 (17,7) | 18,1 (23,2) |
| S6 | 7,3 (18,4) | 12,8 (27,3) |
| hala: zoom-out | 13,2 (21,4) | 20,9 (30,8) |
| zaciemnienie | 5,4 (20,0) | 9,9 (37,5) |
| pościg | 8,5 (16,6) | 15,9 (28,9) |
| finał | 7,9 (19,5) | 10,7 (43,0) |

**Wniosek:** sam culling zagrożeń obniżył pracę CPU klatki o połowę. Przelot zostaje najdroższy, bo teleport co klatkę dodatkowo odpala skrypt i zmiany sekcji. Następny duży krok to sprite’y zamiast przerysowywania `Graphics` (K1).

### H4 — galeria oprawy (2026-12-17)

- **`src/ui/ArtGalleryScene.ts`:** przycisk „GALERIA OPRAWY” w Playground, `#art-gallery`, a `#art-gallery-<zakładka>` otwiera wybraną zakładkę (np. do zrzutów). Treść przewija się przeciąganiem albo kółkiem.
- **Zakładki działające już teraz:**
  - **Paleta**: wszystkie tokeny z `palette.ts` (sekcje, stany stacji, powierzchnie, zagrożenia, UI). Do strojenia odcieni.
  - **Tekstury**: test `TextureFactory` w prawdziwym rendererze, czyli jeden wypiek i atlas z 7 kawałków. Różowy krzyżyk pokazuje pozycję sprite’a: początek rysunku leży dokładnie na nim, co potwierdza `defaultAnchor`. Widać też rozmiar atlasu i liczbę tekstur w fabryce. Kawałki atlasu są przycinane maską do swojej ramki, więc nic nie przecieka do sąsiada.
  - **Ruch**: cztery easingi projektu na własnym zegarze świata galerii, z przyciskami 1× / ¼× / pauza (to samo co zatrzymany kadr i slow-mo w grze).
- **Szkielety na kolejne etapy:**
  - Przeszkody (K), Naukowcy (L, tu dojdzie GSDevTools do przewijania osi czasu);
  - Efekty (M), Audio (N), Oktuś (I).
- Po zamknięciu galeria zwalnia swoje tekstury z fabryki (`releaseAll('gallery/')`).
- **Smoke:** galeria wypieka sample, przechodzi przez wszystkie zakładki bez błędów, zwalnia tekstury po wyjściu. Zrzuty `40-gallery-textures.png` i `41-gallery-palette.png`.

### H5 — decyzje, operator hali, profil S20 FE (2026-12-17)

- **Decyzje z §7** wpisane pod pytaniami (hybryda grafiki z Etapem Q, placeholdery audio, scenki mieszane, S20 FE, greybox w dev, kopuła ABYSS, operator hali).
- **Operator hali (greybox):**
  - `GameplayRuntime.tripSensor` podnosi sygnał skryptu `sensor:<grupa>` (`ScriptSignal` = `'finish' | sensor:${string}`);
  - trigger `hall-operator` w `level1Script` (beat 0,6 s, reakcja `slamConsole`, przygaśnięcie świateł);
  - okno sterowni w `LEVEL1_BACKDROP` (prawa strona hali, na wysokości czujnika), reakcja `slamConsole` w `LabBackdropView` na zegarze świata: dwa uderzenia w konsolę, czerwony ekran, cofnięcie i rozłożone ręce;
  - restart nie odtwarza scenki (sygnały nie są „minięte”), bo czujnik i maszyny też wracają do pracy;
  - testy: scenka raz, tylko czujnik hali, restart; spójność obsady (każdy naukowiec ze skryptu stoi w oknie tła); smoke sprawdza pozę operatora (zrzut `19b-hall-operator.png`).
- **`?perf`** w adresie włącza overlay wydajności w buildach dev i `perf` (telefon nie ma klawisza `F`).
- **Pomiar na profilu S20 FE** (412×915, DPR 2,625 → 2, CPU ×4; SwiftShader, więc znaczące są tylko kolumny CPU, ms p50/p95):

| Scenariusz | CPU p50 | CPU p95 |
| :-- | --: | --: |
| przelot całego poziomu | 11,0 | 28,9 |
| S1 kwarantanna | 6,8 | 11,1 |
| S2 akwaria | 8,8 | 15,5 |
| S3 filtracja | 6,6 | 16,4 |
| S4 hala maszyn | 8,7 | 15,6 |
| S5 blokada | 10,0 | 12,8 |
| S6 szyb | 6,1 | 8,4 |
| hala: zoom-out | 9,1 | 17,5 |
| zaciemnienie | 4,4 | 6,6 |
| pościg | 8,4 | 19,3 |
| finał | 7,3 | 23,0 |

  Wyniki są w tym samym rzędzie co po H3 na 390×844. Większy ekran nie zmienia kosztu CPU (culling pasmowy liczy tylko wysokość kadru). Przelot i finał mają wyższe p95 (skoki pojedynczych klatek); przyczynę sprawdzimy w P2.

### I — bohater (2026-12-17)

- **Blask (I1):** `heroLook.inkGlow` (czysta funkcja z testami) steruje plamkami, poświatą i bladością korpusu; rezerwa po utknięciu, krewetka i membrana dają krótki „zryw” (`playInkFlash`).
- **Celowanie (I2):** squash wzdłuż dowolnej osi (`aimAxis` obrócony do osi strzału, `aimInner` odkręca obrót), napięte macki, zmrużenie `0,15 + 0,2·p` (mocniejsze wyglądało sennie).
- **Strzał i lot (I3):**
  - macki to `MeshRope` (12 punktów, `textureScale: 0`), paski `hero/tentacle/<skórka>/<a|b>` wypiekane przez `TextureFactory`, grubość = `texture.height`;
  - kąt w punkcie = nasada (wachlarz + kołysanie) + fala biegnąca od nasady do końca (w locie silniejsza) + podwinięcie przy opadaniu;
  - **`Mesh.destroy` nie niszczy geometrii**, więc `OctopusPreview` zwalnia geometrię lin sam (przebudowa skórki i `destroy`);
  - `OctopusPreview` wymaga teraz `TextureFactory` (ekran startowy, Playground, galeria i gra podają `engine.textures`).
- **`HeroFx`:** pula sprite'ów pod bohaterem (`hero/fx/ink`, `bubble`, `ring`, `suction-marks`, `spark`), ruch liczony ręcznie czasem świata, bez tweenów per cząsteczka; iskry w osobnej warstwie `add`. Gdy pula jest pełna, bierze cząsteczkę najbliższą końca. Docelowo może ją przejąć `ParticlePool` (M1).
- **Opadanie:** `fallWorry(vx, vy)` (z testem): szybkie, głównie pionowe opadanie → szersze oczy, macki nad głową, głowa w pionie. Zwykłe opadanie pod grawitacją też zostaje w pionie; głową w dół Oktuś leci tylko przez 0,45 s po strzale w dół.
- **Kontakt (I4):** pierścień na powierzchni w kolorze kontaktu, szkło (squash, zaskoczone oczy, ślad przyssawek ~1,5 s; próg 160 px/s i cooldown 0,3 s, bo ślizg po szkle wysyła kontakt co krok), membrana (mocny squash, rozbłysk odnowienia).
- **Stany specjalne (I5):** dysza (drżenie, szybsze macki, wirujące bąbelki), porażenie (iskry, szerokie oczy), trafienie (skurcz, czerwony błysk), porażka (opadanie i blaknięcie przez 1 s, bąbelki), beat (macki zwalniają, zerknięcie w najbliższe okno: `LabBackdropView.windowNear`), pokrywa zbiornika (zdziwienie, drżenie), finał (`launchPlayer`: mocny stretch, rozejrzenie się, mocniejszy blask). W spoczynku oczy śledzą ostatni dotyk przez 1,6 s.
- **Galeria:** zakładka Oktuś ma wiersze blasku, celowania, strzału i lotu, kontaktu oraz stanów specjalnych w pętlach.
- Smoke przechodzi w całości; typecheck i 216 testów zielone.

### Limit 60 fps (część P3, 2026-12-17)

- **Pixi `ticker.maxFPS` się nie nadaje:** obcina czas między klatkami do pełnych milisekund, więc na ekranie 120 Hz dwa odświeżenia (16,66 ms) liczy jako 16 ms < 16,67 ms i przepuszcza co trzecie odświeżenie (~40 fps).
- **`engine/FrameGate`** (czysta logika z testem): sumuje prawdziwy czas z tolerancją 3 ms i przenosi resztę. 60 Hz → każda klatka, 120 Hz → co druga (równo), 90/144 Hz → średnio ok. 60, długa przerwa → jedna klatka, nie seria.
- `Engine` zatrzymuje wbudowaną pętlę tickera i wywołuje `app.ticker.update(now)` z własnego `requestAnimationFrame` tylko w przepuszczonych klatkach. Render, fizyka i `PerfMonitor` widzą więc tylko prawdziwe klatki gry. Smoke przechodzi.

### N1–N3 — syntezowany dźwięk (2026-12-17)

- **`WebAudioBackend`** pod fasadą `AudioManager` (API bez zmian, doszły `startLoop`/`stopLoop`, `setAimTone`, `setMuffle`, `stopAll`):
  - `AudioContext` powstaje i wznawia się przy pierwszym `pointerdown`/`keydown`; wcześniej każde wywołanie jest cichym no-opem, a bez Web Audio (testy) nic nie rzuca;
  - szyny `music` i `ambient` przez wspólny LPF (na razie otwarty; bullet-time go przymyka), `sfx` czysty;
  - `VoiceLimiter`: max 12 głosów i ten sam dźwięk nie częściej niż co 40 ms;
  - ustawienia (wyciszenie, głośność muzyki i efektów) w `localStorage` (`audioSettings`, test z podstawionym magazynem).
- **`sfxSynth`:** receptury jako dane (warstwy oscylatora i filtrowanego szumu, obwiednia, glissando, powtórzenia) dla wszystkich 36 `SoundId`; test kompletności i zakresów. Sprawdzone renderem offline w Chromium (szczyt 0,08–0,47, nic nie przesterowuje). Telegraphy (dysza, siatka, zacisk, syrena) podgłośnione, żeby były wyraźne.
- **Pętla `hall_machines`** (buczenie silnika z pulsem LFO i dudnieniem) gra, gdy Oktuś jest w hali lub do 500 px od niej i hala pracuje; cichnie po zwarciu czujnika.
- **Nowe hooki (N3):** ton celowania rosnący z siłą naciągu, bullet-time (`bullet_in`, przymknięcie LPF, `bullet_out` po beacie na zegarze świata), szkło i membrana (głośność od prędkości uderzenia), stuknięcie w szybę i klik panelu (reakcje naukowców), drzwi i pompy śluzy, wyłączenie hali, sting porażki i nowej sekcji, `ui_back`.
- **Galeria → Audio:** konsola ze wszystkimi `SoundId`, przełącznik pętli hali i przemiatanie tonu celowania.
- Muzyka nadal cicha: warstwy `MusicDirector` to N5 (po przeglądzie R, zgodnie z kolejnością).

### M1 — pula cząsteczek świata (2026-12-17)

- **`vfx/ParticleSim`:** stan cząsteczek w tablicach typowanych (pozycja, prędkość, opór wody, wyporność, kołysanie, życie, krzywe skali i alfy, obrót, klatka atlasu, tint). Po konstrukcji nic nie alokuje (test). Gdy budżet jest pełny, zastępuje cząsteczkę najbliższą końca.
- **`vfx/ParticlePool`:** `ParticleContainer` v8 z `addParticle` raz na starcie (recykling, bez add/remove), `dynamicProperties` dla pozycji, obrotu, skali, klatki i koloru, `boundsArea` ustawione. Martwe cząsteczki mają alfę 0.
- **`vfx/vfxAtlas`:** atlas `vfx` (`vfx/bubble`, `soft`, `spark`, `mote`, `puff`) — jedno źródło, więc pula to jedno wywołanie rysowania; klucze do podmiany w Etapie Q.
- **`vfx/emitters`:** `bubbles`, `cloud` (dyfuzja: stożek, mocny opór, rośnięcie), `sparks`, `RateEmitter` (emisja ciągła bez dryfu, bez zaległości po wyłączeniu, limit po zacięciu klatki). Jeden obiekt specyfikacji na wszystkie wywołania.
- **`vfx/WorldVfx`:** dwie pule (70% `normal`, 30% `add`) w `GameplayScene` pod bohaterem. Budżet z presetu jakości (400 / 200 / 120), czyszczona przy respawnie, liczona czasem świata.
- `HeroFx` (I) zostaje osobną małą pulą sprite'ów: ma własne tekstury bohatera i działa również w galerii. Przeniesienie go do `WorldVfx` niczego by nie dało przy ~80 cząsteczkach.

### J1 — powierzchnie (2026-12-17)

- **`LabSurfacesView`** (slot `surfaces`, poziom 1 i poligon Etapu 1). Każda bryła to `NineSliceSprite` z atlasu `surfaces` (`surface/<typ>`, ramki 12 px), rozmiar przez `width`/`height`. Środek tekstury jest gładki, więc rozciąganie nie rozmazuje wzoru. Detale to sprite'y z tego samego atlasu: nity w dwóch rzędach (jeden na cienkich półkach), prążkowane nakładki na grubej stali, ukośne połyski i krople na szkle, strzałka kierunku na membranie.
- **Bez `cacheAsTexture`:** cała warstwa to jedno źródło tekstury, więc i tak batchuje się w 1–2 wywołania rysowania. Cache 16 000 px poziomu przy DPR 2 kosztowałby dziesiątki MB pamięci GPU. Zamiast tego culling pasmowy: bryły po swoim zakresie Y, detale w pasach po 512 px.
- **Membrany** oddychają w spoczynku (grubość ±1,2 px) i przy odbiciu uginają się w poprzek z elastycznym powrotem (zegar świata, `overwrite`). Rozmiar liczy czysta funkcja `padSize`.
- **Paski BHP** (`surface/hazard-stripes`) to osobna tekstura, nie w atlasie: `TilingSprite` przełącza swoje źródło na próbkowanie `repeat`. Poziom 1 nie ma brył `HAZARD`.
- **Greybox:** `GreyboxWorldView.surfaces` (bryły, membrany, etykiety sekcji) jest greyboxem slotu `surfaces`. Strefy, krewetki i wrogowie animują się w obu trybach (sztukę dostaną w K8). Woda kanału przeszła do slotu `backdrop` (J2).
- Układ detali (`surfaceLayout`) to czyste funkcje z testami: wszystko leży w obrysie bryły, a strzałka wskazuje kierunek wybicia.

### J2 (S1–S2) — paralaksa (2026-12-17)

- **`LabParallaxView`** to sztuka slotu `backdrop`: zastępuje greyboxową wodę kanału.
  - Woda jest gradientem palety sekcji (`bgTop` → `bgBottom`) na paśmie widocznym na ekranie, mieszanym na granicach sekcji (`sectionPaletteAt`).
  - Trzy warstwy: `far` 0,18, `mid` 0,5 i `near` 1. Każda jest podbarwiona swoim tokenem palety (`far`, `mid`, `structure`), więc białe kawałki atlasu `backdrop` przyjmują kolor sekcji.
  - Warstwy mają alfę 0,4 / 0,55 / 0,8. Pierwsza wersja z pełną alfą zagłuszała trasę (zasada trzech planów).
- **Dane** (`level1Parallax.ts`): element podaje świat Y, na którym zrównuje się z kamerą. Warstwa przesuwa się o `kamera · (1 − f)`, a element leży w niej na `y · f`. Testy sprawdzają wyrównanie, wolniejszy dryf i to, że wszystko leży w kanale i w S1–S2.
- **S1:** ogromne okno na ocean z ramą (9-slice) i szprosami, dwie kratownice wieży, kładki, wirówka, rury zasilające z kołnierzami, tablica `3000 m · QUARANTINE`. **S2:** dryfujące refleksy światła, wysokie akwaria w chromowanych ramach (cień ryby, wodorosty), wirówka, kładka, kratownica, tablica `2850 m · AQUARIUM COLUMN`.
- Preset `low` (2 warstwy paralaksy) pomija warstwę środkową. Tablice to osobne tekstury (`backdrop/sign/<tekst>`), niepodbarwiane.
- Istniejące okna z naukowcami, zbiorniki i panele zostają w świecie (współczynnik 1): skrypt i spojrzenie bohatera opierają się na ich pozycjach. Lepszą oprawę dostaną w J5 i L.

### J4 — światło stanu stacji (2026-12-17)

- **`LabLighting`** to sztuka slotu `lighting`. W greyboxie zostaje płaski wash za światem i proste koguty z `LabBackdropView`.
  - **Świat** (pod blackoutem): lampy sufitowe ze stożkami `add`, koguty z dwiema obracającymi się smugami `add` i poświatą. Wszystkie sprite'y `add` leżą razem, więc `normal` i `add` się nie przeplatają (jeden przełącznik blend mode).
  - **Ekran** (nowa warstwa `GameplayScene.screenFront`, nad światem i pod HUD): wash stanu jako `multiply`, który barwi bez rozjaśniania i pulsuje w stanach alarmowych, oraz winieta z jednego gradientu. Winieta jest mocna u góry i u dołu, a słaba po bokach (35%), bo tam leżą krawędzie ścian.
- **Wygląd jako czyste funkcje** (`lightingLooks`, testy):
  - `NOMINAL`/`ANOMALY`/`PURGE`: lampy świecą równo na biało;
  - `WARNING`: ciepłe, słabsze, z krótkimi zanikami z deterministycznego szumu;
  - alarmy: przygaszona czerwień;
  - `BLACKOUT`: zgaszone.

  Koguty kręcą się tylko w alarmie. Przy reduced-motion nie ma migotania, koguty obracają się wolno, a puls jest płytki.
- Rozmieszczenie lamp to `LEVEL1_BACKDROP.lamps` (cały poziom). Koguty biorą istniejące pozycje `beacons`.
- Tekstury: atlas `light` (`light/cone`, `lamp`, `halo`, `beam`, `beacon`), wypieczone miękkie kształty zamiast filtrów blur. Pasy winiety biorą `backdrop/gradient`. Kolory z nowego `LIGHT_PALETTE`.

### K2 — dysze (2026-12-17)

- **Sztuka przeszkód po typach:** `HazardArt` (`ui/gameplay/hazardArt.ts`) przejmuje wybrane typy (`jets`, `nets`, …). `LabHazardsView` dostał `skip` i dalej rysuje typy bez sztuki, także swoje statyczne części per typ. W trybie greybox (`V`) wszystko wraca do starego widoku. Dzięki temu sztuka może dochodzić typ po typie, bez dziur w poziomie.
- **`JetView`:** stalowy kielich z kratką (`hazard/jet/nozzle`, `grille`) obrócony na oś strumienia, podświetlone wnętrze (`add`, nad blackoutem) i dioda na dyszach pulsacyjnych. Wszystko z `jetLook`, `diodeLook` i `housingShake` (K1).
  - **Strumień:** bąbelki w dwóch rozmiarach z puli `WorldVfx` (wspólny budżet jakości), `RateEmitter` proporcjonalny do długości i siły strumienia. Bąbelki przyspieszają w strefie i rozpraszają się na końcu (kołysanie, wzrost).
  - **Telegraph:** kilka dużych, wolnych bąbelków i drżąca kratka. Po wygaśnięciu zostaje resztka bąbelków (`recover`).
  - Dysze poza pasmem kamery nie emitują i nie zbierają zaległości.

### K3 — siatki i ramiona hali (2026-12-17)

- **`NetArmView`** (`nets`):
  - **Obudowa** z opaską BHP na czole. W hali to śliska, lakierowana obudowa z panelami i połyskiem. Drży w telegraphie (`housingShake`).
  - **Teleskop i głowica:** trzy segmenty dzielą długość trzonu, a obręcz z napiętą siatką (w hali pomarańczowy chwytak) stoi dokładnie tam, gdzie hitbox głowicy. Overshoot pochodzi z logiki (`extension`), więc wygląd nigdy nie odjeżdża od kolizji. Obręcz jest czerwona, gdy razi.
  - **Telegraph:** przerywany obrys zasięgu rośnie od bursztynu do czerwieni (`netLook`). Ramiona hali dodają snop światła z czujnika (`add`).
  - **Dioda i soczewka:** czerwone oko pulsuje, a oślepione zakrywa plama tuszu.
  - **Wyłączenie przez czujnik grupowy:** dioda gaśnie, z obudowy lecą iskry (`WorldVfx`), a głowica opada bezwładnie (`EASES.limpDrop` na zegarze świata). Ramiona grupy gasną kolejno (`shutdownDelay`). Po restarcie z wyłączoną grupą poza końcowa ustawia się bez animacji.
- Poza zakresem K3: „łapanie” siatki przy porażce. Czujnik grupowy i jego kable to K4 (nadal greybox).
- Poligon Etapu 1 dostał tę samą oprawę dysz i siatek (stanowisko maszyn w wyglądzie hali).

### M2 — bąbelki otoczenia (2026-12-17)

- **`LabAmbientFx`** (część sztuki slotu `backdrop`):
  - kratki w ścianach (`backdrop/grate`, podbarwione paletą sekcji) z cienką kolumną bąbelków;
  - drobne bąbelki w tubach `FEED`;
  - nieszczelne kołnierze rur, które co 2,5–6 s puszczają serię bąbelków;
  - pojedyncze bąbelki dryfujące w całym kanale (~1,4/s).
- Wszystko idzie do puli `WorldVfx` (wspólny budżet jakości). Źródła emitują tylko w paśmie kamery i nie zbierają zaległości. Pozycje kratek i nieszczelności są w `LEVEL1_BACKDROP` (S1–S2 w pionowym wycinku). Kołnierze pokrywają się z rurami warstwy bliskiej paralaksy.

### M3 — atrament (2026-12-17)

- **`InkCloudView`** (`ink`): chmura ze strzału to 6 miękkich kłębów (`hazard/ink-cloud`, ciemny rdzeń, słaby cyjanowy brzeg). Kłęby rozjeżdżają się na zewnątrz i rosną, a chmura blednie z `strength`, więc tusz się rozpływa zamiast znikać kółkiem. Zasięg wizualny trzyma się promienia, który oślepia czujniki. Kształt jest losowany per chmura, sprite'y pochodzą ze stałej puli (6 chmur).
- **Rozbryzg na soczewce:** zdarzenia `netBlinded` i `sensorTripped` wołają `WorldVfx.inkSplash`: ciemne kłęby we wszystkie strony i cyjanowe błyski mokrego tuszu (`add`). Przy czujniku grupowym rozbryzg jest większy. Plama na soczewce została z K3.
- Pierwsza wersja kłębów miała mocny cyjanowy brzeg i wyglądała jak bańki. Brzeg osłabiony do 5%.

### L7 — prolog w pełnej oprawie (2026-12-17)

- **`TankView`** to wygląd drzwi `tank-lid` w trybie oprawy. Nowy mechanizm `GameplayScene.useDoorArt` (`DoorArt` w `DoorsView`) pozwala jednym drzwiom zastąpić greybox, a pozostałe drzwi zostają szare do L8/L10.
  - **Zbiornik:** szkło lekko podbarwione wodą, odblaski na tylnej i przedniej szybie (przednie nad bohaterem, bardzo słabe), napowietrzacz na dnie z leniwym strumieniem bąbelków (pod zamkniętą pokrywą pękają tuż pod nią).
  - **Zamek i pokrywa:** zatrzask odskakuje z obłokiem pary (`WorldVfx.puff`), a pokrywa po 0,06 s odskakuje na zawiasie (`back.out` na zegarze świata). Tekstury w atlasie `tank` (`tank/lid`, `latch`, `aerator`, `sheen`, `diode-housing`), kolory w `TANK_PALETTE`.
  - **Dioda:** stałe cyjanowe światło, a po otwarciu twarde pomarańczowe miganie 2,5 Hz (`tankDiodeLook`, testy). Przy reduced motion jest to wolny puls, który nie gaśnie.
- **Kolumna bąbelków** przy pokrywie idzie teraz przez `WorldVfx` (szybki rdzeń i szerszy, wolniejszy rozprysk; przy reduced motion połowa) zamiast greyboxowych kółek. Dotyczy obu wyglądów.
- **Lampy przygasają:** `LabLighting.update` dostaje `dip` z migotania skryptu (`GameplayScene.lightDip`), więc stożki lamp gasną razem z ekranem.
- **Dźwięk:** nowy `lock_hiss` (klik i syk, syntezowany) w kroku skryptu na 0,8 s, tuż przed `lid_pop`.

### L1–L3 — naukowcy za szybą, nocna warta i galeria (2026-12-17)

- **`ScientistRig`** (`view/scientists/`) to postać z części: nogi, tułów, głowa z oczami (okulary u młodego), dwie ręce (ramię i przedramię) oraz rzecz w prawej dłoni (kubek, notatki). Warianty: naukowiec, młody, szef, technik (kask, kombinezon z odblaskiem). Części siedzą w atlasie `scientist` (`scientist/<wariant>/<część>`); każda jest rysowana od swojego stawu, więc rysowany plik podmienia ją bez zmian w rigu (`RIG` opisuje stawy).
- **Poza jako dane:** `RigPose` (x, głębokość względem szyby, krok, pochylenie, spojrzenie, skinienie, ręce, łokcie, szeroko otwarte oczy, trzymanie, mgiełka oddechu). GSAP animuje tylko ten obiekt, a rig co klatkę przepisuje go na części. Pętle idle (pochylenie nad notatkami z pisaniem, oddech, szarpanie dźwigni po `runLevers`) liczą się z czasu, tylko gdy okno jest w kadrze. Przy reduced motion są wyłączone.
- **Choreografie** (`scientistScenes.buildReaction`) to osie czasu z etykietami i parametrem pozycji dla wszystkich 10 reakcji skryptu. `endReaction` to `progress(1, true)` tej samej osi: restart dostaje tę samą pozę końcową bez efektów ubocznych. Test sprawdza, że skok na koniec daje to samo co odegranie, dla każdej reakcji.
  - **Nocna warta:** głowa gwałtownie do szyby, kubek na biurko, 3 kroki do szyby, dłoń na szkle, mgiełka oddechu.
  - **Galeria:** stukający podchodzi i stuka 3 razy (kręgi na szybie, każde stuknięcie to osobny `glass_tap` z hooka, więc dźwięk zgadza się ze zwolnionym beatem). Klikający odwraca się do panelu i klika: lampki panelu zmieniają kolor na czerwony, a **światło biegnie kablami** (`cableRoute`, testy) wzdłuż ścian szybu do obudów 4 siatek S2 i rozbłyska przy każdej. Kable zostają przygaszone na czerwono. Młody upuszcza notatki, cofa się w głąb pokoju z rękami przy piersi i szeroko otwartymi oczami.
- **`LabWindowsView`:** pokój (ściana, podłoga, szafka), maszyneria (`window/console` z monitorami i krzywą bioluminescencji, `panel` z lampkami, `levers`, `lever`, `button` z odchylaną osłoną). Wszystko za szybą idzie przez **filtr szyby**: przygaszenie i chłodny tint dziedziczony z kontenera, bez filtrów. Na wierzchu szyba, ukośne refleksy, mgiełka i rama NineSlice (`window/frame`). Maska stencil przycina pokój do okna. Okna i kable poza pasmem kamery są ukryte. Szare okna (`LabBackdropView.windows`) zostają jako greybox slotu `backdrop`.
- Pozostałe okna (technik, operatorzy, szef z młodym) już używają rigu i prostych wersji swoich choreografii. Pełna oprawa tych scen (schody i para u technika, osłona i koguty u szefa, sterownia hali) zostaje w L4–L6 i L11.
- **Galeria oprawy:** zakładka „Naukowcy” pokazuje każde okno poziomu z przyciskami reakcji z jego skryptu, z przełącznikiem „Natychmiast” (restart) i „Od nowa”.

### O1 — HUD według designu (2026-12-18)

- **`Hud`** składa się z kawałków atlasu `ui` (`ui/pill`, `octopus`, `glow`, `bar-track`, `bar-fill`, `drop`):
  - **Pigułka głębokości:** ciemna, półprzezroczysta, z cyjanowym brzegiem (NineSlice) na środku u góry. Liczba to `BitmapText` z fontu `HudDigits` (`BitmapFont.install` raz, rozdzielczość 2, tylko cyfry, spacja i „m”). Zmiana wartości przesuwa tylko glify, bez rysowania canvasu. Pod pigułką sekcja (`Text`, zmienia się tylko z sekcją).
  - **HP:** małe koralowe ośmiorniczki z poświatą (`add`) po prawej. Utracona ośmiorniczka gaśnie do grafitu i podskakuje (`back.out`).
  - **Pasek atramentu** pod nimi, z ikoną kropli: jasny turkus, bursztyn poniżej jednego minimalnego strzału. Podczas celowania koszt strzału odcina się jako pulsujący jasny odcinek, więc widać, ile zostanie (`inkBarLook`, testy). Pusty zbiornik przy próbie strzału miga na czerwono.
- Pełny ciemny pas pod HUD zastąpiony gradientem, który zanika w dół, więc świat jest widoczny do samej góry ekranu.
- HUD dalej bez render group (kilkanaście obiektów). Animacje UI są na globalnej osi GSAP.

### R1 — czas przejścia botem (2026-12-18)

Metoda F3 z planu 02: `checkSectionRoute` znajduje trasę bez krewetek, a `replayRoute` gra ją w prawdziwym runtime ze wszystkimi zagrożeniami i pościgiem. `aimDelayS` to czas celowania przed każdym strzałem, jak u człowieka. Czasy w sekundach, bez przerywników (prolog, beaty, śluza, finał) i bez porażek. „!” oznacza, że bot utknął.

| Sekcja | Wysokość (px) | Strzały | 0 s celowania | 0,6 s | 1,0 s |
| :-- | --: | --: | --: | --: | --: |
| 1 Kwarantanna | 1800 | 6 | 10,3 | 13,4 | 15,7 |
| 2 Akwaria | 3000 | 14 | 24,9 | 33,5 | 38,1 |
| 3 Filtracja | 3000 | 13 | 23,5 | 32,0 | 36,7 |
| 3b Hala Maszyn | 2400 | 10 | 15,6 | 20,9 | 23,3 |
| 4 Blokada | 2200 | 10 | 17,4 | 19,3 ! | 28,8 |
| 5 Szyb | 4000 | 10 | 15,2 | ! | ! |
| **Razem** | 16 400 | 63 | **107** | ok. 128 | ok. 148 |

- **Wynik:** bot bez celowania potrzebuje 1:47 (plan 02: ok. 80 s przed halą i wydłużeniem szybu). Z ludzkim celowaniem (0,6–1 s na strzał) to ok. 2:10–2:30 bez przerywników i porażek, czyli 10–25% ponad cel 1,5–2 min.
- **Decyzja o skróceniu:** na razie bez cięć. Długość oceni playtest R2 na telefonie (bot nie gra jak człowiek, a hala i szyb dają przerwy w tempie). Jeśli R2 potwierdzi, że poziom jest za długi, pierwszym kandydatem jest **Sekcja 3 (Filtracja, 3000 px, 32 s z celowaniem)**. Ma rytm podobny do S2 i nie ma jeszcze oprawy, więc cięcie nic nie kosztuje. Trzeba to rozstrzygnąć przed oprawą S3.
- **Pościg po wydłużeniu szybu:** przy `CHASE_BASE_SPEED` 200 (strojone w F3 dla szybu 2400 px) bot celujący 0,4 s na strzał był łapany. F3 zakładało, że ostrożny gracz ma ok. 150 px zapasu. Przegląd tempa (minimalny zapas w px; X = złapany albo utknął):

  | Tempo (px/s) | ×1, 0 s | ×1, 0,4 s | ×1,25, 0 s |
  | --: | --: | --: | --: |
  | 160 | 400 | 321 | 379 |
  | 170 | 400 | 248 | 351 |
  | **180** | **379** | **131** | **304** |
  | 200 | 319 | X | 169 |

  Zmienione na **180**: płynny gracz czuje grodzie (zapas spada poniżej startowych 400 px), a celujący 0,4 s widzi wskaźnik bliskości, ale przechodzi. Nowy test `the chase presses a careful climber (0.4 s of aiming per shot) without catching them` pilnuje tej granicy.
- **Do R2 (playtest):**
  - Przy celowaniu ≥ 0,6 s bot utyka na dwóch miejscach, niezależnie od pościgu:
    - w Blokadzie wahadło `wire-6` (y ≈ −11 856) trafia gracza, który celuje na ścianie;
    - w Szybie ostatnia półka przed zaworem (344, −15 430) leży w zasięgu zacisku `clamp-3-right`.
  - Bot planuje tylko czekanie przed strzałem, a nie bezpieczne miejsce na celowanie. Człowiek może tam po prostu szybciej strzelić. Do sprawdzenia ręcznie, czy te miejsca nie są pułapką.

### R2 — pierwszy playtest na telefonie (2026-12-18)

Uwagi gracza po zagraniu PR #8 i co z nimi zrobiono:

- **Dźwięk:** ton celowania brzmiał jak wyjąca syrena, w tle ciągle trzaskało (fazy dysz, siatek, kabli i zacisków), a efekty zlewały się w bałagan. Gracz chce muzyki w tle i tylko sporadycznych efektów (np. porażka, czujnik w hali).
  - `audio/soundMix.ts`: lista efektów, które brzmią w rozgrywce, z głośnością. Reszta hooków zostaje w kodzie, ale milczy: naciąganie, wystrzał, przyssanie, odbicia, fazy zagrożeń, bullet-time. Pętla hali jest wyłączona.
  - Ton celowania usunięty z rozgrywki; zostaje tylko w galerii. Galeria odtwarza wszystko przez `previewSfx`, z pominięciem miksu.
  - Syrena blokady jest łagodniejsza (trójkąt zamiast prostokąta, węższe pasmo).
  - `audio/musicSynth.ts`: generowana muzyka w tle, wypełniająca lukę przed N5. Wolne pady (Dm9 → B♭maj7 → F/A → Csus2), miękki bas, rzadkie pentatoniczne „plinki”. Takty są planowane z wyprzedzeniem na zegarze Web Audio. Ścieżki `level1_lab` i `menu`, poziom szczytowy ok. 0,2.
- **Długość:** w porządku, nie skracamy. Gracz celowałby w przyszłości nawet w ok. 5 minut na poziom, więc **decyzja o cięciu Sekcji 3 z R1 odpada**.
- **Pościg grodzi:** gracz w ogóle go nie zauważył. Grodzie startują 400 px pod graczem, a gracz stał na 70% wysokości ekranu, więc pod nim było widać tylko ok. 230–270 px. Płynny gracz ucieka na ok. 600 px, więc grodzie nigdy nie wchodziły w kadr, a wskaźnik pojawiał się dopiero przy 300 px.
  - W czasie pościgu kamera płynnie przesuwa gracza na 48% wysokości ekranu (pod nim widać ok. 450 px).
  - Czerwona poświata nad linią grodzi ma teraz 300 px i jest jaśniejsza.
  - Przez cały pościg u dołu ekranu świeci czerwony pas z trójkątem, silniejszy od 900 px odległości.
  - Logika i tempo pościgu bez zmian.
- **Testy z graczem:** pytania techniczne („ile kosztuje upadek”, „wahadło”, „ostatnia półka”) były niezrozumiałe. Powstała **Lista testów** w Playground (`ui/bugTests.ts`, `ui/BugTestScene.ts`, skrót `#tests`). Każdy wpis to:
  - miejsce startu w poziomie;
  - kroki prostym językiem;
  - na co patrzeć;
  - co odpisać.

  Gracz może odhaczyć test jako sprawdzony (zapis w przeglądarce). Dwa miejsca z R1 (kabel-wahadło w blokadzie i ostatnia półka pod zaworem) są w testach opisane tym, co widać na ekranie. **Zasada na przyszłość:** każda potrzeba ręcznego sprawdzenia to nowy wpis na górze `BUG_TESTS`.

### R2 — druga runda (2026-12-18)

- **Muzyka:** zaakceptowana.
- **Pościg:** gracz ocenił, że trudny jest w sam raz, a łatwy i normalny trochę za łatwe.
  - Tempo grodzi jest teraz osobnym polem trudności `chaseSpeedMultiplier`: łatwy 0,97, normalny 1,06, trudny 1,125 (bez zmian). Do tej pory wynikało z połowy `hazardSpeedMultiplier`: 0,9 / 1 / 1,125.
  - Bot w szybie (minimalny zapas w px; X = nie przeszedł, bez rozróżnienia przyczyny):

    | Trudność | 0 s celowania | 0,4 s | 0,6 s |
    | :-- | --: | --: | --: |
    | Łatwy | 392 | 215 | X |
    | Normalny | 352 | X | X |
    | Trudny | 304 | X | X |

  - Gracz przechodzi trudny, więc gra szybciej niż bot z 0,4 s celowania.
- **Napis porażki:** znikał razem z restartem i nie dało się go przeczytać.
  - Teraz to komunikat „przyklejony”: trwa 2,8 s, także po powrocie do punktu kontrolnego, a inne komunikaty (punkt kontrolny, nazwa sekcji) czekają, aż zniknie.
  - Tekst złapania był mylący („ZŁAPANA W ŚLUZIE”); zmieniony na „DOGONIŁY CIĘ GRODZIE!”.
- **Narzędzia testów:**
  - przycisk „TEST HERO” na ekranie startowym nazywa się teraz „TESTING”;
  - z Playground zniknął podgląd ośmiornicy, który zasłaniał przyciski;
  - w każdym teście przed startem wybiera się poziom trudności.
- **Płynność:** gracz ocenia ją na telefonie jako bardzo dobrą. To subiektywne R3. Pomiar z `?perf` nadal do zrobienia.

### Dwa tryby grafiki i dwie kategorie testów (2026-12-18)

- **Tryby grafiki:** gra ma dwa: **Basic** (greybox do testów mechanik i hitboxów) i **Docelowa** (oprawa). Ten podział był od H3 (`ViewSlots`, klawisz `V`). Teraz jest też ustawieniem gracza:
  - `engine/viewMode.ts`, `Engine.get/setViewMode`, zapis w `localStorage`;
  - wiersz „Grafika” w ustawieniach Playground;
  - `GameplaySceneConfig.viewMode` nadpisuje ustawienie dla jednej sceny;
  - klawisz `V` przełącza tryb tylko w bieżącej scenie;
  - „Zagraj ponownie” zachowuje tryb.
- **Zasada na dalszą oprawę:** każdy nowy widok świata rejestruje się w slocie `ViewSlots` jako `greybox` albo `art`, a greybox każdego elementu musi zostać grywalny. Slot bez oprawy pokazuje greybox w obu trybach.
- **Lista testów ma dwie kategorie:**
  - **Testy funkcji** (`kind: 'feature'`): pojedyncze błędy i małe kawałki mechaniki, zawsze w grafice Basic.
  - **Pełne testy etapów** (`kind: 'stage'`): prawdziwe wycinki Etapu 1 (cały poziom, prolog, akwaria z oceną animacji, filtracja, hala, blokada, szyb z finałem). Grafikę Basic albo Docelową wybiera się przed startem, obok trudności.
- **Wydajność:** etap P i R3 zamknięte decyzją użytkownika. Q7 przeniesione do jednego punktu **Z1** na końcu planu.

### R4 — decyzja o stylu (2026-12-18)

Użytkownik: na teraz zostajemy przy grafice proceduralnej. Rysowane assety wchodzą w **następnej dużej wersji**. Konsekwencje:

- Etap Q wypada z tego planu. Q1–Q6 zostają jako szkic na przyszłość, a Q7 przeszło wcześniej do Z1.
- Reszta oprawy (S3–S5, przeszkody, sceny, UI) powstaje w pełnej jakości kodem, nie jako „ładny greybox”.
- Przy każdym nowym elemencie pilnujemy, żeby dało się go później podmienić: klucz tekstury w `TextureFactory`, części rigu zamiast jednego obrazka, kotwica w punkcie rysowania.
- Dalsza praca idzie bez udziału użytkownika. Testy ręczne zbieramy na Liście testów, a użytkownik zrobi je na końcu.

### K6 — zaciski i grodzie pościgu (2026-12-18)

- **Atlas `shaft`** (`art/shaftTextures.ts`, kolory `SHAFT_PALETTE`):
  - rygiel (9-slice), szyna, pas BHP czoła, kreska obrysu;
  - skrzydło grodzi (9-slice, krawędź BHP i rozżarzony styk);
  - pas poświaty i blok do wypełnień.
- **`ClampView`** (`HazardArt` dla `clamps`):
  - rygle wysuwają się z szyn w ścianach;
  - w telegraphie lampki nad szynami pulsują na czerwono i są widoczne nad blackoutem, a przerywana linia pokazuje, gdzie staną czoła;
  - na końcu ruchu rygle sypią iskrami;
  - cały wygląd idzie z `SideClamp` i `clampLook`.
- **`ChaseArtView`** (slot `chase`, wersja `art`):
  - łuna 320 px nad linią odcięcia, zapieczętowany szyb pod nią i rozżarzony szew na linii;
  - co 220 px grodzie, których skrzydła wyjeżdżają ze ścian i trzaskają na środku;
  - przy zamknięciu iskry, para i mikro-wstrząs, ale tylko gdy dzieje się to blisko dołu ekranu i bez reduced-motion;
  - drzwi są czystym odczytem `lineY` (`chaseLook.ts`, testy), więc wygląd nie może wyprzedzić logiki;
  - bez dźwięku przy każdych drzwiach (miks sporadyczny).
- `ChaseView` (greybox) nie ustawia już `world.visible`: widoczność slotu należy do `ViewSlots`. Wskaźnik bliskości na ekranie zostaje w obu trybach.

### K5 — kable pod napięciem (2026-12-18)

- **Tekstury** (`art/wireTextures.ts`): pasek kabla pod `MeshRope` (`wire/cable`) i atlas `wire` z uchwytem, postrzępioną miedzianą końcówką, żółtą taśmą, puszką przyłączeniową wahadła i poświatą.
- **Kształt** (`ui/gameplay/wireShape.ts`, testy):
  - `wirePoints` zgina kabel w wodzie: wiszący kołysze się mocniej na końcu, bramka zwisa, a wahadło ciągnie się za ruchem;
  - `arcPoints` rysuje deterministyczny, poszarpany łuk.
- **`WireView`** (`HazardArt` dla `wires`):
  - ładowanie: niebieski impuls biegnie po kablu coraz szybciej, a koniec sypie iskrami;
  - wyładowanie: jeden wspólny `Graphics` z łukiem (odświeżany 30×/s, a przy reduced-motion 6×/s i z mniejszym poszarpaniem) oraz addytywna poświata wzdłuż kabla;
  - części świecące są w `lit`, więc widać je w blackoucie;
  - wszystko jest odczytem `LiveWire` i `wireLook`;
  - culling pasmowy obejmuje cały zasięg wahadła.

### K4 — czujnik grupowy (2026-12-18)

- **Atlas `sensor`** (`art/sensorTextures.ts`): płyta z pasem BHP, soczewka, oko, plama atramentu, stożek wiązki, odcinek przewodu, obejma i świetlny „pakiet”.
- **`SensorView`** (`HazardArt` dla `sensors`):
  - wiązka (kolor addytywny) omiata szyb od strony dalszej od ściany; przy reduced-motion wychył jest mniejszy;
  - przewody biegną wiązką wzdłuż ściany czujnika, a potem poziomo do obudowy ramienia (za samym ramieniem). Odcinki w poprzek szybu są przygaszone, żeby nie udawały półek;
  - kiedy czujnik pilnuje, po przewodach płynie czerwone światło;
  - po zwarciu plama atramentu zalewa soczewkę, oko gaśnie, przewody szarzeją, a niebieska iskra biegnie do ramienia `i` i dociera w `shutdownDelay(i)`, czyli dokładnie wtedy, gdy `NetArmView` je opuszcza (łańcuch wyłączenia);
  - po restarcie ze stanem „już zwarty” widok pokazuje stan końcowy bez powtórki iskier.
- Gaśnięcie prądu zasysającego hali (chevrony, wentylatory) to K8.

### K7 — drzwi (2026-12-18)

- **Pokrywa** zbiornika była gotowa w L7 (`TankView`).
- **Atlas `door`** (`art/doorTextures.ts`): płyta 9-slice z nitami, uszczelka lepkiej powierzchni, ząb zapadki, połówka piasty zaworu, lampka z poświatą. Paski BHP i rząd nitów to osobne wypieki pod `TilingSprite`.
- **`LabDoorArt`** (`DoorArt`, po jednym na każde drzwi poziomu oprócz pokrywy):
  - drzwi `slide` chowają się w lewą ścianę za maską otworu;
  - śluza ×2 drga przed ruchem (`EASES.rattle`), przy otwarciu puszcza parę, przy zamknięciu trzaska iskrami i dodatkowo drga; lampka nad drzwiami świeci czerwono albo zielono;
  - gródź szybu chowa się szybko i bez drgania;
  - drzwi `wings` (zawór i właz) mają zazębione zapadki i dzieloną piastę z żółtym pierścieniem. Najpierw cofają się zapadki, potem skrzydła rozjeżdżają się w ściany. Zawór (lepki cel finału) ma turkusową uszczelkę. Właz otwiera się z pianą, zawór z chmurą bąbelków;
  - całość działa na zegarze świata, a restart ustawia stan od razu;
  - logika i kolider zostają w runtime.
- Wyrzut z falą ciśnienia i kopułą to L10.

### K8 — krewetki i prąd zasysający hali (2026-12-18)

- **Tekstury** (`art/faunaTextures.ts`, kolory `SHRIMP_PALETTE`, `CURRENT_PALETTE`):
  - atlas `fauna`: krewetka (zwinięte segmenty, ogon, czułki), aureola, obudowa wentylatora z kratką i wirnik;
  - smugi i chevrony prądu to osobne wypieki pod `TilingSprite`.
- **`FaunaView`** (`HazardArt` dla nowych rodzajów `zones` i `shrimps`):
  - krewetki świecą miękko w `lit` (widać je w blackoucie), kołyszą się i co jakiś czas machają ogonem; zjedzone pęcznieją, bledną i puszczają bąbelki;
  - prąd kierunkowy to przewijane smugi i chevrony wzdłuż siły. Prąd maszynowy (z grupą) ma wentylatory, które wciągają bąbelki; w hali stoją w blokach ścian śluzy tuż pod podłogą hali;
  - po zwarciu czujnika prąd wygasa w ok. 1,8 s: przepływ zwalnia z kwadratem mocy, smugi bledną, a wentylatory dobiegają do zatrzymania. To zamyka `TODO(animacje)` z greyboxu;
  - restart z wyłączoną grupą pokazuje od razu stan końcowy.
- `GreyboxWorldView.setCovered` chowa prądy kierunkowe i krewetki greyboxu, gdy w trybie Docelowa rysuje je oprawa. Wiry (radialne) zostają w greyboxie, bo Etap 1 ich nie używa.

### J2 — tła S3–S5 (2026-12-18)

- **Nowe elementy atlasu `backdrop`** (białe z cieniowaniem w alfie, barwione paletą sekcji): bulaj z czarnym szkłem (czerń zostaje czarna pod każdym tintem), zbiornik z manometrem i osobną wskazówką, kłąb pary, suwnica z hakiem, taśmociąg (9-slice), sylwetka ramienia robota, żebro szybu (9-slice), szyna grodzi (9-slice).
- **Dane** (`level1Parallax.ts`):
  - S3 Filtracja: para (daleko i środek), zbiorniki z drżącymi manometrami, kładka, skośne rury (przygaszone, bo przecinają linie trasy), bulaje, tablica `2350 m · FILTRATION`;
  - śluza: tablica `AIRLOCK`;
  - Hala: suwnice z kołyszącymi się hakami, taśmociągi, cztery pracujące ramiona w tle;
  - S4: żebra, szyny grodzi, wirówka;
  - S5: żebra co 700 px, szyny i bulaje w wąskim szybie, chłodna poświata oceanu na górze, tablica `PURGE // EXT`.
- Pole `angle` dla skośnych rur; ruch własny `swing` (hak, ramię, wskazówka manometru z drżeniem).
- Test: każda sekcja ma co najmniej 6 elementów tła.

### J3 — ramy boczne szybu (2026-12-18)

- **`ShaftFramesView`** (slot `backdrop`, wersja `art`): po każdej stronie kanału nitowana stal i rura (`art/frameTextures.ts`, własne wypieki pod `TilingSprite`).
- Rysuje się tylko widoczny margines. Szerokość daje `GameplayScene.sideMarginWorld` (ekran ÷ skala z zoomem − 450 px), a wysokość pasmo kamery. Kafle są przypięte do świata (przesunięcie kafla = −góra pasma), więc nie „pływają”.
- Tint `structure` sekcji, przygaszone (alfa 0,7), żeby ściany kanału zostały krawędzią, którą czyta oko.
- Rozwiązuje ciemne marginesy przy zoomie 0,62 w hali i na szerokich ekranach.

### J5 — narracja środowiskowa (2026-12-18)

- Zbiornik `ABYSS // 08`, zbiorniki `#04/#06/#07`, tuby `FEED` i bulaje istniały już wcześniej (`LabBackdropView`, L7). J2 dołożył bulaje S3 i S5 oraz tablice głębokości i sektorów wszystkich sekcji.
- Nowe są **tabliczki ostrzegawcze** (`placardTexture`, klucze `backdrop/placard/<ikona>`, bez barwienia): wykrzyknik, piorun i kłódka. Stoją przy kablach (piorun), czujniku i hali (wykrzyknik) oraz przy śluzie i lockdownie (kłódka).
- Test „Tła sekcji 3–6 i boki ekranu” na Liście testów.

### L4–L6, L8, L9, L11 — sceny S3–S5 (2026-12-18)

- Choreografie (`scientistScenes`) i okna (`LabWindowsView`) powstały już w L1. Tu doszła synchronizacja z otoczeniem:
  - **L4 Technik:** przy szarpnięciach dźwigni bucha para (nowy hook `steam`).
  - **L5 Operator:** przy pociągnięciu dźwigni sypią się iskry z rozdzielnicy. Wnętrza wszystkich okien idą za stanem stacji (`setStation`, płynnie w 0,6 s): w blackoucie prawie ciemno, przy alarmie, lockdownie i pościgu czerwone światło na twarzach.
  - **L6 Szef i młody:** stan `LOCKDOWN` (panele, syrena) wchodzi dokładnie w chwili uderzenia w przycisk (`at: 0.45`). Od tej chwili wszystkie koguty kręcą się w jednym rytmie (`beaconLook`, test).
- **L8 Śluza:** trzaśnięcie dolnych drzwi uruchamia cykl na górnych (`LabDoorArt.cycle`): lampka miga na bursztynowo, a kratki pomp w ścianach komory puszczają bąbelki. Przy otwarciu lampka robi się zielona. Ciężkie drzwi z drganiem dał K7, a płynny zoom-out był już w skrypcie. Przywarcie Oktusia i rozglądanie się zostaje na M/O, jeśli będzie potrzebne.
- **L9 Beaty (forma mieszana z §7):** każdy beat lekko przechyla kadr ku oknu sceny (`beatCam`, do 40 px). Beaty `push` (blackout, lockdown) dodatkowo najeżdżają kamerą (×1,14, do 70 px). Przy reduced-motion kamera się nie rusza. Pasmo cullingu i ramy boczne uwzględniają przesunięcie.
- **L11 Operator hali:** sterownia, konsola z czerwonym ekranem i rig technika były gotowe w oprawie (L1/H5). Weryfikacja na zrzucie.

### L10, L12 — finał i restarty (2026-12-18)

- **L10:** nowa akcja skryptu `outro` (przejściowa, nie wraca przy restarcie) zastąpiła `fade`. W oprawie gra ją `FinaleView` (`art/finaleTextures.ts`, atlas `finale`): błysk fali ciśnienia i zasłona bąbli, potem czerń Rowu z kopułą „ABYSS”, która oddala się w dół. Daleki błysk na włazie pokrywa się z dźwiękiem zatrzaśnięcia zaworu. Potem gaśnie alarm, gaśnie stacja i zostaje sam blask Oktusia. Przy reduced-motion nie ma najazdu i błysk jest słabszy. Greybox ściemnia ekran jak dawniej (`GameplayScene.playOutro` zwraca `false`). Podsumowanie przychodzi po 4,5 s.
- **L12:** test skryptu dla każdego checkpointu. Restart podaje tylko trwałe akcje i wszystkie natychmiast, a jego stan (nastrój, blackout, drzwi, sterowanie, ostatnie pozy naukowców, zoom) jest taki sam jak po przejściu tego odcinka. Smoke przechodzi.
- Test „Finał etapu i restarty z punktów kontrolnych” na Liście testów.

### M4–M6 — efekty (2026-12-18)

- **M4:**
  - Kurz: w stożku każdej lampy opada 5 drobin (`LabLighting`), widocznych tylko tam, gdzie stożek świeci.
  - Elektryczność: migotanie lampy w WARNING sypie iskrami. Od ALARM lampy co 4–10 s mają zwarcie, czyli krótki spadek światła i iskry.
  - Para: kratki wylotowe w ścianach hali (`vents` w `level1Backdrop`) buchają parą, ale tylko gdy hala pracuje.
  - Iskry mechaniczne były już wcześniej: zaciski, grodzie, drzwi, rozdzielnica operatora.
- **M5:** błysk trafienia (`ui/gameplay/HitFlash`): krawędzie ekranu na czerwono, przy prądzie niebiesko-białe, na zegarze świata. Winiety alarmu (J4) i pościgu (`ChaseView`) już były. Pianę i falę finału daje `FinaleView` (L10).
- **M6:**
  - Wszystkie wstrząsy kamery idą przez `GameplayScene.shake` (40 % przy reduced-motion).
  - Bez szybkiego migania:
    - stroboskop przy porażeniu bohatera zastąpiony jednym wygaszeniem;
    - zwarcia lamp nie przygasają;
    - drzwi śluzy nie drgają;
    - koguty i okna kopuły w finale świecą równo.
  - Wcześniejsze widoki (łuki, czujnik, okna, blackout, koguty stacji) już miały warianty.
- Test „Efekty: kurz w świetle, iskry, para, błysk trafienia” na Liście testów.

### N4–N6 — muzyka adaptacyjna i miks (2026-12-18)

- **N5 `audio/MusicDirector`** (czysta logika z testami) wybiera wzmocnienia warstw według stanu stacji, sekcji i zasilania hali:
  - warstwy: pad, bas, plinki, sonar, arpeggio, maszyny, motyw alarmu, puls (bicie serca) i pościg;
  - przebieg zgodny z tabelą z §3.8;
  - `MusicPlayer` ma własny gain dla każdej warstwy i przenika zmiany od najbliższej granicy taktu (1,6 s);
  - warstwa, która wraca, dopisuje się do już zaplanowanych taktów;
  - Etap 1 ustawia warstwy co klatkę (`setMusicLayers`, bez zmian nic się nie dzieje);
  - menu gra samą bazę.
- **N4 — decyzja:** ambient sekcji to ciche, tonalne warstwy muzyki (sonar kwarantanny, rytm maszyn w hali), a nie pętle szumu. Powód: w playteście 2026-12 pętla hali brzmiała jak hałas, a gra ma mieć „ścieżkę w tle”.
- **N6:**
  - **Ducking:** przy trafieniu, porażce i najgłośniejszych zdarzeniach skryptu (`DUCKING_SFX`) muzyka spada do 35 % i wraca w 0,9 s.
  - **Echo w bullet-time:** obok istniejącego LPF jest echo, czyli opóźnienie ze sprzężeniem. Otwiera się razem z przytłumieniem.
  - **Telegraphy:** nie duckują, bo w miksie gry milczą (playtest).
- **Poprawka błędu:** kontekst audio utworzony w geście bywa od razu uruchomiony (Chrome). Wtedy muzyka i pętle nie startowały aż do następnej zmiany utworu.
- Test „Muzyka zmienia się z alarmem stacji” na Liście testów.

### O2–O7, N8 — interfejs (2026-12-18)

- **O2:**
  - trajektoria w oprawie (`TrajectoryArt`, slot `aim`);
  - wskaźnik siły naciągu, czyli łuk wokół punktu dotyku;
  - wskaźnik pościgu z ikoną grodzi i paskiem bliskości.
- **O3:** karta sekcji przy pierwszym wejściu (`SectionCard`), toasty z ikoną dla checkpointu i czujnika (`ToastStack`).
- **O4:** `TipBubble` w kolorach UI z mini-animacją zasady czujnika. Podpowiedź pierwszego strzału (`ShotHintView`): palec na środku ekranu ciągnie procę, przy bohaterze pojawia się strzałka w górę.
- **O5:** ekran porażki (`FailOverlay`) według designu:
  - rozmyta klatka, nagłówek zależny od przyczyny;
  - pasek trasy 3000 → 0 m z powiększonym etapem;
  - „Spróbuj ponownie” w strefie kciuka i „Menu główne”.

  Runtime czeka na gracza (`holdOnFail`). Smoke klika „Spróbuj ponownie”.
- **O6:** ekran ukończenia jako panel w dolnej części ekranu (finał zostaje widoczny), liczniki rosną, rekord wyskakuje.
- **O7:** pauza (`PausePanel`) pod przyciskiem w lewym górnym rogu i pod Escape:
  - głośność muzyki i efektów, wyciszenie, wibracje;
  - jakość (auto/wysoka/niska) i tryb grafiki;
  - wyjście do menu.

  Bez odwrócenia celowania.
- **N8:** wibracje (`engine/haptics`) przy trafieniu, porażce i starcie pościgu. Przełącznik zapisywany, ukryty na urządzeniach bez wibracji.
- **Z1:** pominięte na prośbę użytkownika, który sprawdził wydajność ręcznie na telefonie (OK).

### O8 — ekran startowy nad prologiem (2026-12-18)

- Gra startuje od `Level1Laboratorium` z nakładką `StartMenuOverlay` (`ui/startScreen.ts` → `openStartScreen`). Osobna scena `StartScreenScene` z własnym zbiornikiem i Oktusiem została usunięta.
- Prolog czeka pod menu: `LevelScript.introHeld` wstrzymuje wyzwalacz startu, a `GameplayRuntime.holdIntro` blokuje sterowanie. Czas przejścia nie biegnie.
- Kamera pod menu: zbliżenie ×1,5 na zbiornik, podłoga na 74 % wysokości ekranu (`menuCam` w `GameplayScene`). HUD i przyciski są schowane, dotyk i klawisze nie trafiają do gry (wyjątek: `V`).
- Menu: tytuł, język, wyciszenie, TESTING (Playground), strzałki skórki przy prawdziwym bohaterze (zmiana od razu na `PlayerView`), tabliczka z nazwą skórki, trudność, START.
- START: menu zjeżdża, kamera płynnie odjeżdża do widoku gry (1,1 s, z ograniczonym ruchem 0,55 s), HUD wraca, po 0,45 s rusza prolog (mrugnięcie, pokrywa). Bez czarnego ekranu.
- „Menu główne” (pauza, porażka, podsumowanie) i powrót z Playground otwierają ten ekran ponownie. Smoke sprawdza menu i START.

### O9 — preloader, fonty, i18n (2026-12-18)

- `ui/Preloader`: ekran wczytywania w DOM, widoczny od razu (jeszcze przed startem Pixi), z paskiem i nazwą kroku. Kroki z wagami:
  - czcionki;
  - grafika laboratorium: każdy atlas Etapu 1 wypiekany w osobnej klatce (`level1Preload`), więc pasek naprawdę idzie, a widoki poziomu dostają potem gotowe tekstury z pamięci `TextureFactory`;
  - przygotowanie etapu (budowa sceny).

  Na koniec płynne wygaszenie nad gotowym ekranem startowym. Skróty `#…` też przechodzą przez preloader (same czcionki).
- Dźwięk nie ma kroku: wszystkie efekty i muzyka są syntezowane na żywo w Web Audio, więc nie ma plików do wczytania.
- Czcionka: Exo 2 (licencja OFL, `assets/fonts`, podzbiory latin i latin-ext z polskimi literami), ładowana przez Pixi `Assets`. Wspólny stos `UI_FONT` (`ui/fonts`) we wszystkich tekstach i wypiekanych napisach, z systemowym zapasem.
- Nowe klucze i18n PL/EN: `start_badge`, `loading_title`, `loading_fonts`, `loading_textures`, `loading_level`. Test kompletności kluczy obejmuje je automatycznie.
- Smoke sprawdza, że preloader znika i czcionka z polskimi literami jest wczytana.

