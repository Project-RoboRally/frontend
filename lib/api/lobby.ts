import { apiGet, apiPost } from './client';
import type { Board, BoardOption } from '@/types/board';
import type {
  ChangeBoardRequest,
  ChangeUserAmountAllowedRequest,
  CreateLobbyRequest,
  KickFromLobbyRequest,
  Lobby,
  RenameLobbyRequest,
  SetColorRequest,
  SetReadyRequest,
} from '@/types/lobby';

/**
 * @author Nicoleta, August
 */
export function getLobbies() {
  return apiGet<Lobby[]>('/api/lobbies');
}

export function getLobby(id: string) {
  return apiGet<Lobby>(`/api/lobbies/${id}`);
}

export function createLobby(body: CreateLobbyRequest) {
  return apiPost<Lobby>('/api/lobbies', body);
}

export function renameLobby(id: string, body: RenameLobbyRequest) {
  return apiPost<Lobby>(`/api/lobbies/${id}/rename`, body);
}

export function joinLobby(id: string) {
  return apiPost<Lobby>(`/api/lobbies/${id}/join`, {});
}

export function joinRematch(gameId: string) {
  return apiPost<Lobby>(`/api/lobbies/rematch/${gameId}`, {});
}

export function leaveLobby(id: string) {
  return apiPost<Lobby>(`/api/lobbies/${id}/leave`, {});
}

export function kickPlayer(id: string, body: KickFromLobbyRequest) {
  return apiPost<Lobby>(`/api/lobbies/${id}/kick`, body);
}

export function unkickPlayer(id: string, body: KickFromLobbyRequest) {
  return apiPost<Lobby>(`/api/lobbies/${id}/unkick`, body);
}

export function setReady(id: string, body: SetReadyRequest) {
  return apiPost<Lobby>(`/api/lobbies/${id}/ready`, body);
}

export function setColor(id: string, body: SetColorRequest) {
  return apiPost<Lobby>(`/api/lobbies/${id}/color`, body);
}

export function changeBoard(id: string, body: ChangeBoardRequest) {
  return apiPost<Lobby>(`/api/lobbies/${id}/board`, body);
}

export function changeCustomBoard(id: string, level: unknown) {
  return apiPost<Lobby>(`/api/lobbies/${id}/board/custom`, level);
}

export function getBoards() {
  return apiGet<BoardOption[]>('/api/boards');
}

export function getLobbyBoard(id: string) {
  return apiGet<Board>(`/api/lobbies/${id}/board`);
}

/** The player limits the backend accepts (GameLobby MIN_USERS and MAX_USERS). */
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;

export function changeUserAmountAllowed(id: string, body: ChangeUserAmountAllowedRequest) {
  return apiPost<Lobby>(`/api/lobbies/${id}/amount`, body);
}

export function startGame(id: string) {
  return apiPost<Lobby>(`/api/lobbies/${id}/start`, {});
}
