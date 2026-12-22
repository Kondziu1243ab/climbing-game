import { describe, expect, it } from 'vitest';
import { installPlatform } from '../install';

describe('install steps', () => {
  it('fit the device', () => {
    expect(installPlatform('Mozilla/5.0 (Linux; Android 13; SM-G781B)', 5)).toBe('android');
    expect(installPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', 5)).toBe('ios');
    expect(installPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe('ios');
    expect(installPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe('desktop');
  });
});
