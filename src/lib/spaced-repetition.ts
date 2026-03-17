import { addDays } from 'date-fns';

export type Level = 0 | 1 | 2 | 3; // 0=not done, 1=red, 2=orange, 3=green

export const LEVEL_LABELS: Record<Level, string> = {
  0: 'Not done',
  1: 'Red',
  2: 'Orange',
  3: 'Green',
};

export const LEVEL_COLORS: Record<Level, string> = {
  0: '#94A3B8', // gray
  1: '#EF4444', // red
  2: '#F97316', // orange
  3: '#22C55E', // green
};

/**
 * Calculate the next review date based on the current level and review count.
 *
 * Schedule:
 * - After completion: D+3, D+7, D+30
 * - If level RED at review: restart cycle (review in 1 day)
 * - If level ORANGE: keep schedule + extra review
 * - If level GREEN: continue normally
 */
export function getNextReviewDate(
  completedAt: Date,
  level: Level,
  reviewCount: number
): Date | null {
  if (level === 0) return null;

  // If red: review again in 1 day
  if (level === 1) {
    return addDays(completedAt, 1);
  }

  // Standard intervals
  const intervals = [3, 7, 30];

  // If orange: add an extra review at day 14
  const orangeIntervals = [3, 7, 14, 30];

  const schedule = level === 2 ? orangeIntervals : intervals;

  if (reviewCount >= schedule.length) {
    return null; // All reviews done
  }

  return addDays(completedAt, schedule[reviewCount]);
}

/**
 * Check if a review is due or overdue
 */
export function isReviewDue(nextReviewAt: Date | null): boolean {
  if (!nextReviewAt) return false;
  return new Date() >= nextReviewAt;
}

/**
 * Check if a review is overdue (past due date by more than 1 day)
 */
export function isReviewOverdue(nextReviewAt: Date | null): boolean {
  if (!nextReviewAt) return false;
  const oneDayAgo = addDays(new Date(), -1);
  return oneDayAgo >= nextReviewAt;
}
