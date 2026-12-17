'use client';

import { ChoicePanel } from '@/components/ChoicePanel';
import { KickVotePanel } from '@/components/KickVotePanel';
import type { PendingChoice } from '@/types/playerGameState';
import type { KickVote } from '@/types/presence';

/**
 * Kick vote and activation choice, layered over the board.
 *
 * @author Caroline, Katarina, Kerem, Elias
 */
export function GameOverlays({
  vote,
  kickConfirm,
  username,
  finished,
  isVoting,
  onKickBallot,
  onKickCancel,
  onKickConfirm,
  choice,
  decisionEndsAt,
  decisionOpen,
  showingActivation,
  isChoosing,
  onChoose,
}: {
  vote: KickVote | null;
  kickConfirm: string | null;
  username: string;
  finished: boolean;
  isVoting: boolean;
  onKickBallot: (yes: boolean) => void;
  onKickCancel: () => void;
  onKickConfirm: () => void;
  choice: PendingChoice | null;
  decisionEndsAt: number | null;
  decisionOpen: boolean;
  showingActivation: boolean;
  isChoosing: boolean;
  onChoose: (option: string) => void;
}) {
  if (finished) return null;

  return (
    <>
      {vote || kickConfirm ? (
        <KickVotePanel
          disabled={isVoting}
          onBallot={onKickBallot}
          onCancel={onKickCancel}
          onConfirm={onKickConfirm}
          target={vote?.target ?? kickConfirm ?? ''}
          username={username}
          vote={vote}
        />
      ) : null}

      {choice && !showingActivation && decisionOpen ? (
        <ChoicePanel
          choice={choice}
          endsAt={decisionEndsAt}
          disabled={isChoosing}
          onChoose={onChoose}
          username={username}
        />
      ) : null}
    </>
  );
}
