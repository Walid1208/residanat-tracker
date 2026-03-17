'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const API_KEY_STORAGE = 'residanat-api-key';
const API_PROVIDER_STORAGE = 'residanat-api-provider';

export type ApiProvider = 'anthropic' | 'openai';

interface ApiSettingsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function getStoredApiKey(): string | null {
  try {
    return localStorage.getItem(API_KEY_STORAGE);
  } catch {
    return null;
  }
}

export function getStoredProvider(): ApiProvider {
  try {
    const v = localStorage.getItem(API_PROVIDER_STORAGE);
    if (v === 'openai') return 'openai';
  } catch {
    // ignore
  }
  return 'anthropic';
}

export function ApiSettingsDialog({ open, onClose }: ApiSettingsDialogProps) {
  const [apiKey, setApiKey] = useState('');
  const [provider, setProvider] = useState<ApiProvider>('anthropic');

  useEffect(() => {
    if (open) {
      setApiKey(getStoredApiKey() || '');
      setProvider(getStoredProvider());
    }
  }, [open]);

  const handleSave = () => {
    if (apiKey.trim()) {
      localStorage.setItem(API_KEY_STORAGE, apiKey.trim());
      localStorage.setItem(API_PROVIDER_STORAGE, provider);
    } else {
      localStorage.removeItem(API_KEY_STORAGE);
      localStorage.removeItem(API_PROVIDER_STORAGE);
    }
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">AI Quiz Settings</DialogTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Enter your API key to generate AI-powered quiz questions.
          </p>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Provider</label>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={provider === 'anthropic' ? 'default' : 'outline'}
                onClick={() => setProvider('anthropic')}
                className="flex-1"
              >
                Claude (Anthropic)
              </Button>
              <Button
                size="sm"
                variant={provider === 'openai' ? 'default' : 'outline'}
                onClick={() => setProvider('openai')}
                className="flex-1"
              >
                OpenAI
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">API Key</label>
            <Input
              type="password"
              placeholder={provider === 'anthropic' ? 'sk-ant-...' : 'sk-...'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Your key is stored locally and never sent to our servers.
            </p>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSave}>Save</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
