'use client';

import { useState } from 'react';

interface ReflectionPanelProps {
  wentWell: string;
  needsTightening: string;
  onChange: (field: 'wentWell' | 'needsTightening', value: string) => void;
}

export default function ReflectionPanel({ wentWell, needsTightening, onChange }: ReflectionPanelProps) {
  const [open, setOpen] = useState(false);

  const hasContent = wentWell || needsTightening;

  return (
    <div className="bg-[#0f1117] border border-white/8 rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/3 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center text-base">
            🪞
          </div>
          <div className="text-left">
            <p className="text-white font-semibold text-sm">Daily Reflection</p>
            {hasContent && !open && (
              <p className="text-white/30 text-xs mt-0.5">Reflection saved</p>
            )}
          </div>
        </div>
        <svg
          className={`w-4 h-4 text-white/30 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="px-5 pb-5 flex flex-col gap-4 border-t border-white/8">
          <p className="text-white/40 text-xs pt-4 leading-relaxed">
            End of day. No judgment. Just clarity.
          </p>

          <div className="flex flex-col gap-2">
            <label className="text-white/50 text-xs uppercase tracking-widest">
              What did I do well today?
            </label>
            <textarea
              value={wentWell}
              onChange={(e) => onChange('wentWell', e.target.value)}
              placeholder="I showed up for..."
              rows={2}
              className="w-full bg-white/4 border border-white/8 rounded-xl px-4 py-3 text-white/80 placeholder-white/20 text-sm resize-none focus:outline-none focus:border-violet-400/30 transition-colors"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-white/50 text-xs uppercase tracking-widest">
              What needs tightening tomorrow?
            </label>
            <textarea
              value={needsTightening}
              onChange={(e) => onChange('needsTightening', e.target.value)}
              placeholder="Tomorrow I will..."
              rows={2}
              className="w-full bg-white/4 border border-white/8 rounded-xl px-4 py-3 text-white/80 placeholder-white/20 text-sm resize-none focus:outline-none focus:border-violet-400/30 transition-colors"
            />
          </div>

          {(wentWell || needsTightening) && (
            <p className="text-violet-400/70 text-xs">
              Self-awareness is the first act of leadership.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
