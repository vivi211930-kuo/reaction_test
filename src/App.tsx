import { useState, useRef, useEffect, useCallback } from 'react';
import { GameMode, GameState, TargetColor, Difficulty, ChallengeMode } from './types';
import { useGameHistory } from './hooks/useGameHistory';
import StatsView from './components/StatsView';
import { ModeCard } from './components';
import { THEME, COLOR_BTN } from './theme';
import { playSound } from './audio';
import { BarChart2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const getRating = (time: number) => {
  if (time < 200) return { label: '神級反應', color: 'text-purple-400' };
  if (time < 300) return { label: '極快', color: 'text-emerald-400' };
  if (time < 400) return { label: '快', color: 'text-blue-400' };
  if (time < 600) return { label: '普通', color: 'text-yellow-400' };
  return { label: '慢', color: 'text-orange-400' };
};

export default function App() {
  const [currentView, setCurrentView] = useState<'menu' | 'game' | 'stats'>('menu');
  const [mode, setMode] = useState<GameMode | null>(null);
  const [state, setState] = useState<GameState>('menu');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [challenge, setChallenge] = useState<ChallengeMode>('normal');
  const [reactionTime, setReactionTime] = useState<number | null>(null);
  const [targetColor, setTargetColor] = useState<TargetColor>('red');
  
  // Challenge info
  const [round, setRound] = useState(1);
  const [roundTimes, setRoundTimes] = useState<number[]>([]);
  const [timeLeft, setTimeLeft] = useState(30);
  const [timerActive, setTimerActive] = useState(false);
  
  const { history, addRecord, clearHistory, exportAsCSV, exportAsJSON } = useGameHistory();

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  const initGame = (selectedMode: GameMode) => {
    setMode(selectedMode);
    setRound(1);
    setRoundTimes([]);
    setTimeLeft(30);
    setTimerActive(false);
    setReactionTime(null);
    setState('idle');
    setCurrentView('game');
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            setTimerActive(false);
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
            setState('finished');
            playSound('success');
            return 0;
          }
          if (prev <= 6) {
            playSound('tick');
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerActive, timeLeft]);

  const startWaiting = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    
    if (challenge === 'time' && timeLeft === 30 && !timerActive) {
      setTimerActive(true);
    }
    
    setState('waiting');
    
    let minDelay = 1000, maxDelay = 5000;
    if (difficulty === 'easy') { minDelay = 3000; maxDelay = 7000; }
    else if (difficulty === 'hard') { minDelay = 500; maxDelay = 3000; }

    const delay = Math.floor(Math.random() * (maxDelay - minDelay)) + minDelay;
    
    timeoutRef.current = setTimeout(() => {
      if (mode === 'color') {
        const colors: TargetColor[] = ['red', 'green', 'blue'];
        setTargetColor(colors[Math.floor(Math.random() * colors.length)]);
      } else if (mode === 'audio') {
        playSound('action', difficulty);
      }
      setState('ready');
      startTimeRef.current = performance.now();
    }, delay);
  }, [mode, difficulty, challenge, timeLeft, timerActive]);

  const handleEarlyClick = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setState('early');
    playSound('fail');
  }, []);

  const handleWrongClick = useCallback(() => {
    setState('wrong');
    playSound('fail');
  }, []);

  const handleReaction = useCallback(() => {
    const endTime = performance.now();
    const time = Math.round(endTime - startTimeRef.current);
    setReactionTime(time);
    
    if (challenge === 'extreme' && time > 500) {
      setState('failed');
      playSound('fail');
      addRecord({ time, mode: mode!, difficulty, challenge });
      return;
    }

    setRoundTimes(prev => [...prev, time]);
    addRecord({ time, mode: mode!, difficulty, challenge });

    if (challenge === 'continuous') {
      if (round >= 5) {
        setState('finished');
        playSound('success');
      } else {
        setRound(prev => prev + 1);
        setState('result');
      }
    } else {
      setState('result');
    }
  }, [mode, challenge, round, difficulty, addRecord]);

  const handleGlobalClick = useCallback((e?: React.MouseEvent) => {
    if (currentView !== 'game') return;
    if (mode === 'color' && state === 'ready') return; 

    switch (state) {
      case 'idle':
      case 'result':
      case 'early':
      case 'wrong':
        startWaiting();
        break;
      case 'waiting':
        handleEarlyClick();
        break;
      case 'ready':
        handleReaction();
        break;
      case 'failed':
      case 'finished':
        setRound(1);
        setRoundTimes([]);
        setTimeLeft(30);
        setState('idle');
        break;
    }
  }, [state, mode, startWaiting, handleEarlyClick, handleReaction, currentView]);

  const handleColorAction = useCallback((color: TargetColor) => {
    if (state === 'ready') {
      if (color === targetColor) {
        handleReaction();
      } else {
        handleWrongClick();
      }
    }
  }, [state, targetColor, handleReaction, handleWrongClick]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || currentView !== 'game' || state === 'menu') return;
      
      if (mode === 'color' && state === 'ready') {
        if (e.code === 'KeyR') handleColorAction('red');
        else if (e.code === 'KeyG') handleColorAction('green');
        else if (e.code === 'KeyB') handleColorAction('blue');
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handleGlobalClick();
      } else if (e.code === 'KeyR' && (state === 'result' || state === 'early' || state === 'wrong' || state === 'failed' || state === 'finished')) {
        setRound(1);
        setRoundTimes([]);
        setTimeLeft(30);
        setState('idle');
      } else if (e.code === 'Escape') {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        setTimerActive(false);
        setState('menu');
        setCurrentView('menu');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleGlobalClick, state, mode, handleColorAction, currentView]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const returnToMenu = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setTimerActive(false);
    setState('menu');
    setCurrentView('menu');
  };

  if (currentView === 'stats') {
    return (
      <StatsView 
        history={history} 
        onBack={() => setCurrentView('menu')} 
        onClear={clearHistory}
        onExportJSON={exportAsJSON}
        onExportCSV={exportAsCSV}
      />
    );
  }

  if (currentView === 'menu') {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center py-12 px-4 selection:bg-indigo-500/30">
        <div className="w-full flex justify-end max-w-5xl mb-4">
          <button 
            onClick={() => setCurrentView('stats')}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 rounded-full font-medium transition-colors"
          >
            <BarChart2 size={18} /> 資料分析
          </button>
        </div>

        <motion.h1 
          initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          className="text-4xl md:text-5xl font-extrabold mb-8 tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400"
        >
          反應力測試
        </motion.h1>

        {/* 遊戲設定區塊 */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}
          className="w-full max-w-5xl bg-slate-800 rounded-2xl p-6 border border-slate-700 shadow-xl mb-8 flex flex-col md:flex-row gap-6"
        >
          <div className="flex-1">
            <h3 className="text-slate-400 mb-3 font-semibold text-sm tracking-wide">難度設定</h3>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'easy', label: '簡單 (等待長，提示明顯)' },
                { id: 'medium', label: '中等 (一般設定)' },
                { id: 'hard', label: '困難 (等待短，提示不明顯)' }
              ].map(d => (
                <button 
                  key={d.id}
                  onClick={() => setDifficulty(d.id as Difficulty)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors border ${difficulty === d.id ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:bg-slate-700 hover:text-slate-200'}`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1">
            <h3 className="text-slate-400 mb-3 font-semibold text-sm tracking-wide">挑戰模式</h3>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'normal', label: '一般模式' },
                { id: 'continuous', label: '連續 5 次' },
                { id: 'extreme', label: '極限 (<500ms)' },
                { id: 'time', label: '30秒挑戰' }
              ].map(c => (
                <button 
                  key={c.id}
                  onClick={() => setChallenge(c.id as ChallengeMode)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors border ${challenge === c.id ? 'bg-pink-600 border-pink-500 text-white' : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:bg-slate-700 hover:text-slate-200'}`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl">
          {/* 視覺測試 */}
          <ModeCard 
            title="視覺反應" 
            desc="當畫面變色時，請盡快點擊。測試您的視覺捕捉速度。" 
            icon={<div className="text-2xl">👁️</div>}
            colorTheme={THEME.blue}
            history={history.filter(h => h.mode === 'visual').slice(0, 50)}
            onClick={() => initGame('visual')}
            delay={0.2}
          />

          {/* 聽覺測試 */}
          <ModeCard 
            title="聽覺反應" 
            desc="當聽到「嗶」聲時，請盡快點擊。測試您的聽覺神經傳導速度。" 
            icon={<div className="text-2xl">👂</div>}
            colorTheme={THEME.purple}
            history={history.filter(h => h.mode === 'audio').slice(0, 50)}
            onClick={() => initGame('audio')}
            delay={0.3}
          />

          {/* 顏色測試 */}
          <ModeCard 
            title="顏色反應" 
            desc="畫面出現顏色時，精準按下對應的顏色。測試判斷與動作協調能力。" 
            icon={<div className="text-2xl">🎨</div>}
            colorTheme={THEME.emerald}
            history={history.filter(h => h.mode === 'color').slice(0, 50)}
            onClick={() => initGame('color')}
            delay={0.4}
          />
        </div>
      </div>
    );
  }

  // GAME VIEW
  let bgColor = 'bg-slate-800';
  let instruction = '';
  let subInstruction = '';
  let showColorButtons = false;
  let instructionClasses = 'text-5xl md:text-8xl font-bold';

  if (state === 'idle') {
    bgColor = 'bg-blue-600';
    instruction = '點擊畫面開始';
    if (challenge === 'continuous') {
      subInstruction = `準備進行第 ${round} / 5 次測試`;
    } else if (challenge === 'time') {
      subInstruction = `準備開始 30 秒倒數計時`;
    } else if (challenge === 'extreme') {
      subInstruction = `注意：反應慢於 500ms 將會失敗！`;
    } else if (mode === 'color') {
      subInstruction = '出現顏色時，點擊對應顏色的按鈕或按 R/G/B 鍵';
    } else {
      subInstruction = '測試即將開始';
    }
  } else if (state === 'waiting') {
    if (mode === 'visual' || mode === 'color') {
      bgColor = 'bg-red-500';
      instruction = '等待...';
      subInstruction = '準備好！';
    } else if (mode === 'audio') {
      bgColor = 'bg-slate-800';
      instruction = '仔細聽...';
      subInstruction = '聽到聲音就點擊！';
    }
  } else if (state === 'ready') {
    if (mode === 'visual') {
      if (difficulty === 'easy') {
        bgColor = 'bg-green-400';
        instruction = '現在！';
      } else if (difficulty === 'medium') {
        bgColor = 'bg-green-500';
        instruction = '現在！';
      } else {
        bgColor = 'bg-slate-800';
        instruction = '🟢 點擊';
        instructionClasses = 'text-3xl md:text-5xl font-medium text-emerald-400';
      }
    } else if (mode === 'audio') {
      bgColor = 'bg-slate-800';
      instruction = '現在！';
    } else if (mode === 'color') {
      if (difficulty === 'hard') {
        bgColor = 'bg-slate-800';
        instruction = targetColor === 'red' ? '紅色' : targetColor === 'green' ? '綠色' : '藍色';
        instructionClasses = `text-5xl font-bold ${targetColor === 'red' ? 'text-red-400' : targetColor === 'green' ? 'text-green-400' : 'text-blue-400'}`;
      } else {
        bgColor = targetColor === 'red' ? 'bg-red-500' : targetColor === 'green' ? 'bg-green-500' : 'bg-blue-500';
        instruction = '按對應的顏色！';
      }
      subInstruction = '選擇下方的按鈕';
      showColorButtons = true;
    }
  } else if (state === 'early') {
    bgColor = 'bg-orange-500';
    instruction = '太早按了！';
    subInstruction = '請等待信號出現。點擊畫面重試';
  } else if (state === 'wrong') {
    bgColor = 'bg-pink-600';
    instruction = '按錯了！';
    subInstruction = '點擊畫面重試';
  } else if (state === 'result') {
    bgColor = 'bg-blue-600';
    instruction = `${reactionTime} ms`;
    
    if (reactionTime) {
      const rating = getRating(reactionTime);
      subInstruction = `評級: ${rating.label}`;
    }

    if (challenge === 'continuous') {
      subInstruction += ` (完成 ${round - 1} / 5)。點擊繼續`;
    } else if (challenge === 'time') {
      subInstruction += `。點擊繼續`;
    } else {
      subInstruction += '。點擊畫面重試';
    }
  } else if (state === 'failed') {
    bgColor = 'bg-red-900';
    instruction = '挑戰失敗';
    subInstruction = `你的反應時間是 ${reactionTime}ms，超過了 500ms 的限制！點擊重來`;
  } else if (state === 'finished') {
    bgColor = 'bg-indigo-700';
    if (challenge === 'continuous') {
      const avg = Math.round(roundTimes.reduce((a, b) => a + b, 0) / roundTimes.length);
      instruction = `平均: ${avg} ms`;
      subInstruction = `連續5次測試完成！點擊重新開始`;
    } else if (challenge === 'time') {
      instruction = `完成次數: ${roundTimes.length}`;
      let avgText = '';
      if (roundTimes.length > 0) {
        const avg = Math.round(roundTimes.reduce((a, b) => a + b, 0) / roundTimes.length);
        avgText = `，平均反應: ${avg}ms`;
      }
      subInstruction = `30秒挑戰結束${avgText}。點擊重新開始`;
    }
  }

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className={`relative h-screen w-screen flex flex-col items-center justify-center cursor-pointer select-none transition-colors duration-200 text-white ${bgColor}`}
      onMouseDown={handleGlobalClick}
    >
      <button 
        onClick={returnToMenu}
        className="absolute top-6 left-6 px-4 py-2 bg-black/20 hover:bg-black/40 rounded-lg text-sm font-medium backdrop-blur-sm transition-colors z-10"
      >
        ← 返回選單 (ESC)
      </button>

      {(challenge === 'continuous' || challenge === 'time' || challenge === 'extreme') && (
        <div className="absolute top-6 right-6 flex gap-4 text-sm font-medium bg-black/20 px-4 py-2 rounded-lg backdrop-blur-sm z-10">
           {challenge === 'continuous' && <span>進度: {Math.min(round, 5)}/5</span>}
           {challenge === 'time' && <span>剩餘: {timeLeft}s | 成功: {roundTimes.length}次</span>}
           {challenge === 'extreme' && <span>極限模式: &lt;500ms</span>}
        </div>
      )}

      <div className="text-center p-8 z-0">
        <AnimatePresence mode="wait">
          <motion.h1 
            key={instruction + state}
            initial={state === 'ready' ? { scale: 0.8, opacity: 0 } : { opacity: 0, y: 10 }}
            animate={state === 'ready' ? { scale: [1.2, 1], opacity: 1 } : { opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className={`${instructionClasses} mb-4 tracking-tight drop-shadow-md`}
          >
            {instruction}
          </motion.h1>
        </AnimatePresence>
        
        {state === 'result' && reactionTime && (
           <motion.div 
             initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
             className={`text-2xl md:text-3xl font-bold mb-4 ${getRating(reactionTime).color} drop-shadow`}
           >
              {getRating(reactionTime).label}
           </motion.div>
        )}

        {subInstruction && (
          <motion.p 
            key={subInstruction + state}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="text-xl md:text-2xl opacity-90 font-medium pb-12"
          >
            {subInstruction}
          </motion.p>
        )}
      </div>
      
      {showColorButtons && (
        <motion.div 
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="absolute bottom-20 flex gap-4 z-10"
        >
          <button 
            onMouseDown={(e) => { e.stopPropagation(); handleColorAction('red'); }}
            className={`w-24 h-24 md:w-32 md:h-32 rounded-full border-4 shadow-2xl text-xl font-bold transition-transform active:scale-95 flex flex-col items-center justify-center gap-1 ${difficulty === 'hard' ? COLOR_BTN.red.hard : COLOR_BTN.red.normal}`}
          >
            紅色 <span className="text-xs opacity-70">(R)</span>
          </button>
          <button 
             onMouseDown={(e) => { e.stopPropagation(); handleColorAction('green'); }}
            className={`w-24 h-24 md:w-32 md:h-32 rounded-full border-4 shadow-2xl text-xl font-bold transition-transform active:scale-95 flex flex-col items-center justify-center gap-1 ${difficulty === 'hard' ? COLOR_BTN.green.hard : COLOR_BTN.green.normal}`}
          >
            綠色 <span className="text-xs opacity-70">(G)</span>
          </button>
          <button 
             onMouseDown={(e) => { e.stopPropagation(); handleColorAction('blue'); }}
            className={`w-24 h-24 md:w-32 md:h-32 rounded-full border-4 shadow-2xl text-xl font-bold transition-transform active:scale-95 flex flex-col items-center justify-center gap-1 ${difficulty === 'hard' ? COLOR_BTN.blue.hard : COLOR_BTN.blue.normal}`}
          >
            藍色 <span className="text-xs opacity-70">(B)</span>
          </button>
        </motion.div>
      )}
    </motion.div>
  );
}
