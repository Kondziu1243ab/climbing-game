import type { DifficultyId } from '../engine/difficulty';

export type LanguageId = 'pl' | 'en';

const STORAGE_KEY = 'ucieczka_z_glebin_language';

const TRANSLATIONS = {
  pl: {
    // Start screen
    gameTitle: 'UCIECZKA Z GŁĘBIN',
    startButton: 'START',
    testHero: 'TESTING',
    playgroundTitle: 'PLAYGROUND',
    playgroundBack: '← MENU',
    playgroundSettings: 'USTAWIENIA',
    settingDifficulty: 'Trudność',
    settingSound: 'Dźwięk',
    settingLanguage: 'Język',
    settingGraphics: 'Grafika',
    settingDrawings: 'Rysunki',
    graphics_art: 'DOCELOWA',
    graphics_basic: 'BASIC',
    soundOnShort: 'WŁ',
    soundOffShort: 'WYŁ',
    setting_music: 'Muzyka',
    setting_sfx: 'Efekty',
    setting_vibration: 'Wibracje',
    setting_quality: 'Jakość',
    quality_high: 'WYSOKA',
    quality_low: 'NISKA',
    languageLabel: 'JĘZYK',

    // Difficulty
    difficulty_easy_label: 'ŁATWY',
    difficulty_easy_desc: '4 ♥ • Wolniejsze zagrożenia • Więcej atramentu',
    difficulty_normal_label: 'NORMALNY',
    difficulty_normal_desc: '3 ♥ • Zbalansowane tempo • Standardowy atrament',
    difficulty_hard_label: 'TRUDNY',
    difficulty_hard_desc: '2 ♥ • Szybkie zagrożenia • Oszczędny atrament',

    // HUD
    hud_depth: 'GŁĘBOKOŚĆ',
    hud_pause: 'PAUZA',
    hud_resume: 'WZNÓW',
    hud_mainMenu: 'MENU GŁÓWNE',

    // Level 1 & scripted events

    // End / Game Over / Victory

    // Placeholder overlay

    // Physics sandbox
    playgroundSandbox: 'PIASKOWNICA FIZYKI',
    settingAimMode: 'Sterowanie',
    aimMode_slingshot: 'PROCA',
    aimMode_direct: 'WSKAZANIE',
    sandbox_tools: 'NARZĘDZIA',
    sandbox_debug: 'DEBUG',
    sandbox_respawn: 'RESPAWN',
    sandbox_infiniteInk: '∞ ATRAMENT',
    sandbox_god: 'NIEŚMIERTELNOŚĆ',
    sandbox_slow: 'ZWOLNIJ ×0.25',
    sandbox_nextSection: 'SEKCJA ▸',
    sandbox_pause: 'PAUZA',
    sandbox_hint_slingshot: 'Przeciągnij w dowolnym miejscu i puść — strzał w przeciwną stronę',
    sandbox_hint_direct: 'Przeciągnij w stronę, w którą chcesz płynąć, i puść',
    sandbox_keys: 'D debug • R respawn • 1–0 sekcje • I atrament • G nieśm. • T zwolnij • P pauza • . klatka • M sterowanie • V greybox • F wydajność • Q jakość',
    sandbox_dead: 'KONIEC SIŁ — powrót do punktu kontrolnego',
    sandbox_finish: 'META!',
    sandbox_section_start: 'START • podłoga i ściany przyssawne',
    sandbox_section_ledges: 'ZYGZAK PÓŁEK • celowanie ze ściany',
    sandbox_section_glass: 'SZKŁO • odbicia, bez odnawiania atramentu',
    sandbox_section_bounce: 'TRAMPOLINY • odbicia wzdłuż normalnej',
    sandbox_section_shrimps: 'SZYB Z KREWETKAMI • strzały w locie + slow-mo',
    sandbox_section_forces: 'POLA SIŁ • bąbelki, prąd, wir',
    sandbox_section_hazards: 'ZAGROŻENIA • kolce i laser z ostrzeżeniem',
    sandbox_section_enemies: 'PRZECIWNICY • odrzut i nietykalność',
    sandbox_section_tunnel: 'TEST TUNELOWANIA • 1250 px/s w szybę 4 px',
    sandbox_section_finish: 'META',
    // Levels
    level1_keys: 'D debug • R restart od punktu • 1–6 sekcje • 7 przed pościgiem • I atrament • G nieśm. • T zwolnij • P pauza • M sterowanie • V greybox • F wydajność • Q jakość',
    level2_keys: 'D debug • R restart od punktu • 1–2 sekcje • 5 pokład główny • L ciemność • I atrament • G nieśm. • T zwolnij • P pauza • M sterowanie • V greybox • F wydajność • Q jakość',
    level_checkpoint: 'PUNKT KONTROLNY',
    level_fail_caught: 'DOGONIŁY CIĘ GRODZIE! — powrót do punktu kontrolnego',
    playgroundStudio: 'STUDIO OPRAWY',
    playgroundBugTests: 'LISTA TESTÓW',
    lab_keys: 'D debug • R respawn • 1–9 sekcje • B zaciemnienie • I atrament • G nieśm. • T zwolnij • P pauza • M sterowanie • V greybox • F wydajność • Q jakość',
    lab_blackout: 'ZACIEMNIENIE',
    lab_section_jets: 'DYSZE BĄBELKÓW • stała i pulsująca kolumna',
    lab_section_membranes: 'MEMBRANY • sprężyste odbicia, także skośne',
    lab_section_wires: 'KABLE POD NAPIĘCIEM • wiszący, bramka, wahadło',
    lab_section_nets: 'RAMIONA Z SIECIĄ • oślep czujnik chmurą atramentu',
    lab_section_clamps: 'SZYB WENTYLACYJNY • dysza i zaciski',
    lab_section_blackout: 'ZACIEMNIENIE • krąg światła wokół gracza',
    lab_section_chase: 'MINI-POŚCIG • zamykające się grodzie',
    lab_section_machines: 'HALA MASZYN • czujnik grupowy wyłącza ramiona i zasysanie',
    lab_section_platforms: 'RUCHOME PLATFORMY • wózek poziomy i pionowy, jedź razem z nimi',
    lab_section_finish: 'META',
    level2_complete: 'ETAP 2 UKOŃCZONY!',
    level2_fail_caught: 'ZŁAPAŁA CIĘ MURENA!',
    level2_section_abyss: 'OTCHŁAŃ',
    level2_section_wreck: 'WRAK KONWOJU ABYSS',
    level2_fail_crushed: 'POWALIŁO CIĘ RAZEM Z WRAKIEM!',
    level2_fail_collapsed: 'WRAK ZAWALIŁ SIĘ — NIE ZDĄŻYŁEŚ UCIEC!',
    level2_secret_found: 'Sekret: dziennik kapitana',
    level2_abyss_fall: 'Otchłań wyrzuciła cię z powrotem',
    level2_rotate_phone: 'Obróć telefon poziomo',
    level2_rotate_back: 'Obróć telefon z powrotem pionowo',
    level3_keys: 'D debug • R restart od punktu • 1–5 sekcje • L ciemność • I atrament • G nieśm. • T zwolnij • P pauza • M sterowanie • V greybox • F wydajność • Q jakość',
    level3_complete: 'ETAP 3 UKOŃCZONY!',
    level3_fail_caught: 'ZŁAPANA PRZEZ MURENĘ!',
    level3_section_lair: 'LEGOWISKO MURENY',
    level3_section_rocks: 'SKAŁKI',
    level3_section_garden: 'ŻYWY OGRÓD',
    level3_section_currents: 'PRĄDY',
    level3_section_gate: 'BRAMA RAFY',
    level_tip_morayBurrow: 'Murena atakuje światło. Strzel i leć dalej — uderzy tam, gdzie błysnęło!',
    level_tip_morayRoof: 'Zwab ją w świecące pęknięcie: murena uderza tam, gdzie błysnął Twój strzał. Strzel w środku przerywanego okręgu i uciekaj!',
    level_tip_morayGlow: 'Gdy stoisz, świecisz coraz mocniej. Ruszaj!',
    level_tip_morayAir: 'Następne pęknięcie jest za daleko od półek. Skocz obok niego i strzel jeszcze raz w locie — rozdymka Cię podbije.',
    level_tip_morayFlip: 'Ciążenie w górę! Zostało pęknięcie na środku sklepienia. Strzelaj, mijając je.',
    level_tip_bubbleWater: 'Bąble niosą w górę: w nich spadasz do sufitu i tam się przyczepiasz.',
    level_tip_puffer: 'Rozdymka nadyma się, gdy podpłyniesz albo błyśniesz obok. Odbij się od niej, zanim się skurczy.',
    level_tip_clam: 'Usiądź w małży: zadrży i wystrzeli Cię tam, gdzie pokazują kropki.',
    level_tip_turtle: 'Żółw pływa w górę i w dół. Wskocz na skorupę, przed jeżowcem przeskocz na półkę i złap żółwia znowu.',
    level_tip_stream: 'Rzeka! Prąd niesie Cię w górę. Przed czerwonym przeskocz przez okno w rafie do drugiego prądu.',
    level3_secret_found: 'Perła znaleziona!',
    reef_keys: 'D debug • R respawn • 1–2 sekcje • L ciemność • I atrament • G nieśm. • T zwolnij • P pauza • M sterowanie • V greybox • F wydajność • Q jakość',
    reef_section_arena: 'ARENA • zwab murenę w trzy pęknięcia',
    reef_section_finish: 'META',
    level_tip_shoal: 'Te małe światełka to latarenki ryb głębinowych — każda ryba gryzie. Błysk atramentu je rozgania i gasi, ale ryby dalej tam są, tylko ich nie widać.',
    level_tip_river: 'Podwodna rzeka! Ciężka, słona woda płynie po dnie i ciągnie wszystko w bok. Teraz „dół” jest tam, dokąd płynie prąd.',
    level_tip_chimney: 'Skalny komin: ściany są śliskie, trzymają tylko małe występy. Jeden zły skok i spadasz na samo dno komina.',
    level_tip_valve: 'Właz jest zamknięty. Złap się koła zaworu i przytrzymaj chwilę — koło się obróci i otworzy właz.',
    level_tip_isopod: 'Czerwone nóżki to chodzący robak (równonóg) — nie dotykaj go z boku. Trafić trzeba w jego grzbiet: zwinie się w kulkę i odbijesz się od niego. Błysk atramentu go przegania.',
    level_tip_sting: 'Małe meduzy parzą — nie dotykaj ich, bo stracisz zdrowie. Błysk atramentu strzelony obok na chwilę je spowalnia.',
    level_tip_restart: 'Utknąłeś albo spadłeś w złe miejsce? Ten przycisk ↻ (w kółku) cofa Cię do ostatniego punktu kontrolnego, z pełnym zdrowiem i atramentem.',
    level_tip_hook: 'Haki na łańcuchach się kołyszą. Złap hak i wystrzel się, gdy leci w stronę następnego — rozpęd haka doda się do skoku. Spadniesz za nisko — wrócisz na ostatni chwyt.',
    level_tip_skylight: 'Okna mostka prowadzą na pokład. Uderz w szybę dwa razy, mocno.',
    level_tip_shrimp: 'Krewetki odnawiają atrament — łap je po drodze. Gdy atrament się skończy, nie wystrzelisz się już dalej i zaczniesz spadać.',
    level_tip_ink: 'Atrament to zapas Twoich strzałów (pasek na ekranie). Każdy strzał go zużywa. Przyklejenie się do ściany lub meduzy go odnawia, a krewetki dają go więcej. Gdy atramentu zabraknie, nie wystrzelisz się i zaczniesz spadać.',
    level_tip_jelly: 'Wielka meduza to żywa winda: jej kapelusz trzyma i uzupełnia atrament. Uważaj na parzące czułki pod spodem.',
    level_tip_inkFlash: 'Tu jest ciemno. Wystrzel się atramentem — błysk na chwilę rozświetli okolicę i pokaże następne półki.',
    level_tip_angler: 'Złoty blask w ciemności to przynęta żabnicy. Nie podpływaj — a jeśli musisz, strzel obok niej atramentem: ogłuszy ją na chwilę.',
    level1_complete: 'ETAP 1 UKOŃCZONY!',
    fail_title_caught: 'DOGONIŁY CIĘ GRODZIE!',
    fail_title_hp: 'KONIEC SIŁ',
    fail_retry: 'SPRÓBUJ PONOWNIE',
    fail_checkpoint: 'punkt kontrolny',
    level1_section_quarantine: 'KWARANTANNA',
    level1_section_aquariums: 'KOLUMNA AKWARIÓW',
    level1_section_filtration: 'WIEŻA FILTRACJI',
    'level1_section_machine-hall': 'HALA MASZYN',
    level1_section_lockdown: 'WĘZEŁ BLOKADY',
    level1_section_shaft: 'SZYB WENTYLACYJNY',
    // Level 1: wall signs and status screens
    level1_sign_airlock: 'ŚLUZA',
    level1_sign_exit: 'WYLOT DO OCEANU',
    level1_sign_feed: 'KARMA',
    level1_panel_nominal: 'STAN: NORMA',
    level1_panel_anomaly: 'ANOMALIA',
    level1_panel_breach_sector_1: 'WYŁOM — SEKTOR 1',
    level1_panel_alert: 'ALARM',
    level1_panel_no_signal: 'BRAK SYGNAŁU',
    level1_panel_lockdown: 'BLOKADA',
    level1_panel_lockdown_initiated: 'BLOKADA W TOKU',
    level1_panel_purge: 'PRZEDMUCH',
    level1_panel_pressure_surge: 'SKOK CIŚNIENIA',
    level1_panel_high_voltage: 'WYSOKIE NAPIĘCIE',
    level1_panel_airlock_cycle: 'CYKL ŚLUZY',
    level1_panel_machine_hall: 'HALA MASZYN',
    level1_panel_emergency_power: 'ZASILANIE AWARYJNE',
    level_hint_first_shot: 'Przeciągnij i puść, żeby wystrzelić się z procy',
    level_tip_liftCall: 'Winda stoi bez zasilania. Wystrzel się tuż obok czujnika przy półce — atrament go zewrze i winda zacznie kursować.',
    level_tip_sensor: 'Ten czerwony czujnik steruje wszystkimi ramionami z siatkami w tej części laboratorium. Wystrzel się tuż obok niego — atrament go oślepi i ramiona się wyłączą.',
    tip_continue: 'DOTKNIJ, ABY KONTYNUOWAĆ',
    sensor_tripped: 'CZUJNIK OŚLEPIONY — MASZYNY WYŁĄCZONE',
    view_mode_art: 'Grafika: docelowa',
    view_mode_greybox: 'Grafika: basic',
    complete_time: 'Czas',
    complete_record: 'NOWY REKORD!',
    complete_best: 'Rekord',
    complete_no_record: 'start od środka poziomu — bez rekordu',
    complete_secrets: 'sekrety',
    complete_jumps: 'Skoki',
    complete_shrimps: 'Krewetki',
    complete_hits: 'Trafienia',
    complete_next: 'DALEJ',
    complete_replay: 'POWTÓRZ',
    reward_title: 'NOWA SKÓRKA!',
    reward_equip: 'ZAŁÓŻ TERAZ',
    reward_later: 'PÓŹNIEJ',
    skin_locked_level1: 'Ukończ Etap 1',
    skin_locked_level2: 'Ukończ Etap 2',
    skin_locked_level3: 'Ukończ Etap 3',

    // Player name and ranking
    nick_label: 'GRACZ',
    nick_change: 'ZMIEŃ',
    nick_dialog_title: 'Kim jesteś?',
    nick_dialog_title_change: 'Zmień gracza',
    nick_dialog_hint: 'Wpisz swój nick. Bez hasła: pod nim zapisują się wyniki i postęp.',
    nick_placeholder: 'Twój nick',
    nick_confirm: 'GRAJ',
    nick_cancel: 'ANULUJ',
    nick_error: 'Nick: od 2 do 16 znaków (litery, cyfry, spacja, _ . -)',
    ranking_title: 'RANKING',
    ranking_loading: 'Ładowanie rankingu…',
    ranking_error: 'Brak połączenia z rankingiem',
    ranking_retry: 'PONÓW',
    ranking_empty: 'Nikt jeszcze nie ukończył tego poziomu',
    rankings_button: 'RANKINGI',
    rankings_title: 'Rankingi',
    rankings_close: 'ZAMKNIJ',
    levels_title: 'WYBIERZ POZIOM',
    levels_locked: 'Zablokowany',
    levels_locked_hint: 'Ukończ poprzedni poziom',
    levels_soon: 'Wkrótce',
    levels_checking: 'Sprawdzam ranking…',
    levels_offline: 'Brak połączenia z rankingiem — widać postęp z tego urządzenia.',
    levels_back: 'WRÓĆ',
    levels_best: 'Rekord',
    back_again_to_exit: 'Cofnij jeszcze raz, aby wyjść',
    rankings_difficulty: 'Trudność',
    rankings_level: 'Poziom',
    level_placeholder: 'w budowie',
    logo_top: 'UCIECZKA',
    logo_main: 'Z GŁĘBIN',
    loading_title: 'WCZYTYWANIE',
    loading_fonts: 'CZCIONKI',
    loading_textures: 'GRAFIKA LABORATORIUM',
    loading_level: 'PRZYGOTOWANIE ETAPU',

    // Level names and wreck stencil labels
    levelName_level1_laboratorium: 'Podwodne Laboratorium',
    levelName_level2_row_oceaniczny: 'Rów Oceaniczny',
    levelName_level3_rafa: 'Rafa Koralowa',
    levelName_level4_statki: 'Strefa Fal i Statków',
    decal_eels: 'ZĘZY',
    decal_engineRoom: 'MASZYNOWNIA',
    decal_deckC: 'POKŁAD C',
    decal_hold2: 'ŁADOWNIA 2',
    decal_bulkhead3: 'GRÓDŹ 3',
    decal_captainCabin: 'KAJUTA KAPITANA',
    decal_deckACrew: 'POKŁAD A — KAJUTY ZAŁOGI',
    decal_mess: 'MESA',
    decal_cabin7: 'KAJUTA 7',
    decal_stairwell: 'KLATKA SCHODOWA',
    decal_bulkheadCorridor: 'KORYTARZ GRODZIOWY',
    decal_officerCabins: 'KAJUTY OFICERSKIE',
    decal_bridge: 'MOSTEK',
    decal_mainDeck: 'POKŁAD GŁÓWNY',
  },
  en: {
    // Start screen
    gameTitle: 'ESCAPE FROM THE DEEP',
    startButton: 'START',
    testHero: 'TESTING',
    playgroundTitle: 'PLAYGROUND',
    playgroundBack: '← MENU',
    playgroundSettings: 'SETTINGS',
    settingDifficulty: 'Difficulty',
    settingSound: 'Sound',
    settingLanguage: 'Language',
    settingGraphics: 'Graphics',
    settingDrawings: 'Drawings',
    graphics_art: 'TARGET',
    graphics_basic: 'BASIC',
    soundOnShort: 'ON',
    soundOffShort: 'OFF',
    setting_music: 'Music',
    setting_sfx: 'Effects',
    setting_vibration: 'Vibration',
    setting_quality: 'Quality',
    quality_high: 'HIGH',
    quality_low: 'LOW',
    languageLabel: 'LANGUAGE',

    // Difficulty
    difficulty_easy_label: 'EASY',
    difficulty_easy_desc: '4 ♥ • Slower hazards • More ink',
    difficulty_normal_label: 'NORMAL',
    difficulty_normal_desc: '3 ♥ • Balanced pace • Standard ink',
    difficulty_hard_label: 'HARD',
    difficulty_hard_desc: '2 ♥ • Fast hazards • Scarce ink',

    // HUD
    hud_depth: 'DEPTH',
    hud_pause: 'PAUSE',
    hud_resume: 'RESUME',
    hud_mainMenu: 'MAIN MENU',

    // Level 1 & scripted events

    // End / Game Over / Victory

    // Placeholder overlay

    // Physics sandbox
    playgroundSandbox: 'PHYSICS SANDBOX',
    settingAimMode: 'Controls',
    aimMode_slingshot: 'SLINGSHOT',
    aimMode_direct: 'POINT',
    sandbox_tools: 'TOOLS',
    sandbox_debug: 'DEBUG',
    sandbox_respawn: 'RESPAWN',
    sandbox_infiniteInk: '∞ INK',
    sandbox_god: 'GOD MODE',
    sandbox_slow: 'SLOW ×0.25',
    sandbox_nextSection: 'SECTION ▸',
    sandbox_pause: 'PAUSE',
    sandbox_hint_slingshot: 'Drag anywhere and release — you shoot the opposite way',
    sandbox_hint_direct: 'Drag toward where you want to swim and release',
    sandbox_keys: 'D debug • R respawn • 1–0 sections • I ink • G god • T slow • P pause • . frame • M controls • V greybox • F perf • Q quality',
    sandbox_dead: 'OUT OF STAMINA — back to checkpoint',
    sandbox_finish: 'FINISH!',
    sandbox_section_start: 'START • sticky floor and walls',
    sandbox_section_ledges: 'ZIG-ZAG LEDGES • aiming from walls',
    sandbox_section_glass: 'GLASS • bounces, no ink refill',
    sandbox_section_bounce: 'BOUNCE PADS • launch along the normal',
    sandbox_section_shrimps: 'SHRIMP SHAFT • mid-water shots + slow-mo',
    sandbox_section_forces: 'FORCE ZONES • bubbles, current, vortex',
    sandbox_section_hazards: 'HAZARDS • spikes and a telegraphed laser',
    sandbox_section_enemies: 'ENEMIES • knockback and invulnerability',
    sandbox_section_tunnel: 'TUNNELLING TEST • 1250 px/s into 4 px glass',
    sandbox_section_finish: 'FINISH',
    // Levels
    level1_keys: 'D debug • R restart at checkpoint • 1–6 sections • 7 before the chase • I ink • G god • T slow • P pause • M controls • V greybox • F perf • Q quality',
    level2_keys: 'D debug • R restart at checkpoint • 1–2 sections • 5 main deck • L darkness • I ink • G god • T slow • P pause • M controls • V greybox • F perf • Q quality',
    level_checkpoint: 'CHECKPOINT',
    level_fail_caught: 'THE BULKHEADS CAUGHT YOU! — back to checkpoint',
    playgroundStudio: 'ART STUDIO',
    playgroundBugTests: 'TEST CHECKLIST',
    lab_keys: 'D debug • R respawn • 1–9 sections • B blackout • I ink • G god • T slow • P pause • M controls • V greybox • F perf • Q quality',
    lab_blackout: 'BLACKOUT',
    lab_section_jets: 'BUBBLE JETS • constant and pulsing columns',
    lab_section_membranes: 'MEMBRANES • elastic bounces, angled too',
    lab_section_wires: 'LIVE WIRES • hanging, gate, pendulum',
    lab_section_nets: 'NET ARMS • blind the sensor with an ink cloud',
    lab_section_clamps: 'VENT SHAFT • jet and lock clamps',
    lab_section_blackout: 'BLACKOUT • light circle around the player',
    lab_section_chase: 'MINI CHASE • closing bulkheads',
    lab_section_machines: 'MACHINE HALL • a group sensor shuts the arms and suction down',
    lab_section_platforms: 'MOVING PLATFORMS • a horizontal and a vertical shuttle, ride along',
    lab_section_finish: 'FINISH',
    level2_complete: 'STAGE 2 COMPLETE!',
    level2_fail_caught: 'THE MORAY CAUGHT YOU!',
    level2_section_abyss: 'THE ABYSS',
    level2_section_wreck: 'WRECK OF THE ABYSS CONVOY',
    level2_fail_crushed: 'THE WRECK TOPPLED WITH YOU!',
    level2_fail_collapsed: 'THE WRECK CAVED IN — YOU DID NOT GET OUT IN TIME!',
    level2_secret_found: "Secret: the captain's log",
    level2_abyss_fall: 'The abyss threw you back',
    level2_rotate_phone: 'Turn your phone sideways',
    level2_rotate_back: 'Turn your phone upright again',
    level3_keys: 'D debug • R restart at checkpoint • 1–5 sections • L darkness • I ink • G god • T slow • P pause • M controls • V greybox • F perf • Q quality',
    level3_complete: 'STAGE 3 COMPLETE!',
    level3_fail_caught: 'CAUGHT BY THE MORAY!',
    level3_section_lair: "THE MORAY'S LAIR",
    level3_section_rocks: 'THE CRAGS',
    level3_section_garden: 'THE LIVING GARDEN',
    level3_section_currents: 'THE CURRENTS',
    level3_section_gate: 'REEF GATE',
    level_tip_morayBurrow: 'The moray attacks light. Shoot and keep moving — it strikes where the flash was!',
    level_tip_morayRoof: 'Lure it into the glowing crack: the moray strikes where your shot flashed. Shoot inside the dashed circle and get away!',
    level_tip_morayGlow: 'Stand still and you glow brighter and brighter. Move!',
    level_tip_morayAir: 'The next crack is too far from any ledge. Leap beside it and shoot again in mid-flight — the pufferfish will bounce you.',
    level_tip_morayFlip: 'Gravity pulls up! One crack left, in the middle of the roof. Shoot as you pass it.',
    level_tip_bubbleWater: 'Bubbles carry you up: in them you fall to the ceiling and cling there.',
    level_tip_puffer: 'A pufferfish swells when you come near or flash beside it. Bounce off it before it shrinks.',
    level_tip_clam: 'Sit in the clam: it trembles, then throws you where the dots show.',
    level_tip_turtle: 'The turtle swims up and down. Ride it, leap to a ledge before an urchin, then catch it again.',
    level_tip_stream: 'A river! The current carries you up. Before the red, leap through a window in the reef into the other current.',
    level3_secret_found: 'Pearl found!',
    reef_keys: 'D debug • R respawn • 1–2 sections • L darkness • I ink • G god • T slow • P pause • M controls • V greybox • F perf • Q quality',
    reef_section_arena: 'ARENA • lure the moray into three cracks',
    reef_section_finish: 'FINISH',
    level_tip_shoal: 'Those little lights are the lures of deep-sea fish — and every fish bites. An ink flash scatters them and puts the lights out, but the fish are still there, unseen.',
    level_tip_river: 'An underwater river! Heavy, salty water flows along the bottom and drags everything sideways. "Down" is now where the current flows.',
    level_tip_chimney: 'A rock chimney: the walls are slick, only the small knobs hold. One bad jump and you fall all the way to its bottom.',
    level_tip_valve: 'The hatch is shut. Grab the valve wheel and hold on for a moment — the wheel turns and opens the hatch.',
    level_tip_isopod: 'Red legs mean a walking worm (an isopod) — do not touch it from the side. Hit its back: it curls into a ball and you bounce off it. An ink flash chases it away.',
    level_tip_sting: 'Small jellyfish sting — do not touch them or you lose health. An ink flash shot next to one slows it for a moment.',
    level_tip_restart: 'Stuck, or fell into a bad place? This ↻ button (in the circle) takes you back to your last checkpoint with full health and ink.',
    level_tip_hook: 'The hooks on chains swing. Grab a hook and shoot off when it swings toward the next one — its momentum adds to your jump. Fall too far and you return to your last hold.',
    level_tip_skylight: 'The bridge windows lead out onto the deck. Hit the glass twice, hard.',
    level_tip_shrimp: 'Shrimp refill your ink — grab them on the way. When the ink runs out you cannot shoot off any more and you start to fall.',
    level_tip_ink: 'Ink is your stock of shots (the bar on screen). Every shot uses some. Clinging to a wall or a jellyfish refills it, and shrimp give more. When the ink runs out you cannot fling yourself and start to fall.',
    level_tip_jelly: 'A giant jellyfish is a living lift: its bell holds you and refills your ink. Mind the stinging tentacles underneath.',
    level_tip_inkFlash: 'It is dark here. Shoot some ink — the flash lights up the area for a moment and shows the next ledges.',
    level_tip_angler: 'A golden glow in the dark is an anglerfish lure. Keep away — or shoot ink next to it: it stuns the fish for a moment.',
    level1_complete: 'STAGE 1 COMPLETE!',
    fail_title_caught: 'THE BULKHEADS CAUGHT YOU!',
    fail_title_hp: 'OUT OF STRENGTH',
    fail_retry: 'TRY AGAIN',
    fail_checkpoint: 'checkpoint',
    level1_section_quarantine: 'QUARANTINE',
    level1_section_aquariums: 'AQUARIUM COLUMN',
    level1_section_filtration: 'FILTRATION TOWER',
    'level1_section_machine-hall': 'MACHINE HALL',
    level1_section_lockdown: 'LOCKDOWN HUB',
    level1_section_shaft: 'VENTILATION SHAFT',
    // Level 1: wall signs and status screens
    level1_sign_airlock: 'AIRLOCK',
    level1_sign_exit: 'PURGE // EXT',
    level1_sign_feed: 'FEED',
    level1_panel_nominal: 'NOMINAL',
    level1_panel_anomaly: 'ANOMALY',
    level1_panel_breach_sector_1: 'BREACH — SECTOR 1',
    level1_panel_alert: 'ALERT',
    level1_panel_no_signal: 'NO SIGNAL',
    level1_panel_lockdown: 'LOCKDOWN',
    level1_panel_lockdown_initiated: 'LOCKDOWN INITIATED',
    level1_panel_purge: 'PURGE',
    level1_panel_pressure_surge: 'PRESSURE SURGE',
    level1_panel_high_voltage: 'HIGH VOLTAGE',
    level1_panel_airlock_cycle: 'AIRLOCK CYCLE',
    level1_panel_machine_hall: 'MACHINE HALL',
    level1_panel_emergency_power: 'EMERGENCY POWER',
    level_hint_first_shot: 'Drag and release to fling yourself',
    level_tip_liftCall: 'The lift has no power. Shoot right next to the sensor by the ledge — the ink shorts it and the lift starts running.',
    level_tip_sensor: 'This red sensor controls every net arm in this part of the lab. Shoot right next to it — the ink blinds it and the arms shut down.',
    tip_continue: 'TAP TO CONTINUE',
    sensor_tripped: 'SENSOR BLINDED — MACHINES OFFLINE',
    view_mode_art: 'Graphics: target',
    view_mode_greybox: 'Graphics: basic',
    complete_time: 'Time',
    complete_record: 'NEW RECORD!',
    complete_best: 'Best',
    complete_no_record: 'started mid-level — no record',
    complete_secrets: 'secrets',
    complete_jumps: 'Jumps',
    complete_shrimps: 'Shrimps',
    complete_hits: 'Hits',
    complete_next: 'NEXT',
    complete_replay: 'REPLAY',
    reward_title: 'NEW SKIN!',
    reward_equip: 'WEAR IT NOW',
    reward_later: 'LATER',
    skin_locked_level1: 'Finish Stage 1',
    skin_locked_level2: 'Finish Stage 2',
    skin_locked_level3: 'Finish Stage 3',

    // Player name and ranking
    nick_label: 'PLAYER',
    nick_change: 'CHANGE',
    nick_dialog_title: "Who's playing?",
    nick_dialog_title_change: 'Switch player',
    nick_dialog_hint: 'Enter your nickname. No password: your scores and progress are saved under it.',
    nick_placeholder: 'Your nickname',
    nick_confirm: 'PLAY',
    nick_cancel: 'CANCEL',
    nick_error: 'Nickname: 2 to 16 characters (letters, digits, space, _ . -)',
    ranking_title: 'RANKING',
    ranking_loading: 'Loading the ranking…',
    ranking_error: 'Cannot reach the ranking',
    ranking_retry: 'RETRY',
    ranking_empty: 'Nobody has finished this level yet',
    rankings_button: 'RANKINGS',
    rankings_title: 'Rankings',
    rankings_close: 'CLOSE',
    levels_title: 'CHOOSE A LEVEL',
    levels_locked: 'Locked',
    levels_locked_hint: 'Finish the previous level',
    levels_soon: 'Coming soon',
    levels_checking: 'Checking the ranking…',
    levels_offline: 'No connection to the ranking — showing progress from this device.',
    levels_back: 'BACK',
    levels_best: 'Best',
    back_again_to_exit: 'Press back again to leave',
    rankings_difficulty: 'Difficulty',
    rankings_level: 'Level',
    level_placeholder: 'under construction',
    logo_top: 'ESCAPE FROM',
    logo_main: 'THE DEEP',
    loading_title: 'LOADING',
    loading_fonts: 'FONTS',
    loading_textures: 'LAB GRAPHICS',
    loading_level: 'PREPARING THE STAGE',

    // Level names and wreck stencil labels
    levelName_level1_laboratorium: 'Underwater Laboratory',
    levelName_level2_row_oceaniczny: 'Ocean Trench',
    levelName_level3_rafa: 'Coral Reef',
    levelName_level4_statki: 'Shipwreck Graveyard',
    decal_eels: 'EELS',
    decal_engineRoom: 'ENGINE ROOM',
    decal_deckC: 'DECK C',
    decal_hold2: 'HOLD 2',
    decal_bulkhead3: 'BULKHEAD 3',
    decal_captainCabin: "CAPTAIN'S CABIN",
    decal_deckACrew: 'DECK A — CREW QUARTERS',
    decal_mess: 'MESS',
    decal_cabin7: 'CABIN 7',
    decal_stairwell: 'STAIRWELL',
    decal_bulkheadCorridor: 'BULKHEAD CORRIDOR',
    decal_officerCabins: "OFFICERS' CABINS",
    decal_bridge: 'BRIDGE',
    decal_mainDeck: 'MAIN DECK',
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.pl;

type LanguageListener = (lang: LanguageId) => void;
const listeners = new Set<LanguageListener>();

function loadSavedLanguage(): LanguageId {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'pl' || raw === 'en') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'pl';
}

let currentLanguage: LanguageId = loadSavedLanguage();

export function getLanguage(): LanguageId {
  return currentLanguage;
}

function setLanguage(lang: LanguageId): void {
  if (currentLanguage === lang) return;
  currentLanguage = lang;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage access errors
  }
  for (const listener of listeners) {
    listener(lang);
  }
}

export function toggleLanguage(): LanguageId {
  const next: LanguageId = currentLanguage === 'pl' ? 'en' : 'pl';
  setLanguage(next);
  return next;
}

export function onLanguageChange(listener: LanguageListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Keys defined for a language (tests check that both languages define the same set). */
export function translationKeys(lang: LanguageId): string[] {
  return Object.keys(TRANSLATIONS[lang]);
}

/** Text in a given language without switching the current one. */
export function translate(lang: LanguageId, key: TranslationKey): string {
  return (TRANSLATIONS[lang] as Record<string, string>)[key];
}

export function t(key: TranslationKey): string {
  return TRANSLATIONS[currentLanguage][key];
}

/** Text for a key if it is one, otherwise the text itself (level data may hold either). */
export function tText(textOrKey: string): string {
  return textOrKey in TRANSLATIONS[currentLanguage] ? t(textOrKey as TranslationKey) : textOrKey;
}

/** Text of a station status screen: translated by its English text, falling back to it. */
export function stationPanelText(panel: string): string {
  return tText(`level1_panel_${panel.replace(/[^A-Z0-9]+/g, '_').toLowerCase()}`).replace(/^level1_panel_.*$/, panel);
}

/** Display name of a level: translated by id, falling back to its metadata name. */
export function getLevelName(id: string, fallback: string): string {
  const key = `levelName_${id.replace(/-/g, '_')}`;
  return key in TRANSLATIONS[currentLanguage] ? t(key as TranslationKey) : fallback;
}

export function getDifficultyLabel(id: DifficultyId): string {
  return t(`difficulty_${id}_label` as TranslationKey);
}

export function getDifficultyDescription(id: DifficultyId): string {
  return t(`difficulty_${id}_desc` as TranslationKey);
}
