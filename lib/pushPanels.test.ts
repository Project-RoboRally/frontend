/**
 * @author August
 */

import { describe, expect, it } from 'vitest';

import { isPanelPush, pushPanelSlots } from './pushPanels';
import type { AnimationCue, BoardElement, BoardRobot } from '@/types/board';

const panel = (registers: number[]): BoardElement[] => [
  { type: 'PUSH_PANEL', pushDirection: 'NORTH', registers },
];

function robot(username: string, x: number, y: number): BoardRobot {
  return { username, color: 'RED', x, y, orientation: 'NORTH' } as BoardRobot;
}

function push(register: number, robots: string[], origin = { x: 2, y: 3 }): AnimationCue {
  return { type: 'PUSH', afterStep: 0, register, origin, robots };
}

describe('pushPanelSlots', () => {
  it('marks the registers the backend sends, not a fixed 1-3-5 or 2-4 set', () => {
    expect(pushPanelSlots([1, 2])).toEqual([
      { register: 1, active: true },
      { register: 2, active: true },
      { register: 3, active: false },
      { register: 4, active: false },
      { register: 5, active: false },
    ]);
  });

  it('puts the classic sets on the same slots as the printed art', () => {
    const activeSlots = (registers: number[]) =>
      pushPanelSlots(registers).flatMap((slot, index) => (slot.active ? [index] : []));
    expect(activeSlots([1, 3, 5])).toEqual([0, 2, 4]);
    expect(activeSlots([2, 4])).toEqual([1, 3]);
  });
});

describe('isPanelPush', () => {
  const ada = robot('ada', 2, 3);

  it('is a panel push when the pushed robot stands on a panel firing this register', () => {
    // cue.register counts from 0, so register index 2 is the panel's register 3
    expect(isPanelPush(push(2, ['ada']), panel([1, 3, 5]), [ada])).toBe(true);
  });

  it('ignores a panel that does not fire in this register', () => {
    expect(isPanelPush(push(1, ['ada']), panel([1, 3, 5]), [ada])).toBe(false);
  });

  it('ignores a robot pushing another robot from a panel space', () => {
    const bob = robot('bob', 2, 2);
    expect(isPanelPush(push(2, ['bob']), panel([1, 3, 5]), [ada, bob])).toBe(false);
  });

  it('ignores other cues and spaces without a panel', () => {
    expect(isPanelPush({ ...push(2, ['ada']), type: 'TELEPORT' }, panel([3]), [ada])).toBe(false);
    expect(isPanelPush(push(2, ['ada']), [], [ada])).toBe(false);
    expect(isPanelPush(undefined, panel([3]), [ada])).toBe(false);
  });
});
