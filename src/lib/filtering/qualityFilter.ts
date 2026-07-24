import { PoseLandmarkIndex, type NormalizedLandmarkSet } from '@/types/landmarks';
import type { RequiredLandmarkGroup } from '@/types/assessment';
import { TRACKING_THRESHOLDS } from '@/constants/thresholds';

const GROUP_LANDMARKS: Record<RequiredLandmarkGroup, PoseLandmarkIndex[]> = {
  shoulders: [PoseLandmarkIndex.LEFT_SHOULDER, PoseLandmarkIndex.RIGHT_SHOULDER],
  hips: [PoseLandmarkIndex.LEFT_HIP, PoseLandmarkIndex.RIGHT_HIP],
  knees: [PoseLandmarkIndex.LEFT_KNEE, PoseLandmarkIndex.RIGHT_KNEE],
  ankles: [PoseLandmarkIndex.LEFT_ANKLE, PoseLandmarkIndex.RIGHT_ANKLE],
  heels: [PoseLandmarkIndex.LEFT_HEEL, PoseLandmarkIndex.RIGHT_HEEL],
  feet: [PoseLandmarkIndex.LEFT_FOOT_INDEX, PoseLandmarkIndex.RIGHT_FOOT_INDEX],
};

export function isLandmarkVisible(
  landmarks: NormalizedLandmarkSet,
  index: PoseLandmarkIndex,
  minVisibility = TRACKING_THRESHOLDS.minLandmarkVisibility,
  minPresence = TRACKING_THRESHOLDS.minLandmarkPresence
): boolean {
  const lm = landmarks[index];
  if (!lm) return false;
  const visibility = lm.visibility ?? 1;
  const presence = lm.presence ?? 1;
  return visibility >= minVisibility && presence >= minPresence;
}

export interface LandmarkGroupQuality {
  group: RequiredLandmarkGroup;
  visible: boolean;
  visibilityFraction: number;
}

export function checkRequiredGroups(
  landmarks: NormalizedLandmarkSet | null,
  groups: readonly RequiredLandmarkGroup[]
): { allSatisfied: boolean; details: LandmarkGroupQuality[] } {
  if (!landmarks) {
    return {
      allSatisfied: false,
      details: groups.map((group) => ({ group, visible: false, visibilityFraction: 0 })),
    };
  }

  const details = groups.map((group) => {
    const indexes = GROUP_LANDMARKS[group];
    const visibleCount = indexes.filter((i) => isLandmarkVisible(landmarks, i)).length;
    const visibilityFraction = visibleCount / indexes.length;
    return { group, visible: visibilityFraction >= TRACKING_THRESHOLDS.minRequiredLandmarkFraction, visibilityFraction };
  });

  return { allSatisfied: details.every((d) => d.visible), details };
}

export function averageVisibility(landmarks: NormalizedLandmarkSet | null): number {
  if (!landmarks || landmarks.length === 0) return 0;
  const sum = landmarks.reduce((acc, l) => acc + (l.visibility ?? 0), 0);
  return sum / landmarks.length;
}

export function personFrameHeightFraction(landmarks: NormalizedLandmarkSet | null): number | null {
  if (!landmarks) return null;
  const ys = landmarks.map((l) => l.y).filter((y) => Number.isFinite(y));
  if (ys.length === 0) return null;
  return Math.max(...ys) - Math.min(...ys);
}
