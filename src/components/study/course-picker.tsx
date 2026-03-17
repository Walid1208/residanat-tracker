'use client';

import { useState, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search } from 'lucide-react';
import { courses, type Course } from '@/data/courses';
import { sections, sectionMap } from '@/data/sections';
import { LEVEL_COLORS } from '@/lib/spaced-repetition';
import type { CourseProgress } from '@/lib/types';

interface CoursePickerProps {
  open: boolean;
  onClose: () => void;
  onSelect: (course: Course) => void;
  progress: Map<number, CourseProgress>;
}

export function CoursePicker({
  open,
  onClose,
  onSelect,
  progress,
}: CoursePickerProps) {
  const [search, setSearch] = useState('');
  const [sectionFilter, setSectionFilter] = useState('all');

  const filtered = useMemo(() => {
    let list = courses;

    if (sectionFilter !== 'all') {
      list = list.filter((c) => c.section === sectionFilter);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.ref.toLowerCase().includes(q) ||
          c.stage.toLowerCase().includes(q)
      );
    }

    // Sort: not done first, then red, then orange, then green
    return [...list].sort((a, b) => {
      const la = progress.get(a.id)?.level ?? 0;
      const lb = progress.get(b.id)?.level ?? 0;
      return la - lb;
    });
  }, [search, sectionFilter, progress]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-base">Choose a course to study</DialogTitle>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search courses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            autoFocus
          />
        </div>

        <div className="flex gap-1.5 flex-wrap">
          <Button
            size="sm"
            variant={sectionFilter === 'all' ? 'default' : 'outline'}
            onClick={() => setSectionFilter('all')}
            className="h-7 text-xs"
          >
            All
          </Button>
          {sections.map((s) => (
            <Button
              key={s.id}
              size="sm"
              variant={sectionFilter === s.id ? 'default' : 'outline'}
              onClick={() => setSectionFilter(s.id)}
              className="h-7 text-xs"
            >
              {s.shortName}
            </Button>
          ))}
        </div>

        <ScrollArea className="flex-1 -mx-6 px-6" style={{ maxHeight: '50vh' }}>
          <div className="space-y-1">
            {filtered.slice(0, 100).map((course) => {
              const level = progress.get(course.id)?.level ?? 0;
              const sec = sectionMap[course.section];
              return (
                <button
                  key={course.id}
                  onClick={() => {
                    onSelect(course);
                    onClose();
                    setSearch('');
                    setSectionFilter('all');
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-md hover:bg-muted/50 transition-colors flex items-center gap-3"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: LEVEL_COLORS[level] }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{course.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[11px] text-muted-foreground">
                        {course.ref}
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[10px] h-4 px-1"
                        style={{ borderColor: sec.color, color: sec.textColor }}
                      >
                        {sec.shortName}
                      </Badge>
                    </div>
                  </div>
                  {course.pdfPage && (
                    <span className="text-[11px] text-muted-foreground shrink-0">
                      p.{course.pdfPage}
                    </span>
                  )}
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                No courses found
              </p>
            )}
            {filtered.length > 100 && (
              <p className="text-xs text-muted-foreground text-center py-2">
                Showing first 100 of {filtered.length} results
              </p>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
