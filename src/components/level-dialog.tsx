'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { Level } from '@/lib/spaced-repetition';

interface LevelDialogProps {
  open: boolean;
  onClose: () => void;
  onSelect: (level: Level) => void;
  courseName: string;
  mode: 'complete' | 'review';
}

export function LevelDialog({
  open,
  onClose,
  onSelect,
  courseName,
  mode,
}: LevelDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-base">
            {mode === 'complete' ? 'Mark as Done' : 'Review'}
          </DialogTitle>
          <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
            {courseName}
          </p>
        </DialogHeader>

        <p className="text-sm font-medium mt-2">
          Comprehension level:
        </p>

        <div className="grid gap-3 mt-2">
          <Button
            variant="outline"
            className="h-14 justify-start gap-3 border-red-200 hover:bg-red-50 hover:border-red-400 dark:hover:bg-red-950"
            onClick={() => onSelect(1)}
          >
            <span className="w-4 h-4 rounded-full bg-red-500 shrink-0" />
            <div className="text-left">
              <p className="font-medium">Red</p>
              <p className="text-xs text-muted-foreground">
                Not understood, needs review
              </p>
            </div>
          </Button>

          <Button
            variant="outline"
            className="h-14 justify-start gap-3 border-orange-200 hover:bg-orange-50 hover:border-orange-400 dark:hover:bg-orange-950"
            onClick={() => onSelect(2)}
          >
            <span className="w-4 h-4 rounded-full bg-orange-500 shrink-0" />
            <div className="text-left">
              <p className="font-medium">Orange</p>
              <p className="text-xs text-muted-foreground">
                Partial, needs consolidation
              </p>
            </div>
          </Button>

          <Button
            variant="outline"
            className="h-14 justify-start gap-3 border-green-200 hover:bg-green-50 hover:border-green-400 dark:hover:bg-green-950"
            onClick={() => onSelect(3)}
          >
            <span className="w-4 h-4 rounded-full bg-green-500 shrink-0" />
            <div className="text-left">
              <p className="font-medium">Green</p>
              <p className="text-xs text-muted-foreground">
                Well understood, mastered
              </p>
            </div>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
