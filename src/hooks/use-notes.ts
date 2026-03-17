'use client';

import { useState, useEffect, useCallback } from 'react';

const NOTES_KEY = 'residanat-notes';

export function useNotes() {
  const [notes, setNotes] = useState<Map<number, string>>(new Map());
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(NOTES_KEY);
      if (raw) {
        const parsed: [number, string][] = JSON.parse(raw);
        setNotes(new Map(parsed));
      }
    } catch {
      // ignore
    }
    setIsLoaded(true);
  }, []);

  const saveNote = useCallback(
    (courseId: number, content: string) => {
      const updated = new Map(notes);
      if (content.trim()) {
        updated.set(courseId, content);
      } else {
        updated.delete(courseId);
      }
      setNotes(updated);
      localStorage.setItem(
        NOTES_KEY,
        JSON.stringify(Array.from(updated.entries()))
      );
    },
    [notes]
  );

  const hasNote = useCallback(
    (courseId: number) => {
      const note = notes.get(courseId);
      return !!note && note.trim().length > 0;
    },
    [notes]
  );

  return { notes, saveNote, hasNote, isLoaded };
}
