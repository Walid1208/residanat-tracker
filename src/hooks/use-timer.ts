'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

const TIMER_SETTINGS_KEY = 'residanat-timer-settings';
const STUDY_TIME_KEY = 'residanat-study-time';

interface TimerSettings {
  studyMinutes: number;
  breakMinutes: number;
}

interface StudyTimeRecord {
  courseId: number;
  totalMinutes: number;
}

export function useTimer() {
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState<'study' | 'break'>('study');
  const [currentCourseId, setCurrentCourseId] = useState<number | null>(null);
  const [settings, setSettings] = useState<TimerSettings>({
    studyMinutes: 25,
    breakMinutes: 5,
  });
  const [sessionCount, setSessionCount] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number | null>(null);

  // Load settings
  useEffect(() => {
    try {
      const raw = localStorage.getItem(TIMER_SETTINGS_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        setSettings(s);
        setTimeLeft(s.studyMinutes * 60);
      }
    } catch {
      // ignore
    }
  }, []);

  // Timer logic
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            // Timer complete
            setIsRunning(false);

            if (mode === 'study') {
              // Record study time
              if (startTimeRef.current && currentCourseId) {
                const minutesStudied = settings.studyMinutes;
                recordStudyTime(currentCourseId, minutesStudied);
              }
              setSessionCount((c) => c + 1);
              // Play notification sound
              playNotification();
              // Switch to break
              setMode('break');
              return settings.breakMinutes * 60;
            } else {
              // Break done, switch to study
              playNotification();
              setMode('study');
              return settings.studyMinutes * 60;
            }
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, mode, settings, currentCourseId]);

  const start = useCallback(() => {
    startTimeRef.current = Date.now();
    setIsRunning(true);
  }, []);

  const pause = useCallback(() => {
    setIsRunning(false);
  }, []);

  const reset = useCallback(() => {
    setIsRunning(false);
    setMode('study');
    setTimeLeft(settings.studyMinutes * 60);
    startTimeRef.current = null;
  }, [settings]);

  const updateSettings = useCallback((newSettings: TimerSettings) => {
    setSettings(newSettings);
    localStorage.setItem(TIMER_SETTINGS_KEY, JSON.stringify(newSettings));
    setTimeLeft(newSettings.studyMinutes * 60);
    setIsRunning(false);
    setMode('study');
  }, []);

  const setCurrentCourse = useCallback((courseId: number | null) => {
    setCurrentCourseId(courseId);
  }, []);

  return {
    timeLeft,
    isRunning,
    mode,
    currentCourseId,
    sessionCount,
    settings,
    start,
    pause,
    reset,
    setCurrentCourse,
    updateSettings,
  };
}

function playNotification() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 800;
    gain.gain.value = 0.3;
    osc.start();
    setTimeout(() => {
      osc.stop();
      ctx.close();
    }, 300);
  } catch {
    // ignore
  }
}

function recordStudyTime(courseId: number, minutes: number) {
  try {
    const raw = localStorage.getItem(STUDY_TIME_KEY);
    const records: StudyTimeRecord[] = raw ? JSON.parse(raw) : [];
    const existing = records.find((r) => r.courseId === courseId);
    if (existing) {
      existing.totalMinutes += minutes;
    } else {
      records.push({ courseId, totalMinutes: minutes });
    }
    localStorage.setItem(STUDY_TIME_KEY, JSON.stringify(records));
  } catch {
    // ignore
  }
}
