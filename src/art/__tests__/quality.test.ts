import { describe, expect, it } from 'vitest';
import {
  AUTO_OVER_BUDGET_S,
  AUTO_SETTLE_S,
  AUTO_STEPS,
  AutoQuality,
  FRAME_BUDGET_MS,
  nextQuality,
  QUALITY_PRESETS,
  qualitySettings,
} from '../quality';

const run = (auto: AutoQuality, seconds: number, p95: number, step = 0.5) => {
  let changes = 0;
  for (let t = 0; t < seconds - 1e-9; t += step) if (auto.update(step, p95)) changes++;
  return changes;
};

describe('AutoQuality', () => {
  it('stays at the top step while within budget', () => {
    const auto = new AutoQuality();
    expect(run(auto, 60, FRAME_BUDGET_MS)).toBe(0);
    expect(auto.settings).toEqual(QUALITY_PRESETS.high);
  });

  it('steps down after the budget is broken long enough, first the resolution', () => {
    const auto = new AutoQuality();
    expect(run(auto, AUTO_OVER_BUDGET_S - 0.5, 30)).toBe(0);
    expect(run(auto, 0.5, 30)).toBe(1);
    expect(auto.settings.maxResolution).toBe(1.5);
  });

  it('a single good sample resets the countdown', () => {
    const auto = new AutoQuality();
    run(auto, AUTO_OVER_BUDGET_S - 0.5, 30);
    auto.update(0.5, 10);
    expect(run(auto, AUTO_OVER_BUDGET_S - 0.5, 30)).toBe(0);
  });

  it('lets a new step settle, ends at low and never steps back up', () => {
    const auto = new AutoQuality();
    run(auto, AUTO_OVER_BUDGET_S, 40);
    expect(run(auto, AUTO_SETTLE_S, 40)).toBe(0);
    run(auto, 120, 40);
    expect(auto.level).toBe(AUTO_STEPS.length - 1);
    expect(auto.settings).toEqual(QUALITY_PRESETS.low);
    run(auto, 120, 5);
    expect(auto.level).toBe(AUTO_STEPS.length - 1);
    auto.reset();
    expect(auto.level).toBe(0);
  });
});

describe('presets', () => {
  it('fixed presets ignore the auto step', () => {
    const auto = new AutoQuality();
    run(auto, 60, 50);
    expect(qualitySettings('high', auto)).toEqual(QUALITY_PRESETS.high);
    expect(qualitySettings('low', auto)).toEqual(QUALITY_PRESETS.low);
    expect(qualitySettings('auto', auto)).toEqual(auto.settings);
  });

  it('steps only ever get cheaper', () => {
    for (let i = 1; i < AUTO_STEPS.length; i++) {
      expect(AUTO_STEPS[i].maxResolution).toBeLessThanOrEqual(AUTO_STEPS[i - 1].maxResolution);
      expect(AUTO_STEPS[i].particles).toBeLessThanOrEqual(AUTO_STEPS[i - 1].particles);
    }
  });

  it('cycles auto → high → low → auto', () => {
    expect(nextQuality('auto')).toBe('high');
    expect(nextQuality('high')).toBe('low');
    expect(nextQuality('low')).toBe('auto');
  });
});
