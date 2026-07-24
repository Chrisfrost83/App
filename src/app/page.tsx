'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/shared/Button';
import { Card, CardHeading } from '@/components/shared/Card';
import { SafetyBanner } from '@/components/shared/SafetyBanner';
import { ProgressSteps } from '@/components/shared/ProgressSteps';
import { useSession } from '@/hooks/useSession';
import { INTENDED_PURPOSE_STATEMENT } from '@/constants/intended-purpose';
import { JOURNEY_STEPS } from '@/constants/journey';

const CONFIRMATIONS: { key: 'areaClear' | 'chairStable' | 'cameraSecure' | 'understandsPrototype'; label: string }[] = [
  { key: 'areaClear', label: 'The area around me is clear of trip hazards and obstacles.' },
  { key: 'chairStable', label: 'I have a stable, sturdy chair available and in position.' },
  { key: 'cameraSecure', label: 'My camera or device is secure and will not fall or move.' },
  { key: 'understandsPrototype', label: 'I understand this is an early movement-observation research prototype, not a medical device.' },
];

export default function WelcomePage() {
  const router = useRouter();
  const { confirmSafety } = useSession();
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const allChecked = CONFIRMATIONS.every((c) => checked[c.key]);

  function toggle(key: string) {
    setChecked((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function handleContinue() {
    confirmSafety({
      areaClear: !!checked.areaClear,
      chairStable: !!checked.chairStable,
      cameraSecure: !!checked.cameraSecure,
      understandsPrototype: !!checked.understandsPrototype,
    });
    router.push('/camera-setup');
  }

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-4 py-10">
      <ProgressSteps steps={[...JOURNEY_STEPS]} currentIndex={0} />
      <div>
        <h1 className="text-4xl font-bold">Movement Intelligence</h1>
        <p className="mt-2 text-lg text-slate-300">A camera-assisted movement observation research prototype.</p>
      </div>

      <Card>
        <CardHeading>What this prototype does</CardHeading>
        <p className="text-lg leading-relaxed text-slate-200">{INTENDED_PURPOSE_STATEMENT}</p>
      </Card>

      <SafetyBanner message="Stop immediately if you feel dizzy, unstable, unwell or in pain at any point. A Stop Assessment control is always available." />

      <Card>
        <CardHeading>Before you begin, please check</CardHeading>
        <p className="mb-4 text-slate-300">
          This prototype observes movement through your camera. It requires a stable chair, a clear floor space, and may
          require another person nearby for the balance activity where appropriate.
        </p>
        <ul className="space-y-3">
          {CONFIRMATIONS.map((c) => (
            <li key={c.key}>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg p-3 hover:bg-slate-800">
                <input
                  type="checkbox"
                  className="mt-1 h-6 w-6 shrink-0 accent-sky-500"
                  checked={!!checked[c.key]}
                  onChange={() => toggle(c.key)}
                />
                <span className="text-lg">{c.label}</span>
              </label>
            </li>
          ))}
        </ul>
      </Card>

      <Button onClick={handleContinue} disabled={!allChecked} size="lg">
        Continue to camera setup
      </Button>
    </main>
  );
}
