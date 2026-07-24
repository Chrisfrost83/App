import type { CaptureQuality, QualityFactors } from '@/types/metrics';

/**
 * Deterministic capture-quality rating from observable technical factors.
 * Never returns "good" when the assessment did not complete, and never
 * hides weak tracking behind a confident-sounding result (spec section 12).
 */
export function scoreCaptureQuality(factors: QualityFactors): { quality: CaptureQuality; notes: string[] } {
  const notes: string[] = [];

  if (!factors.assessmentCompleted) {
    notes.push('The assessment did not run to completion.');
    return { quality: 'insufficient_data', notes };
  }

  if (factors.personLeftFrame) notes.push('The person left the frame during part of the assessment.');
  if (factors.cameraMovementDetected) notes.push('Camera movement was detected during the assessment.');
  if (!factors.requiredLandmarksVisible) notes.push('One or more required landmarks were not consistently visible.');
  if (factors.frameRate < 12) notes.push(`Frame rate was low during capture (${factors.frameRate.toFixed(0)} fps).`);
  if (factors.missingFramePercentage > 15) notes.push(`${factors.missingFramePercentage.toFixed(0)}% of frames had no valid detection.`);
  if (factors.jitterScore > 0.3) notes.push('Landmark tracking showed noticeable jitter.');
  if (factors.keyEventConfidenceAvg < 0.6) notes.push('Confidence around key movement events was lower than ideal.');
  if (factors.manualCorrectionsMade) notes.push('One or more values were manually corrected by a reviewer.');

  const hardFailures = factors.personLeftFrame || !factors.requiredLandmarksVisible || factors.missingFramePercentage > 40;
  if (hardFailures) {
    return { quality: 'repeat_recommended', notes };
  }

  const softIssues = [
    factors.cameraMovementDetected,
    factors.frameRate < 12,
    factors.missingFramePercentage > 15,
    factors.jitterScore > 0.3,
    factors.keyEventConfidenceAvg < 0.6,
  ].filter(Boolean).length;

  if (softIssues === 0 && !factors.manualCorrectionsMade) {
    return { quality: 'good', notes: notes.length ? notes : ['No significant tracking issues were detected.'] };
  }
  if (softIssues <= 2) {
    return { quality: 'usable_with_limitations', notes };
  }
  return { quality: 'repeat_recommended', notes };
}
