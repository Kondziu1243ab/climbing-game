import type { AnimClock } from '../../anim/AnimClock';
import type { Engine } from '../../engine/Engine';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import { HazardSoundTracker } from '../../game/hazardSounds';
import type { LevelDef } from '../../game/level/LevelDef';
import type { ViewSlots } from '../../render/looks/viewSlots';
import type { WorldBand } from '../../render/looks/worldBand';
import { BlackoutOverlay } from '../../render/world/BlackoutOverlay';
import { ChaseView } from '../../render/world/ChaseView';
import { DoorsView } from '../../render/world/DoorsView';
import { GreyboxWorldView } from '../../render/world/GreyboxWorldView';
import { HazardsGreyboxView } from '../../render/world/HazardsGreyboxView';
import type { ArtHost } from './ArtHost';

/**
 * The shared world views every gameplay scene has: level geometry, hazards and doors in the
 * greybox look (always playable, key `V`), the lab blackout, the bulkhead chase and the hazard
 * sound tracker. A level's art views register next to them through `ArtHost`.
 */
export class GreyboxWorld {
  public readonly worldView: GreyboxWorldView;
  public readonly hazards: HazardsGreyboxView;
  /** Script-driven doors (tank lid, shaft bulkhead, valve). */
  public readonly doors: DoorsView;
  /** Lab blackout: darkness with a light circle around the player; lit hazards stay visible. */
  public readonly blackout: BlackoutOverlay;
  public readonly chase: ChaseView | null;
  /** Phase changes of nearby timed hazards → sound hooks. */
  public readonly sounds: HazardSoundTracker;

  constructor(
    level: LevelDef,
    private readonly runtime: GameplayRuntime,
    clock: AnimClock,
    sectionName: (index: number) => string,
  ) {
    this.worldView = new GreyboxWorldView(
      level,
      runtime.padColliders,
      runtime.pulsing,
      runtime.shrimps,
      runtime.enemies,
      (_id, index) => `${(index + 1) % 10} · ${sectionName(index)}`,
    );
    this.worldView.groupOnline = (group) => !runtime.isGroupOffline(group);
    this.hazards = new HazardsGreyboxView(runtime);
    this.doors = new DoorsView(level.doors ?? [], clock);
    this.blackout = new BlackoutOverlay(clock);
    this.chase = runtime.chase ? new ChaseView(runtime.chase) : null;
    this.sounds = new HazardSoundTracker(runtime);
  }

  /** Registers the greybox look of each slot; the channel water is backdrop until a level's art replaces it (J2). */
  public register(views: ViewSlots): void {
    views.register('backdrop', 'greybox', this.worldView.channel);
    views.register('surfaces', 'greybox', this.worldView.surfaces);
    views.register('hazards', 'greybox', this.hazards.unlit, this.hazards.lit);
    views.register('doors', 'greybox', this.doors);
    if (this.chase) views.register('chase', 'greybox', this.chase.world);
  }

  /**
   * Per frame. Zones, shrimps and enemies animate in the greybox view in both looks; art views of
   * currents and shrimps (K8) cover them in the art look.
   */
  public update(engine: Engine, views: ViewSlots, art: ArtHost, worldDt: number, band: WorldBand, reduced: boolean, debugVisible: boolean): void {
    const pos = this.runtime.player.body.position;
    for (const hazard of this.sounds.update(pos.y)) engine.audio.playSfx(hazard.sound);
    this.worldView.update(worldDt);
    // Cyclic bulkheads run on their own (no script action): follow the runtime, warn, sound.
    for (const door of this.runtime.cyclicDoors) {
      const open = !door.collider.enabled;
      if (this.doors.isOpen(door.id) !== open) {
        this.doors.setOpen(door.id, open);
        art.setDoorOpen(door.id, open, false);
        if (Math.abs(door.collider.shape.kind === 'rect' ? door.collider.shape.y - pos.y : 0) < 700) engine.audio.playSfx(open ? 'airlock_door' : 'bulkhead_slam');
      }
      this.doors.setWarning(door.id, door.timeline.phase === 'telegraph' ? door.timeline.progress : null);
    }
    art.update(worldDt, band, reduced, { worldView: this.worldView, hazardsGreybox: this.hazards, doorsView: this.doors });
    if (views.shown('hazards') === 'greybox') this.hazards.update(worldDt, debugVisible, band);
    this.blackout.sync(pos.x, pos.y);
    this.chase?.update(worldDt, pos.y);
    art.updateChase(worldDt, band, reduced);
  }

  public layout(width: number, height: number): void {
    this.chase?.layout(width, height);
  }

  public destroy(): void {
    this.worldView.destroy();
    this.hazards.destroy();
    this.doors.destroy();
    this.blackout.destroy();
    this.chase?.destroy();
  }
}
