'use client';

import { useState, useCallback, useRef } from 'react';
import type { CourseProgress } from '@/lib/types';

const HISTORY_KEY = 'residanat-history';
const MAX_HISTORY = 100;

export interface HistoryAction {
  id: string;
  type: 'complete' | 'review' | 'level-change';
  courseId: number;
  courseName: string;
  timestamp: string;
  previousState: CourseProgress | null;
  newState: CourseProgress;
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function useHistory() {
  const [history, setHistory] = useState<HistoryAction[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [lastAction, setLastAction] = useState<HistoryAction | null>(null);
  const undoTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveHistory = (actions: HistoryAction[]) => {
    const trimmed = actions.slice(-MAX_HISTORY);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
    setHistory(trimmed);
  };

  const recordAction = useCallback(
    (action: Omit<HistoryAction, 'id' | 'timestamp'>) => {
      const fullAction: HistoryAction = {
        ...action,
        id: generateId(),
        timestamp: new Date().toISOString(),
      };

      const updated = [...history, fullAction];
      saveHistory(updated);
      setLastAction(fullAction);

      // Clear undo window after 8 seconds
      if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current);
      undoTimeoutRef.current = setTimeout(() => setLastAction(null), 8000);

      return fullAction;
    },
    [history]
  );

  const dismissUndo = useCallback(() => {
    setLastAction(null);
    if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current);
  }, []);

  const clearHistory = useCallback(() => {
    localStorage.removeItem(HISTORY_KEY);
    setHistory([]);
  }, []);

  return {
    history,
    lastAction,
    recordAction,
    dismissUndo,
    clearHistory,
  };
}
