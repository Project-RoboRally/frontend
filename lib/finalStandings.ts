/**
 * Ranks the winner first and gives players with equal checkpoint counts a tied place.
 *
 * @author Matthias
 */
import type { GamePlayer } from '@/types/playerGameState';

type StandingPlayer = Pick<GamePlayer, 'username' | 'checkpointsReached'>;

export function finalStandings(players: StandingPlayer[], winner: string | null) {
  const ranked = [...players].sort(
    (a, b) =>
      Number(b.username === winner) - Number(a.username === winner) ||
      b.checkpointsReached - a.checkpointsReached ||
      a.username.localeCompare(b.username),
  );
  let place = 0;
  return ranked.map((player, index) => {
    const previous = ranked[index - 1];
    if (
      !previous ||
      previous.username === winner ||
      previous.checkpointsReached !== player.checkpointsReached
    ) {
      place = index + 1;
    }
    return { ...player, place };
  });
}
