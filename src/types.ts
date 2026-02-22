export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  value: number;
}

export type GameState = 'start' | 'playing' | 'gameOver';
export type Turn = 'player' | 'ai';

export interface GameStatus {
  state: GameState;
  turn: Turn;
  winner: Turn | null;
  currentSuit: Suit | null; // For wild 8s
}
