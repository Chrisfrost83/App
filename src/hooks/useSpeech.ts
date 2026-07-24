'use client';

import { useCallback, useEffect, useState } from 'react';

export interface UseSpeechResult {
  supported: boolean;
  speaking: boolean;
  caption: string | null;
  speak: (text: string) => void;
  cancel: () => void;
}

/** Wraps browser speech synthesis and always exposes the spoken text as a caption for accessibility. */
export function useSpeech(): UseSpeechResult {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [caption, setCaption] = useState<string | null>(null);

  useEffect(() => {
    // Browser feature detection must run client-side only, after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(typeof window !== 'undefined' && 'speechSynthesis' in window);
  }, []);

  const speak = useCallback(
    (text: string) => {
      setCaption(text);
      if (!supported) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [supported]
  );

  const cancel = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  return { supported, speaking, caption, speak, cancel };
}
