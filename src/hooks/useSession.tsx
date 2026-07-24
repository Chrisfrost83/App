'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { MovementSession, SafetyConfirmations, SafetyScreeningAnswers } from '@/types/session';
import type { AssessmentResultBase, AssessmentType } from '@/types/assessment';
import { APP_VERSION, MODEL_CONFIGURATION_VERSION } from '@/constants/intended-purpose';
import { createSessionId, deleteSession as deleteStoredSession, loadSession, saveSession } from '@/lib/recording/storage';
import { deriveMovementThemes } from '@/lib/recommendation-engine/themes';
import { matchExercises } from '@/lib/recommendation-engine/matchExercises';

function emptySafety(): SafetyConfirmations {
  return { areaClear: false, chairStable: false, cameraSecure: false, understandsPrototype: false, confirmedAt: null };
}

function newSession(): MovementSession {
  return {
    session: {
      sessionId: createSessionId(),
      createdAt: new Date().toISOString(),
      appVersion: APP_VERSION,
      modelConfigurationVersion: MODEL_CONFIGURATION_VERSION,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
    },
    safety: emptySafety(),
    safetyScreening: null,
    results: {},
    themes: [],
    recommendations: [],
    reviewerApproved: false,
  };
}

interface SessionContextValue {
  session: MovementSession;
  confirmSafety: (confirmations: Omit<SafetyConfirmations, 'confirmedAt'>) => void;
  submitSafetyScreening: (answers: Omit<SafetyScreeningAnswers, 'answeredAt'>) => void;
  recordResult: (result: AssessmentResultBase) => void;
  correctResult: (type: AssessmentType, updates: Partial<AssessmentResultBase>) => void;
  recomputeRecommendations: () => void;
  resetSession: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<MovementSession>(() => newSession());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Hydrating from localStorage (an external, browser-only store) must happen
    // in an effect to avoid a server/client render mismatch.
    const stored = loadSession();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (stored) setSession(stored);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveSession(session);
  }, [session, hydrated]);

  const confirmSafety = useCallback((confirmations: Omit<SafetyConfirmations, 'confirmedAt'>) => {
    setSession((prev) => ({ ...prev, safety: { ...confirmations, confirmedAt: new Date().toISOString() } }));
  }, []);

  const submitSafetyScreening = useCallback((answers: Omit<SafetyScreeningAnswers, 'answeredAt'>) => {
    setSession((prev) => ({ ...prev, safetyScreening: { ...answers, answeredAt: new Date().toISOString() } }));
  }, []);

  const recordResult = useCallback((result: AssessmentResultBase) => {
    setSession((prev) => ({ ...prev, results: { ...prev.results, [result.assessmentType]: result } }));
  }, []);

  const correctResult = useCallback((type: AssessmentType, updates: Partial<AssessmentResultBase>) => {
    setSession((prev) => {
      const existing = prev.results[type];
      if (!existing) return prev;
      return { ...prev, results: { ...prev.results, [type]: { ...existing, ...updates, manuallyCorrected: true } } };
    });
  }, []);

  const recomputeRecommendations = useCallback(() => {
    setSession((prev) => {
      const themes = deriveMovementThemes(prev.results);
      const safety = {
        hasUnsafePain: prev.safetyScreening?.hasUnsafePain ?? false,
        neededPhysicalAssistance: prev.safetyScreening?.neededPhysicalAssistance ?? false,
      };
      const seriousConcern =
        prev.safetyScreening?.hasUnsafePain ||
        prev.safetyScreening?.experiencedConcerningSymptoms ||
        prev.safetyScreening?.advisedAgainstUnsupervisedExercise;
      const recommendations = seriousConcern ? [] : matchExercises(themes, safety);
      return { ...prev, themes, recommendations };
    });
  }, []);

  const resetSession = useCallback(() => {
    deleteStoredSession();
    setSession(newSession());
  }, []);

  const value = useMemo(
    () => ({ session, confirmSafety, submitSafetyScreening, recordResult, correctResult, recomputeRecommendations, resetSession }),
    [session, confirmSafety, submitSafetyScreening, recordResult, correctResult, recomputeRecommendations, resetSession]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within a SessionProvider');
  return ctx;
}
