'use client';

import { getDailyQuote } from '@/lib/quotes';
import { getToday } from '@/lib/store';

export default function MorningQuote() {
  const today = getToday();
  const quote = getDailyQuote(today);

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0d1117] to-[#0a0c12] border border-white/8 px-5 py-5">
      <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-amber-400/80 to-amber-600/20 rounded-l-2xl" />
      <p className="text-white/80 text-base font-medium leading-relaxed italic pl-3">
        &ldquo;{quote.text}&rdquo;
      </p>
    </div>
  );
}
