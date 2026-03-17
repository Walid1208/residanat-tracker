'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  BookOpen,
  CalendarCheck,
  BarChart3,
  GraduationCap,
  BookOpenCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/theme-toggle';
import { getDaysUntilExam, getOverallReadiness } from '@/lib/readiness';
import { useProgress } from '@/hooks/use-progress';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/courses', label: 'Courses', icon: BookOpen },
  { href: '/planner', label: 'Planner', icon: CalendarCheck },
  { href: '/study', label: 'Study', icon: BookOpenCheck },
  { href: '/stats', label: 'Stats', icon: BarChart3 },
];

export function Sidebar() {
  const pathname = usePathname();
  const { progress, isLoaded } = useProgress();
  const daysLeft = getDaysUntilExam();
  const readiness = isLoaded ? getOverallReadiness(progress) : 0;

  return (
    <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 bg-background border-r border-border">
      <div className="flex items-center gap-3 px-6 py-5 border-b">
        <GraduationCap className="h-8 w-8 text-blue-600" />
        <div>
          <h1 className="font-bold text-lg">Residanat</h1>
          <p className="text-xs text-muted-foreground">563 courses</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-6 py-4 border-t space-y-3">
        <div className="text-xs text-muted-foreground">
          <p className="font-medium">{daysLeft} days to exam</p>
          <p>{readiness}% ready</p>
        </div>
        <div className="flex items-center justify-between">
          <kbd className="text-[10px] text-muted-foreground/60 bg-muted px-1.5 py-0.5 rounded">
            Ctrl+K search
          </kbd>
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}
