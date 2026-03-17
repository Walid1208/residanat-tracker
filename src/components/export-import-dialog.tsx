'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Upload, FileJson, FileSpreadsheet, AlertTriangle } from 'lucide-react';
import { courses } from '@/data/courses';
import { sectionMap } from '@/data/sections';

interface ExportImportDialogProps {
  open: boolean;
  onClose: () => void;
  onImportComplete: () => void;
}

const ALL_KEYS = [
  'residanat-progress',
  'residanat-sessions',
  'residanat-notes',
  'residanat-course-meta',
  'residanat-timer-settings',
  'residanat-study-time',
  'residanat-quiz-cache',
  'residanat-achievements',
  'residanat-player',
  'residanat-exam-history',
  'residanat-theme',
  'residanat-api-key',
  'residanat-api-provider',
  'residanat-rest-days',
  'residanat-history',
];

export function ExportImportDialog({ open, onClose, onImportComplete }: ExportImportDialogProps) {
  const [importWarning, setImportWarning] = useState(false);

  const exportJSON = () => {
    const data: Record<string, unknown> = {};
    ALL_KEYS.forEach((key) => {
      const val = localStorage.getItem(key);
      if (val) {
        try {
          data[key] = JSON.parse(val);
        } catch {
          data[key] = val;
        }
      }
    });

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `residanat-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCSV = () => {
    const progressRaw = localStorage.getItem('residanat-progress');
    if (!progressRaw) return;

    const progressArr = JSON.parse(progressRaw);
    const progressMap = new Map(progressArr.map((p: { courseId: number }) => [p.courseId, p]));

    const notesRaw = localStorage.getItem('residanat-notes');
    const notesMap = new Map<number, string>(notesRaw ? JSON.parse(notesRaw) : []);

    const metaRaw = localStorage.getItem('residanat-course-meta');
    const metaMap = new Map<number, Record<string, unknown>>(metaRaw ? JSON.parse(metaRaw) : []);

    const headers = ['ID', 'Name', 'Section', 'Ref', 'Week', 'Level', 'Completed', 'Last Review', 'Reviews', 'Next Review', 'Difficulty', 'Tags', 'Has Notes'];
    const rows = courses.map((c) => {
      const p = progressMap.get(c.id) as Record<string, unknown> | undefined;
      const m = metaMap.get(c.id);
      const hasNotes = notesMap.has(c.id);
      return [
        c.id,
        `"${c.name.replace(/"/g, '""')}"`,
        sectionMap[c.section]?.shortName || c.section,
        c.ref,
        c.week,
        p ? p.level : 0,
        p?.completedAt ? new Date(p.completedAt as string).toLocaleDateString() : '',
        p?.lastReviewedAt ? new Date(p.lastReviewedAt as string).toLocaleDateString() : '',
        p?.reviewCount || 0,
        p?.nextReviewAt ? new Date(p.nextReviewAt as string).toLocaleDateString() : '',
        m?.difficulty || '',
        ((m?.tags as string[]) || []).join('; '),
        hasNotes ? 'Yes' : '',
      ].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `residanat-progress-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJSON = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target?.result as string);
          Object.entries(data).forEach(([key, value]) => {
            if (ALL_KEYS.includes(key)) {
              localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
            }
          });
          onImportComplete();
          onClose();
        } catch {
          alert('Invalid backup file');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-base">Data Management</DialogTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Export your data for backup or import from a previous backup.
          </p>
        </DialogHeader>

        <div className="space-y-3">
          <Button variant="outline" className="w-full justify-start gap-3" onClick={exportJSON}>
            <FileJson className="h-4 w-4 text-blue-500" />
            <div className="text-left">
              <p className="text-sm font-medium">Export as JSON</p>
              <p className="text-xs text-muted-foreground">Full backup (all data)</p>
            </div>
          </Button>

          <Button variant="outline" className="w-full justify-start gap-3" onClick={exportCSV}>
            <FileSpreadsheet className="h-4 w-4 text-green-500" />
            <div className="text-left">
              <p className="text-sm font-medium">Export as CSV</p>
              <p className="text-xs text-muted-foreground">Progress only (for Excel)</p>
            </div>
          </Button>

          <div className="border-t pt-3">
            {!importWarning ? (
              <Button variant="outline" className="w-full justify-start gap-3" onClick={() => setImportWarning(true)}>
                <Upload className="h-4 w-4 text-amber-500" />
                <div className="text-left">
                  <p className="text-sm font-medium">Import from Backup</p>
                  <p className="text-xs text-muted-foreground">Restore from JSON file</p>
                </div>
              </Button>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-amber-500 text-sm">
                  <AlertTriangle className="h-4 w-4" />
                  This will overwrite your current data!
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="destructive" onClick={importJSON}>
                    Import Anyway
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setImportWarning(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
