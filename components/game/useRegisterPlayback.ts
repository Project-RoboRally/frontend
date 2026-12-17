'use client';

/**
 * Plays a board snapshot one frame at a time and reports progress to the HUD.
 * Cancels scheduled frames when the snapshot changes or the board unmounts.
 *
 * @Author Matthias
 */
import { useEffect, useRef, useState } from 'react';
import type { LaserBeat } from '@/lib/lasers';
import { registerPlayback, type PlaybackFrame } from '@/lib/registerPlayback';
import type { Board, BoardRobot } from '@/types/board';

export function useRegisterPlayback(
  board: Board | null,
  lasers: LaserBeat[],
  onComplete?: (board: Board) => void,
  onStep?: (index: number | null, register?: number | null) => void,
) {
  const [robots, setRobots] = useState<BoardRobot[]>(board?.robots ?? []);
  const [frame, setFrame] = useState<PlaybackFrame | null>(null);
  const [index, setIndex] = useState(0);
  const lastPose = useRef(robots);

  const completed = useRef<Board | null>(null);

  useEffect(() => {
    if (!board) {
      const reset = window.requestAnimationFrame(() => {
        completed.current = null;
        setFrame(null);
        setRobots([]);
        lastPose.current = [];
        onStep?.(null);
      });
      return () => window.cancelAnimationFrame(reset);
    }
    if (board === completed.current) return;
    const snapshot = board;
    const frames = registerPlayback(board, lasers);
    const start = lastPose.current;
    const duration = frames.reduce((ms, frame) => ms + frame.duration, 0);
    let frameEndsAt = board.playbackEndsAt == null ? 0 : board.playbackEndsAt - duration;
    let timer: number;
    function play(index: number) {
      let frame = frames[index] ?? null;
      const now = Date.now();
      // Keep playback on the shared schedule after network or browser delays.
      while (frame && frameEndsAt + frame.duration <= now) {
        frameEndsAt += frame.duration;
        index++;
        frame = frames[index] ?? null;
      }
      setIndex(index);
      if (!frame) {
        setFrame(null);
        completed.current = snapshot;
        lastPose.current = snapshot.robots;
        setRobots(lastPose.current);
        onStep?.(null);
        onComplete?.(snapshot);
        return;
      }
      frameEndsAt += frame.duration;
      const remaining = frameEndsAt - now;
      setFrame({ ...frame, duration: remaining });
      const robots = snapshot.steps?.[frame.pose] ?? start;
      setRobots(robots);
      onStep?.(Math.max(0, frame.pose), frame.register);
      timer = window.setTimeout(() => play(index + 1), remaining);
    }
    const startFrame = window.requestAnimationFrame(() => {
      if (snapshot.playbackEndsAt == null) frameEndsAt = Date.now();
      const wait = frameEndsAt - Date.now();
      if (wait > 0) timer = window.setTimeout(() => play(0), wait);
      else play(0);
    });
    return () => {
      window.cancelAnimationFrame(startFrame);
      window.clearTimeout(timer);
    };
  }, [board, lasers, onComplete, onStep]);

  return { robots, frame, index };
}
