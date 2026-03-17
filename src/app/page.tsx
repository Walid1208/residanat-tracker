'use client';

import { useState } from 'react';
import { useProgress } from '@/hooks/use-progress';
import { useHistory } from '@/hooks/use-history';
import { useAchievements } from '@/hooks/use-achievements';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { sections, sectionMap } from '@/data/sections';
import { courses } from '@/data/courses';
import { getCurrentWeek, getNewCoursesForToday, getReviewsDueToday } from '@/lib/daily-planner';
import { stages } from '@/data/stages';
import { getDaysUntilExam, getOverallReadiness, getWeakAreas } from '@/lib/readiness';
import { LevelDialog } from '@/components/level-dialog';
import { AchievementsDialog } from '@/components/achievements-dialog';
import { WeeklyReportDialog } from '@/components/weekly-report-dialog';
import { ExportImportDialog } from '@/components/export-import-dialog';
import { HistoryDialog } from '@/components/history-dialog';
import { Toast } from '@/components/toast';
import { loadProgress, saveProgress } from '@/lib/storage';
import type { Level } from '@/lib/spaced-repetition';
import {
  BookOpen,
  CheckCircle2,
  Flame,
  RotateCcw,
  GraduationCap,
  Calendar,
  Target,
  AlertTriangle,
  Trophy,
  BarChart3,
  Zap,
  Download,
  History,
  Eye,
} from 'lucide-react';
import { getPdfUrl } from '@/lib/types';

export default function Dashboard() {
  const { progress, stats, isLoaded, completeCourse, reviewCourse } = useProgress();
  const { history, recordAction, clearHistory } = useHistory();
  const {
    player,
    recordComplete,
    recordReview,
    checkAchievements,
    newAchievement,
    setNewAchievement,
    dailyChallenge,
    dailyChallengeProgress,
    dailyChallengeComplete,
    xpProgress,
    xpToNextLevel,
  } = useAchievements(progress);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<number | null>(null);
  const [dialogMode, setDialogMode] = useState<'complete' | 'review'>('complete');
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [weeklyReportOpen, setWeeklyReportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [undoToast, setUndoToast] = useState<{ message: string; undoFn: () => void } | null>(null);

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const today = new Date();
  const currentWeek = getCurrentWeek(today);
  const newCourses = getNewCoursesForToday(progress, today);
  const reviews = getReviewsDueToday(progress, today);
  const overdueCount = reviews.filter((r) => r.overdue).length;
  const daysLeft = getDaysUntilExam();
  const readiness = getOverallReadiness(progress);
  const weakAreas = getWeakAreas(progress);

  const currentStage = stages.find(
    (s) => currentWeek >= s.weeks[0] && currentWeek <= s.weeks[1]
  );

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
    if (selectedCourse === null) return;
    const prevState = progress.get(selectedCourse) || null;
    const courseName = courses.find((c) => c.id === selectedCourse)?.name || '';
    const courseId = selectedCourse;

    if (dialogMode === 'complete') {
      completeCourse(courseId, level);
      recordComplete();
    } else {
      reviewCourse(courseId, level);
      recordReview(level === 3);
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

    setTimeout(() => checkAchievements(), 500);
    setDialogOpen(false);
    setSelectedCourse(null);
  };

  const selectedCourseName = selectedCourse
    ? courses.find((c) => c.id === selectedCourse)?.name || ''
    : '';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <GraduationCap className="h-7 w-7 text-blue-600" />
            Residanat Tracker
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Week {currentWeek}
            {currentStage && ` \u2022 ${currentStage.name}`}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setWeeklyReportOpen(true)}
            className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground"
            title="Weekly Report"
          >
            <BarChart3 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setHistoryOpen(true)}
            className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground"
            title="Action History"
          >
            <History className="h-4 w-4" />
          </button>
          <button
            onClick={() => setExportOpen(true)}
            className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground"
            title="Export/Import Data"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* XP Bar + Level */}
      <Card className="bg-gradient-to-r from-blue-500/5 to-purple-500/5">
        <CardContent className="pt-4 pb-3 px-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                {player.level}
              </div>
              <div>
                <p className="text-sm font-bold">Level {player.level}</p>
                <p className="text-xs text-muted-foreground">{player.xp} XP</p>
              </div>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setAchievementsOpen(true)}>
              <Trophy className="h-4 w-4 mr-1 text-amber-500" />
              {player.unlockedAchievements.length} Badges
            </Button>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all"
              style={{ width: `${xpProgress}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-1">{xpToNextLevel} XP to next level</p>
        </CardContent>
      </Card>

      {/* Daily Challenge */}
      <Card className={dailyChallengeComplete ? 'border-green-300 dark:border-green-800' : ''}>
        <CardContent className="pt-4 pb-3 px-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className={`h-4 w-4 ${dailyChallengeComplete ? 'text-green-500' : 'text-amber-500'}`} />
              <div>
                <p className="text-sm font-medium">
                  {dailyChallengeComplete ? 'Challenge Complete!' : 'Daily Challenge'}
                </p>
                <p className="text-xs text-muted-foreground">{dailyChallenge.description}</p>
              </div>
            </div>
            <Badge variant={dailyChallengeComplete ? 'default' : 'secondary'}>
              {dailyChallengeProgress}/{dailyChallenge.target}
            </Badge>
          </div>
          {!dailyChallengeComplete && (
            <Progress
              value={(dailyChallengeProgress / dailyChallenge.target) * 100}
              className="h-1.5 mt-2"
            />
          )}
        </CardContent>
      </Card>

      {/* 4 stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="pt-4 pb-3 px-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <BookOpen className="h-4 w-4" />
              <span className="text-xs font-medium">Completed</span>
            </div>
            <p className="text-2xl font-bold">{stats.completed}</p>
            <p className="text-xs text-muted-foreground">/ 563</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 pb-3 px-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-xs font-medium">Progress</span>
            </div>
            <p className="text-2xl font-bold">{stats.percentComplete}%</p>
            <Progress value={stats.percentComplete} className="h-1.5 mt-1" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 pb-3 px-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Flame className="h-4 w-4" />
              <span className="text-xs font-medium">Streak</span>
            </div>
            <p className="text-2xl font-bold">{stats.streak}</p>
            <p className="text-xs text-muted-foreground">days</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 pb-3 px-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <RotateCcw className="h-4 w-4" />
              <span className="text-xs font-medium">Reviews</span>
            </div>
            <p className="text-2xl font-bold">{reviews.length}</p>
            {overdueCount > 0 && (
              <p className="text-xs text-red-500">{overdueCount} overdue</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Exam readiness */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Target className="h-4 w-4" />
            Exam Readiness
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6 mb-4">
            <div>
              <p className="text-3xl font-bold">{daysLeft}</p>
              <p className="text-xs text-muted-foreground">days left</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-blue-600">{readiness}%</p>
              <p className="text-xs text-muted-foreground">ready</p>
            </div>
          </div>
          {weakAreas.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-3 w-3" />
                Focus areas:
              </p>
              {weakAreas.slice(0, 3).map(({ section, readiness: r }) => (
                <div key={section.id} className="flex items-center gap-2 text-sm">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: section.color }} />
                  <span>{section.shortName}</span>
                  <span className="text-muted-foreground ml-auto">{r}%</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Daily plan with quick-complete */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Today's Plan
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {newCourses.length > 0 ? (
            <div>
              <p className="text-sm font-medium mb-2">New Courses ({newCourses.length})</p>
              <div className="space-y-1.5">
                {newCourses.slice(0, 5).map((c) => (
                  <div key={c.id} className="flex items-center gap-2 text-sm py-1.5 px-3 rounded-md bg-accent/50">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: sectionMap[c.section]?.color }} />
                    <span className="truncate flex-1">{c.name}</span>
                    {c.pdfPage && (
                      <a
                        href={getPdfUrl(c.pdfPage)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 text-muted-foreground/40 hover:text-blue-600 transition-colors"
                        title={`PDF p.${c.pdfPage}`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <Badge variant="outline" className="text-xs shrink-0">{c.ref}</Badge>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs shrink-0" onClick={() => handleComplete(c.id)}>
                      Done
                    </Button>
                  </div>
                ))}
                {newCourses.length > 5 && (
                  <p className="text-xs text-muted-foreground pl-3">+ {newCourses.length - 5} more</p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">All courses for this week are done!</p>
          )}

          {reviews.length > 0 && (
            <div className="pt-2 border-t">
              <p className="text-sm font-medium mb-2">Reviews Due ({reviews.length})</p>
              <div className="space-y-1.5">
                {reviews.slice(0, 3).map((r) => {
                  const c = courses.find((c) => c.id === r.courseId);
                  if (!c) return null;
                  return (
                    <div key={r.courseId} className="flex items-center gap-2 text-sm py-1.5 px-3 rounded-md bg-accent/50">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: sectionMap[c.section]?.color }} />
                      <span className="truncate flex-1">{c.name}</span>
                      {r.overdue && <Badge variant="destructive" className="text-xs shrink-0">Overdue</Badge>}
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs shrink-0" onClick={() => handleReview(r.courseId)}>
                        Review
                      </Button>
                    </div>
                  );
                })}
                {reviews.length > 3 && (
                  <p className="text-xs text-muted-foreground pl-3">+ {reviews.length - 3} more</p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Section progress */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Progress by Section</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {sections.map((section) => {
            const completed = stats.bySectionCompleted[section.id] || 0;
            const percent = Math.round((completed / section.count) * 100);
            return (
              <div key={section.id}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: section.color }} />
                    <span className="text-sm font-medium">{section.shortName}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">{completed}/{section.count}</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${percent}%`, backgroundColor: section.color }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Comprehension Levels */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Comprehension Levels</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-4 gap-3 text-center">
            <div>
              <div className="text-2xl font-bold text-muted-foreground">{stats.byLevel[0]}</div>
              <p className="text-xs text-muted-foreground">Not done</p>
            </div>
            <div>
              <div className="text-2xl font-bold text-red-500">{stats.byLevel[1]}</div>
              <p className="text-xs text-red-500">Red</p>
            </div>
            <div>
              <div className="text-2xl font-bold text-orange-500">{stats.byLevel[2]}</div>
              <p className="text-xs text-orange-500">Orange</p>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-500">{stats.byLevel[3]}</div>
              <p className="text-xs text-green-500">Green</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dialogs */}
      <LevelDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setSelectedCourse(null); }}
        onSelect={handleLevelSelect}
        courseName={selectedCourseName}
        mode={dialogMode}
      />

      <AchievementsDialog
        open={achievementsOpen}
        onClose={() => setAchievementsOpen(false)}
        player={player}
        xpProgress={xpProgress}
        xpToNextLevel={xpToNextLevel}
      />

      <WeeklyReportDialog
        open={weeklyReportOpen}
        onClose={() => setWeeklyReportOpen(false)}
        completedTotal={stats.completed}
        readiness={readiness}
      />

      <ExportImportDialog
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        onImportComplete={() => window.location.reload()}
      />

      <HistoryDialog
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        history={history}
        onClear={clearHistory}
      />

      {/* Achievement toast */}
      {newAchievement && (
        <Toast
          message={`Achievement unlocked: ${newAchievement.title}! +${newAchievement.xpReward} XP`}
          type="achievement"
          onDismiss={() => setNewAchievement(null)}
          duration={5000}
        />
      )}

      {/* Undo toast */}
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
