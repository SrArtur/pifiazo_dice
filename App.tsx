import React, { useState, useEffect } from 'react';
import { GameState, Player, GameMode } from './types';
import { InitialConfig, TurnOrder } from './components/SetupScreens';
import { Dashboard } from './components/Dashboard';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    status: 'SETUP',
    settings: { mode: 'ROUNDS', target: 0 },
    players: [],
    currentRound: 1,
    currentPlayerIndex: 0,
  });

  // Load from local storage on mount (optional persistence)
  useEffect(() => {
    const saved = localStorage.getItem('diceMasterState');
    if (saved) {
      try {
        setGameState(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load saved state", e);
      }
    }
  }, []);

  // Save on change
  useEffect(() => {
    localStorage.setItem('diceMasterState', JSON.stringify(gameState));
  }, [gameState]);

  const handleConfigComplete = (count: number, mode: GameMode, target: number) => {
    const tempPlayers = Array.from({ length: count }, (_, i) => ({
        id: `temp-${i}`, name: '', color: '', scores: []
    }));

    setGameState(prev => ({
      ...prev,
      status: 'ORDER',
      players: tempPlayers,
      settings: { mode, target }
    }));
  };

  const handleStartGame = (players: Player[]) => {
    setGameState(prev => ({
      ...prev,
      players,
      status: 'PLAYING',
      currentRound: 1,
      currentPlayerIndex: 0
    }));
  };

  const handleAddScore = (score: number) => {
    setGameState(prev => {
      const updatedPlayers = [...prev.players];
      const player = updatedPlayers[prev.currentPlayerIndex];
      
      // Immutable update of scores
      const newScores = [...player.scores];
      newScores[prev.currentRound - 1] = score; // Set score for current round
      
      updatedPlayers[prev.currentPlayerIndex] = {
        ...player,
        scores: newScores
      };

      let nextPlayerIndex = prev.currentPlayerIndex + 1;
      let nextRound = prev.currentRound;
      let nextStatus = prev.status;

      // Check if round is complete (all players have played this round)
      if (nextPlayerIndex >= prev.players.length) {
        nextPlayerIndex = 0;
        
        // --- GAME OVER LOGIC (Only check at end of round) ---
        
        // 1. Calculate totals
        const totals = updatedPlayers.map(p => p.scores.reduce((a, b) => a + b, 0));
        
        // 2. Find the highest score
        const maxScore = Math.max(...totals);
        
        // 3. How many people have this highest score?
        const winnersCount = totals.filter(s => s === maxScore).length;

        // Check conditions based on mode
        let gameShouldEnd = false;

        if (prev.settings.mode === 'SCORE') {
            // Condition 1.1 & 1.2: Met target AND Round Finished.
            // Condition 1.3: If tie (winnersCount > 1), continue.
            if (maxScore >= prev.settings.target && winnersCount === 1) {
                gameShouldEnd = true;
            }
        } else {
            // ROUNDS MODE
            // Condition 2: Rounds finished.
            // Tie breaker: If rounds finished but tie, continue.
            if (prev.currentRound >= prev.settings.target && winnersCount === 1) {
                gameShouldEnd = true;
            }
        }

        if (gameShouldEnd) {
            nextStatus = 'FINISHED';
        } else {
            // Continue to next round (normal flow OR overtime)
            nextRound += 1;
        }
      }

      return {
        ...prev,
        players: updatedPlayers,
        currentPlayerIndex: nextPlayerIndex,
        currentRound: nextRound,
        status: nextStatus
      };
    });
  };

  const handleUndo = () => {
    setGameState(prev => {
      // Cannot undo if just started
      if (prev.currentRound === 1 && prev.currentPlayerIndex === 0) return prev;

      let prevIndex = prev.currentPlayerIndex - 1;
      let prevRound = prev.currentRound;

      if (prevIndex < 0) {
        prevIndex = prev.players.length - 1;
        prevRound -= 1;
      }
      
      // If game was finished, reopen it
      const status = 'PLAYING';

      const updatedPlayers = [...prev.players];
      const player = updatedPlayers[prevIndex];
      const newScores = [...player.scores];
      newScores.pop(); // Remove last score

      updatedPlayers[prevIndex] = { ...player, scores: newScores };

      return {
        ...prev,
        players: updatedPlayers,
        currentPlayerIndex: prevIndex,
        currentRound: prevRound,
        status
      };
    });
  };

  const handleReset = () => {
      // Immediate reset, UI handles confirmation
      localStorage.removeItem('diceMasterState');
      setGameState({
        status: 'SETUP',
        settings: { mode: 'ROUNDS', target: 0 },
        players: [],
        currentRound: 1,
        currentPlayerIndex: 0,
      });
  };

  const handleRematch = () => {
    setGameState(prev => ({
      ...prev,
      status: 'PLAYING',
      currentRound: 1,
      currentPlayerIndex: 0,
      players: prev.players.map(p => ({
        ...p,
        scores: [] // Reset scores only
      }))
    }));
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans selection:bg-neutral-700 selection:text-white">
      {gameState.status === 'SETUP' && (
        <InitialConfig onNext={handleConfigComplete} />
      )}
      {gameState.status === 'ORDER' && (
        <TurnOrder 
          playerCount={gameState.players.length || 3} 
          onStart={handleStartGame} 
        />
      )}
      {(gameState.status === 'PLAYING' || gameState.status === 'FINISHED') && (
        <Dashboard 
          gameState={gameState} 
          onAddScore={handleAddScore}
          onUndo={handleUndo}
          onReset={handleReset}
          onRematch={handleRematch}
        />
      )}
    </div>
  );
};

export default App;