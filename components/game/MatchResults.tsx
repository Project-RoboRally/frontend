'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getErrorMessage } from '@/lib/api/client';
import { joinRematch, MIN_PLAYERS } from '@/lib/api/lobby';
import { finalStandings } from '@/lib/finalStandings';
import { buttonClassName, secondaryButtonClassName } from '@/lib/styles';
import type { GamePlayer } from '@/types/playerGameState';

/**
 * Shows the final standings and lets players opt into their match's rematch lobby.
 *
 * @author Matthias
 */
export function MatchResults({
  gameId,
  players,
  username,
  winner,
}: {
  gameId: string | null;
  players: GamePlayer[];
  username: string;
  winner: string | null;
}) {
  const router = useRouter();
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRematch() {
    if (!gameId || joining) return;
    setJoining(true);
    setError(null);
    try {
      const lobby = await joinRematch(gameId);
      router.replace(`/lobby/${lobby.id}`);
    } catch (joinError) {
      setError(getErrorMessage(joinError, 'Could not join the rematch lobby. Try again.'));
      setJoining(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4">
      <section
        aria-labelledby="match-results"
        className="max-h-full w-full max-w-md overflow-y-auto rounded-xl border-2 border-steel-dark bg-charcoal p-6 shadow-2xl sm:p-8"
      >
        <h2 className="text-3xl font-bold" id="match-results">
          Game Over
        </h2>
        <p className="mt-2 text-lg" role="status">
          {winner === username ? 'You win!' : winner ? `${winner} wins!` : 'The match has ended.'}
        </p>
        <table className="mt-5 w-full table-fixed text-left">
          <caption className="mb-2 text-left font-semibold">Final standings</caption>
          <thead className="border-b border-steel-dark text-sm text-bone/80">
            <tr>
              <th className="w-16 pb-2" scope="col">
                Place
              </th>
              <th className="pb-2" scope="col">
                Player
              </th>
              <th className="w-28 pb-2 text-right" scope="col">
                Checkpoints
              </th>
            </tr>
          </thead>
          <tbody>
            {finalStandings(players, winner).map((player) => (
              <tr className="border-b border-steel-dark" key={player.username}>
                <td className="py-2">{player.place}</td>
                <th className="break-all py-2 font-medium" scope="row">
                  {player.username}
                </th>
                <td className="py-2 text-right">{player.checkpointsReached}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {error && (
          <p className="mt-3 text-amber" role="alert">
            {error}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {gameId && players.length >= MIN_PLAYERS && (
            <button
              className={buttonClassName}
              disabled={joining}
              onClick={() => void handleRematch()}
              type="button"
            >
              {joining ? 'Joining rematch…' : 'Play again'}
            </button>
          )}
          <button
            className={secondaryButtonClassName}
            disabled={joining}
            onClick={() => router.replace('/main-menu')}
            type="button"
          >
            Back to Main Menu
          </button>
        </div>
      </section>
    </div>
  );
}
