import type { Level1Data, ShrimpDef, SurfaceRectDef } from './types';

/**
 * Complete Level 1 route layout (0 -> 15,000 px | 3000 m -> 2000 m).
 * Follows strict fairness rules:
 *  - SAFE_STICKY wall within <= 280 px from every point
 *  - 28 shrimps total (4 + 6 + 7 + 5 + 6)
 *  - 0-shrimp completable
 */
export function createLevel1Data(): Level1Data {
  const surfaces: SurfaceRectDef[] = [
    // Floor below tank
    { id: 'floor', x: 0, altBottom: -120, w: 450, h: 120, type: 'SAFE_STICKY' },

    // --- SECTION 1: 0 - 2,250 px (width 320 px: x = 65..385) ---
    { id: 's1_left', x: 0, altBottom: 0, w: 65, h: 2250, type: 'SAFE_STICKY' },
    { id: 's1_right', x: 385, altBottom: 0, w: 65, h: 2250, type: 'SAFE_STICKY' },

    // Tank walls (center x = 165..285)
    { id: 'tank_l', x: 165, altBottom: 0, w: 14, h: 150, type: 'NON_STICKY' },
    { id: 'tank_r', x: 271, altBottom: 0, w: 14, h: 150, type: 'NON_STICKY' },
    { id: 'tank_floor', x: 165, altBottom: -10, w: 120, h: 26, type: 'SAFE_STICKY' },

    // Alternating filter ledges (350 - 1,200 px) teaching 45-70 deg shots
    { id: 's1_ledge_1', x: 65, altBottom: 420, w: 55, h: 28, type: 'SAFE_STICKY' },
    { id: 's1_ledge_2', x: 330, altBottom: 660, w: 55, h: 28, type: 'SAFE_STICKY' },
    { id: 's1_ledge_3', x: 65, altBottom: 910, w: 55, h: 28, type: 'SAFE_STICKY' },
    { id: 's1_ledge_4', x: 330, altBottom: 1120, w: 55, h: 28, type: 'SAFE_STICKY' },

    // Center island at 1,850 - 2,080 px (130 px clear each side)
    { id: 's1_island', x: 195, altBottom: 1930, w: 60, h: 130, type: 'SAFE_STICKY' },

    // --- SECTION 2: 2,250 - 6,000 px (width 340 px: x = 55..395) ---
    // 2,250 - 3,200: Left wall has 300 px armored glass NON_STICKY, right is SAFE_STICKY
    { id: 's2_l1', x: 0, altBottom: 2250, w: 55, h: 350, type: 'SAFE_STICKY' },
    { id: 's2_l_glass', x: 0, altBottom: 2600, w: 55, h: 320, type: 'NON_STICKY' },
    { id: 's2_l2', x: 0, altBottom: 2920, w: 55, h: 1680, type: 'SAFE_STICKY' },
    { id: 's2_r1', x: 395, altBottom: 2250, w: 55, h: 2350, type: 'SAFE_STICKY' },

    // Center island opposite glass at 2,650 px
    { id: 's2_mid_1', x: 205, altBottom: 2660, w: 46, h: 160, type: 'SAFE_STICKY' },

    // 4,600 - 6,000: Vertical fork island (Left safe vs Right fast)
    { id: 's2_fork_l', x: 0, altBottom: 4600, w: 55, h: 1400, type: 'SAFE_STICKY' },
    { id: 's2_fork_mid', x: 215, altBottom: 4650, w: 40, h: 1200, type: 'SAFE_STICKY' },
    { id: 's2_fork_r_glass', x: 395, altBottom: 4600, w: 55, h: 950, type: 'NON_STICKY' },
    { id: 's2_fork_r_top', x: 395, altBottom: 5550, w: 55, h: 450, type: 'SAFE_STICKY' },

    // --- SECTION 3: 6,000 - 9,750 px (width 300-360 px) ---
    { id: 's3_l1', x: 0, altBottom: 6000, w: 65, h: 2500, type: 'SAFE_STICKY' },
    { id: 's3_r1', x: 385, altBottom: 6000, w: 65, h: 2500, type: 'SAFE_STICKY' },
    // Pump block shelves
    { id: 's3_pump_1', x: 65, altBottom: 6550, w: 50, h: 40, type: 'SAFE_STICKY' },
    { id: 's3_pump_2', x: 335, altBottom: 7350, w: 50, h: 40, type: 'SAFE_STICKY' },
    // 8,500 - 9,750: Pressure equalization chamber (360 px wide: x = 45..405)
    { id: 's3_l2', x: 0, altBottom: 8500, w: 45, h: 1250, type: 'SAFE_STICKY' },
    { id: 's3_r2', x: 405, altBottom: 8500, w: 45, h: 1250, type: 'SAFE_STICKY' },

    // --- SECTION 4: 9,750 - 12,300 px (width 280-320 px) ---
    // 9,750 - 11,100: Mixed zone with glass panels
    { id: 's4_l1', x: 0, altBottom: 9750, w: 70, h: 450, type: 'SAFE_STICKY' },
    { id: 's4_l_glass', x: 0, altBottom: 10200, w: 70, h: 350, type: 'NON_STICKY' },
    { id: 's4_l2', x: 0, altBottom: 10550, w: 70, h: 1450, type: 'SAFE_STICKY' },

    { id: 's4_r1', x: 380, altBottom: 9750, w: 70, h: 750, type: 'SAFE_STICKY' },
    { id: 's4_r_glass', x: 380, altBottom: 10500, w: 70, h: 350, type: 'NON_STICKY' },
    { id: 's4_r2', x: 380, altBottom: 10850, w: 70, h: 1150, type: 'SAFE_STICKY' },

    // 12,000 - 12,300: Safe Pocket Checkpoint (width 300 px: x = 75..375)
    { id: 's4_cp_l', x: 0, altBottom: 12000, w: 75, h: 300, type: 'SAFE_STICKY' },
    { id: 's4_cp_r', x: 375, altBottom: 12000, w: 75, h: 300, type: 'SAFE_STICKY' },

    // --- SECTION 5: 12,300 - 15,000 px (Main Vent Shaft, width 290 px: x = 80..370) ---
    { id: 's5_left', x: 0, altBottom: 12300, w: 80, h: 3100, type: 'SAFE_STICKY' },
    { id: 's5_right', x: 370, altBottom: 12300, w: 80, h: 3100, type: 'SAFE_STICKY' },
  ];

  const jets: Level1Data['jets'] = [
    // Section 1: Safe onboarding vertical jet
    { id: 'j1', x: 225, alt: 1220, width: 62, length: 360, angleDeg: 0, mode: 'continuous' },

    // Section 3: Vertical & angled bubble jets + pulsing pair
    { id: 'j2', x: 165, alt: 7150, width: 60, length: 340, angleDeg: 18, mode: 'continuous' },
    { id: 'j3', x: 290, alt: 7750, width: 60, length: 340, angleDeg: -15, mode: 'continuous' },
    { id: 'j4', x: 145, alt: 8650, width: 64, length: 320, angleDeg: 0, mode: 'pulsing', phaseOffsetS: 0 },
    { id: 'j5', x: 305, alt: 9050, width: 64, length: 320, angleDeg: 0, mode: 'pulsing', phaseOffsetS: 1.9 },

    // Section 4: Cascade continuous jet
    { id: 'j6', x: 225, alt: 11380, width: 64, length: 350, angleDeg: 0, mode: 'continuous' },

    // Section 5: Chase boost jets every ~500 px + final purge jet
    { id: 'j7', x: 225, alt: 12580, width: 66, length: 330, angleDeg: 0, mode: 'continuous' },
    { id: 'j8', x: 185, alt: 13680, width: 64, length: 330, angleDeg: 14, mode: 'continuous' },
    { id: 'j9', x: 225, alt: 14680, width: 70, length: 360, angleDeg: 0, mode: 'continuous' },
  ];

  const membranes: Level1Data['membranes'] = [
    // Section 3: Pinball 45 deg pair over horizontal cables
    { id: 'm1', cx: 125, alt: 6180, w: 92, h: 18, angleDeg: 45 },
    { id: 'm2', cx: 325, alt: 6520, w: 92, h: 18, angleDeg: -45 },
    // Section 4: Bounce cascade
    { id: 'm3', cx: 130, alt: 11180, w: 88, h: 18, angleDeg: 40 },
    { id: 'm4', cx: 320, alt: 11680, w: 88, h: 18, angleDeg: -40 },
    // Section 5: Chase angled pads
    { id: 'm5', cx: 130, alt: 13160, w: 86, h: 18, angleDeg: 42 },
    { id: 'm6', cx: 320, alt: 14220, w: 86, h: 18, angleDeg: -42 },
  ];

  const nets: Level1Data['nets'] = [
    // Section 2: First net on right wall (3,350 px), then alternating pair (4,000-4,600)
    { id: 'n1', side: 'right', wallX: 395, alt: 3350, reach: 96, idleDurationS: 2.2, phaseOffsetS: 0 },
    { id: 'n2', side: 'left', wallX: 55, alt: 4020, reach: 96, idleDurationS: 2.0, phaseOffsetS: 0 },
    { id: 'n3', side: 'right', wallX: 395, alt: 4380, reach: 96, idleDurationS: 2.0, phaseOffsetS: 1.9 },
    // Left safe fork net
    { id: 'n4', side: 'left', wallX: 55, alt: 5250, reach: 90, idleDurationS: 2.1, phaseOffsetS: 0.6 },
    // Section 3: Equalization chamber nets
    { id: 'n5', side: 'left', wallX: 45, alt: 8850, reach: 100, idleDurationS: 2.0, phaseOffsetS: 0.3 },
    { id: 'n6', side: 'right', wallX: 405, alt: 9320, reach: 100, idleDurationS: 2.0, phaseOffsetS: 2.1 },
    // Section 4: Mixed zone alternating net
    { id: 'n7', side: 'right', wallX: 380, alt: 10320, reach: 98, idleDurationS: 1.9, phaseOffsetS: 0.9 },
  ];

  const cables: Level1Data['cables'] = [
    // Section 1: First warning cable under center island (130 px free each side)
    { id: 'c1', variant: 'hanging', x1: 225, alt1: 1930, x2: 225, alt2: 1835 },
    // Section 2: Right fast fork cable
    { id: 'c2', variant: 'spanned', x1: 255, alt1: 5220, x2: 395, alt2: 5220 },
    // Section 3: Spanned cables above pinball membranes & above jet
    { id: 'c3', variant: 'spanned', x1: 165, alt1: 6360, x2: 295, alt2: 6360 },
    { id: 'c4', variant: 'hanging', x1: 225, alt1: 7650, x2: 225, alt2: 7540 },
    { id: 'c5', variant: 'spanned', x1: 150, alt1: 8240, x2: 300, alt2: 8290 },
    // Section 4: Max 2 pendulum cables (±20 deg)
    { id: 'c6', variant: 'pendulum', x1: 225, alt1: 10180, x2: 225, alt2: 10065, phaseOffsetS: 0 },
    { id: 'c7', variant: 'pendulum', x1: 225, alt1: 10850, x2: 225, alt2: 10735, phaseOffsetS: 1.4 },
    // Section 5: Single cable with generous safe window
    { id: 'c8', variant: 'hanging', x1: 225, alt1: 13520, x2: 225, alt2: 13420, safeDurationS: 2.1 },
  ];

  const clamps: Level1Data['clamps'] = [
    { id: 'cl1', alt: 12960, leftWallX: 80, rightWallX: 370, phaseOffsetS: 0 },
    { id: 'cl2', alt: 13620, leftWallX: 80, rightWallX: 370, phaseOffsetS: 1.1 },
    { id: 'cl3', alt: 14420, leftWallX: 80, rightWallX: 370, phaseOffsetS: 0.5 },
  ];

  // Exactly 28 shrimps: 4 + 6 + 7 + 5 + 6 = 28
  const shrimps: ShrimpDef[] = [
    // Section 1 (4)
    { id: 'sh1', x: 165, alt: 520, section: 1 },
    { id: 'sh2', x: 225, alt: 760, section: 1 },
    { id: 'sh3', x: 275, alt: 1010, section: 1 },
    { id: 'sh4', x: 225, alt: 1580, section: 1 },

    // Section 2 (6)
    { id: 'sh5', x: 115, alt: 2660, section: 2 },
    { id: 'sh6', x: 115, alt: 2860, section: 2 },
    { id: 'sh7', x: 225, alt: 3720, section: 2 },
    { id: 'sh8', x: 135, alt: 5150, section: 2 },
    { id: 'sh9', x: 325, alt: 5000, section: 2 },
    { id: 'sh10', x: 325, alt: 5450, section: 2 },

    // Section 3 (7)
    { id: 'sh11', x: 225, alt: 6300, section: 3 },
    { id: 'sh12', x: 225, alt: 6720, section: 3 },
    { id: 'sh13', x: 185, alt: 7360, section: 3 },
    { id: 'sh14', x: 285, alt: 7920, section: 3 },
    { id: 'sh15', x: 225, alt: 8380, section: 3 },
    { id: 'sh16', x: 145, alt: 8920, section: 3 },
    { id: 'sh17', x: 305, alt: 9380, section: 3 },

    // Section 4 (5 — includes 2 in safe pocket at 12,000-12,300)
    { id: 'sh18', x: 225, alt: 10420, section: 4 },
    { id: 'sh19', x: 225, alt: 10960, section: 4 },
    { id: 'sh20', x: 225, alt: 11560, section: 4 },
    { id: 'sh21', x: 165, alt: 12130, section: 4 },
    { id: 'sh22', x: 285, alt: 12180, section: 4 },

    // Section 5 (6)
    { id: 'sh23', x: 225, alt: 12780, section: 5 },
    { id: 'sh24', x: 225, alt: 13080, section: 5 },
    { id: 'sh25', x: 225, alt: 13400, section: 5 },
    { id: 'sh26', x: 225, alt: 13880, section: 5 },
    { id: 'sh27', x: 225, alt: 14300, section: 5 },
    { id: 'sh28', x: 225, alt: 14780, section: 5 },
  ];

  const feedPipes: Level1Data['feedPipes'] = [
    { id: 'fp1', x: 65, alt: 520, side: 'left' },
    { id: 'fp2', x: 395, alt: 2860, side: 'right' },
    { id: 'fp3', x: 65, alt: 6720, side: 'left' },
    { id: 'fp4', x: 75, alt: 12130, side: 'left' },
  ];

  return {
    surfaces,
    jets,
    membranes,
    nets,
    cables,
    clamps,
    shrimps,
    feedPipes,
  };
}
