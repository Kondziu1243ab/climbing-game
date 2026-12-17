import { describe, expect, it } from 'vitest';
import { ViewSlots } from '../viewSlots';

const view = () => ({ visible: true });

describe('ViewSlots', () => {
  it('shows the greybox of a slot that has no art yet, in both modes', () => {
    const slots = new ViewSlots('art');
    const grey = view();
    slots.register('hazards', 'greybox', grey);
    expect(grey.visible).toBe(true);
    expect(slots.shown('hazards')).toBe('greybox');
    slots.setMode('greybox');
    expect(grey.visible).toBe(true);
  });

  it('switches between greybox and art where art exists', () => {
    const slots = new ViewSlots('art');
    const grey = view();
    const art = view();
    slots.register('surfaces', 'greybox', grey);
    slots.register('surfaces', 'art', art);
    expect([grey.visible, art.visible]).toEqual([false, true]);
    expect(slots.toggle()).toBe('greybox');
    expect([grey.visible, art.visible]).toEqual([true, false]);
    expect(slots.toggle()).toBe('art');
    expect([grey.visible, art.visible]).toEqual([false, true]);
  });

  it('handles several views per look and slots independently', () => {
    const slots = new ViewSlots('greybox');
    const greyA = view();
    const greyB = view();
    const art = view();
    const doors = view();
    slots.register('hazards', 'greybox', greyA, greyB);
    slots.register('hazards', 'art', art);
    slots.register('doors', 'greybox', doors);
    expect([greyA.visible, greyB.visible, art.visible, doors.visible]).toEqual([true, true, false, true]);
    slots.setMode('art');
    expect([greyA.visible, greyB.visible, art.visible, doors.visible]).toEqual([false, false, true, true]);
    expect(slots.hasArt('hazards')).toBe(true);
    expect(slots.hasArt('doors')).toBe(false);
  });
});
