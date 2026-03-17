'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Loader2,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { getStoredApiKey, getStoredProvider } from '@/components/api-settings-dialog';

const QUIZ_CACHE_KEY = 'residanat-quiz-cache';
const MAX_CACHE = 50;

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswers: number[];
  explanation: string;
}

interface StudyQuizProps {
  courseName: string;
  courseId: number;
  onNeedApiKey: () => void;
  onComplete: (score: number, total: number) => void;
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

export function StudyQuiz({
  courseName,
  courseId,
  onNeedApiKey,
  onComplete,
}: StudyQuizProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const cached = getCachedQuiz(courseId);
    if (cached) {
      setQuestions(cached);
    } else {
      generateQuiz();
    }
  }, [courseId]);

  const generateQuiz = async () => {
    const apiKey = getStoredApiKey();
    if (!apiKey) {
      onNeedApiKey();
      return;
    }

    setLoading(true);
    setError(null);
    setFinished(false);
    setCurrentIdx(0);
    setSelected(new Set());
    setSubmitted(false);
    setScore(0);
    setQuestions([]);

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
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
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

    if (isCorrect) setScore((s) => s + 1);
  };

  const handleNext = () => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((i) => i + 1);
      setSelected(new Set());
      setSubmitted(false);
    } else {
      const finalScore = score + (submitted ? 0 : 0);
      setFinished(true);
      onComplete(score, questions.length);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
        <p className="text-sm text-muted-foreground">Generating quiz...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-8 text-center space-y-3">
        <p className="text-sm text-red-500">{error}</p>
        <Button size="sm" onClick={generateQuiz}>
          Retry
        </Button>
      </div>
    );
  }

  if (finished) {
    const passed = score >= Math.ceil(questions.length * 0.8);
    return (
      <div className="py-8 text-center space-y-4">
        <Trophy
          className={`h-12 w-12 mx-auto ${
            passed ? 'text-yellow-500' : 'text-muted-foreground'
          }`}
        />
        <div className="text-4xl font-bold">
          {score}/{questions.length}
        </div>
        <p className="text-muted-foreground">
          {passed
            ? 'Great job! Ready to mark as mastered.'
            : 'Keep studying and try again.'}
        </p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            try {
              const raw = localStorage.getItem(QUIZ_CACHE_KEY);
              if (raw) {
                const cache = JSON.parse(raw);
                delete cache[String(courseId)];
                localStorage.setItem(QUIZ_CACHE_KEY, JSON.stringify(cache));
              }
            } catch {}
            generateQuiz();
          }}
        >
          <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
          New Quiz
        </Button>
      </div>
    );
  }

  const q = questions[currentIdx];
  if (!q) return null;

  return (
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
              className += 'border-border text-muted-foreground opacity-60';
            }
          } else {
            if (isSelected) {
              className +=
                'bg-blue-50 border-blue-300 text-blue-800 dark:bg-blue-950 dark:border-blue-700 dark:text-blue-200';
            } else {
              className += 'border-border hover:bg-muted/50 cursor-pointer';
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
  );
}
