import type { MovementSession } from '@/types/session';
import type { AssessmentResultBase } from '@/types/assessment';

export function sessionToJson(session: MovementSession): string {
  return JSON.stringify(session, null, 2);
}

/** Flat CSV of summary metrics across all completed assessments, for quick review in a spreadsheet. */
export function sessionToSummaryCsv(session: MovementSession): string {
  const rows: string[][] = [['assessment', 'metric', 'value', 'unit', 'quality', 'reason']];

  for (const result of Object.values(session.results) as AssessmentResultBase[]) {
    if (!result) continue;
    for (const [metricId, metric] of Object.entries(result.metrics)) {
      rows.push([
        result.assessmentType,
        metricId,
        metric.value === null ? '' : String(metric.value),
        metric.unit,
        metric.quality,
        metric.reason ?? '',
      ]);
    }
  }

  return rows.map((row) => row.map(csvEscape).join(',')).join('\n');
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
