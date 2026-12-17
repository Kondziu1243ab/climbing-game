import { FillGradient, Graphics } from 'pixi.js';

export interface ShrimpGraphicOptions {
  withAura?: boolean;
  scale?: number;
}

/**
 * Draws a detailed, stylized bioluminescent deep-sea shrimp centered around (0, 0),
 * facing right. Uses PixiJS v8 Graphics + FillGradient.
 */
export function drawShrimpGraphic(
  gfx: Graphics,
  options: ShrimpGraphicOptions = {},
): Graphics {
  const { withAura = true, scale = 1 } = options;

  if (scale !== 1) {
    gfx.scale.set(scale);
  }

  // Soft bioluminescent aura behind the shrimp
  if (withAura) {
    const auraGrad = new FillGradient({
      type: 'radial',
      center: { x: 0, y: 0 },
      innerRadius: 2,
      outerCenter: { x: 0, y: 0 },
      outerRadius: 18,
      textureSpace: 'global',
      colorStops: [
        { offset: 0, color: 'rgba(255, 158, 125, 0.38)' },
        { offset: 0.55, color: 'rgba(251, 113, 133, 0.16)' },
        { offset: 1, color: 'rgba(56, 189, 248, 0)' },
      ],
    });
    gfx.circle(0, 0, 18).fill(auraGrad);
  }

  // Body gradient (warm coral top to rich rose belly)
  const bodyGrad = new FillGradient({
    type: 'linear',
    start: { x: 0, y: -7 },
    end: { x: 0, y: 7 },
    textureSpace: 'global',
    colorStops: [
      { offset: 0, color: 0xffcbb3 },
      { offset: 0.42, color: 0xff8c69 },
      { offset: 1, color: 0xe11d48 },
    ],
  });

  // Tail fan (3 overlapping blades at back-left)
  gfx
    .moveTo(-6.5, 2)
    .quadraticCurveTo(-13.5, -4, -15.5, -1.5)
    .quadraticCurveTo(-13.5, 1.5, -6.5, 3)
    .closePath()
    .fill(0xf43f5e)
    .stroke({ width: 0.9, color: 0xffe2b8, alpha: 0.75 });

  gfx
    .moveTo(-6.5, 2.5)
    .quadraticCurveTo(-14.5, 1.5, -16, 4.5)
    .quadraticCurveTo(-12.5, 6, -6.5, 3.8)
    .closePath()
    .fill(0xfb7185)
    .stroke({ width: 0.9, color: 0xffe2b8, alpha: 0.75 });

  gfx
    .moveTo(-6, 3.2)
    .quadraticCurveTo(-12.5, 6, -13.5, 8.5)
    .quadraticCurveTo(-9.5, 8.2, -5.5, 4.5)
    .closePath()
    .fill(0xff9e7d)
    .stroke({ width: 0.8, color: 0xffe2b8, alpha: 0.65 });

  // Delicate swimmeret legs (pleopods) & walking legs
  gfx
    .moveTo(4.5, 3.5)
    .quadraticCurveTo(5.5, 7.5, 3.5, 9.5)
    .moveTo(2, 4)
    .quadraticCurveTo(2.5, 8, 0.5, 9.8)
    .moveTo(-0.5, 4.2)
    .quadraticCurveTo(-0.8, 7.8, -2.5, 9.2)
    .moveTo(-3, 4)
    .quadraticCurveTo(-3.8, 7, -5.2, 8.2)
    .stroke({ width: 1.1, color: 0xffb499, cap: 'round', alpha: 0.9 });

  // Curved C-shaped shrimp body with pointed rostrum (front-right)
  gfx
    .moveTo(11.5, -1.2) // Rostrum tip
    .quadraticCurveTo(8, -4.5, 3.5, -5.4) // Carapace top
    .bezierCurveTo(-1.5, -6, -6.5, -3.5, -7.5, 2.2) // Abdomen curve to tail base
    .quadraticCurveTo(-5.5, 4.6, -2.5, 4.4) // Lower abdomen
    .quadraticCurveTo(2.5, 4.4, 6.8, 2.4) // Thorax underside
    .quadraticCurveTo(9.2, 0.8, 11.5, -1.2) // Underside of rostrum
    .closePath()
    .fill(bodyGrad)
    .stroke({ width: 1.25, color: 0xffe2b8, join: 'round' });

  // Overlapping shell segment lines
  gfx
    .moveTo(2.2, -5.2)
    .quadraticCurveTo(1.2, 0, 2.5, 4)
    .moveTo(-1.4, -5.1)
    .quadraticCurveTo(-2.6, -0.5, -1.2, 4.2)
    .moveTo(-4.6, -3.5)
    .quadraticCurveTo(-5.8, 0.2, -4.3, 4.1)
    .stroke({ width: 1, color: 0xfff1d6, alpha: 0.55, cap: 'round' });

  // Glossy dorsal highlight
  gfx
    .moveTo(7.2, -2.6)
    .quadraticCurveTo(2.5, -4.4, -2.5, -3.2)
    .stroke({ width: 1.3, color: 0xffffff, alpha: 0.45, cap: 'round' });

  // Long sweeping antennae
  gfx
    .moveTo(9.5, -1.6)
    .bezierCurveTo(13, -7.5, 4, -12, -4, -9.5)
    .moveTo(9.8, -0.5)
    .bezierCurveTo(15, -3.5, 16.5, 2, 12.5, 5.5)
    .stroke({ width: 0.95, color: 0xffe2b8, alpha: 0.85, cap: 'round' });

  // Expressive glossy eye with specular dot
  gfx
    .circle(6.5, -1.5, 1.7)
    .fill(0x0f172a)
    .stroke({ width: 0.6, color: 0xffe2b8, alpha: 0.7 })
    .circle(6.9, -2, 0.6)
    .fill(0xffffff);

  return gfx;
}
