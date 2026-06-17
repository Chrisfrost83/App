'use client';

import { useState, useEffect } from 'react';
import { loadState, saveState } from '@/lib/store';
import Onboarding from './Onboarding';
import Dashboard from './Dashboard';

export default function AppShell() {
  const [ready, setReady] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [userName, setUserName] = useState('');

  useEffect(() => {
    const state = loadState();
    setOnboardingComplete(state.onboardingComplete);
    setUserName(state.userName || '');
    setReady(true);
  }, []);

  const handleOnboardingComplete = (name: string) => {
    const state = loadState();
    const updated = { ...state, onboardingComplete: true, userName: name };
    saveState(updated);
    setUserName(name);
    setOnboardingComplete(true);
  };

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#08090d] flex items-center justify-center">
        <div className="w-1 h-1 rounded-full bg-amber-400 animate-ping" />
      </div>
    );
  }

  if (!onboardingComplete) {
    return <Onboarding onComplete={handleOnboardingComplete} />;
  }

  return <Dashboard userName={userName} />;
}
