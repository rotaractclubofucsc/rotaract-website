import { useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';

interface Clue {
  id: string;
  label: string;
  answer: string;
  clue: string;
}

const PUZZLE_CLUES: Clue[] = [
  { id: 'c1', label: '1A', answer: 'UCSC', clue: 'Computing school at Reid Avenue' },
  { id: 'c2', label: '2A', answer: 'SERVE', clue: 'Heart of every Rotaract project' },
  { id: 'c3', label: '3A', answer: 'FOLD', clue: 'Where top stories appear first' },
  { id: 'c4', label: '4A', answer: 'LEAD', clue: 'Strip placed between lines of type' }
];

export function NewsroomPuzzle() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [guesses, setGuesses] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState(false);

  const active = PUZZLE_CLUES[selectedIdx];
  const currentGuess = (revealed ? active.answer : guesses[active.id] || '').toUpperCase();
  const isCorrect = currentGuess === active.answer;

  const handleInput = (val: string) => {
    setRevealed(false);
    const cleaned = val.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, active.answer.length);
    setGuesses((prev) => ({ ...prev, [active.id]: cleaned }));
  };

  return (
    <div className="flex h-full flex-col justify-between">
      <div>
        <p className="font-np-mono text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: 'var(--np-ink-faint)' }}>
          Newsroom Puzzle
        </p>
        <p className="mt-1.5 font-np-serif text-[13px] leading-snug" style={{ color: 'var(--np-ink-muted)' }}>
          RACUCSC quick word box. Tap a clue below.
        </p>

        {/* Clue selector tabs */}
        <div className="mt-3 flex gap-1">
          {PUZZLE_CLUES.map((c, idx) => {
            const solved = (guesses[c.id] || '').toUpperCase() === c.answer || revealed;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className="flex-1 border py-1 font-np-mono text-[10px] font-semibold transition"
                style={{
                  borderColor: idx === selectedIdx ? 'var(--np-ink)' : 'var(--np-rule)',
                  backgroundColor: solved
                    ? '#8EC5A2'
                    : idx === selectedIdx
                    ? 'var(--np-slab-bg)'
                    : 'transparent',
                  color: solved || idx === selectedIdx ? '#18191B' : 'var(--np-ink)'
                }}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        {/* Active clue & letter boxes */}
        <p className="mt-3 font-np-serif text-xs italic" style={{ color: 'var(--np-ink)' }}>
          {active.label}: {active.clue} ({active.answer.length})
        </p>

        <div className="mt-2.5 flex gap-1">
          {Array.from({ length: active.answer.length }, (_, i) => (
            <div
              key={i}
              className="flex h-8 flex-1 items-center justify-center border font-np-mono text-sm font-semibold uppercase"
              style={{
                borderColor: isCorrect ? '#8EC5A2' : 'var(--np-rule-strong)',
                backgroundColor: isCorrect ? 'rgba(142,197,162,0.22)' : 'var(--np-paper-deep)',
                color: 'var(--np-ink)'
              }}
            >
              {currentGuess[i] || ''}
            </div>
          ))}
        </div>

        <input
          type="text"
          value={revealed ? active.answer : guesses[active.id] || ''}
          onChange={(e) => handleInput(e.target.value)}
          placeholder="Type answer..."
          aria-label={`Answer for ${active.clue}`}
          className="mt-2 w-full border bg-transparent px-2.5 py-1.5 font-np-mono text-[11px] uppercase tracking-[0.16em] outline-none"
          style={{ borderColor: 'var(--np-rule)', color: 'var(--np-ink)' }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between pt-2 font-np-mono text-[10px] uppercase tracking-[0.12em]">
        {isCorrect ? (
          <span className="inline-flex items-center gap-1 text-[#8EC5A2]">
            <Check className="h-3 w-3" /> Solved
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="underline decoration-dotted underline-offset-4 transition hover:text-[#EAE06A]"
            style={{ color: 'var(--np-ink-muted)' }}
          >
            Reveal
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setGuesses({});
            setRevealed(false);
          }}
          className="inline-flex items-center gap-1 transition hover:text-[#66C3E5]"
          style={{ color: 'var(--np-ink-faint)' }}
        >
          <RotateCcw className="h-3 w-3" /> Clear
        </button>
      </div>
    </div>
  );
}
