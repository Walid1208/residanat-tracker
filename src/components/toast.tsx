'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ToastProps {
  message: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  duration?: number;
  onDismiss: () => void;
  type?: 'default' | 'success' | 'achievement';
}

export function Toast({ message, action, duration = 5000, onDismiss, type = 'default' }: ToastProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onDismiss, 300);
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onDismiss]);

  const bgClass =
    type === 'achievement'
      ? 'bg-amber-500 text-white'
      : type === 'success'
      ? 'bg-green-600 text-white'
      : 'bg-foreground text-background';

  return (
    <div
      className={`fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      }`}
    >
      <div className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg ${bgClass}`}>
        <span className="text-sm font-medium">{message}</span>
        {action && (
          <Button
            size="sm"
            variant="secondary"
            className="h-7 px-3 text-xs font-bold"
            onClick={() => {
              action.onClick();
              onDismiss();
            }}
          >
            {action.label}
          </Button>
        )}
        <button onClick={onDismiss} className="opacity-70 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
