'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { courses } from '@/data/courses';
import { sectionMap } from '@/data/sections';
import { Search, BookOpen, CalendarCheck, BarChart3, Home, Star } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface CommandPaletteProps {
  bookmarkedIds?: Set<number>;
}

export function CommandPalette({ bookmarkedIds }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Keyboard shortcut: Ctrl+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
        setQuery('');
        setSelectedIndex(0);
      }
      if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open]);

  // Focus input when opened
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  type Result = { type: 'page'; label: string; path: string; icon: typeof Home } | { type: 'course'; course: typeof courses[0] };

  const results = useMemo<Result[]>(() => {
    const pages: Result[] = [
      { type: 'page', label: 'Dashboard', path: '/', icon: Home },
      { type: 'page', label: 'Courses', path: '/courses', icon: BookOpen },
      { type: 'page', label: 'Planner', path: '/planner', icon: CalendarCheck },
      { type: 'page', label: 'Stats', path: '/stats', icon: BarChart3 },
    ];

    if (!query.trim()) {
      // Show pages + bookmarked courses
      const bookmarked = bookmarkedIds
        ? courses
            .filter((c) => bookmarkedIds.has(c.id))
            .slice(0, 10)
            .map((c) => ({ type: 'course' as const, course: c }))
        : [];
      return [...pages, ...bookmarked];
    }

    const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const q = normalize(query);
    const filteredPages = pages.filter((p) => p.type === 'page' && normalize(p.label).includes(q));
    const filteredCourses = courses
      .filter((c) => normalize(c.name).includes(q) || normalize(c.ref).includes(q) || normalize(c.section).includes(q) || normalize(sectionMap[c.section]?.shortName || '').includes(q))
      .slice(0, 20)
      .map((c) => ({ type: 'course' as const, course: c }));

    return [...filteredPages, ...filteredCourses];
  }, [query, bookmarkedIds]);

  // Reset selection when results change
  useEffect(() => {
    setSelectedIndex(0);
  }, [results]);

  // Scroll selected item into view
  useEffect(() => {
    const el = listRef.current?.children[selectedIndex] as HTMLElement;
    el?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  const handleSelect = (result: Result) => {
    if (result.type === 'page') {
      router.push(result.path);
    } else {
      router.push(`/courses?search=${encodeURIComponent(result.course.ref)}`);
    }
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      handleSelect(results[selectedIndex]);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60]">
      <div className="fixed inset-0 bg-black/50" onClick={() => setOpen(false)} />
      <div className="fixed top-[15%] left-1/2 -translate-x-1/2 w-full max-w-lg">
        <div className="bg-background rounded-xl shadow-2xl border overflow-hidden">
          <div className="flex items-center px-4 border-b">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search courses, pages..."
              className="flex-1 px-3 py-3 text-sm bg-transparent outline-none"
            />
            <kbd className="hidden md:inline-flex text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
              ESC
            </kbd>
          </div>

          <div ref={listRef} className="max-h-80 overflow-y-auto py-2">
            {results.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                No results found
              </p>
            )}
            {results.map((result, idx) => (
              <button
                key={result.type === 'page' ? result.path : result.course.id}
                className={`w-full text-left px-4 py-2.5 flex items-center gap-3 text-sm transition-colors ${
                  idx === selectedIndex ? 'bg-accent' : 'hover:bg-accent/50'
                }`}
                onClick={() => handleSelect(result)}
                onMouseEnter={() => setSelectedIndex(idx)}
              >
                {result.type === 'page' ? (
                  <>
                    <result.icon className="h-4 w-4 text-muted-foreground" />
                    <span>{result.label}</span>
                  </>
                ) : (
                  <>
                    {bookmarkedIds?.has(result.course.id) ? (
                      <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                    ) : (
                      <BookOpen className="h-4 w-4 text-muted-foreground" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="truncate">{result.course.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {sectionMap[result.course.section]?.shortName} - {result.course.ref}
                      </p>
                    </div>
                  </>
                )}
              </button>
            ))}
          </div>

          <div className="border-t px-4 py-2 flex items-center gap-4 text-xs text-muted-foreground">
            <span><kbd className="bg-muted px-1 rounded">&#8593;&#8595;</kbd> Navigate</span>
            <span><kbd className="bg-muted px-1 rounded">Enter</kbd> Open</span>
          </div>
        </div>
      </div>
    </div>
  );
}
