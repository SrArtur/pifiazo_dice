export type GameMode = 'ROUNDS' | 'SCORE';
export type GameStatus = 'SETUP' | 'TARGET' | 'ORDER' | 'PLAYING' | 'FINISHED';

export interface Player {
  id: string;
  name: string;
  color: string;
  scores: number[]; // Array of scores per round. Index 0 is Round 1.
}

export interface GameSettings {
  mode: GameMode;
  target: number; // Either max rounds or target score
}

export interface GameState {
  status: GameStatus;
  settings: GameSettings;
  players: Player[];
  currentRound: number; // 1-based index
  currentPlayerIndex: number; // Index in the players array
}

export interface MetricData {
  playerId: string;
  totalScore: number;
  average: number;
  zeroCount: number;
  lastRoundScore: number;
  performanceRatio: number; // (Last Score / Average) * 100
}

export interface ChartDataPoint {
  round: number;
  [key: string]: number | string; // Dynamic keys for player scores and averages
}