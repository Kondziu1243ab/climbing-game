import { Container } from 'pixi.js';
import type { Collider } from '../../physics/types';
import type { ChaseArt } from '../../render/contracts/chaseArt';
import type { HazardArt, HazardKind } from '../../render/contracts/hazardArt';
import type { SurfacesArt } from '../../render/contracts/surfacesArt';
import type { ViewSlots } from '../../render/looks/viewSlots';
import type { WorldBand } from '../../render/looks/worldBand';
import type { DoorArt } from '../../render/contracts/doorArt';
import type { DoorsView } from '../../render/world/DoorsView';
import type { GreyboxWorldView } from '../../render/world/GreyboxWorldView';
import type { HazardsGreyboxView } from '../../render/world/HazardsGreyboxView';

const NO_HAZARD_KINDS: ReadonlySet<HazardKind> = new Set();

/**
 * Holds the art looks a level installs (surfaces, hazards, doors, chase) next to the greybox
 * views and drives them: layers, the per-frame update, resets and teardown. The greybox draws
 * everything that has no art view, and everything when the `V` look is greybox.
 */
export class ArtHost {
  /** Layers in the world, in the order the scene stacks them. */
  public readonly surfacesLayer = new Container({ label: 'surfaces-art' });
  public readonly doorLayer = new Container({ label: 'doors-art' });
  public readonly hazardsUnlit = new Container({ label: 'hazards-art' });
  public readonly hazardsLit = new Container({ label: 'hazards-art-lit' });

  private surfaces: SurfacesArt | null = null;
  private chase: ChaseArt | null = null;
  private readonly hazards: HazardArt[] = [];
  private hazardKinds: ReadonlySet<HazardKind> = NO_HAZARD_KINDS;
  private readonly doors: DoorArt[] = [];

  constructor(private readonly views: ViewSlots) {}

  /** The art look of the bulkhead chase, for the world layer list. */
  public get chaseWorld(): Container | null {
    return this.chase?.world ?? null;
  }

  /** Gives the level its art look of solids and membranes (the `surfaces` slot). */
  public useSurfaces(view: SurfacesArt): void {
    this.surfaces = view;
    this.surfacesLayer.addChild(view.container);
    this.views.register('surfaces', 'art', this.surfacesLayer);
  }

  /** Gives some hazard kinds their art look (plan 03, K). */
  public useHazards(view: HazardArt): void {
    this.hazards.push(view);
    this.hazardKinds = new Set(this.hazards.flatMap((a) => a.kinds));
    this.hazardsUnlit.addChild(view.unlit);
    this.hazardsLit.addChild(view.lit);
  }

  /** Gives one door its art look (plan 03, L7); the other doors keep the greybox. */
  public useDoor(art: DoorArt): void {
    this.doors.push(art);
    this.doorLayer.addChild(art.view);
  }

  public useChase(view: ChaseArt): void {
    this.chase = view;
  }

  /** The `chase` art slot is registered when the scene enters (the world layers exist by then). */
  public registerChase(): void {
    if (this.chase) this.views.register('chase', 'art', this.chase.world);
  }

  public pulsePad(collider: Collider): void {
    this.surfaces?.pulsePad(collider);
  }

  public setDoorOpen(id: string, open: boolean, instant: boolean): void {
    for (const art of this.doors) if (art.doorId === id) art.setOpen(open, instant);
  }

  /** A respawn: surfaces, hazards and the chase return to their start look. */
  public reset(): void {
    this.surfaces?.reset();
    for (const art of this.hazards) art.reset();
    this.chase?.reset();
  }

  /** A script restart: door art returns to its initial look. */
  public resetDoors(): void {
    for (const art of this.doors) art.reset();
  }

  public update(
    worldDt: number,
    band: WorldBand,
    reduced: boolean,
    greybox: { worldView: GreyboxWorldView; hazardsGreybox: HazardsGreyboxView; doorsView: DoorsView },
  ): void {
    const { worldView, hazardsGreybox, doorsView } = greybox;
    if (this.surfaces && this.views.shown('surfaces') === 'art') this.surfaces.update(worldDt, band);
    // Kinds with an art view are drawn by it in the art look; the greybox draws the rest.
    const hazardArt = this.views.mode === 'art' && this.hazards.length > 0;
    hazardsGreybox.skip = hazardArt ? this.hazardKinds : NO_HAZARD_KINDS;
    worldView.setCovered(hazardsGreybox.skip);
    this.hazardsUnlit.visible = hazardArt;
    this.hazardsLit.visible = hazardArt;
    if (hazardArt) for (const art of this.hazards) art.update(worldDt, band, reduced);
    const doorArt = this.views.mode === 'art';
    this.doorLayer.visible = doorArt;
    for (const art of this.doors) doorsView.setHidden(art.doorId, doorArt);
  }

  /** The chase art updates after the greybox chase view (same frame order as before). */
  public updateChase(worldDt: number, band: WorldBand, reduced: boolean): void {
    if (this.chase && this.views.shown('chase') === 'art') this.chase.update(worldDt, band, reduced);
  }

  public destroy(): void {
    this.surfaces?.destroy();
    for (const art of this.hazards) art.destroy();
    for (const art of this.doors) art.destroy();
    this.chase?.destroy();
  }
}
