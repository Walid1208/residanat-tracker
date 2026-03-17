'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Trophy, Lock, Star } from 'lucide-react';
import { ACHIEVEMENTS, type PlayerStats } from '@/hooks/use-achievements';

interface AchievementsDialogProps {
  open: boolean;
  onClose: () => void;
  player: PlayerStats;
  xpProgress: number;
  xpToNextLevel: number;
}

export function AchievementsDialog({
  open,
  onClose,
  player,
  xpProgress,
  xpToNextLevel,
}: AchievementsDialogProps) {
  const unlockedSet = new Set(player.unlockedAchievements);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-500" />
            Achievements
          </DialogTitle>
        </DialogHeader>

        {/* Player stats */}
        <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-lg">
                {player.level}
              </div>
              <div>
                <p className="text-sm font-bold">Level {player.level}</p>
                <p className="text-xs text-muted-foreground">{player.xp} XP total</p>
              </div>
            </div>
            <Badge variant="secondary">
              {player.unlockedAchievements.length}/{ACHIEVEMENTS.length}
            </Badge>
          </div>

          {/* XP bar */}
          <div>
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Level {player.level}</span>
              <span>{xpToNextLevel} XP to level {player.level + 1}</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all"
                style={{ width: `${xpProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Achievements list */}
        <div className="space-y-2">
          {ACHIEVEMENTS.map((achievement) => {
            const unlocked = unlockedSet.has(achievement.id);
            return (
              <div
                key={achievement.id}
                className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                  unlocked
                    ? 'bg-amber-50 border-amber-200 dark:bg-amber-950/20 dark:border-amber-800'
                    : 'opacity-50 border-border'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                    unlocked
                      ? 'bg-amber-500 text-white'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {unlocked ? (
                    <Star className="h-5 w-5" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{achievement.title}</p>
                  <p className="text-xs text-muted-foreground">{achievement.description}</p>
                </div>
                <Badge variant="outline" className="text-xs shrink-0">
                  +{achievement.xpReward} XP
                </Badge>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
