'use client';

import { useEffect, useRef, useState } from 'react';
import { secondaryButtonClassName } from '@/lib/styles';
import { Tutorial } from './Tutorial';

export function TutorialDialog() {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [open]);

  return (
    <>
      <button
        aria-haspopup="dialog"
        className={`${secondaryButtonClassName} px-3 py-1.5 text-sm`}
        onClick={() => setOpen(true)}
        type="button"
      >
        Tutorial
      </button>
      {open && (
        <dialog
          aria-labelledby="game-tutorial-title"
          className="fixed inset-0 m-auto h-[calc(100dvh-2rem)] max-h-none w-[calc(100%-2rem)] max-w-screen-2xl overflow-hidden rounded-lg border-2 border-cobber-dark bg-charcoal p-0 text-left text-bone shadow-2xl backdrop:bg-black/70"
          onClose={() => setOpen(false)}
          ref={dialogRef}
        >
          <Tutorial inGame onExit={() => dialogRef.current?.close()} />
        </dialog>
      )}
    </>
  );
}
