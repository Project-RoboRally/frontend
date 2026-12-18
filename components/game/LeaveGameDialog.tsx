'use client';

import { useRef, useState } from 'react';
import { getErrorMessage } from '@/lib/api/client';
import { leaveGame } from '@/lib/api/game';
import { buttonClassName, secondaryButtonClassName } from '@/lib/styles';

/**
 * Confirms that the player wants to withdraw from the current match.
 *
 * @author Matthias
 */
export function LeaveGameDialog({ gameId, onLeave }: { gameId: string; onLeave: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirmLeave() {
    setLeaving(true);
    setError(null);
    try {
      await leaveGame(gameId);
      onLeave();
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not leave the game.'));
      setLeaving(false);
    }
  }

  return (
    <>
      <button
        aria-haspopup="dialog"
        className={`${secondaryButtonClassName} px-3 py-1.5 text-sm`}
        onClick={() => {
          setError(null);
          dialog.current?.showModal();
        }}
        type="button"
      >
        Leave game
      </button>
      <dialog
        aria-labelledby="leave-game-title"
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg border-2 border-steel-dark bg-charcoal p-6 text-left text-bone shadow-2xl backdrop:bg-black/70"
        onCancel={(event) => {
          if (leaving) event.preventDefault();
        }}
        ref={dialog}
      >
        <h2 className="text-lg font-bold" id="leave-game-title">
          Leave this game?
        </h2>
        <p className="mt-2 text-sm">You’ll forfeit your place in this match.</p>
        {error && (
          <p className="mt-3 text-sm text-amber" role="alert">
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            className={secondaryButtonClassName}
            disabled={leaving}
            onClick={() => dialog.current?.close()}
            type="button"
          >
            Stay in game
          </button>
          <button
            className={buttonClassName}
            disabled={leaving}
            onClick={() => void confirmLeave()}
            type="button"
          >
            {leaving ? 'Leaving…' : 'Leave game'}
          </button>
        </div>
      </dialog>
    </>
  );
}
