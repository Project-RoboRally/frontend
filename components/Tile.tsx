import { pushPanelSlots } from '@/lib/pushPanels';
import type { BoardElement, Direction } from '@/types/board';
import { getElementImage, getElementRotation, shownElement } from '@/types/boardElements';

/**
 * Renders a game board cell at coordinates (x, y). The background color shows
 * which board element is on the space, and walls are drawn as a thick border
 * on their side. Robots are drawn over the grid so they can move between cells.
 *
 * @author Matthias, Caroline, Katarina, Elias, August
 */

interface TileProps {
  x: number;
  y: number;
  // Undefined when the space is not part of the loaded board.
  elements: BoardElement[] | undefined;
  // True during the playback frame in which this tile's push panel fires.
  pushing?: boolean;
}

// The five number slots in the push panel art, in percent of the tile, left to
// right in the art's own frame. Measured on the 360 px image, a little larger
// than the printed squares so the printed numbers are fully covered.
const PANEL_SLOT_LEFT = [2.2, 22.5, 43.3, 64.2, 84.4];
const PANEL_SLOT_TOP = 42.3;
const PANEL_SLOT_SIZE = 13.3;
const PANEL_YELLOW = '#f0c40b';

// Turn that puts a slot's number upright again after the panel is rotated.
const UPRIGHT: Record<Direction, number> = { NORTH: 0, EAST: -90, SOUTH: 180, WEST: 90 };

const EMPTY_SPACE_COLOR = '#878581';
const MISSING_SPACE_COLOR = '#020617';
const WALL_COLOR = '#facc15';

const BORDER_SIDE: Record<Direction, 'borderTop' | 'borderRight' | 'borderBottom' | 'borderLeft'> =
  {
    NORTH: 'borderTop',
    EAST: 'borderRight',
    SOUTH: 'borderBottom',
    WEST: 'borderLeft',
  };

export default function Tile({ x, y, elements, pushing = false }: TileProps) {
  // TODO: Replace with images
  const wallBorders = Object.fromEntries(
    (elements ?? []).flatMap((element) =>
      element.type === 'WALL' ? [[BORDER_SIDE[element.side], `4px solid ${WALL_COLOR}`]] : [],
    ),
  );

  const label = elements?.map((element) => element.type).join(', ') || 'EMPTY';
  const imageSrc = getElementImage(elements);
  const rotationClass = getElementRotation(elements);
  const energySpace = elements?.find((element) => element.type === 'ENERGY_SPACE');
  const shown = shownElement(elements);
  const panel = shown?.type === 'PUSH_PANEL' ? shown : undefined;

  return (
    <div
      aria-label={`Tile ${x}, ${y}: ${label}`}
      title={`(${x}, ${y}) ${label}`}
      style={{
        backgroundColor: elements ? EMPTY_SPACE_COLOR : MISSING_SPACE_COLOR,
        ...wallBorders,
      }}
      className="relative flex h-full w-full items-center justify-center border border-stone-600 overflow-hidden"
    >
      {imageSrc && panel ? (
        // Rotated as a whole so the slots turn with the art. The inner layer
        // punches toward the art's top, which after rotation is the push direction.
        <div
          className={`pointer-events-none absolute inset-0 [container-type:size] ${getElementRotation([panel])}`}
        >
          <div className={`relative h-full w-full ${pushing ? 'push-panel-fire' : ''}`}>
            <img src={imageSrc} alt={label} className="h-full w-full object-contain" />
            {pushPanelSlots(panel.registers).map((slot, index) => (
              <span
                key={slot.register}
                className="absolute flex items-center justify-center font-bold leading-none text-black"
                style={{
                  left: `${PANEL_SLOT_LEFT[index]}%`,
                  top: `${PANEL_SLOT_TOP}%`,
                  width: `${PANEL_SLOT_SIZE}%`,
                  height: `${PANEL_SLOT_SIZE}%`,
                  backgroundColor: slot.active ? PANEL_YELLOW : '#000000',
                  fontSize: '11cqw',
                }}
              >
                {slot.active ? (
                  <span style={{ rotate: `${UPRIGHT[panel.pushDirection]}deg` }}>
                    {slot.register}
                  </span>
                ) : null}
              </span>
            ))}
          </div>
        </div>
      ) : imageSrc ? (
        <img
          src={imageSrc}
          alt={label}
          className={`h-full w-full object-contain pointer-events-none transition-transform ${rotationClass}`}
        />
      ) : null}
      {energySpace ? (
        <span className="absolute bottom-0 right-0 px-0.5 text-[8px] font-bold leading-none text-amber">
          {energySpace.cubeAmount}
        </span>
      ) : null}
    </div>
  );
}
