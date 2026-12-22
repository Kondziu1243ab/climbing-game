import { gsap } from 'gsap';

/**
 * Kills every tween of each target. Use it instead of `gsap.killTweensOf([a, b])`: given a list,
 * GSAP does not kill a tween that has not rendered yet and animates only one of the listed targets,
 * and that tween then reads a display object that has already been destroyed.
 */
export function killTweens(targets: readonly object[]): void {
  for (const target of targets) gsap.killTweensOf(target);
}
