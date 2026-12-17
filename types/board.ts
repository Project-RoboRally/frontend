/**
 * Type definitions for the board sent by the backend over the websocket.
 * Coordinates use the backend's convention: x grows east, y grows south.
 *
 * @author Elias, August
 */

import type { PlayerColor } from '@/types/lobby';

export type Direction = 'NORTH' | 'EAST' | 'SOUTH' | 'WEST';

export type BoardElement =
  | { type: 'WALL'; side: Direction }
  | {
      type: 'CONVEYOR_BELT';
      direction: Direction;
      beltType:
        | 'BLUE_STRAIGHT'
        | 'BLUE_LEFT_CURVE'
        | 'BLUE_RIGHT_CURVE'
        | 'BLUE_LEFT_COMBINE'
        | 'BLUE_RIGHT_COMBINE'
        | 'GREEN_STRAIGHT'
        | 'GREEN_LEFT_CURVE'
        | 'GREEN_RIGHT_CURVE'
        | 'GREEN_LEFT_COMBINE'
        | 'GREEN_RIGHT_COMBINE';
      length: number;
    }
  | { type: 'GEAR'; rotationDirection: 'CLOCKWISE' | 'COUNTERCLOCKWISE' }
  | { type: 'LASER_EMITTER'; direction: Direction; damage: number }
  | { type: 'PUSH_PANEL'; pushDirection: Direction; registers: number[] }
  | { type: 'CHECKPOINT'; number: number }
  | { type: 'ENERGY_SPACE'; cubeAmount: number }
  | { type: 'PIT' }
  | { type: 'STARTING_POINT' }
  | { type: 'REBOOT_POINT' }
  | { type: 'PRIORITY_ANTENNA' }
  | { type: 'EMPTY_TILE' };

export type BoardSpace = {
  x: number;
  y: number;
  elements: BoardElement[];
};

export type BoardRobot = {
  username: string;
  color: PlayerColor;
  x: number;
  y: number;
  orientation: Direction;
};

export type PlayedCard = {
  username: string;
  card: { type: string; instruction: string };
  firstStep: number;
  stepCount: number;
  firstCue?: number;
  cueCount?: number;
};

export type BoardRegister = {
  register: number;
  cards: PlayedCard[];
};

export type BoardOption = {
  id: string;
  name: string;
};

export type AnimationCue = {
  type:
    | 'FALL'
    | 'REBOOT'
    | 'TELEPORT'
    | 'PUSH'
    | 'VIRUS'
    | 'DAMAGE'
    | 'LASERS'
    | 'BOARD_LASERS'
    | 'ROBOT_LASERS';
  afterStep: number;
  register: number;
  origin?: { x: number; y: number } | null;
  robots: string[];
};

export type Board = {
  width: number;
  height: number;
  spaces: BoardSpace[];
  robots: BoardRobot[];
  // One pose per robot after each turn or step. Empty when nothing just moved.
  steps?: BoardRobot[][];
  registers?: BoardRegister[];
  playbackRegisters?: BoardRegister[];
  animation?: AnimationCue[];
  playbackEndsAt?: number | null;
};
