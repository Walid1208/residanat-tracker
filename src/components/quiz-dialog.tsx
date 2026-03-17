'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle2, XCircle, Brain } from 'lucide-react';
import { getStoredApiKey, getStoredProvider } from './api-settings-dialog';

const QUIZ_CACHE_KEY = 'residanat-quiz-cache';
const MAX_CACHE = 50;

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswers: number[];
  explanation: string;
}

interface QuizDialogProps {
  open: boolean;
  onClose: () => void;
  courseName: string;
  courseId: number;
  onNeedApiKey: () => void;
}

function getCachedQuiz(courseId: number): QuizQuestion[] | null {
  try {
    const raw = localStorage.getItem(QUIZ_CACHE_KEY);
    if (!raw) return null;
    const cache: Record<string, QuizQuestion[]> = JSON.parse(raw);
    return cache[String(courseId)] || null;
  } catch {
    return null;
  }
}

function setCachedQuiz(courseId: number, questions: QuizQuestion[]) {
  try {
    const raw = localStorage.getItem(QUIZ_CACHE_KEY);
    const cache: Record<string, QuizQuestion[]> = raw ? JSON.parse(raw) : {};
    cache[String(courseId)] = questions;

    // LRU: keep only last MAX_CACHE entries
    const keys = Object.keys(cache);
    if (keys.length > MAX_CACHE) {
      const toRemove = keys.slice(0, keys.length - MAX_CACHE);
      toRemove.forEach((k) => delete cache[k]);
    }

    localStorage.setItem(QUIZ_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore
  }
}

export function QuizDialog({
  open,
  onClose,
  courseName,
  courseId,
  onNeedApiKey,
}: QuizDialogProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (open) {
      setCurrentIdx(0);
      setSelected(new Set());
      setSubmitted(false);
      setScore(0);
      setFinished(false);
      setError(null);

      const cached = getCachedQuiz(courseId);
      if (cached) {
        setQuestions(cached);
      } else {
        generateQuiz();
      }
    }
  }, [open, courseId]);

  const generateQuiz = async () => {
    const apiKey = getStoredApiKey();
    if (!apiKey) {
      onNeedApiKey();
      onClose();
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseName,
          apiKey,
          provider: getStoredProvider(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to generate quiz');
        return;
      }

      if (data.questions && data.questions.length > 0) {
        setQuestions(data.questions);
        setCachedQuiz(courseId, data.questions);
      } else {
        setError('No questions generated');
      }
    } catch {
      setError('Network error. Check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const toggleOption = (idx: number) => {
    if (submitted) return;
    const next = new Set(selected);
    if (next.has(idx)) {
      next.delete(idx);
    } else {
      next.add(idx);
    }
    setSelected(next);
  };

  const handleSubmit = () => {
    if (selected.size === 0) return;
    setSubmitted(true);

    const q = questions[currentIdx];
    const correct = new Set(q.correctAnswers);
    const isCorrect =
      selected.size === correct.size &&
      [...selected].every((s) => correct.has(s));

    if (isCorrect) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((i) => i + 1);
      setSelected(new Set());
      setSubmitted(false);
    } else {
      setFinished(true);
    }
  };

  const q = questions[currentIdx];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base flex items-center gap-2">
            <Brain className="h-4 w-4" />
            Quiz
          </DialogTitle>
          <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
            {courseName}
          </p>
        </DialogHeader>

        {loading && (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
            <p className="text-sm text-muted-foreground">
              Generating questions...
            </p>
          </div>
        )}

        {error && (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm text-red-500">{error}</p>
            <div className="flex justify-center gap-2">
              <Button size="sm" onClick={generateQuiz}>
                Retry
              </Button>
              <Button size="sm" variant="outline" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        )}

        {finished && (
          <div className="py-8 text-center space-y-4">
            <div className="text-5xl font-bold">
              {score}/{questions.length}
            </div>
            <p className="text-muted-foreground">
              {score === questions.length
                ? 'Perfect score!'
                : score >= questions.length * 0.6
                ? 'Good job!'
                : 'Keep studying!'}
            </p>
            <div className="flex justify-center gap-2">
              <Button
                size="sm"
                onClick={() => {
                  // Clear cache and regenerate
                  try {
                    const raw = localStorage.getItem(QUIZ_CACHE_KEY);
                    if (raw) {
                      const cache = JSON.parse(raw);
                      delete cache[String(courseId)];
                      localStorage.setItem(
                        QUIZ_CACHE_KEY,
                        JSON.stringify(cache)
                      );
                    }
                  } catch {
                    // ignore
                  }
                  setFinished(false);
                  setCurrentIdx(0);
                  setSelected(new Set());
                  setSubmitted(false);
                  setScore(0);
                  setQuestions([]);
                  generateQuiz();
                }}
              >
                New Quiz
              </Button>
              <Button size="sm" variant="outline" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        )}

        {!loading && !error && !finished && q && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Badge variant="secondary">
                {currentIdx + 1} / {questions.length}
              </Badge>
              <Badge variant="outline">Score: {score}</Badge>
            </div>

            <p className="text-sm font-medium leading-relaxed">{q.question}</p>

            <div className="space-y-2">
              {q.options.map((opt, idx) => {
                const isSelected = selected.has(idx);
                const isCorrect = q.correctAnswers.includes(idx);

                let className =
                  'w-full text-left text-sm px-3 py-2.5 rounded-md border transition-colors ';

                if (submitted) {
                  if (isCorrect) {
                    className +=
                      'bg-green-50 border-green-300 text-green-800 dark:bg-green-950 dark:border-green-700 dark:text-green-200';
                  } else if (isSelected && !isCorrect) {
                    className +=
                      'bg-red-50 border-red-300 text-red-800 dark:bg-red-950 dark:border-red-700 dark:text-red-200';
                  } else {
                    className +=
                      'border-border text-muted-foreground opacity-60';
                  }
                } else {
                  if (isSelected) {
                    className +=
                      'bg-blue-50 border-blue-300 text-blue-800 dark:bg-blue-950 dark:border-blue-700 dark:text-blue-200';
                  } else {
                    className +=
                      'border-border hover:bg-muted/50 cursor-pointer';
                  }
                }

                return (
                  <button
                    key={idx}
                    className={className}
                    onClick={() => toggleOption(idx)}
                    disabled={submitted}
                  >
                    <div className="flex items-start gap-2">
                      <span className="flex-1">{opt}</span>
                      {submitted && isCorrect && (
                        <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
                      )}
                      {submitted && isSelected && !isCorrect && (
                        <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {submitted && q.explanation && (
              <div className="bg-muted/50 rounded-md p-3 text-sm text-muted-foreground">
                {q.explanation}
              </div>
            )}

            <div className="flex justify-end">
              {!submitted ? (
                <Button
                  size="sm"
                  onClick={handleSubmit}
                  disabled={selected.size === 0}
                >
                  Check Answer
                </Button>
              ) : (
                <Button size="sm" onClick={handleNext}>
                  {currentIdx < questions.length - 1 ? 'Next' : 'See Results'}
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
