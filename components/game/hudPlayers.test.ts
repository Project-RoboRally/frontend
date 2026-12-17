/**
 * Verifies that the opponent HUD reveals only registers reached by playback.
 *
 * @author Matthias
 */
import { expect, it } from 'vitest';
import type { Board } from '@/types/board';
import type { Card, GamePlayer } from '@/types/playerGameState';
import { othersAsHudPlayers } from './hudPlayers';

const card = (instruction: string): Card => ({ instruction, type: 'PROGRAMMING' });

const opponent: GamePlayer = {
  username: 'Opponent',
  robot: { x: 0, y: 0, orientation: 'NORTH', rebootedThisRound: false },
  checkpointsReached: 0,
  energy: 0,
  programSubmitted: true,
  upgrades: [],
  program: [card('MOVE_1'), card('MOVE_2'), card('MOVE_3')],
};

const board: Board = {
  width: 1,
  height: 1,
  spaces: [],
  robots: [],
  registers: [
    {
      register: 0,
      cards: [
        { username: opponent.username, card: card('RIGHT_TURN'), firstStep: 0, stepCount: 1 },
      ],
    },
    {
      register: 2,
      cards: [{ username: opponent.username, card: card('MOVE_BACK'), firstStep: 2, stepCount: 1 }],
    },
  ],
};

function shown(revealedThrough: number, useLiveProgram = true) {
  return othersAsHudPlayers('You', board, [opponent], revealedThrough, useLiveProgram, {})[0]
    .register;
}

it('keeps every card hidden until the first register begins', () => {
  expect(shown(-1).every((slot) => !slot.registerRevealed && slot.registerCard === null)).toBe(
    true,
  );
});

it('keeps earlier cards visible, fills in the current register, and hides later cards', () => {
  expect(shown(0).map((slot) => slot.registerCard?.instruction)).toEqual([
    'RIGHT_TURN',
    undefined,
    undefined,
    undefined,
    undefined,
  ]);
  expect(shown(1).map((slot) => slot.registerCard?.instruction)).toEqual([
    'RIGHT_TURN',
    'MOVE_2',
    undefined,
    undefined,
    undefined,
  ]);
  expect(shown(2)[2].registerCard?.instruction).toBe('MOVE_BACK');
});

it('does not use a live program from a different round during queued playback', () => {
  const registers = shown(1, false);
  expect(registers[0].registerCard?.instruction).toBe('RIGHT_TURN');
  expect(registers[1].registerCard).toBeNull();
  expect(registers[2].registerCard).toBeNull();
});
