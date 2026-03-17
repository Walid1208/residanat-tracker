'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, ChevronRight, RotateCcw, Layers } from 'lucide-react';

interface FlashcardDialogProps {
  open: boolean;
  onClose: () => void;
  courseName: string;
  notes: string;
  summary: string;
  mnemonics: string;
}

interface Flashcard {
  front: string;
  back: string;
}

function generateFlashcards(courseName: string, notes: string, summary: string, mnemonics: string): Flashcard[] {
  const cards: Flashcard[] = [];

  // Always add course name card
  cards.push({
    front: `What do you know about:\n${courseName}?`,
    back: summary || 'No summary written yet. Add one in the course detail!',
  });

  // Generate cards from notes (split by lines or bullet points)
  if (notes.trim()) {
    const lines = notes
      .split(/\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 10);

    lines.forEach((line, i) => {
      if (line.includes(':')) {
        const [question, answer] = line.split(':').map((s) => s.trim());
        if (question && answer) {
          cards.push({ front: question + '?', back: answer });
        }
      } else if (line.startsWith('-') || line.startsWith('*')) {
        cards.push({
          front: `Key point ${i + 1} for ${courseName}:`,
          back: line.replace(/^[-*]\s*/, ''),
        });
      }
    });
  }

  // Mnemonics card
  if (mnemonics.trim()) {
    cards.push({
      front: `What mnemonics do you have for ${courseName}?`,
      back: mnemonics,
    });
  }

  // Active recall card
  cards.push({
    front: `List the 3 most important concepts in:\n${courseName}`,
    back: 'Think before flipping! Use this for active recall practice.',
  });

  return cards;
}

export function FlashcardDialog({
  open,
  onClose,
  courseName,
  notes,
  summary,
  mnemonics,
}: FlashcardDialogProps) {
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [shuffled, setShuffled] = useState(false);

  useEffect(() => {
    if (open) {
      const generated = generateFlashcards(courseName, notes, summary, mnemonics);
      setCards(generated);
      setCurrentIdx(0);
      setFlipped(false);
      setShuffled(false);
    }
  }, [open, courseName, notes, summary, mnemonics]);

  const handleShuffle = () => {
    const shuffledCards = [...cards].sort(() => Math.random() - 0.5);
    setCards(shuffledCards);
    setCurrentIdx(0);
    setFlipped(false);
    setShuffled(true);
  };

  const card = cards[currentIdx];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base flex items-center gap-2">
            <Layers className="h-4 w-4" />
            Flashcards
          </DialogTitle>
          <p className="text-sm text-muted-foreground line-clamp-1">{courseName}</p>
        </DialogHeader>

        {card && (
          <>
            <div className="flex items-center justify-between">
              <Badge variant="secondary">{currentIdx + 1}/{cards.length}</Badge>
              <Badge variant={flipped ? 'default' : 'outline'}>
                {flipped ? 'Answer' : 'Question'}
              </Badge>
            </div>

            {/* Flashcard */}
            <button
              onClick={() => setFlipped(!flipped)}
              className="w-full min-h-[200px] p-6 rounded-xl border-2 border-dashed border-border hover:border-primary/50 transition-colors flex items-center justify-center text-center cursor-pointer"
            >
              <p className="text-sm leading-relaxed whitespace-pre-line">
                {flipped ? card.back : card.front}
              </p>
            </button>

            <p className="text-xs text-center text-muted-foreground">
              Click the card to flip it
            </p>

            {/* Controls */}
            <div className="flex items-center justify-between">
              <Button
                size="sm"
                variant="outline"
                disabled={currentIdx === 0}
                onClick={() => {
                  setCurrentIdx((i) => i - 1);
                  setFlipped(false);
                }}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={handleShuffle}>
                  <RotateCcw className="h-4 w-4 mr-1" />
                  Shuffle
                </Button>
              </div>

              <Button
                size="sm"
                variant="outline"
                disabled={currentIdx === cards.length - 1}
                onClick={() => {
                  setCurrentIdx((i) => i + 1);
                  setFlipped(false);
                }}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </>
        )}

        {cards.length === 0 && (
          <div className="py-12 text-center text-muted-foreground text-sm">
            <p>No flashcards available.</p>
            <p className="mt-1">Add notes, summaries, or mnemonics to generate cards.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
