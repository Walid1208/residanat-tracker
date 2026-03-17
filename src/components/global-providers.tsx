'use client';

import { CommandPalette } from './command-palette';
import { useEffect, useState } from 'react';

export function GlobalProviders() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    // Global keyboard shortcuts
    const handler = (e: KeyboardEvent) => {
      // Ctrl+K is handled by CommandPalette itself
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  if (!mounted) return null;

  return (
    <>
      <CommandPalette />
    </>
  );
}
