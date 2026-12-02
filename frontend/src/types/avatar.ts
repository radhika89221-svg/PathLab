export type AvatarExpression =
  | 'neutral'
  | 'happy'
  | 'thinking'
  | 'surprised'
  | 'excited'
  | 'confused';

export type AvatarAnimationState =
  | 'idle'
  | 'speaking'
  | 'thinking'
  | 'celebrating'
  | 'gesturing';

export type VrmLoadStatus =
  | 'uninitialized'
  | 'loading'
  | 'loaded'
  | 'placeholder-fallback'
  | 'error';

export interface VrmCapabilityMap {
  supportedExpressions: AvatarExpression[];
  rawExpressionNames: string[];
}

export interface TutorMessage {
  id: string;
  title: string;
  body: string;
  expression: AvatarExpression;
  animation: AvatarAnimationState;
  stepIndex?: number;
  timestamp: number;
}
