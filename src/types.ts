export type GameMode = 'visual' | 'audio' | 'color';
export type GameState = 'menu' | 'idle' | 'waiting' | 'ready' | 'result' | 'early' | 'wrong' | 'failed' | 'finished';
export type TargetColor = 'red' | 'green' | 'blue';

export type Difficulty = 'easy' | 'medium' | 'hard';
export type ChallengeMode = 'normal' | 'continuous' | 'extreme' | 'time';

export interface HistoryRecord {
  id: string;
  time: number;
  date: number;
  mode: GameMode;
  difficulty: Difficulty;
  challenge: ChallengeMode;
}
