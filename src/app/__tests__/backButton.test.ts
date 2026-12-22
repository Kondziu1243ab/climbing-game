import { describe, expect, it } from 'vitest';
import { dispatchBack, onBackClose } from '../backButton';

describe('the phone\'s back button', () => {
  it('closes the newest window first, then asks the scene', () => {
    const log: string[] = [];
    const offA = onBackClose(() => log.push('a'));
    const offB = onBackClose(() => log.push('b'));
    const scene = () => (log.push('scene'), false);
    dispatchBack(scene);
    offB();
    dispatchBack(scene);
    offA();
    expect(dispatchBack(scene)).toBe(false);
    expect(log).toEqual(['b', 'a', 'scene']);
  });
});
