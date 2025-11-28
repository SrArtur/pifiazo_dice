import React, { useState } from 'react';
import { GameMode, Player } from '../types';
import { Button } from './ui/Button';
import { PLAYER_COLORS, PRESET_ROUNDS, MIN_PLAYERS, MAX_PLAYERS, MIN_SCORE_TARGET, DEFAULT_SCORE_TARGET } from '../constants';
import { Users, Trophy, Shuffle, X, Check } from 'lucide-react';

// --- Screen 1: Initial Config with Embedded Modal ---
interface InitialConfigProps {
  onNext: (playerCount: number, mode: GameMode, target: number) => void;
}

export const InitialConfig: React.FC<InitialConfigProps> = ({ onNext }) => {
  const [count, setCount] = useState(3);
  const [selectedMode, setSelectedMode] = useState<GameMode | null>(null);

  const handleTargetConfirm = (target: number) => {
    if (selectedMode) {
      onNext(count, selectedMode, target);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-md mx-auto p-6 justify-center animate-fade-in relative">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">
          Pifiazo
        </h1>
        <p className="text-neutral-500">Registro de puntuación</p>
      </div>

      <div className="space-y-6">
        {/* Player Count */}
        <div className="bg-neutral-900 p-6 rounded-2xl shadow-xl border border-neutral-800">
          <label className="block text-neutral-400 text-sm font-medium mb-4 flex items-center gap-2">
            <Users size={18} /> Número de Jugadores
          </label>
          <div className="flex items-center justify-between gap-4">
            <Button variant="secondary" onClick={() => setCount(Math.max(MIN_PLAYERS, count - 1))}>-</Button>
            <span className="text-3xl font-bold w-12 text-center text-white">{count}</span>
            <Button variant="secondary" onClick={() => setCount(Math.min(MAX_PLAYERS, count + 1))}>+</Button>
          </div>
        </div>

        {/* Game Mode */}
        <div className="bg-neutral-900 p-6 rounded-2xl shadow-xl border border-neutral-800">
          <label className="block text-neutral-400 text-sm font-medium mb-4 flex items-center gap-2">
            <Trophy size={18} /> Modo de Juego
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setSelectedMode('ROUNDS')}
              className={`p-4 rounded-xl border-2 transition-all text-left group ${selectedMode === 'ROUNDS' ? 'border-white bg-neutral-800' : 'border-neutral-800 bg-neutral-800/50 hover:bg-neutral-800 hover:border-neutral-600'}`}
            >
              <div className="font-bold mb-1 text-white group-hover:text-white">Por Rondas</div>
              <div className="text-xs opacity-60">Límite de turnos</div>
            </button>
            <button
              onClick={() => setSelectedMode('SCORE')}
              className={`p-4 rounded-xl border-2 transition-all text-left group ${selectedMode === 'SCORE' ? 'border-white bg-neutral-800' : 'border-neutral-800 bg-neutral-800/50 hover:bg-neutral-800 hover:border-neutral-600'}`}
            >
              <div className="font-bold mb-1 text-white group-hover:text-white">Por Puntos</div>
              <div className="text-xs opacity-60">Carrera a la meta</div>
            </button>
          </div>
        </div>

        {/* Inline Target Selection */}
        {selectedMode && (
          <div className="bg-neutral-900 p-6 rounded-2xl shadow-xl border border-neutral-800 animate-slide-up">
             <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-white">
                  {selectedMode === 'ROUNDS' ? '¿Cuántas Rondas?' : '¿Puntuación Objetivo?'}
                </h3>
                <button onClick={() => setSelectedMode(null)} className="p-1 rounded-full text-neutral-500 hover:text-white hover:bg-neutral-800 transition-colors">
                  <X size={20} />
                </button>
             </div>
             
             <TargetSelectorInner 
                mode={selectedMode} 
                onConfirm={handleTargetConfirm} 
              />
          </div>
        )}
      </div>
    </div>
  );
};

// Internal Component for the Modal Content
const TargetSelectorInner: React.FC<{ mode: GameMode; onConfirm: (val: number) => void }> = ({ mode, onConfirm }) => {
  const [customVal, setCustomVal] = useState<string>('');

  const handleCustomSubmit = () => {
    const val = parseInt(customVal);
    if (!isNaN(val) && val > 0) {
      if (mode === 'SCORE' && val < MIN_SCORE_TARGET) return;
      onConfirm(val);
    }
  };

  return (
    <div className="space-y-6">
      {mode === 'ROUNDS' && (
        <div className="grid grid-cols-4 gap-2">
          {PRESET_ROUNDS.map(r => (
            <button 
              key={r} 
              onClick={() => onConfirm(r)}
              className="bg-neutral-800 hover:bg-neutral-700 text-white font-semibold py-3 rounded-xl border border-neutral-700 transition-colors"
            >
              {r}
            </button>
          ))}
        </div>
      )}

      <div className="space-y-2">
        <label className="text-xs uppercase text-neutral-500 font-bold tracking-wider">
          {mode === 'ROUNDS' ? 'Otra Cantidad' : 'Puntos a alcanzar'}
        </label>
        <div className="flex gap-2">
          <input
            type="number"
            value={customVal}
            onChange={(e) => setCustomVal(e.target.value)}
            placeholder={mode === 'SCORE' ? `Mín. ${MIN_SCORE_TARGET}` : 'Ej. 8'}
            className="flex-1 bg-neutral-950 border border-neutral-700 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-white focus:border-white focus:outline-none placeholder-neutral-700"
          />
          <Button onClick={handleCustomSubmit} disabled={!customVal} className="w-20">
            <Check />
          </Button>
        </div>
      </div>
    </div>
  );
};

// --- Screen 3: Turn Order ---
interface TurnOrderProps {
  playerCount: number;
  onStart: (players: Player[]) => void;
}

export const TurnOrder: React.FC<TurnOrderProps> = ({ playerCount, onStart }) => {
  const [players, setPlayers] = useState<Player[]>(() => 
    Array.from({ length: playerCount }, (_, i) => ({
      id: `p-${i}-${Date.now()}`,
      name: `Jugador ${i + 1}`,
      color: PLAYER_COLORS[i % PLAYER_COLORS.length],
      scores: []
    }))
  );

  const movePlayer = (index: number, direction: -1 | 1) => {
    const newPlayers = [...players];
    const targetIndex = index + direction;
    if (targetIndex >= 0 && targetIndex < newPlayers.length) {
      [newPlayers[index], newPlayers[targetIndex]] = [newPlayers[targetIndex], newPlayers[index]];
      setPlayers(newPlayers);
    }
  };

  const randomize = () => {
    const shuffled = [...players].sort(() => Math.random() - 0.5);
    setPlayers(shuffled);
  };

  const updateName = (id: string, name: string) => {
    setPlayers(players.map(p => p.id === id ? { ...p, name } : p));
  };

  return (
    <div className="flex flex-col h-full max-w-md mx-auto p-6 animate-fade-in">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-white">Orden de Turno</h2>
          <p className="text-neutral-500 text-sm">Arrastra o aleatoriza</p>
        </div>
        <Button variant="secondary" onClick={randomize} className="p-2">
          <Shuffle size={20} />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 mb-6 pr-1 custom-scrollbar">
        {players.map((p, index) => (
          <div key={p.id} className="flex items-center gap-3 bg-neutral-900 p-3 rounded-xl border border-neutral-800 animate-slide-in">
            <span className="font-mono text-neutral-600 font-bold w-6">{index + 1}</span>
            <div 
              className="w-3 h-10 rounded-full shadow-[0_0_10px_rgba(0,0,0,0.5)]" 
              style={{ backgroundColor: p.color, boxShadow: `0 0 10px ${p.color}40` }}
            />
            <input
              type="text"
              value={p.name}
              onChange={(e) => updateName(p.id, e.target.value)}
              className="flex-1 bg-transparent border-b border-transparent focus:border-white focus:outline-none text-white px-2 py-1 placeholder-neutral-700"
            />
            <div className="flex flex-col gap-1">
               <button onClick={() => movePlayer(index, -1)} disabled={index === 0} className="text-neutral-500 hover:text-white disabled:opacity-20">▲</button>
               <button onClick={() => movePlayer(index, 1)} disabled={index === players.length - 1} className="text-neutral-500 hover:text-white disabled:opacity-20">▼</button>
            </div>
          </div>
        ))}
      </div>

      <Button fullWidth onClick={() => onStart(players)} className="mt-auto">
        Comenzar Partida
      </Button>
    </div>
  );
};