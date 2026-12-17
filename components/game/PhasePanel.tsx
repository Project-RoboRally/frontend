'use client';

import { ProgrammingUpgradeBar } from '@/components/upgrades/ProgrammingUpgradeBar';
import { Countdown } from '@/components/Countdown';
import { UpgradeShop } from '@/components/UpgradeShop';
import type { Card, PlayerGameState, UpgradeType } from '@/types/playerGameState';

/**
 * Sidebar extras for the current phase: the upgrade shop, or programming
 * upgrades while filling registers.
 *
 * @author Caroline, Katarina, Kerem, Elias
 */
export function PhasePanel({
  phase,
  decisionOpen,
  showingActivation,
  youSubmitted,
  hasPlayedCards,
  finished,
  isUpgrading,
  isSubmitting,
  energy,
  username,
  gameId,
  playerState,
  programmingHand,
  owned,
  onBuy,
  onSkip,
  onError,
}: {
  phase: string | undefined;
  decisionOpen: boolean;
  showingActivation: boolean;
  youSubmitted: boolean;
  hasPlayedCards: boolean;
  finished: boolean;
  isUpgrading: boolean;
  isSubmitting: boolean;
  energy: number;
  username: string;
  gameId: string | null;
  playerState: PlayerGameState | null;
  programmingHand: Card[] | undefined;
  owned: UpgradeType[];
  onBuy: (upgrade: UpgradeType, replace?: UpgradeType | null) => void;
  onSkip: () => void;
  onError: (message: string | null) => void;
}) {
  const endsAt = playerState?.round.decisionEndsAt ?? null;
  if (phase === 'UPGRADE' && !showingActivation && decisionOpen) {
    return (
      <div className="space-y-2">
        <Countdown endsAt={endsAt} />
        <UpgradeShop
          key={playerState?.round.decisionId ?? playerState?.currentBuyer}
          currentBuyer={playerState?.currentBuyer ?? null}
          disabled={isUpgrading || finished}
          energy={energy}
          onBuy={onBuy}
          onSkip={onSkip}
          owned={owned}
          shop={playerState?.upgradeShop ?? []}
          username={username}
        />
      </div>
    );
  }

  if (phase === 'PROGRAMMING' && !youSubmitted && !showingActivation && !hasPlayedCards && gameId) {
    return (
      <ProgrammingUpgradeBar
        cardsToPutBack={playerState?.playerMat?.cardsToPutBack ?? 0}
        disabled={finished || isSubmitting}
        gameId={gameId}
        hand={programmingHand ?? []}
        onError={onError}
        owned={owned}
        usedThisRound={playerState?.playerMat?.usedThisRound ?? []}
      />
    );
  }

  return null;
}
