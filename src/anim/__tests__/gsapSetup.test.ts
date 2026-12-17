import { describe, expect, it, vi } from 'vitest';

describe('gsapSetup', () => {
  it('registers the project eases', async () => {
    // GSAP installs plugins only where a window exists: give it one before it loads.
    vi.stubGlobal('window', globalThis);
    const { default: gsap } = await import('gsap');
    const { EASES } = await import('../gsapSetup');
    for (const name of Object.values(EASES)) {
      const ease = gsap.parseEase(name);
      expect(typeof ease, name).toBe('function');
      expect(ease(0), name).toBeCloseTo(0, 2);
    }
    // Wiggles come back to rest; the drop and the net end at the target.
    expect(gsap.parseEase(EASES.telegraph)(1)).toBeCloseTo(0, 2);
    expect(gsap.parseEase(EASES.limpDrop)(1)).toBeCloseTo(1, 2);
    // The net ease overshoots past the target before settling.
    const net = gsap.parseEase(EASES.netShoot);
    expect(Math.max(...[0.3, 0.4, 0.5].map((p) => net(p)))).toBeGreaterThan(1);
    expect(net(1)).toBeCloseTo(1);
    vi.unstubAllGlobals();
  });
});
