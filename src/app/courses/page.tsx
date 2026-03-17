'use client';

import { useState, useMemo } from 'react';
import { useProgress } from '@/hooks/use-progress';
import { useNotes } from '@/hooks/use-notes';
import { useCourseMeta } from '@/hooks/use-course-meta';
import { useHistory } from '@/hooks/use-history';
import { courses } from '@/data/courses';
import { sections, sectionMap } from '@/data/sections';
import { LEVEL_COLORS } from '@/lib/spaced-repetition';
import { LevelDialog } from '@/components/level-dialog';
import { NoteDialog } from '@/components/note-dialog';
import { QuizDialog } from '@/components/quiz-dialog';
import { ApiSettingsDialog } from '@/components/api-settings-dialog';
import { CourseDetailDialog } from '@/components/course-detail-dialog';
import { FlashcardDialog } from '@/components/flashcard-dialog';
import { ExamDialog } from '@/components/exam-dialog';
import { Toast } from '@/components/toast';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Search,
  BookOpen,
  StickyNote,
  Brain,
  Settings,
  Star,
  ArrowUpDown,
  CheckSquare,
  Square,
  Trophy,
  Layers,
  Tag,
  Eye,
} from 'lucide-react';
import type { Level } from '@/lib/spaced-repetition';
import { getPdfUrl } from '@/lib/types';
import { saveProgress, loadProgress, markCourseComplete, markCourseReviewed } from '@/lib/storage';

type SortOption = 'default' | 'name' | 'section' | 'level-asc' | 'level-desc' | 'week' | 'difficulty' | 'bookmarked';

export default function CoursesPage() {
  const { progress, isLoaded, completeCourse, reviewCourse } = useProgress();
  const { notes, saveNote, hasNote } = useNotes();
  const { meta, allTags, toggleBookmark, isBookmarked, getDifficulty, setDifficulty, addTag, removeTag, getTags, addLink, removeLink, getLinks, setSummary, getSummary, setMnemonics, getMnemonics, getMeta } = useCourseMeta();
  const { lastAction, recordAction, dismissUndo } = useHistory();

  const [search, setSearch] = useState('');
  const [sectionFilter, setSectionFilter] = useState<string>('all');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [weekFilter, setWeekFilter] = useState<string>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [bookmarkFilter, setBookmarkFilter] = useState(false);

  // Batch mode
  const [batchMode, setBatchMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<number | null>(null);
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [noteCourseId, setNoteCourseId] = useState<number | null>(null);
  const [quizDialogOpen, setQuizDialogOpen] = useState(false);
  const [quizCourseId, setQuizCourseId] = useState<number | null>(null);
  const [apiSettingsOpen, setApiSettingsOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailCourseId, setDetailCourseId] = useState<number | null>(null);
  const [flashcardOpen, setFlashcardOpen] = useState(false);
  const [flashcardCourseId, setFlashcardCourseId] = useState<number | null>(null);
  const [examOpen, setExamOpen] = useState(false);
  const [undoToast, setUndoToast] = useState<{ message: string; undoFn: () => void } | null>(null);

  // Batch level dialog
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);

  const filtered = useMemo(() => {
    const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let result = courses.filter((c) => {
      if (search) {
        const q = normalize(search);
        const sec = sectionMap[c.section];
        if (
          !normalize(c.name).includes(q) &&
          !normalize(c.ref).includes(q) &&
          !normalize(c.section).includes(q) &&
          !(sec && normalize(sec.shortName).includes(q))
        ) return false;
      }
      if (sectionFilter !== 'all' && c.section !== sectionFilter) return false;
      if (levelFilter !== 'all') {
        const p = progress.get(c.id);
        const level = p ? p.level : 0;
        if (String(level) !== levelFilter) return false;
      }
      if (weekFilter !== 'all' && String(c.week) !== weekFilter) return false;
      if (bookmarkFilter && !isBookmarked(c.id)) return false;
      if (tagFilter !== 'all') {
        const tags = getTags(c.id);
        if (!tags.includes(tagFilter)) return false;
      }
      return true;
    });

    // Sort
    if (sortBy === 'name') result.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === 'section') result.sort((a, b) => a.section.localeCompare(b.section));
    else if (sortBy === 'level-asc') result.sort((a, b) => (progress.get(a.id)?.level || 0) - (progress.get(b.id)?.level || 0));
    else if (sortBy === 'level-desc') result.sort((a, b) => (progress.get(b.id)?.level || 0) - (progress.get(a.id)?.level || 0));
    else if (sortBy === 'week') result.sort((a, b) => a.week - b.week);
    else if (sortBy === 'difficulty') result.sort((a, b) => (getDifficulty(b.id) || 0) - (getDifficulty(a.id) || 0));
    else if (sortBy === 'bookmarked') result.sort((a, b) => (isBookmarked(b.id) ? 1 : 0) - (isBookmarked(a.id) ? 1 : 0));

    return result;
  }, [search, sectionFilter, levelFilter, weekFilter, bookmarkFilter, tagFilter, sortBy, progress, meta]);

  const handleCourseClick = (courseId: number) => {
    if (batchMode) {
      const next = new Set(selectedIds);
      if (next.has(courseId)) next.delete(courseId);
      else next.add(courseId);
      setSelectedIds(next);
      return;
    }
    setDetailCourseId(courseId);
    setDetailOpen(true);
  };

  const handleLevelSelect = (level: Level) => {
    if (selectedCourse === null) return;
    const prevState = progress.get(selectedCourse) || null;
    const p = progress.get(selectedCourse);
    const courseName = courses.find((c) => c.id === selectedCourse)?.name || '';

    if (p && p.level > 0) {
      reviewCourse(selectedCourse, level);
    } else {
      completeCourse(selectedCourse, level);
    }

    const newState = loadProgress().get(selectedCourse)!;
    recordAction({
      type: p && p.level > 0 ? 'review' : 'complete',
      courseId: selectedCourse,
      courseName,
      previousState: prevState || null,
      newState,
    });

    // Show undo toast
    setUndoToast({
      message: `${courseName.slice(0, 30)}... marked`,
      undoFn: () => {
        // Restore previous state
        const currentProgress = loadProgress();
        if (prevState) {
          currentProgress.set(selectedCourse, prevState);
        } else {
          currentProgress.delete(selectedCourse);
        }
        saveProgress(currentProgress);
        window.location.reload();
      },
    });

    setDialogOpen(false);
    setSelectedCourse(null);
  };

  // Batch operations
  const handleBatchMark = (level: Level) => {
    selectedIds.forEach((id) => {
      const p = progress.get(id);
      if (p && p.level > 0) {
        reviewCourse(id, level);
      } else {
        completeCourse(id, level);
      }
    });
    setBatchMode(false);
    setSelectedIds(new Set());
    setBatchDialogOpen(false);
  };

  const selectedCourseName = selectedCourse ? courses.find((c) => c.id === selectedCourse)?.name || '' : '';
  const selectedCourseProgress = selectedCourse ? progress.get(selectedCourse) : null;
  const detailCourse = detailCourseId ? courses.find((c) => c.id === detailCourseId) : null;
  const flashcardCourse = flashcardCourseId ? courses.find((c) => c.id === flashcardCourseId) : null;

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const weeks = [...new Set(courses.map((c) => c.week))].sort((a, b) => a - b);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-blue-600" />
          Courses
        </h1>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setExamOpen(true)}
            className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            title="Practice Exam"
          >
            <Trophy className="h-4 w-4" />
          </button>
          <button
            onClick={() => setApiSettingsOpen(true)}
            className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            title="AI Settings"
          >
            <Settings className="h-4 w-4" />
          </button>
          <Button
            size="sm"
            variant={batchMode ? 'default' : 'ghost'}
            className="h-8"
            onClick={() => {
              setBatchMode(!batchMode);
              setSelectedIds(new Set());
            }}
          >
            <CheckSquare className="h-3.5 w-3.5 mr-1" />
            Batch
          </Button>
          <Badge variant="secondary">{filtered.length} / 563</Badge>
        </div>
      </div>

      {/* Batch actions bar */}
      {batchMode && selectedIds.size > 0 && (
        <div className="flex items-center gap-2 p-2 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
          <span className="text-sm font-medium">{selectedIds.size} selected</span>
          <Button size="sm" className="h-7" onClick={() => setBatchDialogOpen(true)}>
            Mark Level
          </Button>
          <Button size="sm" variant="outline" className="h-7" onClick={() => setSelectedIds(new Set())}>
            Clear
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-7"
            onClick={() => setSelectedIds(new Set(filtered.map((c) => c.id)))}
          >
            Select All
          </Button>
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <div className="col-span-2 md:col-span-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>

        <Select value={sectionFilter === 'all' ? undefined : sectionFilter} onValueChange={(v) => setSectionFilter(v ?? 'all')}>
          <SelectTrigger><SelectValue placeholder="All Sections" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sections</SelectItem>
            {sections.map((s) => (<SelectItem key={s.id} value={s.id}>{s.shortName}</SelectItem>))}
          </SelectContent>
        </Select>

        <Select value={levelFilter === 'all' ? undefined : levelFilter} onValueChange={(v) => setLevelFilter(v ?? 'all')}>
          <SelectTrigger><SelectValue placeholder="All Levels" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Levels</SelectItem>
            <SelectItem value="0">Not done</SelectItem>
            <SelectItem value="1">Red</SelectItem>
            <SelectItem value="2">Orange</SelectItem>
            <SelectItem value="3">Green</SelectItem>
          </SelectContent>
        </Select>

        <Select value={weekFilter === 'all' ? undefined : weekFilter} onValueChange={(v) => setWeekFilter(v ?? 'all')}>
          <SelectTrigger><SelectValue placeholder="All Weeks" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Weeks</SelectItem>
            {weeks.map((w) => (<SelectItem key={w} value={String(w)}>W{w}</SelectItem>))}
          </SelectContent>
        </Select>
      </div>

      {/* Extra filters row */}
      <div className="flex items-center gap-2 flex-wrap">
        <Select value={sortBy} onValueChange={(v) => setSortBy((v ?? 'default') as SortOption)}>
          <SelectTrigger className="w-36 h-8">
            <ArrowUpDown className="h-3 w-3 mr-1" />
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="default">Default</SelectItem>
            <SelectItem value="name">Name</SelectItem>
            <SelectItem value="section">Section</SelectItem>
            <SelectItem value="level-asc">Level (low first)</SelectItem>
            <SelectItem value="level-desc">Level (high first)</SelectItem>
            <SelectItem value="week">Week</SelectItem>
            <SelectItem value="difficulty">Difficulty</SelectItem>
            <SelectItem value="bookmarked">Bookmarked</SelectItem>
          </SelectContent>
        </Select>

        <Button
          size="sm"
          variant={bookmarkFilter ? 'default' : 'outline'}
          className="h-8"
          onClick={() => setBookmarkFilter(!bookmarkFilter)}
        >
          <Star className={`h-3.5 w-3.5 mr-1 ${bookmarkFilter ? 'fill-current' : ''}`} />
          Bookmarks
        </Button>

        {allTags.length > 0 && (
          <Select value={tagFilter} onValueChange={(v) => setTagFilter(v ?? 'all')}>
            <SelectTrigger className="w-32 h-8">
              <Tag className="h-3 w-3 mr-1" />
              <SelectValue placeholder="Tag" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tags</SelectItem>
              {allTags.map((t) => (<SelectItem key={t} value={t}>{t}</SelectItem>))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Course list */}
      <div className="space-y-1">
        {filtered.map((course) => {
          const p = progress.get(course.id);
          const level = (p?.level || 0) as Level;
          const section = sectionMap[course.section];
          const difficulty = getDifficulty(course.id);
          const bookmarked = isBookmarked(course.id);
          const tags = getTags(course.id);

          return (
            <div
              key={course.id}
              className={`cursor-pointer rounded-lg border bg-card px-3 py-2 flex items-center gap-2.5 hover:shadow-sm transition-shadow ${
                batchMode && selectedIds.has(course.id) ? 'ring-2 ring-blue-500' : ''
              }`}
              onClick={() => handleCourseClick(course.id)}
            >
                {batchMode && (
                  <div className="shrink-0">
                    {selectedIds.has(course.id) ? (
                      <CheckSquare className="h-4 w-4 text-blue-500" />
                    ) : (
                      <Square className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                )}

                <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: LEVEL_COLORS[level] }} />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    {bookmarked && <Star className="h-3 w-3 text-amber-500 fill-amber-500 shrink-0" />}
                    <p className="text-sm font-medium truncate">{course.name}</p>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <Badge variant="outline" className="text-[10px] px-1 py-0 leading-tight" style={{ borderColor: section?.color, color: section?.textColor }}>
                      {section?.shortName}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground">{course.ref}</span>
                    <span className="text-[11px] text-muted-foreground">W{course.week}</span>
                    {course.pdfPage && (
                      <a
                        href={getPdfUrl(course.pdfPage)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-[11px] text-blue-500 hover:text-blue-700 flex items-center gap-0.5 sm:hidden"
                      >
                        <Eye className="h-3 w-3" />
                        p.{course.pdfPage}
                      </a>
                    )}
                    {difficulty > 0 && (
                      <span className="text-[11px] text-amber-500">{'*'.repeat(difficulty)}</span>
                    )}
                    {tags.length > 0 && (
                      <span className="text-[11px] text-muted-foreground">{tags[0]}{tags.length > 1 ? ` +${tags.length - 1}` : ''}</span>
                    )}
                  </div>
                </div>

                {!batchMode && (
                  <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                    {course.pdfPage && (
                      <a
                        href={getPdfUrl(course.pdfPage)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title={`Open PDF p.${course.pdfPage}`}
                        className="group/pdf p-1 -m-1"
                      >
                        <Eye className="h-4 w-4 text-muted-foreground/40 group-hover/pdf:text-blue-600 group-hover/pdf:scale-110 transition-all duration-200" />
                      </a>
                    )}
                    <button className="p-1 -m-1" onClick={(e) => { e.stopPropagation(); setNoteCourseId(course.id); setNoteDialogOpen(true); }}>
                      <StickyNote
                        className={`h-4 w-4 transition-colors ${hasNote(course.id) ? 'text-amber-500' : 'text-muted-foreground/40 hover:text-amber-500'}`}
                      />
                    </button>
                    <button className="p-1 -m-1" onClick={(e) => { e.stopPropagation(); setFlashcardCourseId(course.id); setFlashcardOpen(true); }}>
                      <Layers className="h-4 w-4 text-muted-foreground/40 hover:text-blue-500 transition-colors" />
                    </button>
                    <button className="p-1 -m-1" onClick={(e) => { e.stopPropagation(); setQuizCourseId(course.id); setQuizDialogOpen(true); }}>
                      <Brain className="h-4 w-4 text-muted-foreground/40 hover:text-purple-500 transition-colors" />
                    </button>
                  </div>
                )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">No courses found</div>
        )}
      </div>

      {/* Dialogs */}
      <LevelDialog
        open={dialogOpen || batchDialogOpen}
        onClose={() => { setDialogOpen(false); setBatchDialogOpen(false); setSelectedCourse(null); }}
        onSelect={batchDialogOpen ? handleBatchMark : handleLevelSelect}
        courseName={batchDialogOpen ? `${selectedIds.size} courses` : selectedCourseName}
        mode={batchDialogOpen ? 'complete' : (selectedCourseProgress && selectedCourseProgress.level > 0 ? 'review' : 'complete')}
      />

      <NoteDialog
        open={noteDialogOpen}
        onClose={() => { setNoteDialogOpen(false); setNoteCourseId(null); }}
        onSave={(content) => { if (noteCourseId !== null) saveNote(noteCourseId, content); }}
        courseName={noteCourseId ? courses.find((c) => c.id === noteCourseId)?.name || '' : ''}
        initialContent={noteCourseId ? notes.get(noteCourseId) || '' : ''}
      />

      <QuizDialog
        open={quizDialogOpen}
        onClose={() => { setQuizDialogOpen(false); setQuizCourseId(null); }}
        courseName={quizCourseId ? courses.find((c) => c.id === quizCourseId)?.name || '' : ''}
        courseId={quizCourseId || 0}
        onNeedApiKey={() => setApiSettingsOpen(true)}
      />

      <ApiSettingsDialog open={apiSettingsOpen} onClose={() => setApiSettingsOpen(false)} />

      <CourseDetailDialog
        open={detailOpen}
        onClose={() => { setDetailOpen(false); setDetailCourseId(null); }}
        courseId={detailCourseId}
        progress={detailCourseId ? progress.get(detailCourseId) : undefined}
        meta={detailCourseId ? getMeta(detailCourseId) : {}}
        notes={detailCourseId ? notes.get(detailCourseId) || '' : ''}
        onToggleBookmark={() => detailCourseId && toggleBookmark(detailCourseId)}
        onSetDifficulty={(d) => detailCourseId && setDifficulty(detailCourseId, d)}
        onSaveNotes={(content) => detailCourseId && saveNote(detailCourseId, content)}
        onSaveSummary={(content) => detailCourseId && setSummary(detailCourseId, content)}
        onSaveMnemonics={(content) => detailCourseId && setMnemonics(detailCourseId, content)}
        onAddTag={(tag) => detailCourseId && addTag(detailCourseId, tag)}
        onRemoveTag={(tag) => detailCourseId && removeTag(detailCourseId, tag)}
        onAddLink={(url) => detailCourseId && addLink(detailCourseId, url)}
        onRemoveLink={(i) => detailCourseId && removeLink(detailCourseId, i)}
        onMarkLevel={() => {
          if (detailCourseId) {
            setSelectedCourse(detailCourseId);
            setDialogOpen(true);
            setDetailOpen(false);
          }
        }}
        onStartQuiz={() => {
          if (detailCourseId) {
            setQuizCourseId(detailCourseId);
            setQuizDialogOpen(true);
            setDetailOpen(false);
          }
        }}
        onResetCourse={() => {
          if (detailCourseId) {
            const prevState = progress.get(detailCourseId) || null;
            const courseName = courses.find((c) => c.id === detailCourseId)?.name || '';
            const currentProgress = loadProgress();
            currentProgress.delete(detailCourseId);
            saveProgress(currentProgress);
            setDetailOpen(false);
            setUndoToast({
              message: `${courseName.slice(0, 30)}... reset`,
              undoFn: () => {
                const p = loadProgress();
                if (prevState) p.set(detailCourseId, prevState);
                saveProgress(p);
                window.location.reload();
              },
            });
            window.location.reload();
          }
        }}
        allTags={allTags}
      />

      <FlashcardDialog
        open={flashcardOpen}
        onClose={() => { setFlashcardOpen(false); setFlashcardCourseId(null); }}
        courseName={flashcardCourse?.name || ''}
        notes={flashcardCourseId ? notes.get(flashcardCourseId) || '' : ''}
        summary={flashcardCourseId ? getSummary(flashcardCourseId) : ''}
        mnemonics={flashcardCourseId ? getMnemonics(flashcardCourseId) : ''}
      />

      <ExamDialog
        open={examOpen}
        onClose={() => setExamOpen(false)}
        onNeedApiKey={() => setApiSettingsOpen(true)}
      />

      {/* Undo toast */}
      {undoToast && (
        <Toast
          message={undoToast.message}
          action={{ label: 'Undo', onClick: undoToast.undoFn }}
          onDismiss={() => setUndoToast(null)}
        />
      )}
    </div>
  );
}
