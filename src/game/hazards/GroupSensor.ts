import type { Vec2 } from '../../physics/types';

export interface GroupSensorDef {
  id: string;
  /** Lens position: put it in a strategic spot the player can reach (a ledge right beside it). */
  pos: Vec2;
  /** Nets and force zones with this `group` shut down when the sensor is blinded. */
  group: string;
}

/**
 * Group sensor (Level 1 extension, `opis-eventow-mechanik.md` §2): one lens watches a whole group
 * of machines. Ink (the cloud every shot leaves at its launch point) shorts it out: every net arm
 * and force zone of its group goes offline until the next restart. Pure logic.
 */
export class GroupSensor {
  public tripped = false;

  constructor(public readonly def: GroupSensorDef) {}

  public get pos(): Vec2 {
    return this.def.pos;
  }

  public get group(): string {
    return this.def.group;
  }

  /** Returns true when this call tripped it (it was still watching). */
  public trip(): boolean {
    if (this.tripped) return false;
    this.tripped = true;
    return true;
  }

  public reset(): void {
    this.tripped = false;
  }
}
