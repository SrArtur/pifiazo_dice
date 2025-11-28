import React, { useState, useMemo, useRef, useEffect } from 'react';
import { GameState, MetricData, ChartDataPoint } from '../types';
import { Button } from './ui/Button';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend } from 'recharts';
import { Check, RotateCcw, BarChart3, List, TrendingUp, Trophy, AlertTriangle, RefreshCw, Settings } from 'lucide-react';

interface DashboardProps {
  gameState: GameState;
  onAddScore: (score: number) => void;
  onUndo: () => void;
  onReset: () => void;
  onRematch: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ gameState, onAddScore, onUndo, onReset, onRematch }) => {
  const [inputValue, setInputValue] = useState('');
  const [view, setView] = useState<'STATS' | 'TABLE'>('STATS');
  const [showGameOverModal, setShowGameOverModal] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];

  // Open modal when game finishes
  useEffect(() => {
    if (gameState.status === 'FINISHED') {
      setShowGameOverModal(true);
    } else {
      setShowGameOverModal(false);
    }
  }, [gameState.status]);

  useEffect(() => {
    if (inputRef.current && gameState.status === 'PLAYING') {
      inputRef.current.focus();
    }
  }, [gameState.currentPlayerIndex, gameState.currentRound, gameState.status]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const score = parseInt(inputValue);
    if (!isNaN(score) && score >= 0) {
      onAddScore(score);
      setInputValue('');
    }
  };

  const handleResetRequest = () => {
    if (gameState.status === 'FINISHED') {
      setShowGameOverModal(true);
    } else {
      setShowResetConfirm(true);
    }
  };

  const confirmReset = () => {
    onReset();
    setShowResetConfirm(false);
  };

  const confirmRematch = () => {
    onRematch();
    setShowResetConfirm(false);
    setShowGameOverModal(false);
  };

  const metrics: MetricData[] = useMemo(() => {
    return gameState.players.map(p => {
      const total = p.scores.reduce((a, b) => a + b, 0);
      const count = p.scores.length;
      const avg = count > 0 ? total / count : 0;
      const lastScore = count > 0 ? p.scores[count - 1] : 0;
      const ratio = avg > 0 ? ((lastScore / avg) * 100) - 100 : 0;
      
      return {
        playerId: p.id,
        totalScore: total,
        average: avg,
        zeroCount: p.scores.filter(s => s === 0).length,
        lastRoundScore: lastScore,
        performanceRatio: ratio
      };
    });
  }, [gameState.players]);

  const chartData: ChartDataPoint[] = useMemo(() => {
    const maxRounds = Math.max(gameState.currentRound, ...gameState.players.map(p => p.scores.length));
    const data: ChartDataPoint[] = [];

    let runningTotals: Record<string, number> = {};
    gameState.players.forEach(p => runningTotals[p.id] = 0);

    for (let r = 1; r <= maxRounds; r++) {
      const point: ChartDataPoint = { round: r };
      
      gameState.players.forEach(p => {
        const scoreAtRound = p.scores[r - 1];
        if (scoreAtRound !== undefined) {
          runningTotals[p.id] += scoreAtRound;
          point[p.id] = runningTotals[p.id];
          point[`${p.id}_avg`] = runningTotals[p.id] / r;
        }
      });
      
      if (Object.keys(point).length > 1 || r === 1) {
        data.push(point);
      }
    }
    return data;
  }, [gameState]);

  // Sort players by total score for Game Over ranking
  const sortedPlayers = useMemo(() => {
    return [...gameState.players].sort((a, b) => {
      const scoreA = a.scores.reduce((acc, v) => acc + v, 0);
      const scoreB = b.scores.reduce((acc, v) => acc + v, 0);
      return scoreB - scoreA;
    });
  }, [gameState.players]);

  const renderCustomLabel = (props: any, playerIndex: number) => {
    const { x, y, stroke, index } = props;
    if (index === chartData.length - 1) {
      return (
        <text x={x + 10} y={y} dy={4} fill={stroke} fontSize={10} fontWeight="bold" textAnchor="start">
          J{playerIndex + 1}
        </text>
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col h-[100dvh] max-w-7xl mx-auto md:flex-row bg-neutral-950 overflow-hidden">
      
      {/* LEFT COLUMN: Controls & Input 
          Changes: Added overflow-y-auto and max-h logic to prevent clipping on mobile. 
      */}
      <div className="flex-none z-20 bg-neutral-900 md:w-80 md:border-r border-neutral-800 shadow-2xl flex flex-col max-h-[45vh] md:max-h-full overflow-y-auto md:overflow-hidden order-1 md:order-1 relative shrink-0">
        <div className="p-6 flex flex-col h-full min-h-min">
          <div className="flex justify-between items-center mb-6 shrink-0">
             <div className="bg-neutral-950 px-3 py-1 rounded-full text-xs font-mono text-neutral-400 border border-neutral-800">
                {gameState.settings.mode === 'ROUNDS' 
                  ? `Ronda ${gameState.currentRound} / ${gameState.settings.target}` 
                  : `Ronda ${gameState.currentRound} | Meta: ${gameState.settings.target}`}
             </div>
             {gameState.status === 'PLAYING' && (
               <button onClick={onUndo} className="p-2 hover:bg-neutral-800 rounded-full text-neutral-400 transition-colors" title="Deshacer último turno">
                  <RotateCcw size={18} />
               </button>
             )}
          </div>

          <div className="flex-1 flex flex-col justify-center min-h-[180px]">
            {gameState.status === 'FINISHED' ? (
              <div className="flex flex-col items-center justify-center space-y-4 animate-fade-in">
                 <Trophy className="w-16 h-16 text-yellow-500 mb-2" />
                 <div className="text-center">
                    <div className="text-neutral-400 text-sm uppercase tracking-wider mb-1">Ganador</div>
                    <div className="text-3xl font-bold text-white bg-clip-text text-transparent bg-gradient-to-r from-yellow-200 to-yellow-600">
                      {sortedPlayers[0].name}
                    </div>
                    <div className="text-xl text-yellow-500 font-mono mt-1 font-bold">
                      {sortedPlayers[0].scores.reduce((a,b)=>a+b,0)} pts
                    </div>
                 </div>
                 <div className="w-full h-[1px] bg-neutral-800 my-4" />
                 <div className="text-sm text-neutral-500">
                    Estadísticas finales disponibles
                 </div>
              </div>
            ) : (
              <>
                <div className="mb-2 text-neutral-500 text-sm font-medium uppercase tracking-wider text-center">Turno Actual</div>
                <div 
                  className="text-3xl font-bold text-center mb-6 truncate px-2 py-1 rounded border-2 shadow-lg"
                  style={{ 
                    color: currentPlayer.color, 
                    backgroundColor: '#171717',
                    borderColor: currentPlayer.color,
                    textShadow: `0 0 10px ${currentPlayer.color}40`
                  }}
                >
                  {currentPlayer.name}
                </div>

                <form onSubmit={handleSubmit} className="w-full">
                  <input
                    ref={inputRef}
                    type="number"
                    min="0"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder="0"
                    className="w-full bg-neutral-950 border-2 border-neutral-800 rounded-2xl px-4 py-6 text-4xl text-center text-white focus:border-white focus:ring-0 outline-none transition-all mb-4 font-mono placeholder-neutral-800 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <Button fullWidth type="submit" disabled={!inputValue} className="h-14 text-lg">
                    <Check size={24} /> Registrar
                  </Button>
                </form>
              </>
            )}
          </div>
          
          <div className="mt-auto pt-6 text-center shrink-0">
            <Button variant="ghost" fullWidth onClick={handleResetRequest} className="text-sm text-neutral-500 hover:text-white py-4">
               Reiniciar Partida
            </Button>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden order-2 md:order-2">
        {/* Mobile Tabs */}
        <div className="md:hidden flex border-b border-neutral-800 bg-neutral-900 shrink-0">
          <button 
            onClick={() => setView('STATS')} 
            className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${view === 'STATS' ? 'text-white border-b-2 border-white' : 'text-neutral-500'}`}
          >
            <BarChart3 size={16} /> Gráficos
          </button>
          <button 
            onClick={() => setView('TABLE')} 
            className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${view === 'TABLE' ? 'text-white border-b-2 border-white' : 'text-neutral-500'}`}
          >
            <List size={16} /> Tabla
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 custom-scrollbar">
          
          {/* CHART SECTION */}
          {(view === 'STATS' || window.innerWidth >= 768) && (
            <div className="bg-neutral-900 rounded-2xl p-4 md:p-6 border border-neutral-800 shadow-xl h-[400px]">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <TrendingUp className="text-white" /> Progreso de Partida
              </h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#262626" vertical={false} />
                    <XAxis 
                      dataKey="round" 
                      stroke="#525252" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                      type="number"
                      domain={gameState.settings.mode === 'ROUNDS' ? [1, gameState.settings.target] : ['dataMin', 'dataMax']}
                      allowDecimals={false}
                    />
                    <YAxis 
                        stroke="#525252" 
                        fontSize={12} 
                        tickLine={false} 
                        axisLine={false}
                        tickFormatter={(val) => Number(val).toFixed(1).replace('.0', '')}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0a0a0a', borderColor: '#262626', color: '#f5f5f5' }}
                      itemStyle={{ fontSize: '12px' }}
                      formatter={(val: number) => val.toFixed(1).replace('.0', '')}
                    />
                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                    {gameState.settings.mode === 'SCORE' && (
                       <ReferenceLine 
                         y={gameState.settings.target} 
                         stroke="#ef4444" 
                         strokeDasharray="5 5" 
                         label={{ value: 'Objetivo', position: 'insideTopRight', fill: '#ef4444', fontSize: 12 }} 
                       />
                    )}
                    {gameState.players.map((p, i) => {
                      const isCurrent = gameState.status === 'PLAYING' && p.id === currentPlayer.id;
                      return (
                        <React.Fragment key={p.id}>
                          <Line
                            type="monotone"
                            dataKey={p.id}
                            name={p.name}
                            stroke={p.color}
                            strokeWidth={isCurrent ? 4 : 1.5}
                            dot={{ r: 3, fill: p.color, strokeWidth: 0 }}
                            activeDot={{ r: 6 }}
                            animationDuration={500}
                            className={!isCurrent && gameState.status === 'PLAYING' ? "opacity-70" : "opacity-100 drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]"}
                            label={(props) => renderCustomLabel(props, i)}
                          />
                          <Line
                            type="monotone"
                            dataKey={`${p.id}_avg`}
                            name={`${p.name} (Media)`}
                            stroke={p.color}
                            // Enhanced visibility for current player's average
                            strokeWidth={isCurrent ? 2 : 1}
                            strokeDasharray={isCurrent ? "5 5" : "4 4"}
                            dot={false}
                            opacity={isCurrent ? 0.8 : 0.2} 
                            legendType="none"
                          />
                        </React.Fragment>
                      );
                    })}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* TABLE SECTION WITH EMBEDDED METRICS */}
          {(view === 'TABLE' || window.innerWidth >= 768) && (
            <div className="bg-neutral-900 rounded-2xl border border-neutral-800 shadow-xl overflow-hidden mb-8">
              <div className="p-4 border-b border-neutral-800 flex items-center gap-2 bg-neutral-900/50">
                <List className="text-white" />
                <h3 className="font-bold text-white">Detalle de Puntuaciones</h3>
              </div>
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full text-left">
                  <thead className="text-xs text-neutral-400 uppercase bg-neutral-950/50">
                    <tr>
                      <th className="px-4 py-3 sticky left-0 bg-neutral-950 z-10 w-24 text-center border-r border-neutral-800">Ronda</th>
                      {gameState.players.map(p => (
                        <th key={p.id} className="px-4 py-3 min-w-[100px] text-center" style={{color: p.color}}>
                          {p.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800">
                    {Array.from({ length: gameState.currentRound }).map((_, rIdx) => {
                      // Show all rounds if finished, otherwise limit to current
                      if (gameState.status !== 'FINISHED' && rIdx + 1 > gameState.currentRound) return null;
                      // Only show rows that have data or are the current active round
                      const hasData = gameState.players.some(p => p.scores[rIdx] !== undefined);
                      if (!hasData && rIdx + 1 > gameState.currentRound) return null;

                      return (
                        <tr key={rIdx} className={rIdx % 2 === 0 ? 'bg-neutral-900' : 'bg-neutral-900/50'}>
                          <td className="px-4 py-3 font-mono text-neutral-500 text-center sticky left-0 bg-inherit border-r border-neutral-800 text-base">
                            {rIdx + 1}
                          </td>
                          {gameState.players.map(p => {
                            const score = p.scores[rIdx];
                            return (
                              <td key={p.id} className="px-4 py-3 font-medium text-neutral-200 text-center text-xl">
                                {score !== undefined ? score : '-'}
                              </td>
                            )
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                  {/* METRICS FOOTER */}
                  <tfoot className="border-t-4 border-neutral-950">
                    {/* TOTAL */}
                    <tr className="bg-neutral-950 font-bold">
                      <td className="px-4 py-4 text-center sticky left-0 bg-neutral-950 text-white border-r border-neutral-800 uppercase tracking-wider text-xs">Total</td>
                       {gameState.players.map(p => (
                        <td key={p.id} className="px-4 py-4 text-white text-2xl text-center">
                          {p.scores.reduce((a, b) => a + b, 0)}
                        </td>
                      ))}
                    </tr>
                    {/* MEDIA */}
                    <tr className="bg-neutral-900/30 text-neutral-300">
                      <td className="px-4 py-3 text-center sticky left-0 bg-neutral-900 text-neutral-500 border-r border-neutral-800 text-xs uppercase">Media</td>
                      {gameState.players.map(p => {
                        const m = metrics.find(x => x.playerId === p.id);
                        return <td key={p.id} className="px-4 py-3 text-center font-mono text-lg">{m?.average.toFixed(1)}</td>
                      })}
                    </tr>
                    {/* PIFIAZO */}
                    <tr className="bg-neutral-900/50 text-neutral-300">
                      <td className="px-4 py-3 text-center sticky left-0 bg-neutral-900 text-neutral-500 border-r border-neutral-800 text-xs uppercase">Pifiazo</td>
                      {gameState.players.map(p => {
                        const m = metrics.find(x => x.playerId === p.id);
                        return (
                          <td key={p.id} className={`px-4 py-3 text-center text-lg ${m && m.zeroCount > 0 ? 'text-red-500 font-bold' : 'text-neutral-600'}`}>
                            {m?.zeroCount}
                          </td>
                        )
                      })}
                    </tr>
                    {/* RENDIMIENTO */}
                    <tr className="bg-neutral-900/30 text-neutral-300">
                      <td className="px-4 py-3 text-center sticky left-0 bg-neutral-900 text-neutral-500 border-r border-neutral-800 text-xs uppercase">% vs Media</td>
                      {gameState.players.map(p => {
                        const m = metrics.find(x => x.playerId === p.id);
                        const isGood = m && m.performanceRatio >= 0;
                        return (
                          <td key={p.id} className={`px-4 py-3 text-center text-sm font-bold ${isGood ? 'text-green-500' : 'text-orange-500'}`}>
                            {m && m.performanceRatio > 0 ? '+' : ''}{m?.performanceRatio.toFixed(0)}%
                          </td>
                        )
                      })}
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* GAME FINISHED MODAL */}
          {showGameOverModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
              <div className="bg-neutral-900 border-2 border-white/20 p-8 rounded-3xl max-w-md w-full text-center shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-neutral-700 via-white to-neutral-700" />
                <Trophy className="w-16 h-16 text-yellow-500 mx-auto mb-4 animate-bounce" />
                <h2 className="text-3xl font-bold text-white mb-2">¡Partida Finalizada!</h2>
                <div className="mb-6">
                  <p className="text-neutral-500 text-sm uppercase tracking-widest mb-2">Ganador</p>
                  <p className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-yellow-200 to-yellow-600">
                    {sortedPlayers[0].name}
                  </p>
                  <p className="text-neutral-300 mt-2 font-mono text-xl">{sortedPlayers[0].scores.reduce((a,b)=>a+b, 0)} pts</p>
                </div>
                <div className="space-y-3">
                  <Button fullWidth onClick={confirmRematch} variant="primary" className="flex items-center justify-center gap-2">
                    <RefreshCw size={18} /> Revancha (Mismos Ajustes)
                  </Button>
                  <Button fullWidth onClick={onReset} variant="secondary" className="flex items-center justify-center gap-2">
                    <Settings size={18} /> Nueva Configuración
                  </Button>
                  <Button fullWidth onClick={() => setShowGameOverModal(false)} variant="ghost" className="text-neutral-400 hover:text-white">
                    Ver Resultados
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* RESET CONFIRMATION MODAL */}
          {showResetConfirm && (
             <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
               <div className="bg-neutral-900 border border-neutral-700 p-6 rounded-2xl max-w-sm w-full shadow-2xl">
                 <div className="flex flex-col items-center text-center">
                    <div className="w-12 h-12 bg-neutral-800 rounded-full flex items-center justify-center mb-4 text-neutral-400">
                       <AlertTriangle size={24} />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">¿Reiniciar Partida?</h3>
                    <p className="text-neutral-400 mb-6 text-sm">
                      Elige cómo deseas continuar. El progreso actual se perderá.
                    </p>
                    <div className="flex flex-col gap-3 w-full">
                       <Button fullWidth variant="primary" onClick={confirmRematch} className="flex items-center justify-center gap-2">
                          <RefreshCw size={16} /> Mismos Ajustes
                       </Button>
                       <Button fullWidth variant="danger" onClick={confirmReset} className="flex items-center justify-center gap-2">
                          <Settings size={16} /> Nueva Configuración
                       </Button>
                       <Button fullWidth variant="ghost" onClick={() => setShowResetConfirm(false)} className="mt-2">
                          Cancelar
                       </Button>
                    </div>
                 </div>
               </div>
             </div>
          )}
        </div>
      </div>
    </div>
  );
};