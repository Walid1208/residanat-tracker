import { courses } from '@/data/courses';
import { sections } from '@/data/sections';
import type { CourseProgress } from '@/lib/types';
import type { Level } from '@/lib/spaced-repetition';
import type { SectionId } from '@/data/courses';

export const EXAM_DATE = new Date('2027-12-15');

const LEVEL_WEIGHTS: Record<Level, number> = {
  0: 0,
  1: 0.25,
  2: 0.5,
  3: 1,
};

export function getDaysUntilExam(): number {
  const now = new Date();
  const diff = EXAM_DATE.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function getSectionReadiness(
  sectionId: SectionId,
  progress: Map<number, CourseProgress>
): number {
  const sectionCourses = courses.filter((c) => c.section === sectionId);
  if (sectionCourses.length === 0) return 0;

  let weightedSum = 0;
  for (const c of sectionCourses) {
    const p = progress.get(c.id);
    const level = (p?.level || 0) as Level;
    weightedSum += LEVEL_WEIGHTS[level];
  }

  return Math.round((weightedSum / sectionCourses.length) * 100);
}

export function getOverallReadiness(
  progress: Map<number, CourseProgress>
): number {
  let totalWeighted = 0;
  for (const c of courses) {
    const p = progress.get(c.id);
    const level = (p?.level || 0) as Level;
    totalWeighted += LEVEL_WEIGHTS[level];
  }
  return Math.round((totalWeighted / courses.length) * 100);
}

export function getWeakAreas(
  progress: Map<number, CourseProgress>,
  threshold = 30
) {
  return sections
    .map((s) => ({
      section: s,
      readiness: getSectionReadiness(s.id, progress),
    }))
    .filter((x) => x.readiness < threshold)
    .sort((a, b) => a.readiness - b.readiness);
}
