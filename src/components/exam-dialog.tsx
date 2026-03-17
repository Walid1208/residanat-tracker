'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Timer, Play, Trophy, RotateCcw } from 'lucide-react';
import { courses } from '@/data/courses';
import { sections } from '@/data/sections';
import { getStoredApiKey, getStoredProvider } from './api-settings-dialog';

const EXAM_HISTORY_KEY = 'residanat-exam-history';

interface ExamQuestion {
  courseId: number;
  courseName: string;
  question: string;
  options: string[];
  correctAnswers: number[];
  explanation: string;
}

interface ExamResult {
  id: string;
  date: string;
  section: string;
  questionCount: number;
  score: number;
  timeSeconds: number;
  questions: { courseName: string; correct: boolean }[];
}

type ExamPhase = 'setup' | 'loading' | 'exam' | 'results' | 'history';

export function ExamDialog({
  open,
  onClose,
  onNeedApiKey,
}: {
  open: boolean;
  onClose: () => void;
  onNeedApiKey: () => void;
}) {
  const [phase, setPhase] = useState<ExamPhase>('setup');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [questionCount, setQuestionCount] = useState('10');
  const [timeLimit, setTimeLimit] = useState('30'); // minutes
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Map<number, Set<number>>>(new Map());
  const [submitted, setSubmitted] = useState<Set<number>>(new Set());
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [examHistory, setExamHistory] = useState<ExamResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef(0);

  // Load history
  useEffect(() => {
    try {
      const raw = localStorage.getItem(EXAM_HISTORY_KEY);
      if (raw) setExamHistory(JSON.parse(raw));
    } catch { /* ignore */ }
  }, []);

  // Timer
  useEffect(() => {
    if (phase === 'exam' && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((t) => {
          if (t <= 1) {
            // Time's up - auto finish
            finishExam();
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase, timeLeft > 0]);

  const startExam = async () => {
    const apiKey = getStoredApiKey();
    if (!apiKey) {
      onNeedApiKey();
      return;
    }

    const count = parseInt(questionCount);
    const filteredCourses = sectionFilter === 'all'
      ? courses
      : courses.filter((c) => c.section === sectionFilter);

    // Pick random courses
    const shuffled = [...filteredCourses].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, Math.min(count, shuffled.length));

    setPhase('loading');
    setError(null);

    try {
      // Generate questions for all selected courses in batch
      const batchSize = 3;
      const allQuestions: ExamQuestion[] = [];

      for (let i = 0; i < selected.length; i += batchSize) {
        const batch = selected.slice(i, i + batchSize);
        const promises = batch.map(async (course) => {
          const res = await fetch('/api/quiz', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              courseName: course.name,
              apiKey,
              provider: getStoredProvider(),
            }),
          });
          const data = await res.json();
          if (data.questions && data.questions.length > 0) {
            // Take just 1 question per course for exam
            const q = data.questions[0];
            return {
              courseId: course.id,
              courseName: course.name,
              ...q,
            } as ExamQuestion;
          }
          return null;
        });

        const results = await Promise.all(promises);
        results.forEach((r) => r && allQuestions.push(r));
      }

      if (allQuestions.length === 0) {
        setError('Failed to generate exam questions');
        setPhase('setup');
        return;
      }

      setQuestions(allQuestions);
      setCurrentIdx(0);
      setAnswers(new Map());
      setSubmitted(new Set());
      setScore(0);
      setTimeLeft(parseInt(timeLimit) * 60);
      startTimeRef.current = Date.now();
      setPhase('exam');
    } catch {
      setError('Network error generating questions');
      setPhase('setup');
    }
  };

  const toggleAnswer = (qIdx: number, optIdx: number) => {
    if (submitted.has(qIdx)) return;
    const current = answers.get(qIdx) || new Set();
    const next = new Set(current);
    if (next.has(optIdx)) next.delete(optIdx);
    else next.add(optIdx);
    setAnswers(new Map(answers).set(qIdx, next));
  };

  const submitAnswer = () => {
    const sel = answers.get(currentIdx) || new Set();
    if (sel.size === 0) return;

    const q = questions[currentIdx];
    const correct = new Set(q.correctAnswers);
    const isCorrect = sel.size === correct.size && [...sel].every((s) => correct.has(s));
    if (isCorrect) setScore((s) => s + 1);

    setSubmitted(new Set(submitted).add(currentIdx));
  };

  const finishExam = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    const elapsed = Math.round((Date.now() - startTimeRef.current) / 1000);

    // Auto-submit unanswered
    let finalScore = score;
    const finalSubmitted = new Set(submitted);
    questions.forEach((q, idx) => {
      if (!finalSubmitted.has(idx)) {
        const sel = answers.get(idx) || new Set();
        const correct = new Set(q.correctAnswers);
        const isCorrect = sel.size === correct.size && [...sel].every((s) => correct.has(s));
        if (isCorrect) finalScore++;
        finalSubmitted.add(idx);
      }
    });
    setScore(finalScore);
    setSubmitted(finalSubmitted);

    // Save to history
    const result: ExamResult = {
      id: Date.now().toString(36),
      date: new Date().toISOString(),
      section: sectionFilter === 'all' ? 'All Sections' : sectionFilter,
      questionCount: questions.length,
      score: finalScore,
      timeSeconds: elapsed,
      questions: questions.map((q, i) => {
        const sel = answers.get(i) || new Set();
        const correct = new Set(q.correctAnswers);
        return {
          courseName: q.courseName,
          correct: sel.size === correct.size && [...sel].every((s) => correct.has(s)),
        };
      }),
    };

    const updated = [result, ...examHistory].slice(0, 50);
    setExamHistory(updated);
    localStorage.setItem(EXAM_HISTORY_KEY, JSON.stringify(updated));

    setPhase('results');
  }, [questions, answers, submitted, score, sectionFilter, examHistory]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base flex items-center gap-2">
            <Trophy className="h-4 w-4" />
            Practice Exam
          </DialogTitle>
        </DialogHeader>

        {/* SETUP */}
        {phase === 'setup' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Section</label>
              <Select value={sectionFilter === 'all' ? undefined : sectionFilter} onValueChange={(v) => setSectionFilter(v ?? 'all')}>
                <SelectTrigger><SelectValue placeholder="All Sections" /></SelectTrigger>
                <SelectContent>
                  {sections.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.shortName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Questions</label>
              <Select value={questionCount} onValueChange={(v) => setQuestionCount(v ?? '10')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5 questions</SelectItem>
                  <SelectItem value="10">10 questions</SelectItem>
                  <SelectItem value="20">20 questions</SelectItem>
                  <SelectItem value="30">30 questions</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Time Limit</label>
              <Select value={timeLimit} onValueChange={(v) => setTimeLimit(v ?? '30')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">15 minutes</SelectItem>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="45">45 minutes</SelectItem>
                  <SelectItem value="60">60 minutes</SelectItem>
                  <SelectItem value="90">90 minutes</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <div className="flex gap-2">
              <Button onClick={startExam} className="flex-1">
                <Play className="h-4 w-4 mr-2" />
                Start Exam
              </Button>
              <Button variant="outline" onClick={() => setPhase('history')}>
                History
              </Button>
            </div>
          </div>
        )}

        {/* LOADING */}
        {phase === 'loading' && (
          <div className="flex flex-col items-center py-12 gap-3">
            <div className="animate-spin h-8 w-8 border-2 border-blue-500 border-t-transparent rounded-full" />
            <p className="text-sm text-muted-foreground">Generating exam questions...</p>
            <p className="text-xs text-muted-foreground">This may take a moment</p>
          </div>
        )}

        {/* EXAM */}
        {phase === 'exam' && questions[currentIdx] && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Badge variant="secondary">{currentIdx + 1}/{questions.length}</Badge>
              <div className="flex items-center gap-2">
                <Badge variant="outline">Score: {score}</Badge>
                <Badge variant={timeLeft < 60 ? 'destructive' : 'secondary'}>
                  <Timer className="h-3 w-3 mr-1" />
                  {formatTime(timeLeft)}
                </Badge>
              </div>
            </div>

            <p className="text-xs text-muted-foreground">{questions[currentIdx].courseName}</p>
            <p className="text-sm font-medium">{questions[currentIdx].question}</p>

            <div className="space-y-2">
              {questions[currentIdx].options.map((opt, idx) => {
                const isSelected = answers.get(currentIdx)?.has(idx);
                const isSubmitted = submitted.has(currentIdx);
                const isCorrect = questions[currentIdx].correctAnswers.includes(idx);

                let cls = 'w-full text-left text-sm px-3 py-2.5 rounded-md border transition-colors ';
                if (isSubmitted) {
                  if (isCorrect) cls += 'bg-green-50 border-green-300 dark:bg-green-950 dark:border-green-700';
                  else if (isSelected) cls += 'bg-red-50 border-red-300 dark:bg-red-950 dark:border-red-700';
                  else cls += 'border-border opacity-50';
                } else if (isSelected) {
                  cls += 'bg-blue-50 border-blue-300 dark:bg-blue-950 dark:border-blue-700';
                } else {
                  cls += 'border-border hover:bg-muted/50 cursor-pointer';
                }

                return (
                  <button key={idx} className={cls} onClick={() => toggleAnswer(currentIdx, idx)} disabled={isSubmitted}>
                    {opt}
                  </button>
                );
              })}
            </div>

            {submitted.has(currentIdx) && questions[currentIdx].explanation && (
              <div className="bg-muted/50 rounded-md p-3 text-sm text-muted-foreground">
                {questions[currentIdx].explanation}
              </div>
            )}

            <div className="flex justify-between">
              {!submitted.has(currentIdx) ? (
                <Button size="sm" onClick={submitAnswer} disabled={!(answers.get(currentIdx)?.size)}>
                  Submit
                </Button>
              ) : currentIdx < questions.length - 1 ? (
                <Button size="sm" onClick={() => setCurrentIdx((i) => i + 1)}>Next</Button>
              ) : (
                <Button size="sm" onClick={finishExam}>Finish Exam</Button>
              )}
              <Button size="sm" variant="ghost" onClick={finishExam}>
                End Early
              </Button>
            </div>
          </div>
        )}

        {/* RESULTS */}
        {phase === 'results' && (
          <div className="space-y-4 text-center">
            <div className="text-5xl font-bold">{score}/{questions.length}</div>
            <p className="text-lg">{Math.round((score / questions.length) * 100)}%</p>
            <p className="text-muted-foreground">
              {score === questions.length ? 'Perfect!' : score >= questions.length * 0.7 ? 'Good job!' : 'Keep studying!'}
            </p>

            <div className="space-y-1 text-left">
              {questions.map((q, i) => {
                const sel = answers.get(i) || new Set();
                const correct = new Set(q.correctAnswers);
                const isCorrect = sel.size === correct.size && [...sel].every((s) => correct.has(s));
                return (
                  <div key={i} className="flex items-center gap-2 text-sm py-1">
                    <span className={isCorrect ? 'text-green-500' : 'text-red-500'}>
                      {isCorrect ? 'O' : 'X'}
                    </span>
                    <span className="truncate">{q.courseName}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex gap-2 justify-center">
              <Button size="sm" onClick={() => setPhase('setup')}>
                <RotateCcw className="h-4 w-4 mr-1" />
                New Exam
              </Button>
              <Button size="sm" variant="outline" onClick={onClose}>Close</Button>
            </div>
          </div>
        )}

        {/* HISTORY */}
        {phase === 'history' && (
          <div className="space-y-3">
            <Button size="sm" variant="ghost" onClick={() => setPhase('setup')}>Back</Button>
            {examHistory.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No exams taken yet</p>
            ) : (
              examHistory.map((exam) => (
                <Card key={exam.id}>
                  <CardContent className="py-3 px-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">{exam.score}/{exam.questionCount} ({Math.round((exam.score / exam.questionCount) * 100)}%)</p>
                        <p className="text-xs text-muted-foreground">{exam.section} - {formatTime(exam.timeSeconds)}</p>
                      </div>
                      <span className="text-xs text-muted-foreground">{new Date(exam.date).toLocaleDateString()}</span>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
