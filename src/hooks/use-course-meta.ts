'use client';

import { useState, useEffect, useCallback } from 'react';

const META_KEY = 'residanat-course-meta';

export interface CourseMeta {
  bookmarked?: boolean;
  difficulty?: number; // 1-5
  tags?: string[];
  links?: string[];
  summary?: string;
  mnemonics?: string;
}

export function useCourseMeta() {
  const [meta, setMeta] = useState<Map<number, CourseMeta>>(new Map());
  const [isLoaded, setIsLoaded] = useState(false);
  const [allTags, setAllTags] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(META_KEY);
      if (raw) {
        const parsed: [number, CourseMeta][] = JSON.parse(raw);
        const map = new Map(parsed);
        setMeta(map);
        updateAllTags(map);
      }
    } catch {
      // ignore
    }
    setIsLoaded(true);
  }, []);

  const updateAllTags = (m: Map<number, CourseMeta>) => {
    const tagSet = new Set<string>();
    m.forEach((v) => v.tags?.forEach((t) => tagSet.add(t)));
    setAllTags([...tagSet].sort());
  };

  const saveMeta = (updated: Map<number, CourseMeta>) => {
    setMeta(updated);
    updateAllTags(updated);
    localStorage.setItem(META_KEY, JSON.stringify(Array.from(updated.entries())));
  };

  const updateCourseMeta = useCallback(
    (courseId: number, updates: Partial<CourseMeta>) => {
      const updated = new Map(meta);
      const existing = updated.get(courseId) || {};
      updated.set(courseId, { ...existing, ...updates });
      saveMeta(updated);
    },
    [meta]
  );

  const toggleBookmark = useCallback(
    (courseId: number) => {
      const updated = new Map(meta);
      const existing = updated.get(courseId) || {};
      updated.set(courseId, { ...existing, bookmarked: !existing.bookmarked });
      saveMeta(updated);
    },
    [meta]
  );

  const isBookmarked = useCallback(
    (courseId: number) => !!meta.get(courseId)?.bookmarked,
    [meta]
  );

  const setDifficulty = useCallback(
    (courseId: number, difficulty: number) => {
      updateCourseMeta(courseId, { difficulty });
    },
    [updateCourseMeta]
  );

  const getDifficulty = useCallback(
    (courseId: number) => meta.get(courseId)?.difficulty || 0,
    [meta]
  );

  const addTag = useCallback(
    (courseId: number, tag: string) => {
      const existing = meta.get(courseId) || {};
      const tags = [...(existing.tags || [])];
      if (!tags.includes(tag)) {
        tags.push(tag);
        updateCourseMeta(courseId, { tags });
      }
    },
    [meta, updateCourseMeta]
  );

  const removeTag = useCallback(
    (courseId: number, tag: string) => {
      const existing = meta.get(courseId) || {};
      const tags = (existing.tags || []).filter((t) => t !== tag);
      updateCourseMeta(courseId, { tags });
    },
    [meta, updateCourseMeta]
  );

  const getTags = useCallback(
    (courseId: number) => meta.get(courseId)?.tags || [],
    [meta]
  );

  const addLink = useCallback(
    (courseId: number, link: string) => {
      const existing = meta.get(courseId) || {};
      const links = [...(existing.links || []), link];
      updateCourseMeta(courseId, { links });
    },
    [meta, updateCourseMeta]
  );

  const removeLink = useCallback(
    (courseId: number, index: number) => {
      const existing = meta.get(courseId) || {};
      const links = (existing.links || []).filter((_, i) => i !== index);
      updateCourseMeta(courseId, { links });
    },
    [meta, updateCourseMeta]
  );

  const getLinks = useCallback(
    (courseId: number) => meta.get(courseId)?.links || [],
    [meta]
  );

  const setSummary = useCallback(
    (courseId: number, summary: string) => {
      updateCourseMeta(courseId, { summary });
    },
    [updateCourseMeta]
  );

  const getSummary = useCallback(
    (courseId: number) => meta.get(courseId)?.summary || '',
    [meta]
  );

  const setMnemonics = useCallback(
    (courseId: number, mnemonics: string) => {
      updateCourseMeta(courseId, { mnemonics });
    },
    [updateCourseMeta]
  );

  const getMnemonics = useCallback(
    (courseId: number) => meta.get(courseId)?.mnemonics || '',
    [meta]
  );

  const getMeta = useCallback(
    (courseId: number) => meta.get(courseId) || {},
    [meta]
  );

  return {
    meta,
    isLoaded,
    allTags,
    updateCourseMeta,
    toggleBookmark,
    isBookmarked,
    setDifficulty,
    getDifficulty,
    addTag,
    removeTag,
    getTags,
    addLink,
    removeLink,
    getLinks,
    setSummary,
    getSummary,
    setMnemonics,
    getMnemonics,
    getMeta,
  };
}
