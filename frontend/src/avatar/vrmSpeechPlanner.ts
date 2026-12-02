export interface VisemeWeights {
  aa: number;
  ih: number;
  ou: number;
  ee: number;
  oh: number;
}

export interface SpeechSampleResult {
  visemes: VisemeWeights;
  progress: number;
  charIndex: number;
}

const ZERO_VISEMES: VisemeWeights = {
  aa: 0,
  ih: 0,
  ou: 0,
  ee: 0,
  oh: 0,
};

/**
 * Estimates a natural Live Tutor delivery duration (ms) proportional to explanation length.
 */
export function estimateSpeechDurationMs(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return Math.max(1600, Math.min(6400, Math.round(trimmed.length * 46)));
}

function classifyCharToViseme(ch: string): keyof VisemeWeights | 'pause' | 'closed' | 'consonant' {
  const c = ch.toLowerCase();
  if (c === '.' || c === ',' || c === '!' || c === '?' || c === ';' || c === ':' || c === '—' || c === '-') {
    return 'pause';
  }
  if (c === ' ' || c === '\n' || c === '\t') return 'closed';
  if (c === 'a') return 'aa';
  if (c === 'e') return 'ee';
  if (c === 'i' || c === 'y') return 'ih';
  if (c === 'o') return 'oh';
  if (c === 'u' || c === 'w') return 'ou';
  if (c === 'b' || c === 'm' || c === 'p') return 'closed';
  return 'consonant';
}

/**
 * Produces varied, text-synchronized mouth viseme weights from a Live Tutor string
 * and elapsed playback time. Designed so real audio amplitude/visemes can replace
 * this sampler later without modifying the VRM renderer.
 */
export function sampleTextVisemeAtTime(
  text: string,
  elapsedMs: number,
  durationMs: number,
): SpeechSampleResult {
  if (!text || durationMs <= 0 || elapsedMs < 0) {
    return { visemes: { ...ZERO_VISEMES }, progress: 0, charIndex: 0 };
  }

  const progress = Math.max(0, Math.min(1, elapsedMs / durationMs));
  const charIndex = Math.min(text.length - 1, Math.floor(progress * text.length));

  // Gentle fade-in and fade-out at utterance boundaries
  const fadeIn = Math.min(1, elapsedMs / 120);
  const remaining = Math.max(0, durationMs - elapsedMs);
  const fadeOut = Math.min(1, remaining / 180);
  const envelope = fadeIn * fadeOut;

  if (envelope <= 0.01) {
    return { visemes: { ...ZERO_VISEMES }, progress, charIndex };
  }

  const ch = text[charIndex] ?? ' ';
  const kind = classifyCharToViseme(ch);
  const tSec = elapsedMs / 1000;

  // Varied syllable cadence (avoids mechanical constant-period open/close loops)
  const charSeed = (ch.charCodeAt(0) % 7) * 0.45;
  const syllableWave = 0.62 + 0.38 * Math.sin(tSec * 16.5 + charSeed + Math.sin(tSec * 4.3) * 0.9);
  const visemes: VisemeWeights = { ...ZERO_VISEMES };

  if (kind === 'pause') {
    return { visemes, progress, charIndex };
  }

  if (kind === 'closed') {
    // Brief micro-aperture between words, complete closure on bilabials
    const isSpace = ch === ' ';
    if (isSpace) {
      visemes.aa = 0.06 * envelope;
    }
    return { visemes, progress, charIndex };
  }

  if (kind === 'consonant') {
    // Subtle coarticulation toward upcoming vowel within next 2 characters
    const next1 = text[charIndex + 1] ? classifyCharToViseme(text[charIndex + 1]) : 'closed';
    const next2 = text[charIndex + 2] ? classifyCharToViseme(text[charIndex + 2]) : 'closed';
    const target =
      next1 === 'aa' || next1 === 'ee' || next1 === 'ih' || next1 === 'oh' || next1 === 'ou'
        ? next1
        : next2 === 'aa' || next2 === 'ee' || next2 === 'ih' || next2 === 'oh' || next2 === 'ou'
          ? next2
          : 'aa';
    visemes[target] = 0.22 * syllableWave * envelope;
    return { visemes, progress, charIndex };
  }

  // Primary vowel articulation with subtle secondary blend
  const amp = 0.44 * syllableWave * envelope;
  visemes[kind] = amp;
  if (kind === 'aa') visemes.oh = amp * 0.14;
  if (kind === 'ee') visemes.ih = amp * 0.18;
  if (kind === 'oh') visemes.ou = amp * 0.16;

  return { visemes, progress, charIndex };
}
