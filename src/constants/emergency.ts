/** Geographically configurable emergency wording. Update REGION for deployments outside the UK/default. */
export const EMERGENCY_CONFIG = {
  region: 'default',
  urgentSymptomsMessage:
    'If you feel chest pain, severe dizziness, sudden weakness, or difficulty breathing, stop immediately, sit or lie down safely, and contact emergency services or ask someone nearby to help right away.',
  nonUrgentAdviceMessage:
    'If you are unsure whether it is safe to continue, stop and speak with a qualified healthcare professional before trying again.',
} as const;
