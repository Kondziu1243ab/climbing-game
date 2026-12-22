# Ucieczka z Głębin

Zręcznościowa wspinaczka w pionie (web, mobile-first, orientacja pionowa). Mała bioluminescencyjna ośmiornica Oktuś ucieka z tajnego laboratorium na dnie rowu oceanicznego (`3000 m`) i wspina się do domu, na słoneczną rafę koralową (`20 m`): przyssawki, strzał z procy, atrament jako narzędzie.

Trzy gotowe etapy: **1. Laboratorium** (`3000 → 2000 m`), **2. Rów oceaniczny** (`2000 → 1350 m`, potem lot na sondzie na `150 m`), **3. Rafa koralowa** (`150 → 20 m`, zakończenie gry).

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
npm run test:slow  # boty sprawdzające, że każdą trasę da się przejść
npm run smoke      # Playwright: trzy etapy w przeglądarce, razem z zakończeniem gry (zrzuty z --shots)
npm run perf       # build w trybie perf + Playwright z emulacją S20 FE i CPU ×4, raport w perf-output/
```

## Skróty deweloperskie

Działają tylko w wersjach testowych: `npm run dev`, build `perf` i podgląd gałęzi na Vercelu. W opublikowanej grze adres zawsze otwiera menu, a klawisze testowe są wyłączone (zostaje Escape: pauza).

| Adres | Co otwiera |
| :-- | :-- |
| `#level1`, `#level2`, `#level3` | etap od początku |
| `#level1-s3` | etap od podanej sekcji |
| `#level3-cp5` | etap od podanego punktu kontrolnego |
| `?perf` | overlay wydajności od startu (np. na telefonie) |

Klawisze w etapie: `D` debug, `R` restart od punktu, `1–6` sekcje, `I` atrament, `G` nieśmiertelność, `T` zwolnienie, `P` pauza, `V` grafika Basic/Docelowa, `F` wydajność, `Q` jakość grafiki.

## Struktura

- `src/` — kod gry (opis modułów w [CLAUDE.md](CLAUDE.md))
- `designs/` — design gry, fabuły i poziomów
- `implementation-plans/` — plany implementacji (ostatni: [15 — trzy etapy i porządki](implementation-plans/15-trzy-etapy-i-porzadki.md))
- `scripts/` — skrypty Playwright (smoke, perf)
