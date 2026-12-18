import type { AnimationCue, BoardElement, BoardRobot } from '@/types/board';

/**
 * Push panel helpers: which registers a panel shows, and whether a push cue
 * from the backend was a panel firing.
 *
 * @author August
 */

type PushPanel = Extract<BoardElement, { type: 'PUSH_PANEL' }>;

export type PanelSlot = { register: number; active: boolean };

// The panel art has five number slots. In the art's own frame (before it is
// rotated to its push direction) they hold registers 1 to 5 left to right.
const SLOT_ORDER = [1, 2, 3, 4, 5];

/** The five slots of a panel, left to right in the art, marked by the backend's registers. */
export function pushPanelSlots(registers: number[]): PanelSlot[] {
  return SLOT_ORDER.map((register) => ({ register, active: registers.includes(register) }));
}

export function pushPanelOf(elements: BoardElement[] | undefined): PushPanel | undefined {
  return elements?.find((element): element is PushPanel => element.type === 'PUSH_PANEL');
}

/**
 * Whether this PUSH cue is a panel pushing the robot standing on it. The
 * backend sends the same cue type when a robot pushes another robot, but then
 * the origin is the pusher's space and the pushed robots stand elsewhere.
 * cue.register counts from 0, a panel's registers from 1.
 */
export function isPanelPush(
  cue: AnimationCue | undefined,
  elements: BoardElement[] | undefined,
  robots: BoardRobot[],
): boolean {
  if (cue?.type !== 'PUSH' || !cue.origin) return false;
  const panel = pushPanelOf(elements);
  if (!panel || !panel.registers.includes(cue.register + 1)) return false;
  const { x, y } = cue.origin;
  return robots.some(
    (robot) => cue.robots.includes(robot.username) && robot.x === x && robot.y === y,
  );
}
