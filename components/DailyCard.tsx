'use client';

import { useState } from 'react';
import { Move, MoveCategory } from '@/lib/types';

interface DailyCardProps {
  category: MoveCategory;
  move: Move;
  onChange: (updated: Move) => void;
}

const CONFIG = {
  health: {
    label: 'Health Move',
    icon: '⚡',
    placeholder: 'Gym, walk, water, sleep...',
    notesPlaceholder: 'How did it feel? What did you do?',
    examples: ['Hit the gym', 'Morning run', '10k steps', 'Cold shower'],
    color: 'from-blue-500/10 to-blue-600/5',
    border: 'border-blue-500/20',
    activeBorder: 'border-blue-400/60',
    glow: 'shadow-blue-500/20',
    check: 'bg-blue-500',
    iconBg: 'bg-blue-500/10',
    iconColor: 'text-blue-400',
  },
  home: {
    label: 'Home Move',
    icon: '🏠',
    placeholder: 'Quality time, presence, call family...',
    notesPlaceholder: 'Who did you show up for? How?',
    examples: ['Family dinner', 'Device-free time', 'Called Dad', 'Helped with homework'],
    color: 'from-emerald-500/10 to-emerald-600/5',
    border: 'border-emerald-500/20',
    activeBorder: 'border-emerald-400/60',
    glow: 'shadow-emerald-500/20',
    check: 'bg-emerald-500',
    iconBg: 'bg-emerald-500/10',
    iconColor: 'text-emerald-400',
  },
  mission: {
    label: 'Mission Move',
    icon: '🎯',
    placeholder: 'Business task, focus work, purpose action...',
    notesPlaceholder: 'What did you advance? What moved forward?',
    examples: ['Deep work block', 'Client outreach', 'Built the thing', 'Planned the week'],
    color: 'from-amber-500/10 to-amber-600/5',
    border: 'border-amber-500/20',
    activeBorder: 'border-amber-400/60',
    glow: 'shadow-amber-500/20',
    check: 'bg-amber-500',
    iconBg: 'bg-amber-500/10',
    iconColor: 'text-amber-400',
  },
};

export default function DailyCard({ category, move, onChange }: DailyCardProps) {
  const [showNotes, setShowNotes] = useState(!!move.notes);
  const cfg = CONFIG[category];

  const toggle = () => {
    onChange({ ...move, completed: !move.completed });
  };

  const setAction = (action: string) => onChange({ ...move, action });
  const setNotes = (notes: string) => onChange({ ...move, notes });

  return (
    <div
      className={`
        relative rounded-2xl border transition-all duration-300 overflow-hidden
        bg-gradient-to-br ${cfg.color}
        ${move.completed ? `${cfg.activeBorder} shadow-lg ${cfg.glow}` : cfg.border}
        ${move.completed ? 'ring-1 ring-white/5' : ''}
      `}
    >
      {/* Completed overlay shimmer */}
      {move.completed && (
        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] to-transparent pointer-events-none" />
      )}

      <div className="p-5 flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${cfg.iconBg} flex items-center justify-center text-lg`}>
              {cfg.icon}
            </div>
            <span className="text-white font-semibold text-sm tracking-wide">{cfg.label}</span>
          </div>

          {/* Check button */}
          <button
            onClick={toggle}
            className={`
              w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-200
              ${move.completed
                ? `${cfg.check} border-transparent scale-110`
                : 'border-white/20 hover:border-white/40'
              }
            `}
            aria-label={move.completed ? 'Mark incomplete' : 'Mark complete'}
          >
            {move.completed && (
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>
        </div>

        {/* Action input */}
        <input
          type="text"
          value={move.action}
          onChange={(e) => setAction(e.target.value)}
          placeholder={cfg.placeholder}
          className="w-full bg-transparent text-white/90 placeholder-white/25 text-base font-medium focus:outline-none py-1 border-b border-white/10 focus:border-white/30 transition-colors"
        />

        {/* Example chips */}
        {!move.action && (
          <div className="flex flex-wrap gap-2">
            {cfg.examples.map((ex) => (
              <button
                key={ex}
                onClick={() => setAction(ex)}
                className="text-xs text-white/35 border border-white/10 rounded-lg px-2.5 py-1 hover:text-white/60 hover:border-white/20 transition-colors"
              >
                {ex}
              </button>
            ))}
          </div>
        )}

        {/* Notes toggle */}
        <button
          onClick={() => setShowNotes((v) => !v)}
          className="text-xs text-white/30 text-left hover:text-white/50 transition-colors flex items-center gap-1"
        >
          <span>{showNotes ? '▾' : '▸'}</span>
          <span>{showNotes ? 'Hide notes' : 'Add notes'}</span>
        </button>

        {/* Notes textarea */}
        {showNotes && (
          <textarea
            value={move.notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={cfg.notesPlaceholder}
            rows={2}
            className="w-full bg-black/20 rounded-xl px-3 py-2.5 text-white/70 placeholder-white/20 text-sm resize-none focus:outline-none focus:bg-black/30 transition-colors"
          />
        )}

        {/* Completed message */}
        {move.completed && (
          <p className={`text-xs font-medium ${cfg.iconColor} animate-fade-in`}>
            Move locked in. Keep the momentum.
          </p>
        )}
      </div>
    </div>
  );
}
