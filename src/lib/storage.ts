import type { CourseProgress, StudySession, StudyState } from './types';
import type { Level } from './spaced-repetition';
import { getNextReviewDate } from './spaced-repetition';
import { format } from 'date-fns';

const PROGRESS_KEY = 'residanat-progress';
const SESSIONS_KEY = 'residanat-sessions';
const STUDY_STATE_KEY = 'residanat-study-state';

// --- Course Progress ---

export function loadProgress(): Map<number, CourseProgress> {
  if (typeof window === 'undefined') return new Map();
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return new Map();
    const arr: CourseProgress[] = JSON.parse(raw);
    return new Map(arr.map((p) => [p.courseId, p]));
  } catch {
    return new Map();
  }
}

export function saveProgress(progress: Map<number, CourseProgress>) {
  if (typeof window === 'undefined') return;
  const arr = Array.from(progress.values());
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(arr));
}

export function markCourseComplete(
  progress: Map<number, CourseProgress>,
  courseId: number,
  level: Level
): Map<number, CourseProgress> {
  const now = new Date();
  const nextReview = getNextReviewDate(now, level, 0);

  const updated = new Map(progress);
  updated.set(courseId, {
    courseId,
    level,
    completedAt: now.toISOString(),
    lastReviewedAt: now.toISOString(),
    reviewCount: 0,
    nextReviewAt: nextReview ? nextReview.toISOString() : null,
  });

  saveProgress(updated);
  recordStudySession(format(now, 'yyyy-MM-dd'), 1, 0);
  return updated;
}

export function markCourseReviewed(
  progress: Map<number, CourseProgress>,
  courseId: number,
  newLevel: Level
): Map<number, CourseProgress> {
  const existing = progress.get(courseId);
  if (!existing) return progress;

  const now = new Date();
  const newReviewCount = newLevel === 1 ? 0 : existing.reviewCount + 1;
  const nextReview = getNextReviewDate(now, newLevel, newReviewCount);

  const updated = new Map(progress);
  updated.set(courseId, {
    ...existing,
    level: newLevel,
    lastReviewedAt: now.toISOString(),
    reviewCount: newReviewCount,
    nextReviewAt: nextReview ? nextReview.toISOString() : null,
  });

  saveProgress(updated);
  recordStudySession(format(now, 'yyyy-MM-dd'), 0, 1);
  return updated;
}

// --- Study Sessions ---

export function loadSessions(): StudySession[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveSessions(sessions: StudySession[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

function recordStudySession(
  date: string,
  studied: number,
  revised: number
) {
  const sessions = loadSessions();
  const existing = sessions.find((s) => s.date === date);

  if (existing) {
    existing.coursesStudied += studied;
    existing.coursesRevised += revised;
  } else {
    sessions.push({
      date,
      coursesStudied: studied,
      coursesRevised: revised,
    });
  }

  saveSessions(sessions);
}

// --- Stats ---

export function calculateStreak(sessions: StudySession[]): number {
  if (sessions.length === 0) return 0;

  const sorted = [...sessions].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const today = format(new Date(), 'yyyy-MM-dd');
  const yesterday = format(
    new Date(Date.now() - 86400000),
    'yyyy-MM-dd'
  );

  // Streak must include today or yesterday
  if (sorted[0].date !== today && sorted[0].date !== yesterday) {
    return 0;
  }

  let streak = 1;
  for (let i = 0; i < sorted.length - 1; i++) {
    const curr = new Date(sorted[i].date).getTime();
    const prev = new Date(sorted[i + 1].date).getTime();
    const diffDays = (curr - prev) / 86400000;

    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

// --- Study State ---

export function loadStudyState(): StudyState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STUDY_STATE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveStudyState(state: StudyState) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STUDY_STATE_KEY, JSON.stringify(state));
}

export function clearStudyState() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STUDY_STATE_KEY);
}
