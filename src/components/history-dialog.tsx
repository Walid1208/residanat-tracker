'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { History, RotateCcw, Trash2 } from 'lucide-react';
import { LEVEL_LABELS, LEVEL_COLORS } from '@/lib/spaced-repetition';
import type { Level } from '@/lib/spaced-repetition';
import { loadProgress, saveProgress } from '@/lib/storage';
import type { HistoryAction } from '@/hooks/use-history';

interface HistoryDialogProps {
  open: boolean;
  onClose: () => void;
  history: HistoryAction[];
  onClear: () => void;
}

export function HistoryDialog({ open, onClose, history, onClear }: HistoryDialogProps) {
  const sorted = [...history].reverse();

  const handleUndo = (action: HistoryAction) => {
    const progress = loadProgress();
    if (action.previousState) {
      progress.set(action.courseId, action.previousState);
    } else {
      progress.delete(action.courseId);
    }
    saveProgress(progress);
    window.location.reload();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-base flex items-center gap-2">
              <History className="h-4 w-4" />
              Action History
            </DialogTitle>
            {history.length > 0 && (
              <Button size="sm" variant="ghost" className="text-xs text-muted-foreground" onClick={onClear}>
                <Trash2 className="h-3 w-3 mr-1" />
                Clear
              </Button>
            )}
          </div>
        </DialogHeader>

        {sorted.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground text-sm">
            No actions recorded yet.
          </div>
        ) : (
          <div className="space-y-2">
            {sorted.slice(0, 50).map((action) => {
              const level = action.newState?.level as Level;
              const prevLevel = action.previousState?.level as Level | undefined;
              const time = new Date(action.timestamp);
              const timeStr = time.toLocaleDateString('en', { month: 'short', day: 'numeric' }) +
                ' ' + time.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' });

              return (
                <div key={action.id} className="flex items-start gap-3 py-2 px-3 rounded-md border bg-card">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0 mt-1.5" style={{ backgroundColor: LEVEL_COLORS[level] }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{action.courseName}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge variant="outline" className="text-[10px] px-1 py-0">
                        {action.type === 'complete' ? 'Completed' : 'Reviewed'}
                      </Badge>
                      {prevLevel !== undefined && prevLevel > 0 && (
                        <span className="text-[10px] text-muted-foreground">
                          {LEVEL_LABELS[prevLevel]} → {LEVEL_LABELS[level]}
                        </span>
                      )}
                      {(prevLevel === undefined || prevLevel === 0) && (
                        <span className="text-[10px] text-muted-foreground">
                          → {LEVEL_LABELS[level]}
                        </span>
                      )}
                      <span className="text-[10px] text-muted-foreground">{timeStr}</span>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 shrink-0 text-muted-foreground hover:text-red-500"
                    onClick={() => handleUndo(action)}
                    title="Undo this action"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
