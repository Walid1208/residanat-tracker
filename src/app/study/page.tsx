'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  BookOpenCheck,
  MessageSquare,
  Brain,
  FileText,
  Search,
  Settings,
  CheckCircle2,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { courses, type Course } from '@/data/courses';
import { sectionMap } from '@/data/sections';
import { getPdfUrl } from '@/lib/types';
import { LEVEL_COLORS, type Level } from '@/lib/spaced-repetition';
import { loadStudyState, saveStudyState, clearStudyState } from '@/lib/storage';
import { useProgress } from '@/hooks/use-progress';
import { CoursePicker } from '@/components/study/course-picker';
import { QuestionNotepad } from '@/components/study/question-notepad';
import { StudyQuiz } from '@/components/study/study-quiz';
import { LevelDialog } from '@/components/level-dialog';
import {
  ApiSettingsDialog,
  getStoredApiKey,
  getStoredProvider,
} from '@/components/api-settings-dialog';

type StudyTab = 'questions' | 'answers' | 'quiz';
type MobileTab = 'pdf' | 'questions' | 'answers' | 'quiz';

export default function StudyPage() {
  const { progress, completeCourse, reviewCourse } = useProgress();

  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [levelOpen, setLevelOpen] = useState(false);

  // Study state
  const [questions, setQuestions] = useState('');
  const [answers, setAnswers] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState<{
    score: number;
    total: number;
  } | null>(null);

  // Tabs
  const [desktopTab, setDesktopTab] = useState<StudyTab>('questions');
  const [mobileTab, setMobileTab] = useState<MobileTab>('pdf');

  // Restore saved state
  useEffect(() => {
    const saved = loadStudyState();
    if (saved) {
      const course = courses.find((c) => c.id === saved.courseId);
      if (course) {
        setSelectedCourse(course);
        setQuestions(saved.questions || '');
        setAnswers(saved.answers);
        if (saved.answers) setDesktopTab('answers');
      }
    }
  }, []);

  // Save state on changes
  useEffect(() => {
    if (selectedCourse) {
      saveStudyState({
        courseId: selectedCourse.id,
        courseName: selectedCourse.name,
        questions,
        answers,
        quizScore: quizScore?.score ?? null,
        startedAt: new Date().toISOString(),
      });
    }
  }, [selectedCourse, questions, answers, quizScore]);

  const handleSelectCourse = (course: Course) => {
    setSelectedCourse(course);
    setQuestions('');
    setAnswers(null);
    setError(null);
    setQuizScore(null);
    setDesktopTab('questions');
    setMobileTab('pdf');
    clearStudyState();
  };

  const handleSendQuestions = useCallback(async () => {
    if (!selectedCourse || !questions.trim()) return;

    const apiKey = getStoredApiKey();
    if (!apiKey) {
      setSettingsOpen(true);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const questionLines = questions
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

      const res = await fetch('/api/study-qa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseName: selectedCourse.name,
          questions: questionLines,
          apiKey,
          provider: getStoredProvider(),
          previousContext: answers,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to get answers');
        return;
      }

      // Append to existing answers if follow-up
      if (answers) {
        setAnswers(answers + '\n\n---\n\n' + data.answer);
      } else {
        setAnswers(data.answer);
      }
      setDesktopTab('answers');
      setMobileTab('answers');
      setQuestions('');
    } catch {
      setError('Network error. Check your connection.');
    } finally {
      setLoading(false);
    }
  }, [selectedCourse, questions, answers]);

  const handleQuizComplete = (score: number, total: number) => {
    setQuizScore({ score, total });
    if (score >= Math.ceil(total * 0.8)) {
      // Passed - prompt to mark course
      setLevelOpen(true);
    }
  };

  const handleLevelSelect = (level: Level) => {
    if (!selectedCourse) return;
    const existing = progress.get(selectedCourse.id);
    if (existing && existing.level > 0) {
      reviewCourse(selectedCourse.id, level);
    } else {
      completeCourse(selectedCourse.id, level);
    }
    setLevelOpen(false);
  };

  const hasApiKey = typeof window !== 'undefined' && !!getStoredApiKey();

  // No course selected - show empty state
  if (!selectedCourse) {
    return (
      <>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6">
          <BookOpenCheck className="h-16 w-16 text-muted-foreground/30" />
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold">Study Mode</h1>
            <p className="text-muted-foreground max-w-md">
              Read the PDF, accumulate questions, send them all to AI,
              then test yourself with a quiz.
            </p>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => setPickerOpen(true)} size="lg">
              <Search className="h-4 w-4 mr-2" />
              Choose a Course
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings className="h-4 w-4 mr-2" />
              API Key
            </Button>
          </div>
        </div>

        <CoursePicker
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          onSelect={handleSelectCourse}
          progress={progress}
        />
        <ApiSettingsDialog
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
        />
      </>
    );
  }

  const sec = sectionMap[selectedCourse.section];
  const level = progress.get(selectedCourse.id)?.level ?? 0;

  const tabButtons = (
    tabs: { id: string; label: string; icon: React.ReactNode }[],
    active: string,
    onChange: (id: string) => void
  ) => (
    <div className="flex border-b border-border">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            active === tab.id
              ? 'border-blue-500 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          {tab.icon}
          {tab.label}
        </button>
      ))}
    </div>
  );

  const rightPanelContent = (activeTab: string) => {
    switch (activeTab) {
      case 'questions':
        return (
          <div className="p-4 flex-1 flex flex-col">
            <QuestionNotepad
              questions={questions}
              onChange={setQuestions}
              onSend={handleSendQuestions}
              loading={loading}
              disabled={!hasApiKey}
            />
            {error && (
              <p className="text-sm text-red-500 mt-2 text-center">{error}</p>
            )}
          </div>
        );

      case 'answers':
        return (
          <div className="p-4 flex-1 overflow-y-auto">
            {answers ? (
              <div className="space-y-4">
                <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap text-sm leading-relaxed">
                  {answers}
                </div>
                <div className="border-t border-border pt-4">
                  <p className="text-xs text-muted-foreground mb-2">
                    Follow-up questions:
                  </p>
                  <div className="flex gap-2">
                    <textarea
                      value={questions}
                      onChange={(e) => setQuestions(e.target.value)}
                      placeholder="Type follow-up questions..."
                      className="flex-1 resize-none rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-ring"
                      rows={2}
                    />
                    <Button
                      size="sm"
                      onClick={handleSendQuestions}
                      disabled={loading || !questions.trim() || !hasApiKey}
                      className="self-end"
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowRight className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground">
                <MessageSquare className="h-10 w-10 opacity-30" />
                <p className="text-sm">
                  Send your questions first to see AI answers here
                </p>
              </div>
            )}
          </div>
        );

      case 'quiz':
        return (
          <div className="p-4 flex-1 overflow-y-auto">
            <StudyQuiz
              courseName={selectedCourse.name}
              courseId={selectedCourse.id}
              onNeedApiKey={() => setSettingsOpen(true)}
              onComplete={handleQuizComplete}
            />
            {quizScore && quizScore.score >= Math.ceil(quizScore.total * 0.8) && (
              <div className="mt-4 p-3 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-green-800 dark:text-green-200">
                      Ready to mark as done!
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-green-300"
                    onClick={() => setLevelOpen(true)}
                  >
                    Mark Done
                  </Button>
                </div>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <>
      {/* Course header */}
      <div className="flex items-center gap-3 mb-4">
        <span
          className="w-3 h-3 rounded-full shrink-0"
          style={{ backgroundColor: LEVEL_COLORS[level] }}
        />
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-bold truncate">{selectedCourse.name}</h1>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs text-muted-foreground">
              {selectedCourse.ref}
            </span>
            <Badge
              variant="outline"
              className="text-[10px] h-4 px-1"
              style={{ borderColor: sec.color, color: sec.textColor }}
            >
              {sec.shortName}
            </Badge>
            {selectedCourse.pdfPage && (
              <span className="text-xs text-muted-foreground">
                p.{selectedCourse.pdfPage}
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPickerOpen(true)}
          >
            Change
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Desktop: Split layout */}
      <div className="hidden md:grid md:grid-cols-2 gap-4" style={{ height: 'calc(100vh - 180px)' }}>
        {/* Left: PDF */}
        <Card className="overflow-hidden flex flex-col">
          <div className="bg-muted/50 px-3 py-2 border-b flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">PDF</span>
            {selectedCourse.pdfPage && (
              <span className="text-xs text-muted-foreground ml-auto">
                Page {selectedCourse.pdfPage}
              </span>
            )}
          </div>
          <iframe
            src={getPdfUrl(selectedCourse.pdfPage ?? undefined)}
            className="flex-1 w-full border-0"
            title="Course PDF"
          />
        </Card>

        {/* Right: Tabs */}
        <Card className="overflow-hidden flex flex-col">
          {tabButtons(
            [
              { id: 'questions', label: 'Questions', icon: <MessageSquare className="h-3.5 w-3.5" /> },
              { id: 'answers', label: 'Answers', icon: <BookOpenCheck className="h-3.5 w-3.5" /> },
              { id: 'quiz', label: 'Quiz', icon: <Brain className="h-3.5 w-3.5" /> },
            ],
            desktopTab,
            (id) => setDesktopTab(id as StudyTab)
          )}
          {rightPanelContent(desktopTab)}
        </Card>
      </div>

      {/* Mobile: Tabbed full-width */}
      <div className="md:hidden">
        {tabButtons(
          [
            { id: 'pdf', label: 'PDF', icon: <FileText className="h-3.5 w-3.5" /> },
            { id: 'questions', label: 'Q&A', icon: <MessageSquare className="h-3.5 w-3.5" /> },
            { id: 'answers', label: 'Answers', icon: <BookOpenCheck className="h-3.5 w-3.5" /> },
            { id: 'quiz', label: 'Quiz', icon: <Brain className="h-3.5 w-3.5" /> },
          ],
          mobileTab,
          (id) => setMobileTab(id as MobileTab)
        )}

        {mobileTab === 'pdf' ? (
          <div style={{ height: 'calc(100vh - 280px)' }}>
            <iframe
              src={getPdfUrl(selectedCourse.pdfPage ?? undefined)}
              className="w-full h-full border-0 rounded-b-lg"
              title="Course PDF"
            />
          </div>
        ) : (
          <Card className="mt-0 rounded-t-none border-t-0" style={{ minHeight: '60vh' }}>
            {rightPanelContent(mobileTab)}
          </Card>
        )}
      </div>

      {/* Dialogs */}
      <CoursePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={handleSelectCourse}
        progress={progress}
      />
      <ApiSettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
      <LevelDialog
        open={levelOpen}
        onClose={() => setLevelOpen(false)}
        onSelect={handleLevelSelect}
        courseName={selectedCourse.name}
        mode={progress.get(selectedCourse.id)?.level ? 'review' : 'complete'}
      />
    </>
  );
}
