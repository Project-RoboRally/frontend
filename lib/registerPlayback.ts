/**
 * Builds the playback timeline from register cards, robot poses and laser volleys.
 * Movement frames share the card's one-second duration. Stationary cards hold the previous pose.
 * The server schedules decisions using the same timing in PlaybackTiming.java.
 *
 * @Author Matthias
 */
import type { AnimationCue, Board, BoardRegister, PlayedCard } from '@/types/board';
import type { LaserBeat } from './lasers';

export const ACTION_MS = 1000;

export interface PlaybackFrame {
  // -1 keeps the pose shown before the first movement.
  pose: number;
  register: number | null;
  card?: PlayedCard;
  laser?: boolean;
  cue?: AnimationCue;
  hiddenRobots?: string[];
  duration: number;
}

const CUE_MS: Record<AnimationCue['type'], number> = {
  FALL: 450,
  REBOOT: 500,
  TELEPORT: 450,
  PUSH: 180,
  VIRUS: 500,
  DAMAGE: 300,
  LASERS: ACTION_MS,
  BOARD_LASERS: ACTION_MS,
  ROBOT_LASERS: 450,
};

function changesPose(cue: AnimationCue) {
  return cue.type === 'FALL' || cue.type === 'REBOOT' || cue.type === 'TELEPORT';
}

function cuePlayback(
  registers: BoardRegister[],
  animation: AnimationCue[],
  stepCount: number,
): PlaybackFrame[] {
  const frames: PlaybackFrame[] = [];
  const hidden = new Set<string>();
  let nextStep = 0;
  let nextCue = 0;
  let register: number | null = null;

  function append(card?: PlayedCard, cue?: AnimationCue) {
    if (cue?.type === 'REBOOT') {
      cue.robots.forEach((robot) => hidden.delete(robot));
    }
    const movementDuration = card?.stepCount ? ACTION_MS / card.stepCount : ACTION_MS;
    frames.push({
      pose: nextStep - 1,
      register: cue?.register ?? register,
      card,
      cue,
      laser: cue?.type === 'LASERS' || cue?.type === 'BOARD_LASERS' || cue?.type === 'ROBOT_LASERS',
      duration: cue ? CUE_MS[cue.type] : movementDuration,
      hiddenRobots: [...hidden],
    });
    if (cue?.type === 'FALL') {
      cue.robots.forEach((robot) => hidden.add(robot));
    }
  }

  function playUntil(endStep: number, endCue: number, card?: PlayedCard) {
    const stepLimit = Math.min(endStep, stepCount);
    const cueLimit = Math.min(endCue, animation.length);
    while (nextStep < stepLimit || nextCue < cueLimit) {
      const cue = nextCue < cueLimit ? animation[nextCue] : undefined;
      if (cue && (cue.afterStep <= nextStep || nextStep >= stepLimit)) {
        nextCue++;
        if (cue.type === 'DAMAGE') {
          const robots = [...cue.robots];
          for (const other of animation.slice(nextCue, cueLimit)) {
            if (
              other.type !== 'DAMAGE' ||
              other.afterStep !== cue.afterStep ||
              other.register !== cue.register
            ) {
              break;
            }
            robots.push(...other.robots);
            nextCue++;
          }
          append(card, { ...cue, robots });
        } else {
          append(card, cue);
        }
      } else {
        nextStep++;
        if (cue && cue.afterStep === nextStep && changesPose(cue)) {
          nextCue++;
          append(card, cue);
        } else {
          append(card);
        }
      }
    }
  }

  for (const entry of registers) {
    for (const card of entry.cards) {
      const firstCue = card.firstCue ?? nextCue;
      playUntil(card.firstStep, firstCue);
      register = entry.register;
      const firstFrame = frames.length;
      playUntil(card.firstStep + card.stepCount, firstCue + (card.cueCount ?? 0), card);
      if (frames.length === firstFrame) {
        append(card);
      }
    }
  }
  playUntil(stepCount, animation.length);
  return frames;
}

export function registerPlayback(board: Board, lasers: LaserBeat[]): PlaybackFrame[] {
  const stepCount = board.steps?.length ?? 0;
  if (board.playbackRegisters && board.animation) {
    return cuePlayback(board.playbackRegisters, board.animation, stepCount);
  }

  const frames: PlaybackFrame[] = [];
  let nextStep = 0;

  function moveUntil(end: number, register: number | null, card?: PlayedCard) {
    while (nextStep < Math.min(end, stepCount)) {
      frames.push({
        pose: nextStep++,
        register,
        card,
        duration: card ? ACTION_MS / card.stepCount : ACTION_MS,
      });
    }
  }

  const registers = new Set([
    ...(board.registers ?? []).map((entry) => entry.register),
    ...lasers.map((laser) => laser.register),
  ]);
  let previous: number | null = null;
  for (const register of [...registers].sort((a, b) => a - b)) {
    const cards = board.registers?.find((entry) => entry.register === register)?.cards ?? [];
    for (const card of cards) {
      moveUntil(card.firstStep, previous);
      previous = register;
      if (card.stepCount === 0) {
        frames.push({ pose: nextStep - 1, register, card, duration: ACTION_MS });
      } else {
        moveUntil(card.firstStep + card.stepCount, register, card);
      }
    }
    const laser = lasers.find((beat) => beat.register === register);
    if (laser) {
      moveUntil(laser.afterStep, register);
      frames.push({ pose: nextStep - 1, register, laser: true, duration: ACTION_MS });
    }
    previous = register;
  }
  moveUntil(stepCount, previous);
  return frames;
}
