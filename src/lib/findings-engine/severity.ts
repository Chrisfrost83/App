import type { SeverityLevel } from '@/types/findings';

interface Bands {
  mild: number;
  moderate: number;
  marked: number;
}

/** Grades a value that triggers a finding when it exceeds `mild`, escalating through moderate/marked. */
export function severityAbove(value: number, bands: Bands): SeverityLevel {
  if (value >= bands.marked) return 'marked';
  if (value >= bands.moderate) return 'moderate';
  if (value >= bands.mild) return 'mild';
  return 'none';
}

/** Grades a value that triggers a finding when it falls below a "good" threshold - lower is more severe. */
export function severityBelow(fractionRemaining: number, bands: { markedBelow: number; moderateBelow: number }): SeverityLevel {
  if (fractionRemaining < bands.markedBelow) return 'marked';
  if (fractionRemaining < bands.moderateBelow) return 'moderate';
  return 'mild';
}
