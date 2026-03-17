'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface NoteDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (content: string) => void;
  courseName: string;
  initialContent: string;
}

export function NoteDialog({
  open,
  onClose,
  onSave,
  courseName,
  initialContent,
}: NoteDialogProps) {
  const [content, setContent] = useState(initialContent);

  useEffect(() => {
    setContent(initialContent);
  }, [initialContent, open]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base">Notes</DialogTitle>
          <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
            {courseName}
          </p>
        </DialogHeader>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Add your notes, key points, mnemonics..."
          className="w-full h-48 p-3 text-sm rounded-md border border-input bg-background resize-y focus:outline-none focus:ring-2 focus:ring-ring"
        />

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              onSave(content);
              onClose();
            }}
          >
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
