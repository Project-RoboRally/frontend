import { apiGet, apiPost } from './client';
import type {
  BuyUpgradeRequest,
  MakeChoiceRequest,
  ProgramRequest,
  ProgramResponse,
  PutBackCardsRequest,
  UseUpgradeRequest,
} from '@/types/lobby';
import type { Card } from '@/types/playerGameState';

/**
 * Sends a player's decisions during a running game to the game API.
 *
 * @author Elias, Matthias
 */

// Resolves if the signed-in player can return to this game.
export function checkGameExists(gameId: string) {
  return apiGet<void>(`/api/games/${gameId}`);
}

export function leaveGame(gameId: string) {
  return apiPost<void>(`/api/games/${gameId}/leave`, {});
}

export function submitProgram(gameId: string, body: ProgramRequest) {
  return apiPost<ProgramResponse>(`/api/games/${gameId}/program`, body);
}

export function saveProgramDraft(gameId: string, round: number, registers: (string | null)[]) {
  return apiPost<Card[]>(`/api/games/${gameId}/program/draft`, { round, registers });
}

function decisionQuery(decisionId: string | null | undefined) {
  return decisionId ? `?decisionId=${encodeURIComponent(decisionId)}` : '';
}

export function buyUpgrade(gameId: string, body: BuyUpgradeRequest, decisionId?: string | null) {
  return apiPost<void>(`/api/games/${gameId}/upgrade/buy${decisionQuery(decisionId)}`, body);
}

export function skipUpgrade(gameId: string, decisionId?: string | null) {
  return apiPost<void>(`/api/games/${gameId}/upgrade/skip${decisionQuery(decisionId)}`, {});
}

export function postUseUpgrade(gameId: string, body: UseUpgradeRequest) {
  return apiPost<void>(`/api/games/${gameId}/upgrade/use`, body);
}

export function putBackCards(gameId: string, body: PutBackCardsRequest) {
  return apiPost<void>(`/api/games/${gameId}/hand/put-back`, body);
}

export function makeChoice(gameId: string, body: MakeChoiceRequest, decisionId?: string | null) {
  return apiPost<void>(`/api/games/${gameId}/choice${decisionQuery(decisionId)}`, body);
}

export function startKickVote(gameId: string, username: string) {
  return apiPost<void>(`/api/games/${gameId}/kick-vote`, { username });
}

export function voteOnKick(gameId: string, yes: boolean) {
  return apiPost<void>(`/api/games/${gameId}/kick-vote/ballot`, { yes });
}
