import type { RequiredLandmarkGroup } from '@/types/assessment';
import { PoseLandmarkIndex, type NormalizedLandmarkSet } from '@/types/landmarks';
import { TRACKING_THRESHOLDS } from '@/constants/thresholds';
import { checkRequiredGroups, isLandmarkVisible, personFrameHeightFraction } from '@/lib/filtering/qualityFilter';

export interface PositioningIssue {
  id: string;
  message: string;
}

/**
 * Derives plain-language camera-positioning guidance from the latest
 * landmark frame. Every message here is one of the specific instructions
 * required by spec section 6.
 */
export function derivePositioningGuidance(
  landmarks: NormalizedLandmarkSet | null,
  requiredGroups: readonly RequiredLandmarkGroup[],
  fps: number
): PositioningIssue[] {
  const issues: PositioningIssue[] = [];

  if (!landmarks) {
    issues.push({ id: 'no-person', message: 'No person detected. Step into the camera view.' });
    return issues;
  }

  const heightFraction = personFrameHeightFraction(landmarks);
  if (heightFraction !== null) {
    if (heightFraction < TRACKING_THRESHOLDS.minPersonFrameHeightFraction) {
      issues.push({ id: 'move-closer', message: 'Move closer to the camera.' });
    } else if (heightFraction > TRACKING_THRESHOLDS.maxPersonFrameHeightFraction) {
      issues.push({ id: 'move-further', message: 'Move further away from the camera.' });
    }
  }

  const nose = landmarks[PoseLandmarkIndex.NOSE];
  if (nose && (nose.x < 0.15 || nose.x > 0.85)) {
    issues.push({ id: 'centre', message: 'Centre your body in the frame.' });
  }

  const leftAnkle = landmarks[PoseLandmarkIndex.LEFT_ANKLE];
  const rightAnkle = landmarks[PoseLandmarkIndex.RIGHT_ANKLE];
  if (requiredGroups.includes('ankles') || requiredGroups.includes('feet')) {
    const ankleOutOfFrame =
      (leftAnkle && (leftAnkle.y > 0.97 || leftAnkle.y < 0.03)) ||
      (rightAnkle && (rightAnkle.y > 0.97 || rightAnkle.y < 0.03)) ||
      !leftAnkle ||
      !rightAnkle;
    if (ankleOutOfFrame) {
      issues.push({ id: 'feet-out-of-frame', message: 'Your feet are outside the frame.' });
    }
  }

  const { details } = checkRequiredGroups(landmarks, requiredGroups);
  for (const detail of details) {
    if (!detail.visible && detail.group === 'knees') {
      issues.push({ id: 'knees-not-visible', message: 'Your knees are not clearly visible.' });
    }
    if (!detail.visible && detail.group === 'hips') {
      issues.push({ id: 'hips-not-visible', message: 'Your hips are not clearly visible.' });
    }
  }

  const avgVisibility =
    landmarks.reduce((acc, l) => acc + (l.visibility ?? 0), 0) / Math.max(1, landmarks.length);
  if (avgVisibility < 0.6) {
    issues.push({ id: 'lighting', message: 'Improve the lighting or reduce backlighting.' });
  }

  if (fps > 0 && fps < TRACKING_THRESHOLDS.minFrameRate) {
    issues.push({ id: 'low-fps', message: 'Tracking is unstable. Keep the camera still and check your connection.' });
  }

  const shouldersVisible =
    isLandmarkVisible(landmarks, PoseLandmarkIndex.LEFT_SHOULDER) &&
    isLandmarkVisible(landmarks, PoseLandmarkIndex.RIGHT_SHOULDER);
  if (requiredGroups.includes('shoulders') && !shouldersVisible) {
    issues.push({ id: 'shoulders-not-visible', message: 'Turn slightly towards the camera so both shoulders are visible.' });
  }

  return issues;
}

export function isPositioningReady(issues: PositioningIssue[]): boolean {
  return issues.length === 0;
}
