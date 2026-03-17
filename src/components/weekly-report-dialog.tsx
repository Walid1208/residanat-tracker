'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { BarChart3 } from 'lucide-react';
import { loadSessions } from '@/lib/storage';
import { useMemo } from 'react';

interface WeeklyReportDialogProps {
  open: boolean;
  onClose: () => void;
  completedTotal: number;
  readiness: number;
}

export function WeeklyReportDialog({ open, onClose, completedTotal, readiness }: WeeklyReportDialogProps) {
  const report = useMemo(() => {
    const sessions = loadSessions();
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 86400000);
    const twoWeeksAgo = new Date(now.getTime() - 14 * 86400000);

    const thisWeek = sessions.filter((s) => new Date(s.date) >= weekAgo);
    const lastWeek = sessions.filter((s) => {
      const d = new Date(s.date);
      return d >= twoWeeksAgo && d < weekAgo;
    });

    const thisWeekStudied = thisWeek.reduce((sum, s) => sum + s.coursesStudied, 0);
    const thisWeekReviewed = thisWeek.reduce((sum, s) => sum + s.coursesRevised, 0);
    const lastWeekStudied = lastWeek.reduce((sum, s) => sum + s.coursesStudied, 0);
    const lastWeekReviewed = lastWeek.reduce((sum, s) => sum + s.coursesRevised, 0);

    const activeDays = thisWeek.length;
    const lastActiveDays = lastWeek.length;

    // Daily breakdown
    const dailyBreakdown: { day: string; studied: number; reviewed: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const dateStr = d.toISOString().split('T')[0];
      const session = sessions.find((s) => s.date === dateStr);
      dailyBreakdown.push({
        day: d.toLocaleDateString('en', { weekday: 'short' }),
        studied: session?.coursesStudied || 0,
        reviewed: session?.coursesRevised || 0,
      });
    }

    return {
      thisWeekStudied,
      thisWeekReviewed,
      thisWeekTotal: thisWeekStudied + thisWeekReviewed,
      lastWeekTotal: lastWeekStudied + lastWeekReviewed,
      activeDays,
      lastActiveDays,
      dailyBreakdown,
      trend: thisWeekStudied + thisWeekReviewed - (lastWeekStudied + lastWeekReviewed),
    };
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-base flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Weekly Report
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Summary stats */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-2xl font-bold">{report.thisWeekTotal}</p>
              <p className="text-xs text-muted-foreground">Total Actions</p>
            </div>
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-2xl font-bold">{report.activeDays}/7</p>
              <p className="text-xs text-muted-foreground">Active Days</p>
            </div>
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-2xl font-bold">{readiness}%</p>
              <p className="text-xs text-muted-foreground">Readiness</p>
            </div>
          </div>

          {/* Trend */}
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">vs last week:</span>
            <Badge variant={report.trend > 0 ? 'default' : report.trend < 0 ? 'destructive' : 'secondary'}>
              {report.trend > 0 ? '+' : ''}{report.trend} actions
            </Badge>
          </div>

          {/* Breakdown */}
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Studied: {report.thisWeekStudied} | Reviewed: {report.thisWeekReviewed}
            </p>
          </div>

          {/* Daily bar chart */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Daily Activity</p>
            <div className="flex items-end gap-2 h-20">
              {report.dailyBreakdown.map((d, i) => {
                const total = d.studied + d.reviewed;
                const maxTotal = Math.max(...report.dailyBreakdown.map((dd) => dd.studied + dd.reviewed), 1);
                const height = total > 0 ? Math.max((total / maxTotal) * 100, 15) : 0;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
                    {total > 0 && (
                      <span className="text-[10px] font-bold mb-0.5">{total}</span>
                    )}
                    <div
                      className={`w-full rounded-sm transition-all ${total > 0 ? 'bg-blue-500' : 'bg-muted/50'}`}
                      style={{ height: total > 0 ? `${height}%` : '4px' }}
                    />
                    <span className="text-[10px] text-muted-foreground mt-1">{d.day}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Overall progress */}
          <div className="text-sm text-muted-foreground text-center">
            <p>{completedTotal}/563 courses completed overall</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
