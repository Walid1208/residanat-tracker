import { differenceInWeeks, startOfWeek, isSameDay } from 'date-fns';
import { courses } from '@/data/courses';
import { START_DATE } from '@/data/stages';
import type { CourseProgress } from '@/lib/types';

/**
 * Get the current week number (1-85) based on the start date.
 */
export function getCurrentWeek(today: Date = new Date()): number {
  const start = new Date(START_DATE);
  const weeks = differenceInWeeks(
    startOfWeek(today, { weekStartsOn: 1 }),
    startOfWeek(start, { weekStartsOn: 1 })
  );
  return Math.max(1, weeks + 1);
}

/**
 * Get courses scheduled for a specific week.
 */
export function getCoursesForWeek(week: number) {
  return courses.filter((c) => c.week === week);
}

/**
 * Get new courses to study today (from the current week, not yet completed).
 */
export function getNewCoursesForToday(
  progress: Map<number, CourseProgress>,
  today: Date = new Date()
) {
  const week = getCurrentWeek(today);
  const weekCourses = getCoursesForWeek(week);

  return weekCourses.filter((c) => {
    const p = progress.get(c.id);
    return !p || p.level === 0;
  });
}

/**
 * Get courses due for review today.
 */
export function getReviewsDueToday(
  progress: Map<number, CourseProgress>,
  today: Date = new Date()
) {
  const due: { courseId: number; overdue: boolean }[] = [];

  progress.forEach((p, courseId) => {
    if (p.level > 0 && p.nextReviewAt) {
      const reviewDate = new Date(p.nextReviewAt);
      if (reviewDate <= today) {
        due.push({
          courseId,
          overdue: !isSameDay(reviewDate, today),
        });
      }
    }
  });

  return due;
}

/**
 * Get daily plan summary.
 */
export function getDailyPlan(
  progress: Map<number, CourseProgress>,
  today: Date = new Date()
) {
  const newCourses = getNewCoursesForToday(progress, today);
  const reviews = getReviewsDueToday(progress, today);
  const currentWeek = getCurrentWeek(today);

  return {
    currentWeek,
    newCourses,
    reviews,
    totalNewToday: newCourses.length,
    totalReviewsToday: reviews.length,
    overdueCount: reviews.filter((r) => r.overdue).length,
  };
}
