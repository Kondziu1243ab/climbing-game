import { Assets, CanvasSource, Texture } from 'pixi.js';
import armoredGlassUrl from '../../../assets/level1/armored-glass-tile.png';
import bounceMembraneUrl from '../../../assets/level1/bounce-membrane.png';
import bubbleNozzleUrl from '../../../assets/level1/bubble-nozzle.png';
import cableElectrodeTipUrl from '../../../assets/level1/cable-electrode-tip.png';
import cableJunctionBoxUrl from '../../../assets/level1/cable-junction-box.png';
import captureNetHeadUrl from '../../../assets/level1/capture-net-head.png';
import captureNetHousingUrl from '../../../assets/level1/capture-net-housing.png';
import captureNetShaftUrl from '../../../assets/level1/capture-net-shaft.png';
import labPipeUrl from '../../../assets/level1/lab-pipe-tile.png';
import sluiceClampUrl from '../../../assets/level1/sluice-clamp.png';
import specimenTankUrl from '../../../assets/level1/specimen-tank.png';
import steelPlateUrl from '../../../assets/level1/steel-plate-tile.png';

let bubbleTexture: Texture | null = null;
let glowDiscTexture: Texture | null = null;
let moteTexture: Texture | null = null;
let steelPlateTexture: Texture | null = null;
let glassTexture: Texture | null = null;
let displacementTexture: Texture | null = null;
let godRayTexture: Texture | null = null;

let loadedSteelTexture: Texture | null = null;
let loadedGlassTexture: Texture | null = null;
let loadedPipeTexture: Texture | null = null;
let loadedSpecimenTankTexture: Texture | null = null;
let loadedBounceMembraneTexture: Texture | null = null;
let loadedBubbleNozzleTexture: Texture | null = null;
let loadedCaptureNetHeadTexture: Texture | null = null;
let loadedCaptureNetHousingTexture: Texture | null = null;
let loadedCaptureNetShaftTexture: Texture | null = null;
let loadedSluiceClampTexture: Texture | null = null;
let loadedCableJunctionBoxTexture: Texture | null = null;
let loadedCableElectrodeTipTexture: Texture | null = null;
let loadPromise: Promise<void> | null = null;

/**
 * Preloads the external PNG sprite/tile set for Stage 1 via PixiJS Assets.
 * Safe to call multiple times; resolves once all textures are cached.
 */
export function loadLabTextures(): Promise<void> {
  if (loadPromise) return loadPromise;

  loadPromise = Assets.load<Texture>([
    steelPlateUrl,
    armoredGlassUrl,
    labPipeUrl,
    specimenTankUrl,
    bounceMembraneUrl,
    bubbleNozzleUrl,
    captureNetHeadUrl,
    captureNetHousingUrl,
    captureNetShaftUrl,
    sluiceClampUrl,
    cableJunctionBoxUrl,
    cableElectrodeTipUrl,
  ])
    .then((res) => {
      const steel = res[steelPlateUrl];
      if (steel) {
        steel.source.addressMode = 'repeat';
        loadedSteelTexture = steel;
      }
      const glass = res[armoredGlassUrl];
      if (glass) {
        glass.source.addressMode = 'repeat';
        loadedGlassTexture = glass;
      }
      const pipe = res[labPipeUrl];
      if (pipe) {
        pipe.source.addressMode = 'repeat';
        loadedPipeTexture = pipe;
      }
      const tank = res[specimenTankUrl];
      if (tank) {
        loadedSpecimenTankTexture = tank;
      }
      loadedBounceMembraneTexture = res[bounceMembraneUrl] ?? null;
      loadedBubbleNozzleTexture = res[bubbleNozzleUrl] ?? null;
      loadedCaptureNetHeadTexture = res[captureNetHeadUrl] ?? null;
      loadedCaptureNetHousingTexture = res[captureNetHousingUrl] ?? null;
      const netShaft = res[captureNetShaftUrl];
      if (netShaft) {
        netShaft.source.addressMode = 'repeat';
        loadedCaptureNetShaftTexture = netShaft;
      }
      loadedSluiceClampTexture = res[sluiceClampUrl] ?? null;
      loadedCableJunctionBoxTexture = res[cableJunctionBoxUrl] ?? null;
      loadedCableElectrodeTipTexture = res[cableElectrodeTipUrl] ?? null;
    })
    .catch((err) => {
      console.warn('[LabTextures] Failed to preload PNG textures, using procedural fallback:', err);
    });

  return loadPromise;
}

export function getLoadedLabPipeTexture(): Texture | null {
  return loadedPipeTexture;
}

export function getLoadedLabSpecimenTankTexture(): Texture | null {
  return loadedSpecimenTankTexture;
}

export function getLoadedBounceMembraneTexture(): Texture | null {
  return loadedBounceMembraneTexture;
}

export function getLoadedBubbleNozzleTexture(): Texture | null {
  return loadedBubbleNozzleTexture;
}

export function getLoadedCaptureNetHeadTexture(): Texture | null {
  return loadedCaptureNetHeadTexture;
}

export function getLoadedCaptureNetHousingTexture(): Texture | null {
  return loadedCaptureNetHousingTexture;
}

export function getLoadedCaptureNetShaftTexture(): Texture | null {
  return loadedCaptureNetShaftTexture;
}

export function getLoadedSluiceClampTexture(): Texture | null {
  return loadedSluiceClampTexture;
}

export function getLoadedCableJunctionBoxTexture(): Texture | null {
  return loadedCableJunctionBoxTexture;
}

export function getLoadedCableElectrodeTipTexture(): Texture | null {
  return loadedCableElectrodeTipTexture;
}

/**
 * Returns a cached procedural glossy bubble texture (32x32 @2x = 16x16 logical px)
 * for ParticleContainer and bubble jets.
 */
export function getLabBubbleTexture(): Texture {
  if (bubbleTexture) return bubbleTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = 16;
    const cy = 16;
    const r = 13;

    const grad = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, r);
    grad.addColorStop(0, 'rgba(224, 242, 254, 0.35)');
    grad.addColorStop(0.7, 'rgba(125, 211, 252, 0.16)');
    grad.addColorStop(1, 'rgba(186, 230, 253, 0.85)');

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.stroke();

    // Specular crescent highlight
    ctx.beginPath();
    ctx.arc(cx - 4.2, cy - 4.2, 3.2, Math.PI * 0.9, Math.PI * 1.65);
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.stroke();
  }

  bubbleTexture = new Texture({
    source: new CanvasSource({ resource: canvas, resolution: 2 }),
  });
  return bubbleTexture;
}

/**
 * Returns a cached soft radial glow disc texture (64x64 @2x = 32x32 logical px)
 * intended for tinting + additive blending.
 */
export function getLabGlowDiscTexture(): Texture {
  if (glowDiscTexture) return glowDiscTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.32, 'rgba(255, 255, 255, 0.55)');
    grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.14)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }

  glowDiscTexture = new Texture({
    source: new CanvasSource({ resource: canvas, resolution: 2 }),
  });
  return glowDiscTexture;
}

/**
 * Returns a cached soft particle mote texture (16x16 @2x = 8x8 logical px)
 * for suspended underwater dust / marine snow / sparks.
 */
export function getLabMoteTexture(): Texture {
  if (moteTexture) return moteTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.35)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 16);
  }

  moteTexture = new Texture({
    source: new CanvasSource({ resource: canvas, resolution: 2 }),
  });
  return moteTexture;
}

/**
 * Returns a cached seamless brushed-steel plate texture (128x128 @2x = 64x64 logical px)
 * for SAFE_STICKY walls and industrial platforms.
 */
export function getLabSteelPlateTexture(): Texture {
  if (loadedSteelTexture) return loadedSteelTexture;
  if (steelPlateTexture) return steelPlateTexture;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep naval steel base
    ctx.fillStyle = '#182b3c';
    ctx.fillRect(0, 0, size, size);

    // Subtle vertical tonal gradient per tile
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, 'rgba(82, 183, 216, 0.08)');
    grad.addColorStop(0.5, 'rgba(15, 30, 44, 0.0)');
    grad.addColorStop(1, 'rgba(4, 10, 18, 0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Brushed metal horizontal micro-streaks (deterministic pseudo-random)
    for (let i = 0; i < 90; i++) {
      const y = (i * 17) % size;
      const x = (i * 37) % size;
      const len = 18 + ((i * 23) % 44);
      const bright = i % 3 === 0;
      ctx.fillStyle = bright ? 'rgba(148, 210, 235, 0.045)' : 'rgba(4, 10, 18, 0.12)';
      ctx.fillRect(x, y, len, 1);
      if (x + len > size) {
        ctx.fillRect(0, y, (x + len) - size, 1);
      }
    }

    // Subtle 64x64 industrial plate seam lines
    ctx.strokeStyle = 'rgba(6, 14, 22, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(2, 3);
    ctx.lineTo(size - 3, 3);
    ctx.moveTo(3, 2);
    ctx.lineTo(3, size - 3);
    ctx.stroke();

    // Subtle corner rivets
    const rivets = [
      [10, 10],
      [size - 10, 10],
      [10, size - 10],
      [size - 10, size - 10],
    ];
    for (const [rx, ry] of rivets) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(82, 183, 216, 0.25)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(rx + 0.6, ry + 0.6, 2.2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(3, 8, 14, 0.5)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }

  const source = new CanvasSource({
    resource: canvas,
    resolution: 2,
    addressMode: 'repeat',
  });
  steelPlateTexture = new Texture({ source });
  return steelPlateTexture;
}

/**
 * Returns a cached seamless armored-glass texture (128x128 @2x = 64x64 logical px)
 * for NON_STICKY glass barriers.
 */
export function getLabGlassTexture(): Texture {
  if (loadedGlassTexture) return loadedGlassTexture;
  if (glassTexture) return glassTexture;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(14, 116, 144, 0.26)';
    ctx.fillRect(0, 0, size, size);

    // Soft diagonal refraction bands (wrapped seamlessly)
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.16)';
    ctx.lineWidth = 10;
    for (let offset = -size; offset <= size * 2; offset += 64) {
      ctx.beginPath();
      ctx.moveTo(offset, 0);
      ctx.lineTo(offset + size, size);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 3;
    for (let offset = -size + 18; offset <= size * 2; offset += 64) {
      ctx.beginPath();
      ctx.moveTo(offset, 0);
      ctx.lineTo(offset + size, size);
      ctx.stroke();
    }
  }

  const source = new CanvasSource({
    resource: canvas,
    resolution: 2,
    addressMode: 'repeat',
  });
  glassTexture = new Texture({ source });
  return glassTexture;
}

/**
 * Returns a seamless smooth wave displacement map (128x128) for underwater
 * DisplacementFilter shimmer.
 */
export function getLabDisplacementTexture(): Texture {
  if (displacementTexture) return displacementTexture;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const tau = Math.PI * 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const nx = (x / size) * tau;
        const ny = (y / size) * tau;
        const vx =
          Math.sin(nx * 2 + ny) * 0.5 +
          Math.cos(nx * 3 - ny * 2) * 0.3 +
          Math.sin(nx + ny * 3) * 0.2;
        const vy =
          Math.cos(ny * 2 - nx) * 0.5 +
          Math.sin(ny * 3 + nx * 2) * 0.3 +
          Math.cos(ny - nx * 3) * 0.2;
        const idx = (y * size + x) * 4;
        data[idx] = Math.round(128 + vx * 60);
        data[idx + 1] = Math.round(128 + vy * 60);
        data[idx + 2] = 128;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const source = new CanvasSource({
    resource: canvas,
    addressMode: 'repeat',
  });
  displacementTexture = new Texture({ source });
  return displacementTexture;
}

/**
 * Returns a soft volumetric god-ray texture (128x256 @2x = 64x128 logical px)
 * with smooth horizontal bell-curve falloff and vertical attenuation.
 */
export function getLabGodRayTexture(): Texture {
  if (godRayTexture) return godRayTexture;

  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(w, h);
    const data = img.data;
    for (let y = 0; y < h; y++) {
      const ty = y / (h - 1);
      // Fade in quickly at top, attenuate smoothly toward bottom
      const vFade = Math.min(1, ty * 6) * Math.pow(1 - ty, 1.45);
      for (let x = 0; x < w; x++) {
        const tx = (x / (w - 1)) * 2 - 1; // -1..1
        const hFade = Math.pow(Math.max(0, 1 - tx * tx), 2.2);
        const alpha = Math.round(255 * vFade * hFade);
        const idx = (y * w + x) * 4;
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = alpha;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const source = new CanvasSource({
    resource: canvas,
    resolution: 2,
  });
  godRayTexture = new Texture({ source });
  return godRayTexture;
}
