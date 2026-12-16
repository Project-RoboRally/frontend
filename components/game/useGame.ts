'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

import { ApiError, getErrorMessage } from '@/lib/api/client';
import {
  buyUpgrade,
  checkGameExists,
  makeChoice,
  skipUpgrade,
  startKickVote,
  submitProgram,
  voteOnKick,
} from '@/lib/api/game';
import { laserBeats, lastFiredRegister, type LaserBeat, type Shooter } from '@/lib/lasers';
import { activePlayedRegister } from '@/lib/playedRegisters';
import {
  emptyRegisters,
  handCardsFromMat,
  instructionFromCard,
  REGISTER_COUNT,
  repeatsPreviousRegister,
} from '@/lib/programCards';
import { usePlayerState } from '@/lib/socket/usePlayerState';
import { usePresence } from '@/lib/socket/usePresence';
import { getUsername } from '@/lib/username';
import type { Board } from '@/types/board';
import type { UpgradeType } from '@/types/playerGameState';
import type { Register } from '@/types/register';

import {
  hudDisplayState,
  offlineNoticeFor,
  othersAsHudPlayers,
  shownRegistersForYou,
  youAsHudPlayer,
} from './hudPlayers';

const NO_LASERS: LaserBeat[] = [];
const GAME_CHECK_INTERVAL_MS = 5000;
type PlaybackBatch = { board: Board; lasers: LaserBeat[] };

/**
 * All live state and actions for a running game.
 *
 * @author Caroline, Katarina, Kerem, Elias, Sebastian
 */
export function useGame() {
  const router = useRouter();
  const [username] = useState<string | null>(() =>
    typeof window === 'undefined' ? null : getUsername(),
  );
  const gameId = useSearchParams().get('game');
  const { state: playerState, reconnecting } = usePlayerState(gameId, username);
  const [gameMissing, setGameMissing] = useState(false);
  const gameGone = !gameId || gameMissing;
  const { players: presence, vote } = usePresence(gameId, username);

  const [error, setError] = useState<string | null>(null);
  const [completedBoard, setCompletedBoard] = useState<Board | null>(null);
  const [pending, setPending] = useState<(PlaybackBatch & { roundKey?: string })[]>([]);
  const animatingBoard = pending[0]?.board ?? null;
  const playbackRoundKey = pending[0]?.roundKey;
  const [heldLiveBoard, setHeldLiveBoard] = useState<Board | null>(null);
  const [stepIndex, setStepIndex] = useState<number | null>(null);
  const [playbackRegister, setPlaybackRegister] = useState<number | null>(null);
  const [lastReveal, setLastReveal] = useState<{ roundKey: string; register: number } | null>(null);
  // Activation arrives in several messages when it pauses for a choice, so
  // remember which registers already fired this round.
  const [lasersFired, setLasersFired] = useState({ round: -1, upTo: -1 });
  const [registers, setRegisters] = useState<Register[]>(emptyRegisters);
  const [handOpen, setHandOpen] = useState(false);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [appliedHandKey, setAppliedHandKey] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [isChoosing, setIsChoosing] = useState(false);
  const [isVoting, setIsVoting] = useState(false);
  const [kickConfirm, setKickConfirm] = useState<string | null>(null);
  const [seenPhase, setSeenPhase] = useState<string | undefined>(undefined);
  const boardAtWait = useRef<Board | null>(null);

  const liveBoard = playerState?.board ?? null;
  const liveRoundKey = playerState
    ? `${playerState.gameId}:${playerState.round.number}`
    : undefined;
  const board = animatingBoard ?? liveBoard;

  useEffect(() => {
    if (!username) {
      router.replace('/login');
    }
  }, [router, username]);

  // Check on load, and every few seconds while reconnecting: the game may be
  // gone, or a restarted server may have forgotten our session (the 401 then
  // sends us to login). A network error just means the server is still down.
  useEffect(() => {
    if (!gameId) {
      return;
    }
    const check = () =>
      checkGameExists(gameId).catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 404) {
          setGameMissing(true);
        }
      });
    check();
    if (!reconnecting) {
      return;
    }
    const timer = setInterval(check, GAME_CHECK_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [gameId, reconnecting]);

  useEffect(() => {
    if (!isWaiting) {
      return;
    }
    if (board === boardAtWait.current) {
      return;
    }
    if (boardAtWait.current == null) {
      boardAtWait.current = board;
      return;
    }
    setRegisters(emptyRegisters());
    setSelectedCardId(null);
    setHandOpen(false);
    setIsWaiting(false);
    setError(null);
  }, [board, isWaiting]);

  const finished = playerState?.status === 'FINISHED';
  const phase = playerState?.round.phase;
  const you = playerState?.players.find((player) => player.username === username);
  const youSubmitted = you?.programSubmitted ?? false;
  const programmingHandKey =
    playerState?.type === 'PROGRAMMING_STARTED'
      ? JSON.stringify(playerState.playerMat?.hand ?? [])
      : null;

  if (liveBoard !== heldLiveBoard) {
    setHeldLiveBoard(liveBoard);
    let beats: LaserBeat[] = [];
    if (playerState && (liveBoard?.registers?.length ?? 0) > 0) {
      const round = playerState.round.number;
      const firedBefore = lasersFired.round === round ? lasersFired.upTo : -1;
      const firedUpTo = lastFiredRegister(
        playerState.round.currentRegisterIndex,
        playerState.choice?.type ?? null,
        liveBoard?.registers,
      );
      beats = laserBeats(
        liveBoard?.registers,
        liveBoard?.steps?.length ?? 0,
        firedBefore,
        firedUpTo,
      );
      if (firedUpTo > firedBefore) {
        setLasersFired({ round, upTo: firedUpTo });
      }
    }
    if (
      liveBoard &&
      (liveBoard.steps?.length || liveBoard.registers?.some((r) => r.cards.length) || beats.length)
    ) {
      setPending((queue) => [
        ...queue,
        { board: liveBoard, lasers: beats, roundKey: liveRoundKey },
      ]);
    }
  }

  if (programmingHandKey != null && programmingHandKey !== appliedHandKey) {
    setAppliedHandKey(programmingHandKey);
    setRegisters(emptyRegisters());
    setSelectedCardId(null);
    setHandOpen(false);
    setIsWaiting(false);
    setError(null);
  }

  if (phase !== seenPhase) {
    setSeenPhase(phase);
    if (phase === 'UPGRADE') {
      setHandOpen(false);
      setSelectedCardId(null);
    }
  }

  const handleStepIndexChange = useCallback(
    (index: number | null, register: number | null = null) => {
      setStepIndex(index);
      setPlaybackRegister(register);
      if (register !== null && playbackRoundKey !== undefined) {
        setLastReveal((previous) =>
          previous?.roundKey === playbackRoundKey && previous.register >= register
            ? previous
            : { roundKey: playbackRoundKey, register },
        );
      }
    },
    [playbackRoundKey],
  );

  const handleAnimationComplete = useCallback((animatedBoard: Board) => {
    setCompletedBoard(animatedBoard);
    setPending((queue) => (queue[0]?.board === animatedBoard ? queue.slice(1) : queue));
    setStepIndex(null);
    setPlaybackRegister(null);
  }, []);

  const shooters: Record<string, Shooter> = Object.fromEntries(
    (playerState?.players ?? []).map((player) => [
      player.username,
      { upgrades: player.upgrades ?? [], rebooted: player.robot.rebootedThisRound },
    ]),
  );

  const showingActivation = animatingBoard !== null;
  const hasPlayedCards = (board?.registers?.length ?? 0) > 0;
  const activeRegisterIndex = playbackRegister ?? activePlayedRegister(board?.registers, stepIndex);
  const showWinner =
    finished &&
    !showingActivation &&
    (completedBoard === board || (liveBoard?.steps?.length ?? 0) === 0);

  const handCards = handCardsFromMat(playerState?.playerMat?.hand);
  const availableHand = handCards.filter(
    (card) => !registers.some((register) => register.registerCard?.cardId === card.cardId),
  );
  const selectedCard = availableHand.find((card) => card.cardId === selectedCardId) ?? null;
  const firstInstruction = registers[0]?.registerCard
    ? instructionFromCard(registers[0].registerCard)
    : null;
  const repeatInRegisterOne = firstInstruction != null && repeatsPreviousRegister(firstInstruction);
  const filledCount = registers.filter((register) => register.registerCard !== null).length;
  const cardsToPutBack = playerState?.playerMat?.cardsToPutBack ?? 0;
  const canProgram =
    phase === 'PROGRAMMING' &&
    !youSubmitted &&
    !showingActivation &&
    !hasPlayedCards &&
    cardsToPutBack === 0;
  const locked = isSubmitting || isWaiting || !playerState || finished || !canProgram;
  const canRun = filledCount === REGISTER_COUNT && !locked && !repeatInRegisterOne;
  const waiting = isWaiting || (youSubmitted && phase === 'PROGRAMMING' && !finished);

  const swapRegisters = (indexA: number, indexB: number) => {
    if (locked) return;
    if (indexA === 0 || indexB === 0) {
      const incoming =
        indexA === 0 ? registers[indexB].registerCard : registers[indexA].registerCard;
      const instruction = incoming ? instructionFromCard(incoming) : null;
      if (instruction && repeatsPreviousRegister(instruction)) {
        setError('AGAIN cannot be placed in register 1');
        return;
      }
    }
    setRegisters((current) => {
      const next = [...current];
      next[indexA] = {
        ...current[indexA],
        registerRevealed: current[indexB].registerRevealed,
        registerCard: current[indexB].registerCard,
      };
      next[indexB] = {
        ...current[indexB],
        registerRevealed: current[indexA].registerRevealed,
        registerCard: current[indexA].registerCard,
      };
      return next;
    });
  };

  const placeCard = (index: number, cardId?: string) => {
    if (locked) return;
    const card =
      cardId != null
        ? (availableHand.find((handCard) => handCard.cardId === cardId) ?? null)
        : selectedCard;
    if (card == null) return;
    const instruction = instructionFromCard(card);
    if (index === 0 && instruction && repeatsPreviousRegister(instruction)) {
      setError('AGAIN cannot be placed in register 1');
      return;
    }
    const next = registers.map((register, i) =>
      i === index ? { ...register, registerCard: card } : register,
    );
    setRegisters(next);
    setSelectedCardId(null);
    setError(null);
    if (next.every((register) => register.registerCard !== null)) {
      setHandOpen(false);
    }
  };

  async function handleRun() {
    if (!canRun || !username) {
      return;
    }
    if (!gameId) {
      setError('No game was found.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const instructions = registers
        .map((register) => instructionFromCard(register.registerCard!))
        .filter((instruction): instruction is string => instruction !== null);
      if (instructions.length !== REGISTER_COUNT) {
        setError('One or more cards are not supported by the backend yet.');
        return;
      }
      if (repeatsPreviousRegister(instructions[0])) {
        setError('AGAIN cannot be placed in register 1');
        return;
      }
      const response = await submitProgram(gameId, { registers: instructions });
      if (!response.executed) {
        boardAtWait.current = board;
        setIsWaiting(true);
        return;
      }
      setRegisters(emptyRegisters());
      setSelectedCardId(null);
      setIsWaiting(false);
    } catch (runError) {
      setError(getErrorMessage(runError, 'Could not run the program.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  /** Runs a request with its busy flag set, clearing the old error and reporting a new one. */
  async function runAction(
    setBusy: (busy: boolean) => void,
    task: () => Promise<void>,
    fallbackMessage: string,
  ) {
    if (!gameId || !username) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (actionError) {
      setError(getErrorMessage(actionError, fallbackMessage));
    } finally {
      setBusy(false);
    }
  }

  const handleBuy = (upgrade: UpgradeType, replace?: UpgradeType | null) =>
    runAction(
      setIsUpgrading,
      () => buyUpgrade(gameId!, { upgrade, replace: replace ?? null }),
      'Could not buy that upgrade.',
    );

  const handleSkip = () =>
    runAction(setIsUpgrading, () => skipUpgrade(gameId!), 'Could not skip the upgrade.');

  const handleChoose = (option: string) =>
    runAction(
      setIsChoosing,
      () => makeChoice(gameId!, { choice: option }),
      'Could not make that choice.',
    );

  async function handleStartKickVote() {
    if (!gameId || !username || !kickConfirm) {
      return;
    }
    const target = kickConfirm;
    setKickConfirm(null);
    setIsVoting(true);
    setError(null);
    try {
      await startKickVote(gameId, target);
    } catch (kickError) {
      setKickConfirm(target);
      setError(getErrorMessage(kickError, 'Could not start a kick vote.'));
    } finally {
      setIsVoting(false);
    }
  }

  const handleKickBallot = (yes: boolean) =>
    runAction(
      setIsVoting,
      async () => {
        await voteOnKick(gameId!, yes);
        if (!yes) {
          setKickConfirm(null);
        }
      },
      'Could not vote.',
    );

  const isActivationView = showingActivation || phase === 'ACTIVATION';
  // The server can send an entire batch ahead of the animation. Reveal from
  // the playback cursor, preserving earlier registers across pauses in a round.
  const liveRegister = phase === 'ACTIVATION' ? playerState?.round.currentRegisterIndex : null;
  if (
    !showingActivation &&
    liveBoard === heldLiveBoard &&
    liveRoundKey !== undefined &&
    liveRegister != null &&
    (lastReveal?.roundKey !== liveRoundKey || lastReveal.register < liveRegister)
  ) {
    setLastReveal({ roundKey: liveRoundKey, register: liveRegister });
  }
  const revealedThrough = showingActivation
    ? lastReveal && lastReveal.roundKey === playbackRoundKey
      ? lastReveal.register
      : -1
    : (liveRegister ?? -1);
  const player =
    username == null
      ? null
      : youAsHudPlayer(
          username,
          board,
          you,
          shownRegistersForYou(
            isActivationView,
            hasPlayedCards,
            board,
            username,
            playerState?.playerMat?.registers,
            registers,
          ),
          presence[username]?.online,
        );
  const otherPlayers =
    username == null
      ? []
      : othersAsHudPlayers(
          username,
          board,
          playerState?.players ?? [],
          revealedThrough,
          !showingActivation || playbackRoundKey === liveRoundKey,
          presence,
        );
  const displayState =
    player == null
      ? null
      : hudDisplayState(
          playerState,
          [player, ...otherPlayers],
          finished,
          player,
          showingActivation,
          activeRegisterIndex,
        );

  return {
    router,
    username,
    gameId,
    gameGone,
    reconnecting,
    playerState,
    player,
    displayState,
    board,
    error,
    setError,
    finished,
    phase,
    you,
    youSubmitted,
    energy: you?.energy ?? 0,
    choice: playerState?.choice ?? null,
    vote,
    kickConfirm,
    setKickConfirm,
    isVoting,
    isUpgrading,
    isChoosing,
    isSubmitting,
    showingActivation,
    hasPlayedCards,
    activeRegisterIndex,
    showWinner,
    availableHand,
    handOpen,
    setHandOpen,
    selectedCardId,
    setSelectedCardId,
    canRun,
    locked,
    waiting,
    swapRegisters,
    placeCard,
    handleRun,
    handleBuy,
    handleSkip,
    handleChoose,
    handleStartKickVote,
    handleKickBallot,
    handleAnimationComplete,
    handleStepIndexChange,
    laserBeats: pending[0]?.lasers ?? NO_LASERS,
    shooters,
    offlineNotice: username ? offlineNoticeFor(presence, username) : null,
  };
}
