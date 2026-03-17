'use client';

import { useState, useEffect, useCallback } from 'react';
import type { CourseProgress } from '@/lib/types';
import type { Level } from '@/lib/spaced-repetition';
import {
  loadProgress,
  markCourseComplete,
  markCourseReviewed,
  loadSessions,
  calculateStreak,
} from '@/lib/storage';
import { courses } from '@/data/courses';

export function useProgress() {
  const [progress, setProgress] = useState<Map<number, CourseProgress>>(
    new Map()
  );
  const [streak, setStreak] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const p = loadProgress();
    setProgress(p);
    setStreak(calculateStreak(loadSessions()));
    setIsLoaded(true);
  }, []);

  const completeCourse = useCallback(
    (courseId: number, level: Level) => {
      const updated = markCourseComplete(progress, courseId, level);
      setProgress(updated);
      setStreak(calculateStreak(loadSessions()));
    },
    [progress]
  );

  const reviewCourse = useCallback(
    (courseId: number, newLevel: Level) => {
      const updated = markCourseReviewed(progress, courseId, newLevel);
      setProgress(updated);
      setStreak(calculateStreak(loadSessions()));
    },
    [progress]
  );

  const stats = {
    totalCourses: 563,
    completed: Array.from(progress.values()).filter((p) => p.level > 0)
      .length,
    get percentComplete() {
      return Math.round((this.completed / this.totalCourses) * 100);
    },
    streak,
    byLevel: {
      0: 563 - Array.from(progress.values()).filter((p) => p.level > 0).length,
      1: Array.from(progress.values()).filter((p) => p.level === 1).length,
      2: Array.from(progress.values()).filter((p) => p.level === 2).length,
      3: Array.from(progress.values()).filter((p) => p.level === 3).length,
    } as Record<Level, number>,
    bySectionCompleted: (() => {
      const result: Record<string, number> = {};
      for (const c of courses) {
        const p = progress.get(c.id);
        if (p && p.level > 0) {
          result[c.section] = (result[c.section] || 0) + 1;
        }
      }
      return result;
    })(),
  };

  return {
    progress,
    stats,
    isLoaded,
    completeCourse,
    reviewCourse,
  };
}
