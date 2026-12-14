'use client';

import { FloatingTooltip } from '@/components/FloatingTooltip';
import { UPGRADE_INFO } from '@/lib/upgrades';
import type { UpgradeType } from '@/types/playerGameState';

/**
 * Shows installed permanent/temporary upgrades for a player.
 * @author Elias
 */

export function OwnedUpgrades({
  upgrades,
  title = 'Upgrades',
}: {
  upgrades: UpgradeType[];
  title?: string;
}) {
  return (
    <div className="text-left">
      <div className="mb-1 text-[10px] font-bold uppercase text-cobber-light">{title}</div>

      {upgrades.length === 0 ? (
        <div className="text-[10px] text-bone/50">No upgrades installed.</div>
      ) : (
        <ul className="flex flex-wrap gap-1">
          {upgrades.map((type, index) => {
            const info = UPGRADE_INFO[type];
            return (
              <li key={`${type}-${index}`}>
                <FloatingTooltip description={info.description} label={info.label} maxWidth={240}>
                  {(tip) => (
                    <button
                      type="button"
                      onMouseEnter={tip.onMouseEnter}
                      onMouseLeave={tip.onMouseLeave}
                      onFocus={tip.onFocus}
                      onBlur={tip.onBlur}
                      aria-describedby={tip['aria-describedby']}
                      className="rounded border border-steel-dark bg-iron px-1.5 py-0.5 text-[10px] font-semibold text-bone hover:border-cobber-light"
                    >
                      {info.label}
                    </button>
                  )}
                </FloatingTooltip>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// The colors for both types, since TailWind can only find those as a whole strings for themself.
// For example "text-upgade-${kind}" would'nt work
const COLORS = {
  PERMANENT: {
    label: 'Permanent',
    text: 'text-upgrade-permanent',
    box: 'border-upgrade-permanent/60 bg-upgrade-permanent/5',
    filled: 'border-upgrade-permanent bg-upgrade-permanent/15',
    empty: 'border-upgrade-permanent/50',
  },
  TEMPORARY: {
    label: 'Temporary',
    text: 'text-upgrade-temporary',
    box: 'border-upgrade-temporary/60 bg-upgrade-temporary/5',
    filled: 'border-upgrade-temporary bg-upgrade-temporary/15',
    empty: 'border-upgrade-temporary/50',
  },
} as const;

const slotSize = 'h-[52px] w-[70px] min-w-0 shrink rounded-md border-2';
const SLOTS = 3;

export function UpgradeSlots({
  kind,
  upgrades,
}: {
  kind: keyof typeof COLORS;
  upgrades: UpgradeType[];
}) {
  const c = COLORS[kind];

  return (
    // The box around the whole type
    <div
      className={`flex min-w-0 flex-col gap-1 overflow-hidden rounded-md border-2 px-1.5 pb-1.5 pt-1 ${c.box}`}
    >
      <div
        className={`flex justify-between gap-1 whitespace-nowrap text-[10px] font-bold ${c.text}`}
      >
        <span>{c.label}</span>
        <span>
          {upgrades.length}/{SLOTS}
        </span>
      </div>

      {/* The three boxes in each type */}
      <div className="flex gap-1.5">
        {Array.from({ length: SLOTS }, (_, i) => {
          const info = upgrades[i] ? UPGRADE_INFO[upgrades[i]] : null;
          if (!info) {
            return <div key={i} className={`${slotSize} border-dashed ${c.empty}`} />;
          }

          // When it has the upgrade it shows its name, while tootlip shows its description
          return (
            <FloatingTooltip key={i} label={info.label} description={info.description}>
              {(tip) => (
                <div
                  {...tip}
                  tabIndex={0}
                  className={`${slotSize} flex items-center justify-center overflow-hidden p-1 text-center text-[10px] font-bold leading-tight text-bone ${c.filled}`}
                >
                  <span className="line-clamp-3 break-words">{info.label}</span>
                </div>
              )}
            </FloatingTooltip>
          );
        })}
      </div>
    </div>
  );
}
