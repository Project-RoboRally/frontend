/**
 * Verifies that the winner and tied checkpoint counts produce the expected places.
 *
 * @author Matthias
 */
import { expect, it } from 'vitest';
import { finalStandings } from './finalStandings';

it('keeps the recorded winner first and ranks the others by checkpoints', () => {
  const players = [
    { username: 'Charlie', checkpointsReached: 2 },
    { username: 'Alice', checkpointsReached: 2 },
    { username: 'Winner', checkpointsReached: 2 },
    { username: 'Bob', checkpointsReached: 1 },
  ];

  expect(finalStandings(players, 'Winner').map(({ username, place }) => [username, place])).toEqual(
    [
      ['Winner', 1],
      ['Alice', 2],
      ['Charlie', 2],
      ['Bob', 4],
    ],
  );
  expect(players[0].username).toBe('Charlie');
});
