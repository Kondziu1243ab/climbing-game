---
name: playground-testing
description: >-
  Workflow for using, extending, and verifying the interactive Dev Playground
  in Ucieczka z Głębin. Use when implementing or debugging hero animations,
  slingshot physics, force zones, obstacles, enemies, or level biomes and
  needing isolated visual or browser verification.
---

# Game Playground Workflow

Use [HeroPlaygroundScene.ts](file:///c:/dev/climbing-game/src/ui/HeroPlaygroundScene.ts) as the isolated testbed whenever implementing or tuning gameplay mechanics in **Ucieczka z Głębin**.

## Accessing the Playground

- **Via UI:** Click the small `TEST HERO` button in the top-left corner of [StartScreenScene.ts](file:///c:/dev/climbing-game/src/ui/StartScreenScene.ts).
- **Via URL Deep-Links** (parsed in [main.ts](file:///c:/dev/climbing-game/src/main.ts)):
  - `?scene=playground` — opens the Playground directly.
  - `&tab=hero|physics|levels` — opens directly on a specific Inspector tab (`BOHATER`, `FIZYKA`, or `POZIOMY`).
  - `&state=IDLE_TANK|ATTACHED|AIMING|SWIMMING|HURT_KNOCKBACK|TRAPPED_IN_NET|FINALE` — triggers an initial hero animation state.
  - `&dark=1` — enables deep-trench darkness overlay on load.
  - `&zoom=2` — enables `2x` close-up camera zoom on load.
  - `?level=level1-laboratorium|level2-row-oceaniczny|level3-rafa|level4-statki` — jumps straight to a level scene.

## Built-in Test Modes (Inspector Tabs)

1. **`BOHATER` (Hero & Animations):**
   - Triggers all core and stage-specific states (`IDLE_TANK`, `ATTACHED`, `AIMING`, `SWIMMING`, `HURT_KNOCKBACK`, `TRAPPED_IN_NET`, `FINALE`).
   - Overrides eye expressions (`calm`, `focused`, `wide`, `worried`, `hurt_x`, `scared`, `surprised`, `warm`).
   - Tests diegetic ink levels (`100%`, `50%`, `25% !`, `0%`, `INF`) and VFX (`SHRIMP +45`, `BOUNCE`, `ELECTRIC`).
   - Toggles Fair Arcade Hitboxes (`16 px` physics, `11 px` hurtbox, `24 px` pickup), trench darkness, and `2x` zoom.
2. **`FIZYKA` (Physics & Force Zones):**
   - Toggles directional and radial/vortex force zones (`PRĄD BĄBLI`, `PRĄD BOCZNY`, `WIR WODNY`, `WYPORNOŚĆ FAL`).
   - Applies live physics tuning presets on `PhysicsWorld` (`STANDARD`, `CIĘŻKA WODA`, `NISKI OPÓR`, `SUPER PROCA`) and exposes real-time speed/force telemetry.
3. **`POZIOMY` (Biomes & Level Jump):**
   - Applies biome lighting & environmental physics presets matching Stages 1–4 directly inside the test chamber.
   - Launches any level scene registered in [LevelManager.ts](file:///c:/dev/climbing-game/src/levels/LevelManager.ts).

## Extending the Playground for New Features

When adding a new mechanic, enemy, hazard, or level feature:

1. **Keep core logic decoupled:** Put reusable entity/mechanic code in its module (`src/hero/`, `src/physics/`, `src/levels/.../`), not hardcoded inside the Playground.
2. **Expose a test station or preset:** Add a spawn/preset/toggle in `HeroPlaygroundScene.ts` (under the matching Inspector tab or a new tab if needed) so the feature can be triggered immediately without playing from `3000 m`.
3. **Preserve clean teardown:** Always kill any GSAP tweens and clear `PhysicsWorld` force zones in `onExit()`.

## Verification Checklist

1. Run `npm run build` (`tsc --noEmit && vite build`) and confirm zero TypeScript or bundler errors.
2. Open the dev server at `?scene=playground&tab=<relevant_tab>` in a browser and check:
   - Zero console or page errors.
   - Expected physics trajectory, hitboxes, state transitions, and VFX render cleanly on both desktop (`>= 820 px`) and mobile portrait (`<= 450 px`).
   - `← MENU` returns cleanly to `StartScreenScene`.
