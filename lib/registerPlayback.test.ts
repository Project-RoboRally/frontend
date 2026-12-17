/**
 * Verifies action order and timing across register boundaries, including cards
 * that share a board pose and laser volleys that follow board movement.
 *
 * @Author Matthias
 */
import { expect, it } from 'vitest';
import type { AnimationCue, Board, PlayedCard } from '@/types/board';
import { registerPlayback } from './registerPlayback';

function played(instruction: string, firstStep: number, stepCount: number): PlayedCard {
  return { username: 'p', card: { type: 'PROGRAMMING', instruction }, firstStep, stepCount };
}

it('plays a multi-step card in one second and preserves stationary cards across register boundaries', () => {
  const board: Board = {
    width: 4,
    height: 1,
    robots: [],
    spaces: [],
    steps: [[], [], [], []],
    registers: [
      { register: 0, cards: [played('MOVE_3', 0, 3), played('POWER_UP', 3, 0)] },
      { register: 1, cards: [played('ENERGY_ROUTINE', 3, 0)] },
    ],
  };
  const frames = registerPlayback(board, [
    { register: 0, afterStep: 3 },
    { register: 1, afterStep: 4 },
  ]);
  expect(frames.map((f) => f.card?.card.instruction ?? (f.laser ? 'laser' : 'board'))).toEqual([
    'MOVE_3',
    'MOVE_3',
    'MOVE_3',
    'POWER_UP',
    'laser',
    'ENERGY_ROUTINE',
    'board',
    'laser',
  ]);
  expect(frames.map((f) => f.pose)).toEqual([0, 1, 2, 2, 2, 2, 3, 3]);
  expect(frames.slice(0, 3).reduce((sum, f) => sum + f.duration, 0)).toBeCloseTo(1000);
  expect(frames.slice(3).every((f) => f.duration === 1000)).toBe(true);
});

it('plays the fall, groups the damage cards, and hides the robot until it reboots', () => {
  const cue = (type: AnimationCue['type'], afterStep: number): AnimationCue => ({
    type,
    afterStep,
    register: 0,
    robots: ['p'],
  });
  const board: Board = {
    width: 4,
    height: 1,
    robots: [],
    spaces: [],
    steps: [[], []],
    playbackRegisters: [
      { register: 0, cards: [{ ...played('MOVE_1', 0, 2), firstCue: 0, cueCount: 4 }] },
    ],
    animation: [cue('FALL', 1), cue('DAMAGE', 1), cue('DAMAGE', 1), cue('REBOOT', 2)],
  };
  const frames = registerPlayback(board, []);
  expect(frames.map((frame) => [frame.pose, frame.cue?.type, frame.hiddenRobots])).toEqual([
    [0, 'FALL', []],
    [0, 'DAMAGE', ['p']],
    [1, 'REBOOT', []],
  ]);
  expect(frames[1].cue?.robots).toEqual(['p', 'p']);
});

it('uses only the current batch and plays stationary cards before the lasers', () => {
  const board: Board = {
    width: 4,
    height: 1,
    robots: [],
    spaces: [],
    steps: [[]],
    registers: [{ register: 0, cards: [played('MOVE_3', 0, 1)] }],
    playbackRegisters: [
      {
        register: 1,
        cards: [
          { ...played('POWER_UP', 0, 0), firstCue: 0, cueCount: 0 },
          { ...played('MOVE_2', 0, 1), firstCue: 0, cueCount: 1 },
        ],
      },
    ],
    animation: [
      { type: 'TELEPORT', afterStep: 1, register: 1, robots: ['p'] },
      { type: 'BOARD_LASERS', afterStep: 1, register: 1, robots: [] },
      { type: 'ROBOT_LASERS', afterStep: 1, register: 1, robots: ['p'] },
    ],
  };
  const frames = registerPlayback(board, []);
  expect(
    frames.map((frame) => [frame.pose, frame.card?.card.instruction, frame.cue?.type]),
  ).toEqual([
    [-1, 'POWER_UP', undefined],
    [0, 'MOVE_2', 'TELEPORT'],
    [0, undefined, 'BOARD_LASERS'],
    [0, undefined, 'ROBOT_LASERS'],
  ]);
  expect(frames.filter((frame) => frame.laser).map((frame) => frame.duration)).toEqual([1000, 450]);
  expect(frames.reduce((elapsed, frame) => elapsed + frame.duration, 0)).toBe(2900);
});
