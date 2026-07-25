'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { MovementSession, SafetyConfirmations, SafetyQuestionnaireAnswers } from '@/types/session';
import type { AssessmentResultBase, AssessmentType } from '@/types/assessment';
import type { PractitionerDecision } from '@/types/practitionerReview';
import { APP_VERSION, MODEL_CONFIGURATION_VERSION } from '@/constants/intended-purpose';
import { createSessionId, deleteSession as deleteStoredSession, loadSession, saveSession } from '@/lib/recording/storage';
import { computeRecommendationOutcome } from '@/lib/recommendation-engine/computeOutcome';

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
    safetyQuestionnaire: null,
    results: {},
    findings: [],
    themes: [],
    recommendations: [],
    recommendationOutcome: null,
    practitionerDecisions: [],
    agreementRecords: [],
    reviewerApproved: false,
  };
}

interface SessionContextValue {
  session: MovementSession;
  confirmSafety: (confirmations: Omit<SafetyConfirmations, 'confirmedAt'>) => void;
  submitSafetyQuestionnaire: (answers: Omit<SafetyQuestionnaireAnswers, 'answeredAt'>) => void;
  recordResult: (result: AssessmentResultBase) => void;
  correctResult: (type: AssessmentType, updates: Partial<AssessmentResultBase>) => void;
  recomputeRecommendations: () => void;
  recordPractitionerDecision: (decision: PractitionerDecision) => void;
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

  const submitSafetyQuestionnaire = useCallback((answers: Omit<SafetyQuestionnaireAnswers, 'answeredAt'>) => {
    setSession((prev) => ({ ...prev, safetyQuestionnaire: { ...answers, answeredAt: new Date().toISOString() } }));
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
      const { findings, themes, outcome } = computeRecommendationOutcome(prev.results, prev.safetyQuestionnaire);
      return { ...prev, findings, themes, recommendations: outcome.recommendations, recommendationOutcome: outcome };
    });
  }, []);

  const recordPractitionerDecision = useCallback((decision: PractitionerDecision) => {
    setSession((prev) => {
      const recommendation = prev.recommendations.find((r) => r.id === decision.recommendationId);
      const decisions = [...prev.practitionerDecisions.filter((d) => d.recommendationId !== decision.recommendationId), decision];
      const agreementRecords = [
        ...prev.agreementRecords.filter((a) => a.recommendationId !== decision.recommendationId),
        {
          recommendationId: decision.recommendationId,
          engineExerciseId: recommendation?.exercise.id ?? 'unknown',
          practitionerAction: decision.action,
          agreed: decision.action === 'approved',
          recordedAt: decision.decidedAt,
        },
      ];
      return { ...prev, practitionerDecisions: decisions, agreementRecords, reviewerApproved: true };
    });
  }, []);

  const resetSession = useCallback(() => {
    deleteStoredSession();
    setSession(newSession());
  }, []);

  const value = useMemo(
    () => ({
      session,
      confirmSafety,
      submitSafetyQuestionnaire,
      recordResult,
      correctResult,
      recomputeRecommendations,
      recordPractitionerDecision,
      resetSession,
    }),
    [session, confirmSafety, submitSafetyQuestionnaire, recordResult, correctResult, recomputeRecommendations, recordPractitionerDecision, resetSession]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within a SessionProvider');
  return ctx;
}
