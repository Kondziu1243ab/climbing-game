# Ucieczka z Głębin

Zręcznościowa wspinaczka w pionie (web, mobile-first, orientacja pionowa). Mała bioluminescencyjna ośmiornica Oktuś ucieka z tajnego laboratorium na dnie rowu oceanicznego (`3000 m`) i wspina się ku powierzchni: przyssawki, strzał z procy, atrament jako narzędzie.

Etapy: **1. Laboratorium** (grywalne), 2. Rów oceaniczny, 3. Rafa, 4. Statki.

## Stos

- TypeScript + Vite
- [PixiJS v8](https://pixijs.com/) — rendering
- [GSAP](https://gsap.com/) — animacje
- Vitest — testy jednostkowe, Playwright — smoke i pomiar wydajności

Urządzenie docelowe (minimum): **Samsung Galaxy S20 FE**.

## Uruchomienie

```bash
npm install
npm run dev        # serwer deweloperski Vite
npm run build      # typecheck + build produkcyjny do dist/
npm run preview    # podgląd buildu
```

## Gracz i ranking

Na starcie gra pyta o nick (bez hasła); jest zapisany w localStorage i wybrany domyślnie przy kolejnych uruchomieniach, a w menu głównym jest „ZMIEŃ”. Każdy nick ma własny postęp. Po ukończeniu poziomu (przejście od początku poziomu; śmierć i restart nie dyskwalifikują) czas trafia do rankingu poziomu i trudności w Supabase, a ekran końcowy pokazuje najlepsze wyniki. W menu głównym „RANKINGI” pozwala wybrać trudność i poziom. W grze po prawej tyka zegar przebiegu (stoi przy pauzie, podpowiedziach i obrocie ekranu). Backend: `src/online/`, schemat w `supabase/migrations/`; klucz publiczny jest w `src/online/config.ts` (nadpisywany przez `VITE_SUPABASE_URL` / `VITE_SUPABASE_KEY`). Tabela jest zamknięta, klient wywołuje tylko funkcje `submit_score` i `get_leaderboard`.

## Testy i pomiary

```bash
npm run typecheck  # TypeScript bez emisji
npm test           # Vitest (logika: fizyka, encje, skrypt poziomu, paleta, jakość…)
npm run smoke      # Playwright: przejście Etapu 1 w przeglądarce, zrzuty w smoke-output/
npm run perf       # build w trybie perf + Playwright z emulacją S20 FE i CPU ×4, raport w perf-output/
```

## Skróty deweloperskie

Adresy (w buildzie dev):

| Adres | Co otwiera |
| :-- | :-- |
| `#level1`, `#level1-s3` | Etap 1 (od początku albo od sekcji 1–5) |
| `#sandbox` | piaskownica fizyki |
| `#lab-sandbox` | poligon mechanik Etapu 1 |
| `#art-gallery`, `#art-gallery-<zakładka>` | galeria oprawy (paleta, tekstury, ruch, …) |
| `?perf` | overlay wydajności od startu (np. na telefonie) |

Klawisze w poziomie: `D` debug, `R` restart od punktu, `1–6` sekcje, `7` przed pościgiem, `I` atrament, `G` nieśmiertelność, `T` zwolnienie, `P` pauza, `M` sterowanie, `V` greybox/oprawa, `F` wydajność, `Q` jakość grafiki.

## Struktura

- `src/` — kod gry (opis modułów w [CLAUDE.md](CLAUDE.md))
- `designs/` — design gry, fabuły i poziomów
- `implementation-plans/` — plany implementacji (aktualny: [03 — oprawa graficzna, animacje, audio](implementation-plans/03-poziom1-oprawa-graficzna-animacje-audio.md))
- `scripts/` — skrypty Playwright (smoke, perf)
