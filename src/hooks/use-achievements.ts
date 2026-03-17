'use client';

import { useState, useEffect, useCallback } from 'react';
import type { CourseProgress } from '@/lib/types';
import { loadSessions, calculateStreak } from '@/lib/storage';
import { courses } from '@/data/courses';

const ACHIEVEMENTS_KEY = 'residanat-achievements';
const PLAYER_KEY = 'residanat-player';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
  condition: (ctx: AchievementContext) => boolean;
}

interface AchievementContext {
  completed: number;
  streak: number;
  reviews: number;
  greenCount: number;
  sectionsCompleted: number;
  totalSessions: number;
}

export interface PlayerStats {
  xp: number;
  level: number;
  unlockedAchievements: string[];
  dailyGoal: number;
  todayCompleted: number;
  todayReviewed: number;
  lastActiveDate: string;
}

const XP_PER_LEVEL = 100;
const XP_COMPLETE = 10;
const XP_REVIEW = 5;
const XP_GREEN = 15;

// All achievements
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-course', title: 'First Step', description: 'Complete your first course', icon: '1', xpReward: 20, condition: (c) => c.completed >= 1 },
  { id: 'ten-courses', title: 'Getting Started', description: 'Complete 10 courses', icon: '10', xpReward: 50, condition: (c) => c.completed >= 10 },
  { id: 'fifty-courses', title: 'Half Century', description: 'Complete 50 courses', icon: '50', xpReward: 100, condition: (c) => c.completed >= 50 },
  { id: 'hundred-courses', title: 'Century', description: 'Complete 100 courses', icon: '100', xpReward: 200, condition: (c) => c.completed >= 100 },
  { id: 'two-fifty', title: 'Halfway There', description: 'Complete 250 courses', icon: '250', xpReward: 500, condition: (c) => c.completed >= 250 },
  { id: 'all-courses', title: 'Completionist', description: 'Complete all 563 courses', icon: '563', xpReward: 1000, condition: (c) => c.completed >= 563 },
  { id: 'streak-3', title: 'On Fire', description: '3-day study streak', icon: '3d', xpReward: 30, condition: (c) => c.streak >= 3 },
  { id: 'streak-7', title: 'Weekly Warrior', description: '7-day study streak', icon: '7d', xpReward: 70, condition: (c) => c.streak >= 7 },
  { id: 'streak-14', title: 'Two Weeks Strong', description: '14-day study streak', icon: '14d', xpReward: 140, condition: (c) => c.streak >= 14 },
  { id: 'streak-30', title: 'Monthly Master', description: '30-day study streak', icon: '30d', xpReward: 300, condition: (c) => c.streak >= 30 },
  { id: 'streak-100', title: 'Unstoppable', description: '100-day study streak', icon: '100d', xpReward: 1000, condition: (c) => c.streak >= 100 },
  { id: 'first-review', title: 'Reviewer', description: 'Complete your first review', icon: 'R1', xpReward: 15, condition: (c) => c.reviews >= 1 },
  { id: 'fifty-reviews', title: 'Review Pro', description: 'Complete 50 reviews', icon: 'R50', xpReward: 100, condition: (c) => c.reviews >= 50 },
  { id: 'green-10', title: 'Green Thumb', description: 'Get 10 courses to Green', icon: 'G10', xpReward: 50, condition: (c) => c.greenCount >= 10 },
  { id: 'green-50', title: 'Green Machine', description: 'Get 50 courses to Green', icon: 'G50', xpReward: 200, condition: (c) => c.greenCount >= 50 },
  { id: 'green-100', title: 'Green Legend', description: 'Get 100 courses to Green', icon: 'G100', xpReward: 500, condition: (c) => c.greenCount >= 100 },
  { id: 'section-1', title: 'Section Clear', description: 'Complete all courses in one section', icon: 'S1', xpReward: 200, condition: (c) => c.sectionsCompleted >= 1 },
  { id: 'section-all', title: 'All Sections', description: 'Complete all courses in all 6 sections', icon: 'S6', xpReward: 1000, condition: (c) => c.sectionsCompleted >= 6 },
];

const DAILY_CHALLENGES = [
  { id: 'complete-5', description: 'Complete 5 courses today', target: 5, type: 'complete' as const },
  { id: 'complete-10', description: 'Complete 10 courses today', target: 10, type: 'complete' as const },
  { id: 'review-3', description: 'Review 3 courses today', target: 3, type: 'review' as const },
  { id: 'review-5', description: 'Review 5 courses today', target: 5, type: 'review' as const },
  { id: 'total-7', description: 'Study or review 7 courses today', target: 7, type: 'total' as const },
  { id: 'total-15', description: 'Study or review 15 courses today', target: 15, type: 'total' as const },
];

function getDailyChallenge(date: string) {
  // Deterministic selection based on date
  const hash = date.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return DAILY_CHALLENGES[hash % DAILY_CHALLENGES.length];
}

function getDefaultPlayer(): PlayerStats {
  const today = new Date().toISOString().split('T')[0];
  return {
    xp: 0,
    level: 1,
    unlockedAchievements: [],
    dailyGoal: 5,
    todayCompleted: 0,
    todayReviewed: 0,
    lastActiveDate: today,
  };
}

export function useAchievements(progress: Map<number, CourseProgress>) {
  const [player, setPlayer] = useState<PlayerStats>(getDefaultPlayer);
  const [newAchievement, setNewAchievement] = useState<Achievement | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PLAYER_KEY);
      if (raw) {
        const loaded: PlayerStats = JSON.parse(raw);
        const today = new Date().toISOString().split('T')[0];
        // Reset daily counters if new day
        if (loaded.lastActiveDate !== today) {
          loaded.todayCompleted = 0;
          loaded.todayReviewed = 0;
          loaded.lastActiveDate = today;
        }
        setPlayer(loaded);
      }
    } catch {
      // ignore
    }
  }, []);

  const savePlayer = (p: PlayerStats) => {
    setPlayer(p);
    localStorage.setItem(PLAYER_KEY, JSON.stringify(p));
  };

  const addXP = useCallback(
    (amount: number) => {
      const updated = { ...player };
      updated.xp += amount;
      updated.level = Math.floor(updated.xp / XP_PER_LEVEL) + 1;
      savePlayer(updated);
    },
    [player]
  );

  const recordComplete = useCallback(() => {
    const updated = { ...player };
    updated.xp += XP_COMPLETE;
    updated.todayCompleted += 1;
    updated.level = Math.floor(updated.xp / XP_PER_LEVEL) + 1;
    updated.lastActiveDate = new Date().toISOString().split('T')[0];
    savePlayer(updated);
  }, [player]);

  const recordReview = useCallback(
    (isGreen: boolean) => {
      const updated = { ...player };
      updated.xp += isGreen ? XP_GREEN : XP_REVIEW;
      updated.todayReviewed += 1;
      updated.level = Math.floor(updated.xp / XP_PER_LEVEL) + 1;
      updated.lastActiveDate = new Date().toISOString().split('T')[0];
      savePlayer(updated);
    },
    [player]
  );

  const checkAchievements = useCallback(() => {
    const sessions = loadSessions();
    const streak = calculateStreak(sessions);
    const completed = Array.from(progress.values()).filter((p) => p.level > 0).length;
    const greenCount = Array.from(progress.values()).filter((p) => p.level === 3).length;
    const reviews = Array.from(progress.values()).reduce((sum, p) => sum + p.reviewCount, 0);

    // Count sections fully completed
    const sectionCounts: Record<string, { total: number; done: number }> = {};
    courses.forEach((c) => {
      if (!sectionCounts[c.section]) sectionCounts[c.section] = { total: 0, done: 0 };
      sectionCounts[c.section].total++;
      const p = progress.get(c.id);
      if (p && p.level > 0) sectionCounts[c.section].done++;
    });
    const sectionsCompleted = Object.values(sectionCounts).filter((s) => s.done >= s.total).length;

    const ctx: AchievementContext = {
      completed,
      streak,
      reviews,
      greenCount,
      sectionsCompleted,
      totalSessions: sessions.length,
    };

    const updated = { ...player };
    let newlyUnlocked: Achievement | null = null;

    for (const achievement of ACHIEVEMENTS) {
      if (updated.unlockedAchievements.includes(achievement.id)) continue;
      if (achievement.condition(ctx)) {
        updated.unlockedAchievements.push(achievement.id);
        updated.xp += achievement.xpReward;
        updated.level = Math.floor(updated.xp / XP_PER_LEVEL) + 1;
        newlyUnlocked = achievement;
      }
    }

    if (newlyUnlocked) {
      savePlayer(updated);
      setNewAchievement(newlyUnlocked);
      setTimeout(() => setNewAchievement(null), 5000);
    }
  }, [progress, player]);

  const setDailyGoal = useCallback(
    (goal: number) => {
      savePlayer({ ...player, dailyGoal: goal });
    },
    [player]
  );

  const today = new Date().toISOString().split('T')[0];
  const dailyChallenge = getDailyChallenge(today);

  const dailyChallengeProgress = (() => {
    if (dailyChallenge.type === 'complete') return player.todayCompleted;
    if (dailyChallenge.type === 'review') return player.todayReviewed;
    return player.todayCompleted + player.todayReviewed;
  })();

  const dailyChallengeComplete = dailyChallengeProgress >= dailyChallenge.target;

  return {
    player,
    addXP,
    recordComplete,
    recordReview,
    checkAchievements,
    newAchievement,
    setNewAchievement,
    setDailyGoal,
    dailyChallenge,
    dailyChallengeProgress,
    dailyChallengeComplete,
    xpToNextLevel: (player.level * XP_PER_LEVEL) - player.xp,
    xpProgress: ((player.xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100,
  };
}
