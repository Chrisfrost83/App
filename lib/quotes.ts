export const MORNING_QUOTES = [
  { text: 'Good men drift. Great men lead.', author: 'Legacy Daily 3' },
  { text: 'Small moves build strong homes.', author: 'Legacy Daily 3' },
  { text: 'Discipline creates freedom.', author: 'Legacy Daily 3' },
  { text: 'The man you become is built in the quiet moments.', author: 'Legacy Daily 3' },
  { text: 'Your family needs your presence, not your perfection.', author: 'Legacy Daily 3' },
  { text: 'Every rep, every moment, every move — it compounds.', author: 'Legacy Daily 3' },
  { text: 'Lead yourself first. Everything else follows.', author: 'Legacy Daily 3' },
  { text: "A man's legacy is written in daily decisions.", author: 'Legacy Daily 3' },
  { text: 'Show up. Do the work. Go home strong.', author: 'Legacy Daily 3' },
  { text: 'The hardest move is often the most important one.', author: 'Legacy Daily 3' },
  { text: 'Iron sharpens iron. Discipline sharpens men.', author: 'Legacy Daily 3' },
  { text: 'You are always teaching, whether you know it or not.', author: 'Legacy Daily 3' },
  { text: 'Momentum is built in the unglamorous moments.', author: 'Legacy Daily 3' },
  { text: 'Protect your focus. It is your most valuable asset.', author: 'Legacy Daily 3' },
  { text: 'The man in the mirror sets the standard.', author: 'Legacy Daily 3' },
];

export function getDailyQuote(date: string): { text: string; author: string } {
  const seed = date.replace(/-/g, '');
  const index = parseInt(seed) % MORNING_QUOTES.length;
  return MORNING_QUOTES[Math.abs(index)];
}
