'use client';

import { useMemo } from 'react';
import { useProgress } from '@/hooks/use-progress';
import { loadSessions } from '@/lib/storage';
import { sections } from '@/data/sections';
import { courses } from '@/data/courses';
import { getSectionReadiness } from '@/lib/readiness';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart3 } from 'lucide-react';
import type { Level } from '@/lib/spaced-repetition';

export default function StatsPage() {
  const { progress, stats, isLoaded } = useProgress();

  const sessions = useMemo(() => {
    if (!isLoaded) return [];
    return loadSessions().sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }, [isLoaded]);

  // Section-level distribution
  const sectionLevels = useMemo(() => {
    return sections.map((section) => {
      const sectionCourses = courses.filter((c) => c.section === section.id);
      const levels = { 0: 0, 1: 0, 2: 0, 3: 0 };
      for (const c of sectionCourses) {
        const p = progress.get(c.id);
        const level = (p?.level || 0) as Level;
        levels[level]++;
      }
      return { section, levels, total: sectionCourses.length };
    });
  }, [progress]);

  // Section readiness
  const sectionReadiness = useMemo(() => {
    return sections.map((s) => ({
      section: s,
      readiness: getSectionReadiness(s.id, progress),
    }));
  }, [progress]);

  // Streak calendar (last 30 days)
  const last30Days = useMemo(() => {
    const days: { date: string; active: boolean; count: number }[] = [];
    const sessionMap = new Map(sessions.map((s) => [s.date, s]));
    const today = new Date();

    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const session = sessionMap.get(dateStr);
      days.push({
        date: dateStr,
        active: !!session,
        count: session ? session.coursesStudied + session.coursesRevised : 0,
      });
    }
    return days;
  }, [sessions]);

  // Weekly pace (last 4 weeks)
  const weeklyPace = useMemo(() => {
    const weeks: { label: string; count: number }[] = [];
    const today = new Date();

    for (let w = 3; w >= 0; w--) {
      const weekStart = new Date(today);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1 - w * 7);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      let count = 0;
      for (const s of sessions) {
        const d = new Date(s.date);
        if (d >= weekStart && d <= weekEnd) {
          count += s.coursesStudied;
        }
      }

      const label = `${weekStart.getDate()}/${weekStart.getMonth() + 1}`;
      weeks.push({ label, count });
    }

    return weeks;
  }, [sessions]);

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <BarChart3 className="h-6 w-6 text-blue-600" />
        Statistics
      </h1>

      {/* Global stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="pt-4 pb-3 px-4 text-center">
            <p className="text-3xl font-bold">{stats.completed}</p>
            <p className="text-xs text-muted-foreground">Completed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3 px-4 text-center">
            <p className="text-3xl font-bold">{stats.percentComplete}%</p>
            <p className="text-xs text-muted-foreground">Progress</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3 px-4 text-center">
            <p className="text-3xl font-bold text-green-500">{stats.byLevel[3]}</p>
            <p className="text-xs text-green-600 dark:text-green-400">Mastered (green)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3 px-4 text-center">
            <p className="text-3xl font-bold text-red-500">{stats.byLevel[1]}</p>
            <p className="text-xs text-red-600 dark:text-red-400">Needs review (red)</p>
          </CardContent>
        </Card>
      </div>

      {/* Streak calendar */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Last 30 Days</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-10 gap-1.5">
            {last30Days.map((day) => (
              <div
                key={day.date}
                className="aspect-square rounded-sm"
                style={{
                  backgroundColor: day.active
                    ? day.count >= 5
                      ? '#22C55E'
                      : day.count >= 3
                      ? '#86EFAC'
                      : '#BBF7D0'
                    : 'var(--color-muted)',
                }}
                title={`${day.date}: ${day.count} courses`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
            <span>Less</span>
            <div className="w-3 h-3 rounded-sm bg-muted" />
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: '#BBF7D0' }} />
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: '#86EFAC' }} />
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: '#22C55E' }} />
            <span>More</span>
          </div>
        </CardContent>
      </Card>

      {/* Section readiness */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Exam Readiness by Section</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {sectionReadiness.map(({ section, readiness }) => (
            <div key={section.id}>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: section.color }}
                  />
                  <span className="text-sm font-medium">{section.shortName}</span>
                </div>
                <span className="text-sm font-medium">{readiness}%</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${readiness}%`,
                    backgroundColor: readiness >= 70 ? '#22C55E' : readiness >= 40 ? '#F97316' : '#EF4444',
                  }}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Section level distribution */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Distribution by Section</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {sectionLevels.map(({ section, levels, total }) => (
            <div key={section.id}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: section.color }}
                  />
                  <span className="text-sm font-medium">{section.shortName}</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {total - levels[0]}/{total}
                </span>
              </div>
              <div className="flex h-4 rounded-full overflow-hidden bg-muted">
                {levels[3] > 0 && (
                  <div
                    className="bg-green-500 transition-all"
                    style={{ width: `${(levels[3] / total) * 100}%` }}
                    title={`Green: ${levels[3]}`}
                  />
                )}
                {levels[2] > 0 && (
                  <div
                    className="bg-orange-500 transition-all"
                    style={{ width: `${(levels[2] / total) * 100}%` }}
                    title={`Orange: ${levels[2]}`}
                  />
                )}
                {levels[1] > 0 && (
                  <div
                    className="bg-red-500 transition-all"
                    style={{ width: `${(levels[1] / total) * 100}%` }}
                    title={`Red: ${levels[1]}`}
                  />
                )}
              </div>
            </div>
          ))}

          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-sm bg-green-500" />
              Green
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-sm bg-orange-500" />
              Orange
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-sm bg-red-500" />
              Red
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-sm bg-muted" />
              Not done
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Weekly pace */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Weekly Pace</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-3 h-32">
            {weeklyPace.map((week, i) => {
              const maxCount = Math.max(...weeklyPace.map((w) => w.count), 1);
              const height = (week.count / maxCount) * 100;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs font-medium">{week.count}</span>
                  <div
                    className="w-full rounded-t-md bg-blue-500 transition-all"
                    style={{ height: `${Math.max(height, 4)}%` }}
                  />
                  <span className="text-xs text-muted-foreground">{week.label}</span>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Goal: 5 courses/week
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
