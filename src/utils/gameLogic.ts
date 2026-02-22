import { Card, Suit, Rank } from '../types';

const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const createDeck = (): Card[] => {
  const deck: Card[] = [];
  SUITS.forEach((suit) => {
    RANKS.forEach((rank, index) => {
      deck.push({
        id: `${rank}-${suit}`,
        suit,
        rank,
        value: index + 1,
      });
    });
  });
  return shuffle(deck);
};

export const shuffle = (deck: Card[]): Card[] => {
  const newDeck = [...deck];
  for (let i = newDeck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newDeck[i], newDeck[j]] = [newDeck[j], newDeck[i]];
  }
  return newDeck;
};

export const canPlayCard = (card: Card, topCard: Card, currentSuit: Suit | null): boolean => {
  if (card.rank === '8') return true;
  
  const targetSuit = currentSuit || topCard.suit;
  return card.suit === targetSuit || card.rank === topCard.rank;
};

export const getAIPlay = (hand: Card[], topCard: Card, currentSuit: Suit | null): Card | null => {
  // Priority 1: Match rank or suit without using an 8
  const normalPlays = hand.filter(c => c.rank !== '8' && canPlayCard(c, topCard, currentSuit));
  if (normalPlays.length > 0) {
    // Pick a random normal play
    return normalPlays[Math.floor(Math.random() * normalPlays.length)];
  }

  // Priority 2: Use an 8 if available
  const eights = hand.filter(c => c.rank === '8');
  if (eights.length > 0) {
    return eights[0];
  }

  return null;
};

export const getBestSuitForAI = (hand: Card[]): Suit => {
  const counts: Record<Suit, number> = {
    hearts: 0,
    diamonds: 0,
    clubs: 0,
    spades: 0,
  };
  hand.forEach(c => {
    if (c.rank !== '8') counts[c.suit]++;
  });
  
  return (Object.keys(counts) as Suit[]).reduce((a, b) => counts[a] > counts[b] ? a : b);
};
