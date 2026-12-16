'use client';

import { CardInfo } from '@/components/CardInfo';
import { selectedClassName } from '@/lib/styles';
import type { ProgrammingCard } from '@/types/cards';

/**
 * The player's hand, docked above the programming bar so the board stays visible.
 *
 * @author Caroline, Katarina, Kerem, Elias, Sebastian
 */
export function HandTray({
  availableHand,
  locked,
  selectedCardId,
  drawPileSize,
  discardCount,
  onClose,
  onSelectCard,
}: {
  availableHand: ProgrammingCard[];
  locked: boolean;
  selectedCardId: string | null;
  drawPileSize: number;
  discardCount: number;
  onClose: () => void;
  onSelectCard: (cardId: string | null) => void;
}) {
  return (
    <div className="relative shrink-0 rounded-md border-2 border-steel-dark bg-black/80 p-2">
      <button
        type="button"
        aria-label="Close hand"
        onClick={onClose}
        className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-md border border-steel-dark bg-charcoal text-lg font-bold leading-none text-bone transition hover:border-cobber-light hover:text-cobber-light"
      >
        ×
      </button>
      <div className="mb-1.5 pr-9 text-left text-xs font-semibold text-bone/70">
        Draw {drawPileSize} - Discard {discardCount}
        {' · '}
        {selectedCardId ? (
          <span className="text-verdigris-light">
            Card selected - click or drop on a register below.
          </span>
        ) : (
          <span>Drag a card onto a register, or click then click a slot.</span>
        )}
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {availableHand.map((card) => (
          <button
            key={card.cardId}
            type="button"
            disabled={locked}
            draggable={!locked}
            onDragStart={(event) => {
              event.dataTransfer.setData('text/plain', card.cardId);
              event.dataTransfer.setData('text/card-id', card.cardId);
              event.dataTransfer.effectAllowed = 'move';
              onSelectCard(card.cardId);
            }}
            onClick={() => onSelectCard(selectedCardId === card.cardId ? null : card.cardId)}
            className={`flex h-[76px] w-[56px] shrink-0 cursor-grab items-center justify-center rounded-md border-2 text-sm font-bold text-bone transition active:cursor-grabbing ${
              selectedCardId === card.cardId
                ? selectedClassName
                : 'border-steel-dark bg-charcoal hover:border-cobber-light'
            }`}
          >
            <CardInfo card={card} />
          </button>
        ))}
      </div>
    </div>
  );
}
