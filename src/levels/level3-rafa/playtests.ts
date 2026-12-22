import type { Playtest } from '../types';

/**
 * Manual playtests of Level 3 (plan 13): Playground → "Lista testów" → Rafa Koralowa. New entries go
 * on top of their category. Written in Polish: the tester plays in Polish. Tests with `polygon` run in
 * the mechanics polygon (0 = arena, 1 = ściana nor).
 */
export const LEVEL3_PLAYTESTS: readonly Playtest[] = [
  {
    id: 'level3-moray-arena',
    kind: 'feature',
    added: '2026-12-22',
    title: 'Starcie z mureną: zwab ją w trzy pęknięcia',
    startSection: 0,
    polygon: true,
    startLabel: 'Poligon Poziomu 3, dno areny',
    steps: [
      'Murena czeka na środku i rusza dopiero po Twoim pierwszym strzale.',
      'Na skale są trzy jasne pajęczyny pęknięć: po lewej, po prawej i na samej górze. Przy każdej jest półka.',
      'Wejdź na półkę przy pęknięciu, poczekaj na pomarańczową linię ataku i wystrzel się stamtąd. Murena uderzy w skałę.',
      'Rozbij wszystkie trzy, w dowolnej kolejności, i wyleć górą.',
      'Daj się też raz złapać i zobacz, co się stanie.',
    ],
    check: [
      'Czy widać, że murena uderza tam, gdzie był błysk strzału, a nie tam, gdzie już jesteś?',
      'Czy po ostrzeżeniu zawsze zdążysz uciec?',
      'Czy wiadomo, że w smudze słońca jesteś bezpieczny?',
      'Czy wabienie daje satysfakcję, czy raczej czekasz i się nudzisz?',
    ],
    report: 'Czy starcie jest zrozumiałe i fajne, czy jest za łatwe, za trudne albo za długie, i gdzie ginąłeś?',
  },
  {
    id: 'level3-moray-burrows',
    kind: 'feature',
    added: '2026-12-22',
    title: 'Ściana nor: murena uderza ze skały w najjaśniejsze światło',
    startSection: 1,
    polygon: true,
    startLabel: 'Poligon Poziomu 3, nad areną',
    steps: [
      'Wspinaj się po półkach między trzema czarnymi norami.',
      'Gdy w norze zapalą się żółte oczy, uciekaj z miejsca, do którego prowadzi pomarańczowa linia.',
      'Po drodze stań w niszy z niebieską ramką, a wyżej w szarym kłębie dymu. Poczekaj tam chwilę bez strzelania.',
      'Potem strzel z niszy i zobacz, gdzie murena uderzy.',
    ],
    check: [
      'Czy oczy i linię widać na tyle wcześnie, żeby uciec?',
      'Czy widać, że w niszy i w dymie gaśniesz, a murena Cię nie atakuje?',
      'Czy widać, że błysk strzału przyciąga ją nawet z kryjówki?',
    ],
    report: 'Co było niejasne albo niesprawiedliwe i czy przerwy między atakami są dobre?',
  },
];
