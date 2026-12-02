import { useEffect } from 'react';
import { useAvatarStore } from '../state/useAvatarStore';

/**
 * Coordinates the active Live Tutor text delivery lifecycle with the VRM speaking state.
 * Cleans up intervals immediately when speaking stops, is interrupted, or unmounts.
 */
export function useTutorSpeechSync(): void {
  const isSpeaking = useAvatarStore((s) => s.isSpeaking);
  const speechStartedAt = useAvatarStore((s) => s.speechStartedAt);
  const speechDurationMs = useAvatarStore((s) => s.speechDurationMs);
  const tutorBodyLength = useAvatarStore((s) => s.tutorMessage.body.length);
  const setRevealedCharCount = useAvatarStore((s) => s.setRevealedCharCount);
  const stopSpeaking = useAvatarStore((s) => s.stopSpeaking);

  useEffect(() => {
    if (!isSpeaking || speechDurationMs <= 0) return;

    const tick = () => {
      const elapsed = Date.now() - speechStartedAt;
      if (elapsed >= speechDurationMs) {
        stopSpeaking();
        return;
      }

      const currentRevealed = useAvatarStore.getState().revealedCharCount;
      if (currentRevealed < tutorBodyLength) {
        const targetChars = Math.min(
          tutorBodyLength,
          Math.max(1, Math.ceil((elapsed / speechDurationMs) * tutorBodyLength)),
        );
        if (targetChars > currentRevealed) {
          setRevealedCharCount(targetChars);
        }
      }
    };

    tick();
    const timer = window.setInterval(tick, 45);
    return () => window.clearInterval(timer);
  }, [
    isSpeaking,
    setRevealedCharCount,
    speechDurationMs,
    speechStartedAt,
    stopSpeaking,
    tutorBodyLength,
  ]);
}
