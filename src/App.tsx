import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, Diamond, Club, Spade, RotateCcw, Info, Trophy, User, Bot } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Card, Suit, GameStatus, Turn } from './types';
import { createDeck, canPlayCard, getAIPlay, getBestSuitForAI } from './utils/gameLogic';

const SuitIcon = ({ suit, size = 24, className = "" }: { suit: Suit, size?: number, className?: string }) => {
  switch (suit) {
    case 'hearts': return <Heart size={size} className={`text-red-600 fill-red-600 ${className}`} />;
    case 'diamonds': return <Diamond size={size} className={`text-red-500 fill-red-500 ${className}`} />;
    case 'clubs': return <Club size={size} className={`text-slate-800 fill-slate-800 ${className}`} />;
    case 'spades': return <Spade size={size} className={`text-slate-900 fill-slate-900 ${className}`} />;
  }
};

const PlayingCard = ({ card, isHidden = false, onClick, isPlayable = false }: { 
  card: Card, 
  isHidden?: boolean, 
  onClick?: () => void,
  isPlayable?: boolean,
  key?: React.Key
}) => {
  return (
    <motion.div
      layout
      initial={{ scale: 0.8, opacity: 0, y: 20 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ scale: 0.5, opacity: 0, y: -50 }}
      whileHover={isPlayable ? { y: -15, scale: 1.05 } : {}}
      onClick={onClick}
      className={`
        relative w-20 h-28 sm:w-24 sm:h-36 rounded-xl cursor-pointer select-none
        ${isHidden ? 'bg-ginger-600 border-4 border-white/20' : 'bg-white border border-ginger-200'}
        ${isPlayable ? 'ring-4 ring-ginger-400 ring-offset-2' : ''}
        card-shadow flex flex-col items-center justify-center overflow-hidden
      `}
    >
      {isHidden ? (
        <div className="w-full h-full flex items-center justify-center">
          <div className="w-12 h-12 border-2 border-white/30 rounded-full flex items-center justify-center">
            <span className="text-white font-serif italic text-xl">G</span>
          </div>
        </div>
      ) : (
        <>
          <div className="absolute top-2 left-2 flex flex-col items-center">
            <span className={`font-bold text-lg leading-none ${card.suit === 'hearts' || card.suit === 'diamonds' ? 'text-red-600' : 'text-slate-900'}`}>
              {card.rank}
            </span>
            <SuitIcon suit={card.suit} size={14} />
          </div>
          <div className="flex items-center justify-center">
            <SuitIcon suit={card.suit} size={32} />
          </div>
          <div className="absolute bottom-2 right-2 flex flex-col items-center rotate-180">
            <span className={`font-bold text-lg leading-none ${card.suit === 'hearts' || card.suit === 'diamonds' ? 'text-red-600' : 'text-slate-900'}`}>
              {card.rank}
            </span>
            <SuitIcon suit={card.suit} size={14} />
          </div>
        </>
      )}
    </motion.div>
  );
};

export default function App() {
  const [deck, setDeck] = useState<Card[]>([]);
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [aiHand, setAiHand] = useState<Card[]>([]);
  const [discardPile, setDiscardPile] = useState<Card[]>([]);
  const [status, setStatus] = useState<GameStatus>({
    state: 'start',
    turn: 'player',
    winner: null,
    currentSuit: null,
  });
  const [showSuitSelector, setShowSuitSelector] = useState(false);
  const [message, setMessage] = useState("Welcome to Ginger Crazy Eights!");

  const initGame = () => {
    const newDeck = createDeck();
    const pHand = newDeck.splice(0, 8);
    const aHand = newDeck.splice(0, 8);
    const firstDiscard = newDeck.splice(0, 1)[0];
    
    setDeck(newDeck);
    setPlayerHand(pHand);
    setAiHand(aHand);
    setDiscardPile([firstDiscard]);
    setStatus({
      state: 'playing',
      turn: 'player',
      winner: null,
      currentSuit: null,
    });
    setMessage("Your turn! Match the suit or rank.");
  };

  const checkWin = useCallback((hand: Card[], turn: Turn) => {
    if (hand.length === 0) {
      setStatus(prev => ({ ...prev, state: 'gameOver', winner: turn }));
      if (turn === 'player') {
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#d16f31', '#f2d7bc', '#ffffff']
        });
        setMessage("Congratulations! You won!");
      } else {
        setMessage("AI wins! Better luck next time.");
      }
      return true;
    }
    return false;
  }, []);

  const playCard = (card: Card, isPlayer: boolean) => {
    const topCard = discardPile[discardPile.length - 1];
    if (!canPlayCard(card, topCard, status.currentSuit)) return;

    if (isPlayer) {
      const newHand = playerHand.filter(c => c.id !== card.id);
      setPlayerHand(newHand);
      setDiscardPile(prev => [...prev, card]);
      
      if (checkWin(newHand, 'player')) return;

      if (card.rank === '8') {
        setShowSuitSelector(true);
        setStatus(prev => ({ ...prev, currentSuit: null }));
      } else {
        setStatus(prev => ({ ...prev, turn: 'ai', currentSuit: null }));
        setMessage("AI is thinking...");
      }
    } else {
      const newHand = aiHand.filter(c => c.id !== card.id);
      setAiHand(newHand);
      setDiscardPile(prev => [...prev, card]);
      
      if (checkWin(newHand, 'ai')) return;

      if (card.rank === '8') {
        const bestSuit = getBestSuitForAI(newHand);
        setStatus(prev => ({ ...prev, turn: 'player', currentSuit: bestSuit }));
        setMessage(`AI played an 8 and changed the suit to ${bestSuit}!`);
      } else {
        setStatus(prev => ({ ...prev, turn: 'player', currentSuit: null }));
        setMessage("Your turn!");
      }
    }
  };

  const drawCard = (isPlayer: boolean) => {
    if (deck.length === 0) {
      setMessage("Deck is empty! Skipping turn.");
      setStatus(prev => ({ ...prev, turn: isPlayer ? 'ai' : 'player' }));
      return;
    }

    const newDeck = [...deck];
    const card = newDeck.pop()!;
    setDeck(newDeck);

    if (isPlayer) {
      setPlayerHand(prev => [...prev, card]);
      setStatus(prev => ({ ...prev, turn: 'ai' }));
      setMessage("You drew a card. AI's turn.");
    } else {
      setAiHand(prev => [...prev, card]);
      setStatus(prev => ({ ...prev, turn: 'player' }));
      setMessage("AI drew a card. Your turn.");
    }
  };

  // AI Logic
  useEffect(() => {
    if (status.state === 'playing' && status.turn === 'ai') {
      const timer = setTimeout(() => {
        const topCard = discardPile[discardPile.length - 1];
        const cardToPlay = getAIPlay(aiHand, topCard, status.currentSuit);

        if (cardToPlay) {
          playCard(cardToPlay, false);
        } else {
          drawCard(false);
        }
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [status, aiHand, discardPile]);

  const handleSuitSelect = (suit: Suit) => {
    setStatus(prev => ({ ...prev, turn: 'ai', currentSuit: suit }));
    setShowSuitSelector(false);
    setMessage(`You changed the suit to ${suit}. AI's turn.`);
  };

  const topCard = discardPile[discardPile.length - 1];

  return (
    <div className="min-h-screen flex flex-col items-center justify-between p-4 sm:p-8 bg-ginger-50">
      {/* Header */}
      <header className="w-full max-w-4xl flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-ginger-600 rounded-full flex items-center justify-center text-white font-serif italic text-xl shadow-lg">G</div>
          <h1 className="text-2xl font-serif font-bold text-ginger-900 tracking-tight">Ginger Crazy Eights</h1>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setStatus({ ...status, state: 'start' })}
            className="p-2 rounded-full hover:bg-ginger-100 transition-colors text-ginger-700"
            title="Rules"
          >
            <Info size={20} />
          </button>
          <button 
            onClick={initGame}
            className="p-2 rounded-full hover:bg-ginger-100 transition-colors text-ginger-700"
            title="Restart"
          >
            <RotateCcw size={20} />
          </button>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 w-full max-w-6xl flex flex-col items-center justify-center gap-8 relative">
        {status.state === 'start' ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-8 rounded-3xl shadow-2xl max-w-md text-center border border-ginger-100"
          >
            <h2 className="text-3xl font-serif font-bold mb-4 text-ginger-800 italic">Crazy Eights</h2>
            <p className="text-ginger-700 mb-6 leading-relaxed">
              Match the suit or rank of the top card. 8s are wild! First to clear their hand wins.
            </p>
            <button 
              onClick={initGame}
              className="w-full py-4 bg-ginger-600 text-white rounded-2xl font-bold text-lg hover:bg-ginger-700 transition-all transform hover:scale-105 shadow-xl"
            >
              Start Game
            </button>
          </motion.div>
        ) : (
          <>
            {/* AI Hand */}
            <div className="flex flex-col items-center gap-2">
              <div className="flex items-center gap-2 text-ginger-600 mb-2">
                <Bot size={18} />
                <span className="text-sm font-semibold uppercase tracking-wider">AI Opponent ({aiHand.length})</span>
              </div>
              <div className="flex -space-x-12 sm:-space-x-16 hover:space-x-2 transition-all duration-300">
                {aiHand.map((card, i) => (
                  <PlayingCard key={card.id} card={card} isHidden />
                ))}
              </div>
            </div>

            {/* Center Piles */}
            <div className="flex items-center gap-8 sm:gap-16 my-4">
              {/* Draw Pile */}
              <div className="flex flex-col items-center gap-2">
                <span className="text-xs font-bold text-ginger-400 uppercase tracking-widest">Draw ({deck.length})</span>
                <div 
                  onClick={() => status.turn === 'player' && drawCard(true)}
                  className={`
                    relative w-20 h-28 sm:w-24 sm:h-36 rounded-xl cursor-pointer
                    bg-ginger-700 border-4 border-white/20 card-shadow
                    flex items-center justify-center transition-transform active:scale-95
                    ${status.turn === 'player' ? 'hover:ring-4 ring-ginger-400 ring-offset-2' : 'opacity-50 cursor-not-allowed'}
                  `}
                >
                  <div className="w-10 h-10 border-2 border-white/20 rounded-full flex items-center justify-center">
                    <span className="text-white font-serif italic text-lg">G</span>
                  </div>
                </div>
              </div>

              {/* Discard Pile */}
              <div className="flex flex-col items-center gap-2">
                <span className="text-xs font-bold text-ginger-400 uppercase tracking-widest">Discard</span>
                <div className="relative w-20 h-28 sm:w-24 sm:h-36">
                  <AnimatePresence mode="popLayout">
                    {discardPile.slice(-1).map((card) => (
                      <PlayingCard key={card.id} card={card} />
                    ))}
                  </AnimatePresence>
                  {status.currentSuit && (
                    <motion.div 
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="absolute -top-4 -right-4 bg-white p-2 rounded-full shadow-lg border border-ginger-100 z-10"
                    >
                      <SuitIcon suit={status.currentSuit} size={20} />
                    </motion.div>
                  )}
                </div>
              </div>
            </div>

            {/* Player Hand */}
            <div className="flex flex-col items-center gap-4 w-full">
              <div className="flex items-center gap-2 text-ginger-600">
                <User size={18} />
                <span className="text-sm font-semibold uppercase tracking-wider">Your Hand ({playerHand.length})</span>
              </div>
              <div className="flex flex-wrap justify-center gap-2 sm:gap-4 max-w-4xl">
                {playerHand.map((card) => (
                  <PlayingCard 
                    key={card.id} 
                    card={card} 
                    isPlayable={status.turn === 'player' && canPlayCard(card, topCard, status.currentSuit)}
                    onClick={() => status.turn === 'player' && playCard(card, true)}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </main>

      {/* Footer / Status */}
      <footer className="w-full max-w-4xl mt-8">
        <div className="bg-white/80 backdrop-blur-sm p-4 rounded-2xl border border-ginger-100 shadow-sm flex items-center justify-center">
          <p className={`text-lg font-medium ${status.turn === 'player' ? 'text-ginger-700' : 'text-ginger-500'}`}>
            {message}
          </p>
        </div>
      </footer>

      {/* Modals */}
      <AnimatePresence>
        {showSuitSelector && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white p-8 rounded-3xl shadow-2xl max-w-sm w-full border border-ginger-100 text-center"
            >
              <h3 className="text-2xl font-serif font-bold mb-6 text-ginger-800 italic">Choose a Suit</h3>
              <div className="grid grid-cols-2 gap-4">
                {(['hearts', 'diamonds', 'clubs', 'spades'] as Suit[]).map((suit) => (
                  <button
                    key={suit}
                    onClick={() => handleSuitSelect(suit)}
                    className="flex flex-col items-center gap-2 p-4 rounded-2xl border border-ginger-100 hover:bg-ginger-50 transition-colors group"
                  >
                    <SuitIcon suit={suit} size={32} />
                    <span className="text-sm font-bold uppercase tracking-widest text-ginger-600 group-hover:text-ginger-800">{suit}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}

        {status.state === 'gameOver' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.8, y: 50 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white p-10 rounded-[2.5rem] shadow-2xl max-w-md w-full border border-ginger-100 text-center relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-ginger-500" />
              <Trophy className="mx-auto mb-6 text-ginger-500" size={64} />
              <h2 className="text-4xl font-serif font-bold mb-2 text-ginger-900 italic">
                {status.winner === 'player' ? 'Victory!' : 'Game Over'}
              </h2>
              <p className="text-ginger-600 mb-8 text-lg">
                {status.winner === 'player' ? 'You cleared all your cards first!' : 'The AI beat you this time.'}
              </p>
              <button 
                onClick={initGame}
                className="w-full py-4 bg-ginger-600 text-white rounded-2xl font-bold text-xl hover:bg-ginger-700 transition-all shadow-xl flex items-center justify-center gap-2"
              >
                <RotateCcw size={20} />
                Play Again
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
