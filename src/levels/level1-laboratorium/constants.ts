import { PHYSICS_CONSTANTS } from '../../physics/constants';

/**
 * Tuning constants, section thresholds, and color palettes for
 * Stage 1: Podwodne Laboratorium (3000 m -> 2000 m).
 */
export const LEVEL1_CONSTANTS = {
  WORLD_WIDTH: PHYSICS_CONSTANTS.WORLD_WIDTH, // 450 px
  HEIGHT_PX: 15000,
  DEPTH_START_M: 3000,
  DEPTH_END_M: 2000,
  DEPTH_SCALE: 15, // px per meter

  CHECKPOINT_ALTITUDE: 12000, // 2200 m (safe pocket before Section 5)
  CHASE_TRIGGER_ALTITUDE: 12450,
  CHASE_START_BULKHEAD_ALTITUDE: 12000,
  EXIT_VALVE_ALTITUDE: 15000,

  // Section boundaries in altitudePx (altitudePx = -y)
  SECTIONS: {
    S1_END: 2250,
    S2_END: 6000,
    S3_END: 9750,
    S4_END: 12300,
    S5_END: 15000,
  },

  // Narrative triggers in altitudePx
  TRIGGERS: {
    SCIENTIST_NOTICE: 600,
    WARNING_STATE: 2400,
    ALARM_STATE: 9800,
    LOCKDOWN_BUTTON: 12150,
  },

  // Obstacles & Force Zones
  JET_ACCEL: 1150,
  JET_LATERAL_CENTERING: 1.8,
  JET_PULSE_OFF_S: 1.4,
  JET_PULSE_TELEGRAPH_S: 0.7,
  JET_PULSE_ACTIVE_S: 1.8,

  BOUNCE_SPEED: 780,
  BOUNCE_COOLDOWN_S: 0.12,

  NET_IDLE_S: 2.0,
  NET_TELEGRAPH_S: 0.7,
  NET_EXTEND_S: 0.18,
  NET_ACTIVE_S: 0.8,
  NET_RETRACT_S: 0.35,

  CABLE_SAFE_S: 1.6,
  CABLE_TELEGRAPH_S: 0.85,
  CABLE_ACTIVE_S: 0.95,
  CABLE_HAZARD_RADIUS: 26,
  CABLE_VISUAL_GLOW_RADIUS: 34,

  MIN_TELEGRAPH_S: 0.7,

  // Bulkhead chase & Sluice Clamps (Section 5)
  BULKHEAD_BASE_SPEED: 135,
  BULKHEAD_MAX_SPEED: 165,
  BULKHEAD_MERCY_SPEED: 105,
  BULKHEAD_MERCY_DURATION_S: 2.0,
  BULKHEAD_RUBBERBAND_DIST_PX: 700,
  BULKHEAD_WARNING_DIST_PX: 180,
  BULKHEAD_CAMERA_FLOOR_OFFSET_PX: 120,
  BULKHEAD_VISUAL_INTERVAL_PX: 350,

  CLAMP_OPEN_S: 1.5,
  CLAMP_TELEGRAPH_S: 0.9,
  CLAMP_CLOSED_S: 0.7,
  CLAMP_MIN_CLEARANCE_PX: 130,

  // Visual palette
  COLORS: {
    SAFE_STEEL_DARK: 0x26394a,
    SAFE_STEEL_MID: 0x2e6b80,
    SAFE_RIM_CYAN: 0x52b7d8,
    NON_STICKY_GLASS: 0x7adbf0,
    NON_STICKY_FRAME: 0x94a3b8,
    BOUNCE_PAD_MINT: 0x28e0a8,
    BOUNCE_PAD_DARK: 0x0b4f41,
    SHRIMP_CORAL: 0xff9e7d,
    SHRIMP_OUTLINE: 0xffe2b8,
    WARNING_AMBER: 0xfbbf24,
    ALARM_RED: 0xff3b30,
    ELECTRIC_BLUE: 0x7dd3fc,
    ELECTRIC_CORE: 0xf0f9ff,
    HAZARD_YELLOW: 0xffd13b,
    HAZARD_DARK: 0x14181f,
    COPPER_PIPE: 0x354754,
    VALVE_ORANGE: 0xd9822b,
    LAB_COAT_DIM: 0x8ea4b4,
    OCEAN_GLOW: 0x1e7a9c,
  },
} as const;

export interface SectionPalette {
  top: number;
  bottom: number;
  accent: number;
}

export const LEVEL1_SECTION_PALETTES: readonly SectionPalette[] = [
  // Section 1: Cold cyan quarantine (3000 - 2850 m)
  { top: 0x081826, bottom: 0x0d263b, accent: 0x3ae8ff },
  // Section 2: Aquarium lab (2850 - 2600 m)
  { top: 0x091928, bottom: 0x122b40, accent: 0xffae33 },
  // Section 3: Filtration & amber pressure (2600 - 2350 m)
  { top: 0x0b1a26, bottom: 0x152533, accent: 0xffd13b },
  // Section 4: Lockdown alarm (2350 - 2180 m)
  { top: 0x111521, bottom: 0x1c1929, accent: 0xff334b },
  // Section 5: Main vent shaft pursuit (2180 - 2000 m)
  { top: 0x14101a, bottom: 0x070b14, accent: 0xff2442 },
];
