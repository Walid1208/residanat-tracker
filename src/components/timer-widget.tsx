'use client';

import { useState } from 'react';
import { useTimer } from '@/hooks/use-timer';
import { courses } from '@/data/courses';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Play,
  Pause,
  RotateCcw,
  Settings,
  ChevronDown,
  ChevronUp,
  Timer,
  Coffee,
} from 'lucide-react';

export function TimerWidget() {
  const {
    timeLeft,
    isRunning,
    mode,
    currentCourseId,
    sessionCount,
    settings,
    start,
    pause,
    reset,
    updateSettings,
  } = useTimer();
  const [minimized, setMinimized] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const timeStr = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  const courseName = currentCourseId
    ? courses.find((c) => c.id === currentCourseId)?.name
    : null;

  // Minimized pill
  if (minimized) {
    return (
      <div className="fixed bottom-20 right-4 md:bottom-4 z-40">
        <button
          onClick={() => setMinimized(false)}
          className={`flex items-center gap-2 px-3 py-2 rounded-full shadow-lg text-sm font-mono font-medium transition-colors ${
            mode === 'break'
              ? 'bg-green-500 text-white'
              : isRunning
              ? 'bg-blue-600 text-white'
              : 'bg-background border border-border text-foreground'
          }`}
        >
          {mode === 'break' ? (
            <Coffee className="h-4 w-4" />
          ) : (
            <Timer className="h-4 w-4" />
          )}
          {timeStr}
          {sessionCount > 0 && (
            <span className="text-xs opacity-75">x{sessionCount}</span>
          )}
          <ChevronUp className="h-3 w-3" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-20 right-4 md:bottom-4 z-40 w-72">
      <Card className="shadow-xl">
        <CardContent className="p-4 space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {mode === 'study' ? 'Study Time' : 'Break Time'}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => setShowSettings(!showSettings)}
              >
                <Settings className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => setMinimized(true)}
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Timer display */}
          <div className="text-center">
            <p className="text-4xl font-mono font-bold tracking-wider">
              {timeStr}
            </p>
            {courseName && (
              <p className="text-xs text-muted-foreground mt-1 truncate">
                {courseName}
              </p>
            )}
            {sessionCount > 0 && (
              <p className="text-xs text-muted-foreground">
                {sessionCount} session{sessionCount > 1 ? 's' : ''} completed
              </p>
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-2">
            {isRunning ? (
              <Button size="sm" variant="outline" onClick={pause}>
                <Pause className="h-4 w-4 mr-1" />
                Pause
              </Button>
            ) : (
              <Button size="sm" onClick={start}>
                <Play className="h-4 w-4 mr-1" />
                {timeLeft < (mode === 'study' ? settings.studyMinutes : settings.breakMinutes) * 60
                  ? 'Resume'
                  : 'Start'}
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={reset}>
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>

          {/* Settings */}
          {showSettings && (
            <div className="border-t pt-3 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Study (min)</span>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={settings.studyMinutes}
                  onChange={(e) =>
                    updateSettings({
                      ...settings,
                      studyMinutes: parseInt(e.target.value) || 25,
                    })
                  }
                  className="w-16 text-center text-sm rounded border border-input bg-background px-2 py-1"
                />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>Break (min)</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={settings.breakMinutes}
                  onChange={(e) =>
                    updateSettings({
                      ...settings,
                      breakMinutes: parseInt(e.target.value) || 5,
                    })
                  }
                  className="w-16 text-center text-sm rounded border border-input bg-background px-2 py-1"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
