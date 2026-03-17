import type { Level } from './spaced-repetition';

export interface CourseProgress {
  courseId: number;
  level: Level;
  completedAt: string | null; // ISO date
  lastReviewedAt: string | null; // ISO date
  reviewCount: number;
  nextReviewAt: string | null; // ISO date
}

export interface StudySession {
  date: string; // ISO date (YYYY-MM-DD)
  coursesStudied: number;
  coursesRevised: number;
}

// Google Drive PDF - opens at specific page
const PDF_FILE_ID = '1VUslwBP51Dtyt5yVbjhFTO-iWNT43nAk';
export function getPdfUrl(page?: number): string {
  const base = `https://drive.google.com/file/d/${PDF_FILE_ID}/view`;
  return page ? `${base}#page=${page}` : base;
}

// Study Mode
export interface StudyState {
  courseId: number;
  courseName: string;
  questions: string;
  answers: string | null;
  quizScore: number | null;
  startedAt: string;
}

export interface DailyStats {
  totalCourses: number;
  completed: number;
  percentComplete: number;
  streak: number;
  reviewsDueToday: number;
  byLevel: Record<Level, number>;
}
