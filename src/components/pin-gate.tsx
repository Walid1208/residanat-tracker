'use client';

import { useState, useEffect } from 'react';
import { GraduationCap, Lock } from 'lucide-react';

const PIN = '1208';
const PIN_KEY = 'residanat-pin-verified';

export function PinGate({ children }: { children: React.ReactNode }) {
  const [verified, setVerified] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem(PIN_KEY);
    if (saved === 'true') setVerified(true);
    setChecking(false);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input === PIN) {
      localStorage.setItem(PIN_KEY, 'true');
      setVerified(true);
    } else {
      setError(true);
      setInput('');
      setTimeout(() => setError(false), 1500);
    }
  };

  if (checking) return null;
  if (verified) return <>{children}</>;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-xs text-center space-y-6">
        <div className="flex flex-col items-center gap-3">
          <GraduationCap className="h-12 w-12 text-blue-600" />
          <h1 className="text-xl font-bold">Residanat Tracker</h1>
          <p className="text-sm text-muted-foreground">Enter PIN to access</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={input}
              onChange={(e) => setInput(e.target.value.replace(/\D/g, ''))}
              placeholder="PIN"
              autoFocus
              className={`w-full text-center text-2xl tracking-[0.5em] pl-10 pr-4 py-3 rounded-lg border ${
                error
                  ? 'border-red-500 bg-red-50 dark:bg-red-950'
                  : 'border-border bg-background'
              } focus:outline-none focus:ring-2 focus:ring-blue-500`}
            />
          </div>
          {error && (
            <p className="text-sm text-red-500">Wrong PIN</p>
          )}
          <button
            type="submit"
            disabled={input.length === 0}
            className="w-full py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-40 transition-colors"
          >
            Enter
          </button>
        </form>
      </div>
    </div>
  );
}
