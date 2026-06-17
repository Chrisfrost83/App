'use client';

import { useState } from 'react';

interface OnboardingProps {
  onComplete: (name: string) => void;
}

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [name, setName] = useState('');
  const [step, setStep] = useState(0);

  const steps = [
    {
      icon: '⬛',
      title: 'Legacy Daily 3™',
      subtitle: 'Build the man. Lead the home. Move the mission.',
      body: 'Three daily standards. One powerful practice. A life built on purpose.',
    },
    {
      icon: '🔱',
      title: 'Three Moves. Every Day.',
      subtitle: null,
      body: 'Health Move — Take care of your body.\nHome Move — Show up for your people.\nMission Move — Advance your purpose.',
    },
    {
      icon: '🔥',
      title: 'Legacy Score™',
      subtitle: null,
      body: 'Each completed move earns 1 point. 3 points a day. 21 a week. Consistency builds the man.',
    },
  ];

  const isLast = step === steps.length - 1;
  const current = steps[step];

  return (
    <div className="min-h-screen bg-[#08090d] flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm flex flex-col items-center text-center gap-8">
        {/* Progress dots */}
        <div className="flex gap-2">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`h-1 rounded-full transition-all duration-300 ${
                i === step ? 'w-8 bg-amber-400' : 'w-2 bg-white/20'
              }`}
            />
          ))}
        </div>

        {/* Icon */}
        <div className="text-5xl">{current.icon}</div>

        {/* Content */}
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold text-white tracking-tight">{current.title}</h1>
          {current.subtitle && (
            <p className="text-amber-400/80 text-sm font-medium tracking-widest uppercase">
              {current.subtitle}
            </p>
          )}
          <p className="text-white/60 text-base leading-relaxed whitespace-pre-line">
            {current.body}
          </p>
        </div>

        {/* Name input on last step */}
        {isLast && (
          <div className="w-full flex flex-col gap-3">
            <label className="text-white/50 text-xs uppercase tracking-widest text-left">
              Your name (optional)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 text-base focus:outline-none focus:border-amber-400/50 transition-colors"
              maxLength={30}
            />
          </div>
        )}

        {/* Actions */}
        <div className="w-full flex flex-col gap-3">
          <button
            onClick={() => {
              if (isLast) {
                onComplete(name.trim());
              } else {
                setStep((s) => s + 1);
              }
            }}
            className="w-full bg-amber-400 text-black font-bold py-4 rounded-xl text-base tracking-wide hover:bg-amber-300 active:scale-[0.98] transition-all duration-150"
          >
            {isLast ? 'Begin My Legacy' : 'Continue'}
          </button>

          {!isLast && (
            <button
              onClick={() => onComplete('')}
              className="text-white/30 text-sm py-2 hover:text-white/50 transition-colors"
            >
              Skip intro
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
