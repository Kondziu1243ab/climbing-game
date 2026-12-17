# Plan implementacji 01 — Rdzeń fizyki, sterowanie procą i piaskownica testowa

> **Źródła:** [`designs/physics-main-mechanics.md`](../designs/physics-main-mechanics.md) (specyfikacja techniczna), [`designs/glowny-opis-fabuly.md`](../designs/glowny-opis-fabuly.md) (kontekst i pętla „przyssanie → celowanie → wystrzał → korekta w locie”).
> **Cel:** Zaimplementować uniwersalną fizykę i sterowanie bohatera oraz scenę **„Piaskownica fizyki”** dostępną z ekranu Playground, w której można testować skoki, przyssanie, odbicia, obrażenia, pola sił i krewetki na prostych blokach i przeciwnikach (bez docelowej grafiki poziomów).
> **Poza zakresem:** eventy i przeciwnicy konkretnych etapów, pościgi, przejścia między etapami, finał, docelowa grafika.

---

## 1. Stan obecny (co już jest)

| Plik | Stan |
| :--- | :--- |
| `physics/constants.ts` | Komplet stałych z tabeli §9 — **zostaje bez zmian**, ewentualnie dopisane nowe (patrz §4). |
| `physics/types.ts` | `Vec2`, stany gracza, typy powierzchni, pola sił, `PhysicsBody`. |
| `physics/PhysicsWorld.ts` | Grawitacja, opór wykładniczy, pola kierunkowe/radialne, limit prędkości. **Brak:** kolizji, sub-steppingu, zdarzeń kontaktu. |
| `engine/Engine.ts` | Pętla fixed-timestep 60 Hz z akumulatorem. **Brak:** skali czasu (slow-mo), hitstopu. |
| `engine/InputManager.ts` | Model procy (`dragStart` / `dragCurrent` / `pull`). **Brak:** podpięcia pod zdarzenia wskaźnika. |
| `engine/Camera.ts` | Wygładzone śledzenie, look-ahead, shake. **Brak:** transformacji świat → ekran, pozycji gracza na ~70% wysokości. |
| `entities/Player.ts` | Tylko dane (HP, atrament, ciało). **Brak:** maszyny stanów i logiki. |
| `ui/OctopusPreview.ts` | Gotowa, animowana ośmiornica (skiny, `lookAt`, `setSquashStretch`) — **wykorzystamy ją jako grafikę gracza**. |
| `ui/PlaygroundScene.ts` | Ekran testowy — dodamy przycisk wejścia do piaskownicy. |

---

## 2. Architektura docelowa (nowe i zmienione moduły)

```
src/
  physics/
    constants.ts          (+ kilka nowych stałych, §4)
    types.ts              (+ Collider, ContactEvent, AABB/Circle)
    collision.ts          NOWY — czyste funkcje: circle↔AABB, circle↔circle, punkt najbliższy, normalna
    slingshot.ts          NOWY — czyste funkcje: power, launchVelocity, inkCost, ograniczenie kąta od ściany
    trajectory.ts         NOWY — podgląd toru liczony TĄ SAMĄ funkcją kroku co symulacja
    PhysicsWorld.ts       ROZBUDOWA — kolidery statyczne/ruchome, sub-stepping, rozwiązywanie kontaktów, zdarzenia
  engine/
    Engine.ts             + worldTimeScale (płynny), hitstop
    InputManager.ts       + podpięcie pointerdown/move/up/cancel na canvasie (touch + mysz), MAX_DRAG wg szerokości ekranu
    Camera.ts             + worldToScreen, pozycja gracza na 70% wysokości, blokada dołu (pod przyszłe pościgi)
  entities/
    Player.ts             ROZBUDOWA — maszyna stanów ATTACHED / SWIMMING / HURT_KNOCKBACK, atrament, HP, timery
    PlayerView.ts         NOWY — OctopusPreview + obrót do normalnej ściany, squash&stretch (GSAP), miganie przy nietykalności
    Shrimp.ts             NOWY — pickup (+45 atramentu, wyzerowanie opadania)
    enemies/
      PatrolEnemy.ts      NOWY — prosty przeciwnik krążący między punktami (hitbox kołowy = HAZARD)
      PulsingHazard.ts    NOWY — zagrożenie z cyklem: ostrzeżenie → aktywne → wyłączone (test „telegraphing rule”)
  levels/sandbox/
    sandboxMap.ts         NOWY — mapa testowa jako DANE (tablica bloków, przeciwników, krewetek, stref)
  ui/
    PhysicsSandboxScene.ts NOWY — scena piaskownicy
    Hud.ts                NOWY — serca HP, pasek atramentu, licznik wysokości/głębokości
    TrajectoryDots.ts     NOWY — 8–10 kropek podglądu + linia naciągu
    DebugOverlay.ts       NOWY — 3 okręgi hitboxów, wektor prędkości, stan, timery, FPS
```

Zasada: **logika (physics/, entities/ bez `View`) nie importuje PixiJS** — to czysty TypeScript, łatwy do testowania i deterministyczny. Grafika czyta stan i go rysuje.

---

## 3. Szczegóły mechanik (mapowanie spec → kod)

### 3.1. Pętla symulacji i czas
- Engine już daje stały `dt = 1/60`. Dodaję `worldTimeScale` (0..1) przekazywany do `onFixedUpdate`; dotyczy **gracza, przeciwników i stref** (cały świat zwalnia przy celowaniu).
- Przejście skali czasu: deterministyczny lerp wykładniczy w kroku fizyki (nie GSAP — GSAP tylko do efektów wizualnych).
- **Hitstop** ≈ 45 ms: na ten czas krok fizyki jest pomijany (render dalej działa).

### 3.2. Kolizje (`collision.ts` + `PhysicsWorld`)
- Kształty na start: **prostokąty osiowe (AABB)** i **okręgi**. Wystarczy to do bloków, ścian, platform, przeciwników.
- Test: okrąg gracza (`physicsRadius = 16`) vs kształt → punkt najbliższy, normalna, głębokość penetracji. Narożniki dają naturalnie ukośną normalną.
- **Sub-stepping (§4.4 spec):** jeśli `|v·dt| > 0.5·R`, krok dzielony na `ceil(|v·dt| / (0.5·R))` podkroków — gwarancja braku przenikania przez cienkie ściany.
- Rozwiązanie kontaktu wg typu powierzchni:

| Typ | Zachowanie w kodzie |
| :--- | :--- |
| `SAFE_STICKY` | Wypchnięcie na powierzchnię, jeśli `reattachCooldown` minął → `ATTACHED`, zapis `surfaceNormal`, `v = 0`, atrament → 100% (w 0.15 s). |
| `NON_STICKY` | Wypchnięcie + odbicie: składowa normalna `v_n *= -0.55`, styczna zachowana. |
| `BOUNCE_PAD` | Wypchnięcie + `v = normal * BOUNCE_PAD_SPEED` (parametr per obiekt), bez zużycia atramentu. |
| `HAZARD` | **Niefizyczny** (nie blokuje): obrażenia, gdy **hurtbox (11 px)** nachodzi na kształt. Inaczej hurtbox nigdy by go nie dotknął, bo `physicsRadius` wypchnąłby gracza wcześniej. |

- Krewetki: test z `pickupRadius = 24`. Przeciwnicy: test z `hurtboxRadius = 11`.
- Świat emituje zdarzenia `ContactEvent { collider, normal, point }`, na które reaguje `Player` — fizyka nie zna logiki atramentu/HP.

### 3.3. Maszyna stanów gracza (`Player.ts`)
- **ATTACHED:** `v = 0`, brak sił; odnawianie atramentu; dozwolony strzał tylko w półprzestrzeń od ściany (min. 10° od płaszczyzny — kierunek jest „dociskany” do granicy, a nie odrzucany).
- **SWIMMING:** grawitacja + opór + pola sił; strzał w locie **nadpisuje** prędkość (Mid-Air Dash), jeśli jest atrament.
- **HURT_KNOCKBACK:** `-1 HP`, `hitstun 0.22 s` bez sterowania, odrzut wzdłuż normalnej od zagrożenia, `invulnerability 1.2 s`, hitstop + shake kamery. Po hitstunie → `SWIMMING`.
- **Śmierć (HP = 0)** w piaskownicy: krótki komunikat i respawn w punkcie startu/ostatnim checkpoincie (pełne HP).

### 3.4. Proca (`slingshot.ts` + `InputManager`)
- Dotyk/klik **w dowolnym miejscu ekranu**; `pull = dragStart − dragCurrent`.
- `MIN_DRAG_PX = 14` (puszczenie w martwej strefie = anulowanie bez kosztu), `MAX_DRAG = 0.35 · szerokość ekranu`.
- `raw = clamp((|pull| − MIN) / (MAX − MIN), 0, 1)`, `power = raw^0.85`, `speed = lerp(380, 940, power)`.
- `inkCost = lerp(22, 34, power)`; **zasada przebaczenia**: przy `0 < ink < koszt` strzał słabszy proporcjonalnie za cały zapas; przy `ink = 0` strzał zablokowany (czerwone mignięcie paska).
- Po starcie ze ściany: `reattachCooldown = 0.14 s`.

### 3.5. Celowanie w locie i podgląd toru
- Naciąg w `SWIMMING` z atramentem → `worldTimeScale → 0.28`; budżet slow-mo `1.2 s` na lot (reset po przyssaniu). Na ścianie bez limitu i bez spowolnienia.
- `TrajectoryDots`: symulacja „na sucho” ~0.45 s w przód przy użyciu **tej samej** funkcji kroku (grawitacja, opór, pola sił) — kropki zgadzają się z faktycznym lotem co do piksela.

### 3.6. Kamera
- Gracz trzymany na ~70% wysokości ekranu; sprężyste podążanie w górę i w dół; look-ahead 50 px przy naciąganiu w górę; shake przy trafieniu.
- Świat ma 450 px logicznej szerokości — skalowany do szerokości ekranu (na szerokich ekranach wycentrowany, max skala ograniczona, boki przyciemnione).

---

## 4. Nowe stałe (brak w spec — proponowane wartości startowe)

| Stała | Wartość | Uzasadnienie |
| :--- | :--- | :--- |
| `HITSTUN_S` | `0.22` | Z §3 spec (nie było w tabeli). |
| `HITSTOP_S` | `0.045` | Z §8.1 spec. |
| `KNOCKBACK_SPEED` | `420 px/s` | Spec nie podaje — zbliżone do minimalnego skoku. |
| `NON_STICKY_RESTITUTION` | `0.55` | Z §7.2. |
| `BOUNCE_PAD_SPEED` | `900 px/s` | Spec nie podaje — prawie pełny skok, nadpisywalne per obiekt. |
| `ATTACH_INK_REFILL_S` | `0.15` | Z §3 spec. |
| `MIN_LAUNCH_ANGLE_FROM_WALL_DEG` | `10` | Z §5.3. |
| `CAMERA_PLAYER_SCREEN_Y` | `0.70` | Z §8.2. |
| `AIM_LOOK_AHEAD_PX` | `50` | Z §8.2 (40–60). |
| `TRAJECTORY_DOTS` / `TRAJECTORY_TIME_S` | `9` / `0.45` | Z §5.3. |
| `SHRIMP_FALL_RESET` | `vy = min(vy, 0)` | Interpretacja „delikatnego wyzerowania opadania”. |

Wszystkie trafią do `PHYSICS_CONSTANTS`, z komentarzem „propozycja — do strojenia”.

---

## 5. Piaskownica fizyki (scena testowa)

**Wejście:** nowy przycisk „PIASKOWNICA FIZYKI” w `PlaygroundScene` (obok „uruchom poziom”); powrót przyciskiem ← w rogu.

**Grafika:** proste kształty `Graphics` w kolorach wg typu powierzchni (legenda na ekranie):
- zielono-turkusowe — `SAFE_STICKY` (przyssanie), szaroniebieskie szkło — `NON_STICKY`, żółte — `BOUNCE_PAD`, czerwone z kolcami — `HAZARD`, różowe kropki — krewetki, półprzezroczyste strzałki/spirale — pola sił.

**Mapa testowa (od dołu, ~4000 px wysokości), każda sekcja testuje jedną rzecz:**
1. **Start** — podłoga i boczne ściany przyssawne; nauka strzału i anulowania.
2. **Półki przyssawne** w zygzaku — podstawowy rytm skoków, celowanie ze ściany (ograniczenie kąta).
3. **Szklane bloki (NON_STICKY)** — odbicia, utrata atramentu bez możliwości odnowienia.
4. **Bounce pady** pod różnymi kątami (poziome + na ścianie bocznej).
5. **Długi pionowy szyb bez ścian** z krewetkami — test atramentu, zasady przebaczenia i Mid-Air Dash + slow-mo.
6. **Pole kierunkowe (strumień bąbelków w górę)** i **pole boczne (prąd)**.
7. **Pole wirowe** (radialne + styczne).
8. **Zagrożenia statyczne** (kolce na krawędziach półek) + **zagrożenie pulsujące** (ostrzeżenie 0.6 s → aktywne 1 s → przerwa).
9. **Przeciwnicy patrolujący** (poziomo, pionowo, po okręgu) — test hurtboxa, odrzutu i nietykalności.
10. **Test tunelowania** — bardzo cienka ściana (4 px) i bounce pad wystrzeliwujący z max prędkością w jej stronę.
11. **Meta** — półka z flagą; licznik czasu przejścia.

Checkpointy (np. co sekcję) dla szybkiego respawnu.

**Narzędzia debugowania (klawisze + małe przyciski na ekranie dla mobile):**
- `D` — overlay: 3 okręgi hitboxów, wektor prędkości, stan, atrament, timery (cooldown, slow-mo, nietykalność), FPS.
- `R` — respawn na ostatnim checkpoincie; `1–9` / przycisk „sekcja” — teleport do sekcji.
- `I` — nieskończony atrament, `G` — nieśmiertelność (god mode).
- `T` — spowolnienie całej gry ×0.25 (oglądanie kolizji klatka po klatce), `.` — krok o 1 klatkę w pauzie.

---

## 6. Etapy realizacji (każdy kończy się działającym, testowalnym stanem)

| # | Etap | Rezultat do sprawdzenia |
| :--- | :--- | :--- |
| **1** | Kolizje: `collision.ts`, kolidery w `PhysicsWorld`, sub-stepping, zdarzenia kontaktu | Kulka spada i odbija się/zatrzymuje na blokach w pustej scenie piaskownicy. |
| **2** | Input + proca + maszyna stanów (`ATTACHED`/`SWIMMING`), atrament, cooldown | Można skakać ze ściany na ścianę; anulowanie w martwej strefie; atrament się zużywa i odnawia. |
| **3** | `PlayerView` (ośmiornica, obrót do ściany, squash&stretch), kamera, HUD, podgląd toru, slow-mo w locie | Pełne „game feel” sterowania; kropki toru zgadzają się z lotem. |
| **4** | Bounce pady, krewetki, pola sił (kierunkowe, wirowe) + wizualizacja | Sekcje 4–7 mapy. |
| **5** | Zagrożenia, przeciwnicy, `HURT_KNOCKBACK`, HP, hitstop, shake, nietykalność, respawn | Sekcje 8–9 mapy; śmierć i respawn. |
| **6** | Pełna mapa testowa, overlay debugowania, skróty, przycisk w Playground, teksty i18n (PL/EN) | Całą piaskownicę da się przejść od startu do mety. |
| **7** | Weryfikacja: `npm run typecheck`, `npm run build`, test w przeglądarce (Playwright: symulacja przeciągnięć, zrzuty ekranu), krótkie podsumowanie strojenia | Raport + zrzuty ekranu. |

Po każdym etapie commit na gałęzi roboczej.

---

## 7. Ryzyka i decyzje projektowe

- **Przyssanie do narożników:** normalna z punktu najbliższego na narożniku jest ukośna — ośmiornica obróci się „na skos”. To akceptowalne (wygląda naturalnie), ograniczenie kąta strzału działa poprawnie dla dowolnej normalnej.
- **Kontakt z kilkoma koliderami naraz** (kąt wewnętrzny): rozwiązywane iteracyjnie (2–3 przebiegi); przyssanie do pierwszej powierzchni `SAFE_STICKY`.
- **Determinizm:** cała logika ruchu w fixed-step; GSAP wyłącznie do warstwy wizualnej (squash, miganie, UI), nigdy do pozycji fizycznej.
- **Wydajność:** w piaskownicy kilkadziesiąt koliderów — wystarczy pętla liniowa; ewentualny podział przestrzenny (siatka w pionie) dopiero przy prawdziwych poziomach.

---

## 8. Decyzje (po akceptacji planu)

1. **Kształty kolizji:** tylko prostokąty + okręgi (wielokąty ewentualnie w kolejnym planie).
2. **Panel strojenia na żywo:** odłożony na później.
3. **Testy jednostkowe:** `vitest` dodany (`npm test`), testy w katalogach `__tests__` obok kodu.
4. **Przełącznik kierunku sterowania:** zrobiony teraz (Playground → Ustawienia → Sterowanie, w piaskownicy przycisk w Narzędziach i klawisz `M`).

## 9. Uwagi z implementacji

- **Niespójność w spec (§6.1):** „3 pełne strzały” przy `INK_MAX = 100` i `INK_COST_MAX = 34` daje 102 > 100 — trzeci pełny strzał jest przez zasadę przebaczenia osłabiony do ~94%. Wartości ze spec pozostawione; do decyzji przy strojeniu (np. `INK_COST_MAX = 33`).
- Szybkie wejście do piaskownicy: `http://localhost:5173/#sandbox`.
