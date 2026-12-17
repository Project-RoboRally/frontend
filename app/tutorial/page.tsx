'use client';

import { useRouter } from 'next/navigation';
import { Tutorial } from './Tutorial';

export default function TutorialPage() {
  const router = useRouter();

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <Tutorial onExit={() => router.push('/main-menu')} />
    </main>
  );
}
