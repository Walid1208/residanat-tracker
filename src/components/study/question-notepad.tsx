'use client';

import { Button } from '@/components/ui/button';
import { Send, Loader2, Trash2 } from 'lucide-react';

interface QuestionNotepadProps {
  questions: string;
  onChange: (value: string) => void;
  onSend: () => void;
  loading: boolean;
  disabled: boolean;
}

export function QuestionNotepad({
  questions,
  onChange,
  onSend,
  loading,
  disabled,
}: QuestionNotepadProps) {
  const lineCount = questions
    .split('\n')
    .filter((l) => l.trim()).length;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs text-muted-foreground">
          {lineCount > 0
            ? `${lineCount} question${lineCount > 1 ? 's' : ''}`
            : 'Type your questions as you read'}
        </p>
        {questions.trim() && (
          <Button
            size="sm"
            variant="ghost"
            className="h-6 px-2 text-xs text-muted-foreground"
            onClick={() => onChange('')}
          >
            <Trash2 className="h-3 w-3 mr-1" />
            Clear
          </Button>
        )}
      </div>

      <textarea
        value={questions}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`Write your questions here while reading the PDF...

Example:
What is the pathophysiology of X?
What are the diagnostic criteria for Y?
Differential diagnosis of Z?
Treatment protocol for W?`}
        className="flex-1 w-full resize-none rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-ring"
        style={{ minHeight: '200px' }}
      />

      <Button
        className="mt-3 w-full"
        onClick={onSend}
        disabled={disabled || loading || !questions.trim()}
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            AI is answering...
          </>
        ) : (
          <>
            <Send className="h-4 w-4 mr-2" />
            Send All Questions
          </>
        )}
      </Button>

      {disabled && !loading && (
        <p className="text-xs text-muted-foreground text-center mt-2">
          Configure your API key in settings first
        </p>
      )}
    </div>
  );
}
