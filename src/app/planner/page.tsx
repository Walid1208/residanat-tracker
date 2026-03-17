'use client';

import { useProgress } from '@/hooks/use-progress';
import { useHistory } from '@/hooks/use-history';
import { courses } from '@/data/courses';
import { sectionMap } from '@/data/sections';
import { getCurrentWeek, getNewCoursesForToday, getReviewsDueToday } from '@/lib/daily-planner';
import { LEVEL_COLORS } from '@/lib/spaced-repetition';
import { loadProgress, saveProgress } from '@/lib/storage';
import { LevelDialog } from '@/components/level-dialog';
import { Toast } from '@/components/toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  CalendarCheck,
  AlertTriangle,
  BookOpen,
  RotateCcw,
  FileText,
  CalendarDays,
  Zap,
  Coffee,
  Eye,
} from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import type { Level } from '@/lib/spaced-repetition';
import { getPdfUrl } from '@/lib/types';
import { loadSessions } from '@/lib/storage';

const REST_DAYS_KEY = 'residanat-rest-days';

function getRestDays(): number[] {
  try {
    const raw = localStorage.getItem(REST_DAYS_KEY);
    return raw ? JSON.parse(raw) : [5]; // Default: Friday off
  } catch {
    return [5];
  }
}

function saveRestDays(days: number[]) {
  localStorage.setItem(REST_DAYS_KEY, JSON.stringify(days));
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function PlannerPage() {
  const { progress, isLoaded, completeCourse, reviewCourse } = useProgress();
  const { recordAction } = useHistory();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<number | null>(null);
  const [batchIds, setBatchIds] = useState<number[]>([]);
  const [dialogMode, setDialogMode] = useState<'complete' | 'review'>('complete');
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [restDays, setRestDays] = useState<number[]>([5]);
  const [showRestSettings, setShowRestSettings] = useState(false);
  const [undoToast, setUndoToast] = useState<{ message: string; undoFn: () => void } | null>(null);

  useEffect(() => {
    setRestDays(getRestDays());
  }, []);

  const today = new Date();

  // Calendar data for the current month (must be before any early returns - React hooks rule)
  const calendarData = useMemo(() => {
    if (!isLoaded) return [];
    const sessions = loadSessions();
    const sessionMap = new Map(sessions.map((s) => [s.date, s]));

    const year = today.getFullYear();
    const month = today.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startPadding = firstDay.getDay();

    const days: {
      date: Date;
      dateStr: string;
      studied: number;
      reviewed: number;
      isToday: boolean;
      isCurrentMonth: boolean;
      isRestDay: boolean;
    }[] = [];

    // Padding from previous month
    for (let i = startPadding - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      const ds = d.toISOString().split('T')[0];
      const session = sessionMap.get(ds);
      days.push({
        date: d,
        dateStr: ds,
        studied: session?.coursesStudied || 0,
        reviewed: session?.coursesRevised || 0,
        isToday: false,
        isCurrentMonth: false,
        isRestDay: restDays.includes(d.getDay()),
      });
    }

    // Current month
    for (let d = 1; d <= lastDay.getDate(); d++) {
      const date = new Date(year, month, d);
      const ds = date.toISOString().split('T')[0];
      const todayStr = today.toISOString().split('T')[0];
      const session = sessionMap.get(ds);
      days.push({
        date,
        dateStr: ds,
        studied: session?.coursesStudied || 0,
        reviewed: session?.coursesRevised || 0,
        isToday: ds === todayStr,
        isCurrentMonth: true,
        isRestDay: restDays.includes(date.getDay()),
      });
    }

    return days;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, restDays]);

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const currentWeek = getCurrentWeek(today);
  const isRestDay = restDays.includes(today.getDay());
  const newCourses = getNewCoursesForToday(progress, today);
  const reviews = getReviewsDueToday(progress, today);

  const overdue = reviews.filter((r) => r.overdue);
  const dueToday = reviews.filter((r) => !r.overdue);

  // Catch-up calculation
  const totalDone = Array.from(progress.values()).filter((p) => p.level > 0).length;
  const expectedByNow = Math.min(currentWeek * 7, 563); // rough estimate
  const behindBy = Math.max(0, expectedByNow - totalDone);

  const handleComplete = (courseId: number) => {
    setSelectedCourse(courseId);
    setDialogMode('complete');
    setDialogOpen(true);
  };

  const handleReview = (courseId: number) => {
    setSelectedCourse(courseId);
    setDialogMode('review');
    setDialogOpen(true);
  };

  const handleLevelSelect = (level: Level) => {
    // Batch mode: mark all courses at once
    if (batchIds.length > 0) {
      const prevStates = new Map<number, typeof progress extends Map<number, infer V> ? V | null : never>();
      batchIds.forEach((id) => {
        prevStates.set(id, progress.get(id) || null);
        completeCourse(id, level);
      });

      setUndoToast({
        message: `${batchIds.length} courses marked`,
        undoFn: () => {
          const currentProgress = loadProgress();
          batchIds.forEach((id) => {
            const prev = prevStates.get(id);
            if (prev) {
              currentProgress.set(id, prev);
            } else {
              currentProgress.delete(id);
            }
          });
          saveProgress(currentProgress);
          window.location.reload();
        },
      });

      setDialogOpen(false);
      setBatchIds([]);
      return;
    }

    if (selectedCourse === null) return;
    const prevState = progress.get(selectedCourse) || null;
    const courseName = courses.find((c) => c.id === selectedCourse)?.name || '';
    const courseId = selectedCourse;

    if (dialogMode === 'complete') {
      completeCourse(courseId, level);
    } else {
      reviewCourse(courseId, level);
    }

    const newState = loadProgress().get(courseId)!;
    recordAction({
      type: dialogMode === 'complete' ? 'complete' : 'review',
      courseId,
      courseName,
      previousState: prevState || null,
      newState,
    });

    setUndoToast({
      message: `${courseName.slice(0, 30)}... marked`,
      undoFn: () => {
        const currentProgress = loadProgress();
        if (prevState) {
          currentProgress.set(courseId, prevState);
        } else {
          currentProgress.delete(courseId);
        }
        saveProgress(currentProgress);
        window.location.reload();
      },
    });

    setDialogOpen(false);
    setSelectedCourse(null);
  };

  const toggleRestDay = (day: number) => {
    const updated = restDays.includes(day)
      ? restDays.filter((d) => d !== day)
      : [...restDays, day];
    setRestDays(updated);
    saveRestDays(updated);
  };

  const selectedCourseName = selectedCourse
    ? courses.find((c) => c.id === selectedCourse)?.name || ''
    : '';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CalendarCheck className="h-6 w-6 text-blue-600" />
            Planner
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Week {currentWeek} - {newCourses.length} new, {reviews.length} review(s)
            {isRestDay && ' (Rest day)'}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant={view === 'list' ? 'default' : 'ghost'}
            className="h-8"
            onClick={() => setView('list')}
          >
            List
          </Button>
          <Button
            size="sm"
            variant={view === 'calendar' ? 'default' : 'ghost'}
            className="h-8"
            onClick={() => setView('calendar')}
          >
            <CalendarDays className="h-3.5 w-3.5 mr-1" />
            Calendar
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-8"
            onClick={() => setShowRestSettings(!showRestSettings)}
          >
            <Coffee className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Rest days settings */}
      {showRestSettings && (
        <Card>
          <CardContent className="py-3 px-4">
            <p className="text-sm font-medium mb-2">Rest Days (no new courses)</p>
            <div className="flex gap-2">
              {DAY_NAMES.map((name, idx) => (
                <button
                  key={idx}
                  onClick={() => toggleRestDay(idx)}
                  className={`w-10 h-10 rounded-full text-xs font-medium transition-colors ${
                    restDays.includes(idx)
                      ? 'bg-blue-500 text-white'
                      : 'bg-muted hover:bg-muted/80 text-foreground'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Rest day notice */}
      {isRestDay && (
        <Card className="border-blue-200 dark:border-blue-900">
          <CardContent className="py-4 px-4 text-center">
            <Coffee className="h-8 w-8 text-blue-500 mx-auto mb-2" />
            <p className="text-sm font-medium">Rest Day</p>
            <p className="text-xs text-muted-foreground mt-1">
              No new courses today. You can still review overdue courses.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Catch-up mode */}
      {behindBy > 10 && (
        <Card className="border-amber-200 dark:border-amber-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <Zap className="h-4 w-4" />
              Catch-up Mode
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              You're ~{behindBy} courses behind schedule. Consider adding{' '}
              {Math.ceil(behindBy / 14)} extra courses per day for the next 2 weeks to catch up.
            </p>
          </CardContent>
        </Card>
      )}

      {/* CALENDAR VIEW */}
      {view === 'calendar' && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              {today.toLocaleDateString('en', { month: 'long', year: 'numeric' })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1">
              {DAY_NAMES.map((d) => (
                <div key={d} className="text-center text-xs text-muted-foreground font-medium py-1">
                  {d}
                </div>
              ))}
              {calendarData.map((day, i) => {
                const total = day.studied + day.reviewed;
                return (
                  <div
                    key={i}
                    className={`aspect-square rounded-md flex flex-col items-center justify-center text-xs transition-colors ${
                      day.isToday
                        ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-950/30'
                        : day.isCurrentMonth
                        ? day.isRestDay
                          ? 'bg-muted/30'
                          : 'bg-background'
                        : 'opacity-30'
                    }`}
                  >
                    <span className={day.isToday ? 'font-bold text-blue-600' : ''}>
                      {day.date.getDate()}
                    </span>
                    {total > 0 && (
                      <span className="text-[10px] font-medium text-green-600">{total}</span>
                    )}
                    {day.isRestDay && day.isCurrentMonth && (
                      <div className="w-1 h-1 rounded-full bg-blue-400 mt-0.5" />
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* LIST VIEW */}
      {view === 'list' && (
        <>
          {/* Overdue reviews */}
          {overdue.length > 0 && (
            <Card className="border-red-200 dark:border-red-900">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2 text-red-600 dark:text-red-400">
                  <AlertTriangle className="h-4 w-4" />
                  Overdue ({overdue.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {overdue.map((r) => {
                  const c = courses.find((c) => c.id === r.courseId);
                  if (!c) return null;
                  const p = progress.get(c.id);
                  const section = sectionMap[c.section];
                  return (
                    <div
                      key={r.courseId}
                      className="flex items-center gap-3 py-2 px-3 rounded-md bg-red-50 dark:bg-red-950/30"
                    >
                      <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: LEVEL_COLORS[(p?.level || 0) as Level] }} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{c.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge variant="outline" className="text-xs px-1.5 py-0" style={{ borderColor: section?.color, color: section?.textColor }}>
                            {section?.shortName}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{c.ref}</span>
                        </div>
                      </div>
                      <Button size="sm" variant="outline" className="shrink-0" onClick={() => handleReview(r.courseId)}>
                        Review
                      </Button>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {/* New courses */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  New Courses ({newCourses.length})
                </CardTitle>
                {newCourses.length > 1 && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => {
                      setBatchIds(newCourses.map((c) => c.id));
                      setDialogMode('complete');
                      setDialogOpen(true);
                    }}
                  >
                    Mark All
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {newCourses.length > 0 ? (
                newCourses.map((c) => {
                  const section = sectionMap[c.section];
                  return (
                    <div key={c.id} className="flex items-center gap-2 py-2 px-3 rounded-md bg-accent/50">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: section?.color }} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{c.name}</p>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          <Badge variant="outline" className="text-xs px-1.5 py-0" style={{ borderColor: section?.color, color: section?.textColor }}>
                            {section?.shortName}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{c.ref}</span>
                          {c.pdfPage && (
                            <a
                              href={getPdfUrl(c.pdfPage)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-blue-500 hover:text-blue-700 flex items-center gap-0.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Eye className="h-3 w-3" />
                              p.{c.pdfPage}
                            </a>
                          )}
                        </div>
                      </div>
                      <Button size="sm" className="shrink-0" onClick={() => handleComplete(c.id)}>Done</Button>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  All courses for this week are done!
                </p>
              )}
            </CardContent>
          </Card>

          {/* Due today reviews */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <RotateCcw className="h-4 w-4" />
                Today's Reviews ({dueToday.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {dueToday.length > 0 ? (
                dueToday.map((r) => {
                  const c = courses.find((c) => c.id === r.courseId);
                  if (!c) return null;
                  const p = progress.get(c.id);
                  const section = sectionMap[c.section];
                  return (
                    <div key={r.courseId} className="flex items-center gap-3 py-2 px-3 rounded-md bg-accent/50">
                      <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: LEVEL_COLORS[(p?.level || 0) as Level] }} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{c.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge variant="outline" className="text-xs px-1.5 py-0" style={{ borderColor: section?.color, color: section?.textColor }}>
                            {section?.shortName}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{c.ref}</span>
                        </div>
                      </div>
                      <Button size="sm" variant="outline" className="shrink-0" onClick={() => handleReview(r.courseId)}>
                        Review
                      </Button>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-muted-foreground py-4 text-center">No reviews for today</p>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <LevelDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setSelectedCourse(null); setBatchIds([]); }}
        onSelect={handleLevelSelect}
        courseName={batchIds.length > 0 ? `${batchIds.length} courses` : selectedCourseName}
        mode={dialogMode}
      />

      {undoToast && (
        <Toast
          message={undoToast.message}
          action={{ label: 'Undo', onClick: undoToast.undoFn }}
          onDismiss={() => setUndoToast(null)}
        />
      )}
    </div>
  );
}
