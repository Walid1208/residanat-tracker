'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Star,
  StarOff,
  Brain,
  StickyNote,
  Tag,
  Link2,
  BookOpen,
  Plus,
  X,
  ExternalLink,
  RotateCcw,
  Eye,
} from 'lucide-react';
import { courses } from '@/data/courses';
import { sectionMap } from '@/data/sections';
import { LEVEL_COLORS, LEVEL_LABELS } from '@/lib/spaced-repetition';
import type { Level } from '@/lib/spaced-repetition';
import { getPdfUrl } from '@/lib/types';
import type { CourseProgress } from '@/lib/types';
import type { CourseMeta } from '@/hooks/use-course-meta';

interface CourseDetailDialogProps {
  open: boolean;
  onClose: () => void;
  courseId: number | null;
  progress: CourseProgress | undefined;
  meta: CourseMeta;
  notes: string;
  onToggleBookmark: () => void;
  onSetDifficulty: (d: number) => void;
  onSaveNotes: (content: string) => void;
  onSaveSummary: (content: string) => void;
  onSaveMnemonics: (content: string) => void;
  onAddTag: (tag: string) => void;
  onRemoveTag: (tag: string) => void;
  onAddLink: (url: string) => void;
  onRemoveLink: (index: number) => void;
  onMarkLevel: () => void;
  onStartQuiz: () => void;
  onResetCourse?: () => void;
  allTags: string[];
}

export function CourseDetailDialog({
  open,
  onClose,
  courseId,
  progress,
  meta,
  notes,
  onToggleBookmark,
  onSetDifficulty,
  onSaveNotes,
  onSaveSummary,
  onSaveMnemonics,
  onAddTag,
  onRemoveTag,
  onAddLink,
  onRemoveLink,
  onMarkLevel,
  onStartQuiz,
  onResetCourse,
  allTags,
}: CourseDetailDialogProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'notes' | 'summary' | 'mnemonics' | 'links'>('overview');
  const [newTag, setNewTag] = useState('');
  const [newLink, setNewLink] = useState('');
  const [editingNotes, setEditingNotes] = useState('');
  const [editingSummary, setEditingSummary] = useState('');
  const [editingMnemonics, setEditingMnemonics] = useState('');

  if (!courseId) return null;
  const course = courses.find((c) => c.id === courseId);
  if (!course) return null;

  const section = sectionMap[course.section];
  const level = (progress?.level || 0) as Level;

  const tabs = [
    { key: 'overview' as const, label: 'Overview' },
    { key: 'notes' as const, label: 'Notes' },
    { key: 'summary' as const, label: 'Summary' },
    { key: 'mnemonics' as const, label: 'Mnemonics' },
    { key: 'links' as const, label: 'Links' },
  ];

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-base leading-snug">{course.name}</DialogTitle>
              <div className="flex items-center gap-2 mt-1.5">
                <Badge
                  variant="outline"
                  className="text-xs"
                  style={{ borderColor: section?.color, color: section?.textColor }}
                >
                  {section?.shortName}
                </Badge>
                <span className="text-xs text-muted-foreground">{course.ref}</span>
                <span className="text-xs text-muted-foreground">W{course.week}</span>
              </div>
            </div>
            <button onClick={onToggleBookmark} className="shrink-0 mt-1">
              {meta.bookmarked ? (
                <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
              ) : (
                <StarOff className="h-5 w-5 text-muted-foreground hover:text-amber-500" />
              )}
            </button>
          </div>
        </DialogHeader>

        {/* Status bar */}
        <div className="flex items-center gap-3 py-2">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: LEVEL_COLORS[level] }} />
            <span className="text-sm font-medium">{LEVEL_LABELS[level]}</span>
          </div>

          {progress?.reviewCount !== undefined && progress.reviewCount > 0 && (
            <span className="text-xs text-muted-foreground">
              {progress.reviewCount} review{progress.reviewCount > 1 ? 's' : ''}
            </span>
          )}

          {progress?.lastReviewedAt && (
            <span className="text-xs text-muted-foreground">
              Last: {new Date(progress.lastReviewedAt).toLocaleDateString()}
            </span>
          )}
        </div>

        {/* Difficulty rating */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Difficulty:</span>
          <div className="flex gap-0.5">
            {[1, 2, 3, 4, 5].map((d) => (
              <button
                key={d}
                onClick={() => onSetDifficulty(d === meta.difficulty ? 0 : d)}
                className={`text-lg leading-none ${
                  d <= (meta.difficulty || 0)
                    ? 'text-amber-500'
                    : 'text-muted-foreground/30 hover:text-amber-300'
                }`}
              >
                &#9733;
              </button>
            ))}
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(meta.tags || []).map((tag) => (
            <Badge key={tag} variant="secondary" className="text-xs gap-1">
              {tag}
              <button onClick={() => onRemoveTag(tag)}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          <div className="flex items-center gap-1">
            <input
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder="Add tag..."
              className="text-xs w-20 px-1.5 py-0.5 rounded border border-input bg-background"
              list="tag-suggestions"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newTag.trim()) {
                  onAddTag(newTag.trim());
                  setNewTag('');
                }
              }}
            />
            <datalist id="tag-suggestions">
              {allTags.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2">
          <Button size="sm" onClick={onMarkLevel}>
            {level > 0 ? 'Review' : 'Mark Done'}
          </Button>
          {course.pdfPage && (
            <a
              href={getPdfUrl(course.pdfPage)}
              target="_blank"
              rel="noopener noreferrer"
              className="group/pdf inline-flex items-center gap-1 h-8 px-3 text-sm font-medium rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <Eye className="h-3.5 w-3.5 group-hover/pdf:scale-110 transition-transform duration-200" />
              PDF p.{course.pdfPage}
            </a>
          )}
          <Button size="sm" variant="outline" onClick={onStartQuiz}>
            <Brain className="h-3.5 w-3.5 mr-1" />
            Quiz
          </Button>
          {level > 0 && onResetCourse && (
            <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-red-500" onClick={onResetCourse}>
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Reset
            </Button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex border-b">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => {
                setActiveTab(tab.key);
                if (tab.key === 'notes') setEditingNotes(notes);
                if (tab.key === 'summary') setEditingSummary(meta.summary || '');
                if (tab.key === 'mnemonics') setEditingMnemonics(meta.mnemonics || '');
              }}
              className={`px-3 py-2 text-xs font-medium transition-colors ${
                activeTab === tab.key
                  ? 'border-b-2 border-primary text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="min-h-[150px]">
          {activeTab === 'overview' && (
            <div className="space-y-3 text-sm">
              {progress?.completedAt && (
                <p><span className="text-muted-foreground">Completed:</span> {new Date(progress.completedAt).toLocaleDateString()}</p>
              )}
              {progress?.nextReviewAt && (
                <p><span className="text-muted-foreground">Next review:</span> {new Date(progress.nextReviewAt).toLocaleDateString()}</p>
              )}
              {course.pdfPage && (
                <p>
                  <span className="text-muted-foreground">PDF page:</span>{' '}
                  <a
                    href={getPdfUrl(course.pdfPage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-500 hover:underline inline-flex items-center gap-1"
                  >
                    {course.pdfPage}
                    <Eye className="h-3 w-3" />
                  </a>
                </p>
              )}
            </div>
          )}

          {activeTab === 'notes' && (
            <div className="space-y-2">
              <textarea
                value={editingNotes}
                onChange={(e) => setEditingNotes(e.target.value)}
                placeholder="Your study notes, key points..."
                className="w-full h-40 p-3 text-sm rounded-md border border-input bg-background resize-y focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <div className="flex justify-end">
                <Button size="sm" onClick={() => onSaveNotes(editingNotes)}>
                  Save Notes
                </Button>
              </div>
            </div>
          )}

          {activeTab === 'summary' && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Write a 3-5 line summary of key concepts:</p>
              <textarea
                value={editingSummary}
                onChange={(e) => setEditingSummary(e.target.value)}
                placeholder="Brief summary of this course..."
                className="w-full h-32 p-3 text-sm rounded-md border border-input bg-background resize-y focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <div className="flex justify-end">
                <Button size="sm" onClick={() => onSaveSummary(editingSummary)}>
                  Save Summary
                </Button>
              </div>
            </div>
          )}

          {activeTab === 'mnemonics' && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Store your mnemonics, memory tricks:</p>
              <textarea
                value={editingMnemonics}
                onChange={(e) => setEditingMnemonics(e.target.value)}
                placeholder="e.g. CRASH = Cortisol, Renin, ADH, Sympathetic, Histamine..."
                className="w-full h-32 p-3 text-sm rounded-md border border-input bg-background resize-y focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <div className="flex justify-end">
                <Button size="sm" onClick={() => onSaveMnemonics(editingMnemonics)}>
                  Save Mnemonics
                </Button>
              </div>
            </div>
          )}

          {activeTab === 'links' && (
            <div className="space-y-3">
              {(meta.links || []).map((link, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-500 hover:underline truncate flex-1"
                  >
                    {link}
                  </a>
                  <button onClick={() => onRemoveLink(i)} className="text-muted-foreground hover:text-red-500">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  value={newLink}
                  onChange={(e) => setNewLink(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 text-sm px-3 py-1.5 rounded-md border border-input bg-background"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newLink.trim()) {
                      onAddLink(newLink.trim());
                      setNewLink('');
                    }
                  }}
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (newLink.trim()) {
                      onAddLink(newLink.trim());
                      setNewLink('');
                    }
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
