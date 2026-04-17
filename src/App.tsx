import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Skull, Terminal } from 'lucide-react';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const INITIAL_SPEED = 110;

const TRACKS = [
  { title: "SYS.REQ_01::AI_DREAM.WAV", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { title: "NEURAL_NET.WAV::DECAY.MP3", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3" },
  { title: "GHOST_IN_MACHINE::EXEC.FLAC", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3" },
];

export default function App() {
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [isGameOver, setIsGameOver] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [score, setScore] = useState(0);
  const [logs, setLogs] = useState<string[]>([
    '> OS.BOOT_SEQ_INIT', 
    '> ALLOCATING_VIRTUAL_MEM', 
    '> AUDIO_SUBSYSTEM_ONLINE', 
    '> AWAITING_NEURAL_LINK...'
  ]);
  
  const directionRef = useRef(INITIAL_DIRECTION);
  const lastProcessedDirectionRef = useRef(INITIAL_DIRECTION);

  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);

  const addLog = useCallback((message: string) => {
    setLogs(prev => [...prev.slice(-15), message]);
  }, []);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
      e.preventDefault();
    }

    if (!hasStarted && !isGameOver) {
      if (e.key === ' ') {
        setHasStarted(true);
        addLog('> NEURAL_LINK_ESTABLISHED');
        addLog('> PROTOCOL::SNAKE_INIT');
        if (audioRef.current && !isPlaying) {
           audioRef.current.play().catch(() => {});
           setIsPlaying(true);
        }
      }
      return;
    }

    const prev = lastProcessedDirectionRef.current;
    if ((e.key === 'ArrowUp' || e.key === 'w') && prev.y === 0) directionRef.current = { x: 0, y: -1 };
    if ((e.key === 'ArrowDown' || e.key === 's') && prev.y === 0) directionRef.current = { x: 0, y: 1 };
    if ((e.key === 'ArrowLeft' || e.key === 'a') && prev.x === 0) directionRef.current = { x: -1, y: 0 };
    if ((e.key === 'ArrowRight' || e.key === 'd') && prev.x === 0) directionRef.current = { x: 1, y: 0 };
  }, [hasStarted, isGameOver, addLog, isPlaying]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    if (!hasStarted || isGameOver) return;

    const moveSnake = () => {
      setSnake((prevSnake) => {
        const head = prevSnake[0];
        const dir = directionRef.current;
        lastProcessedDirectionRef.current = dir;

        const newHead = { x: head.x + dir.x, y: head.y + dir.y };

        if (
          newHead.x < 0 || newHead.x >= GRID_SIZE || 
          newHead.y < 0 || newHead.y >= GRID_SIZE || 
          prevSnake.some(seg => seg.x === newHead.x && seg.y === newHead.y)
        ) {
          setIsGameOver(true);
          addLog('> CRITICAL_FAILURE: COLLISION_DETECTED');
          addLog(`> CORE_DUMP: MEM_ADDR_0x${(newHead.x * 255).toString(16).toUpperCase()}${newHead.y.toString(16).toUpperCase()}`);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];
        
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          addLog(`> MAGENTA_NODE_ASSIMILATED // DATAPOINT++`);
          let newFood;
          do {
            newFood = { 
              x: Math.floor(Math.random() * GRID_SIZE), 
              y: Math.floor(Math.random() * GRID_SIZE) 
            };
          } while (newSnake.some(seg => seg.x === newFood.x && seg.y === newFood.y));
          
          setFood(newFood);
        } else {
          newSnake.pop(); 
        }
        
        return newSnake;
      });
    };

    const currentSpeed = Math.max(40, INITIAL_SPEED - Math.floor(score / 40) * 8);
    const intervalId = setInterval(moveSnake, currentSpeed);
    return () => clearInterval(intervalId);
  }, [hasStarted, isGameOver, food, score, addLog]);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        addLog('> AUDIO_SYS::PAUSING_STREAM');
      } else {
        audioRef.current.play();
        addLog('> AUDIO_SYS::RESUMING_STREAM');
      }
      setIsPlaying(!isPlaying);
    }
  };

  const skipTrack = (dir: 1 | -1) => {
    let nextTrack = (currentTrackIndex + dir) % TRACKS.length;
    if (nextTrack < 0) nextTrack = TRACKS.length - 1;
    setCurrentTrackIndex(nextTrack);
    addLog(`> FETCHING_SECTOR_${nextTrack + 1}_ASSET...`);
    
    if (isPlaying && audioRef.current) {
      setTimeout(() => {
        audioRef.current?.play().catch(() => setIsPlaying(false));
      }, 50);
    }
  };

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    directionRef.current = INITIAL_DIRECTION;
    lastProcessedDirectionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setIsGameOver(false);
    setHasStarted(false);
    addLog('> SYS.RESTART_SUCCESSFUL');
    addLog('> AWAITING_NEURAL_LINK...');
  };

  const renderGrid = () => {
    const cells = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const isSnakeHead = snake[0].x === x && snake[0].y === y;
        const isSnakeBody = snake.some((pos, idx) => idx !== 0 && pos.x === x && pos.y === y);
        const isFood = food.x === x && food.y === y;

        let bgClass = "bg-[#030308] border border-[#00ffff10]";
        if (isSnakeHead) bgClass = "bg-[#fff] shadow-[0_0_15px_#fff] z-10 scale-105";
        else if (isSnakeBody) bgClass = "bg-[#0ff] shadow-[0_0_10px_#0ff] border-[#0ff] opacity-90";
        else if (isFood) bgClass = "bg-[#f0f] shadow-[0_0_15px_#f0f] animate-pulse rounded-sm";

        cells.push(
          <div key={`${x}-${y}`} className={`w-full h-full transition-[background-color] duration-75 ${bgClass}`}></div>
        );
      }
    }
    return cells;
  };

  return (
    <div id="neuro-snake-app" className="font-mono min-h-screen relative flex items-center justify-center p-4 md:p-8 bg-[#020205] text-[#0ff] overflow-hidden">
      <div id="static-noise-layer" className="static-noise"></div>
      <div id="crt-overlay" className="crt"></div>

      <main id="main-interface" className="relative z-10 flex flex-col xl:flex-row gap-8 w-full max-w-7xl mx-auto items-center xl:items-start">
        
        <aside id="left-modules-panel" className="w-full xl:w-[420px] flex flex-col gap-8 order-2 xl:order-1 pt-8 xl:pt-0 shrink-0">
          
          <section id="sys-terminal" className="border-[3px] border-[#0ff] bg-[#020205]/95 p-5 shadow-[0_0_20px_rgba(0,255,255,0.15),inset_0_0_20px_rgba(0,255,255,0.1)] h-64 md:h-[420px] flex flex-col relative">
            <div id="terminal-decor" className="absolute top-0 right-0 p-2 text-xs opacity-50 bg-[#0ff] text-black font-bold">TERM//9001</div>
            
            <header id="terminal-header" className="border-b-2 border-[#0ff] flex items-center gap-3 mb-4 pb-2">
              <Terminal size={24} className="text-[#0ff] animate-pulse" />
              <h2 className="font-bold text-3xl glitch tracking-[0.2em]" data-text="SYS.LOGS">SYS.LOGS</h2>
            </header>
            
            <div id="terminal-logs" className="flex-1 overflow-y-auto text-sm md:text-lg space-y-1.5 flex flex-col justify-end tracking-wider">
              {logs.map((log, i) => (
                <p key={i} className={`opacity-90 ${i === logs.length - 1 ? 'animate-pulse text-[#fff] drop-shadow-[0_0_5px_#fff]' : ''}`}>
                  {log}
                </p>
              ))}
            </div>
            
            <div id="terminal-footer" className="mt-4 border-t-2 border-[#0ff]/50 pt-3 text-[#0ff]/70 text-sm tracking-widest flex items-center gap-2">
              <span className="animate-pulse inline-block w-3 h-5 bg-[#0ff]"></span> INPUT_STREAM_ACTIVE
            </div>
          </section>

          <section id="audio-subroutine" className="border-[3px] border-[#f0f] bg-[#020205]/95 p-5 shadow-[0_0_20px_rgba(255,0,255,0.15),inset_0_0_20px_rgba(255,0,255,0.1)] text-[#f0f] flex flex-col relative">
            <div id="audio-decor" className="absolute top-0 right-0 p-2 text-xs opacity-50 bg-[#f0f] text-black font-bold">DAC//ONLINE</div>
            
            <header id="audio-header" className="mb-4">
              <h2 className="text-2xl font-bold glitch tracking-[0.2em]" data-text="AUDIO_SUBROUTINE">AUDIO_SUBROUTINE</h2>
            </header>
            
            <div id="audio-controls-container" className="flex justify-between items-center bg-[#0a0a0f] border-2 border-[#f0f] p-2 text-[#0ff] shadow-[inset_0_0_10px_rgba(255,0,255,0.1)]">
              <div id="audio-track-info" className="truncate flex-1 text-sm md:text-base font-bold opacity-90 px-3 tracking-widest">
                &gt; {TRACKS[currentTrackIndex].title}
              </div>
              
              <div id="audio-control-buttons" className="flex gap-1 text-[#f0f] border-l-2 border-[#f0f] pl-2">
                <button id="btn-skip-back" className="p-3 min-w-[44px] min-h-[44px] flex items-center justify-center hover:text-[#fff] hover:drop-shadow-[0_0_10px_#fff] transition-all hover:bg-[#f0f]/20 cursor-pointer" onClick={() => skipTrack(-1)} aria-label="Skip Backward">
                  <SkipBack size={24} />
                </button>
                <button id="btn-play-pause" className="p-3 min-w-[44px] min-h-[44px] flex items-center justify-center hover:text-[#fff] hover:drop-shadow-[0_0_10px_#fff] transition-all hover:bg-[#f0f]/20 cursor-pointer" onClick={togglePlay} aria-label={isPlaying ? "Pause" : "Play"}>
                  {isPlaying ? <Pause size={24} /> : <Play size={24} />}
                </button>
                <button id="btn-skip-forward" className="p-3 min-w-[44px] min-h-[44px] flex items-center justify-center hover:text-[#fff] hover:drop-shadow-[0_0_10px_#fff] transition-all hover:bg-[#f0f]/20 cursor-pointer" onClick={() => skipTrack(1)} aria-label="Skip Forward">
                  <SkipForward size={24} />
                </button>
              </div>
            </div>
            
            <div id="audio-footer" className="mt-4 text-sm flex justify-between items-center text-[#f0f]/70 tracking-widest font-bold">
              <span>STATE: {isPlaying ? <span className="text-[#fff] animate-pulse drop-shadow-[0_0_8px_#fff]">STREAMING</span> : 'IDLE'}</span>
              <span>[HW_V2.0]</span>
            </div>
          </section>
        </aside>

        <section id="game-sector" className="flex-1 flex flex-col items-center justify-center order-1 xl:order-2 w-full max-w-[600px] xl:max-w-none">
          
          <header id="game-header" className="mb-8 w-full max-w-[500px] text-center shrink-0">
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold glitch mb-6 tracking-[0.15em] text-[#fff] drop-shadow-[0_0_10px_#0ff]" data-text="NEURO_LINK::SNAKE">NEURO_LINK::SNAKE</h1>
            <div id="game-stats" className="flex justify-between items-center px-6 py-4 border-[3px] border-[#0ff] bg-[#020205] text-[#0ff] shadow-[0_0_20px_rgba(0,255,255,0.2)] font-bold text-xl md:text-2xl tracking-[0.2em]">
              <span id="biomass-indicator">&gt; DATA: {score}</span>
              <span id="target-indicator" className="text-[#f0f] drop-shadow-[0_0_8px_rgba(255,0,255,0.6)]">TRGT: {food.x}.{food.y}</span>
            </div>
          </header>

          <div id="snake-grid-container" className="relative border-[4px] border-[#0ff] bg-[#050510] p-1 screen-tear shrink-0 w-full max-w-[500px] aspect-square shadow-[0_0_30px_rgba(0,255,255,0.15),inset_0_0_20px_rgba(0,255,255,0.1)]">
            <div
              id="snake-grid"
              className="w-full h-full grid"
              style={{ 
                gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${GRID_SIZE}, minmax(0, 1fr))` 
              }}
            >
              {renderGrid()}
            </div>

            {!hasStarted && !isGameOver && (
              <div id="overlay-start" className="absolute inset-0 bg-[#020205]/90 flex flex-col items-center justify-center backdrop-blur-[4px] z-20">
                <p className="text-[#0ff] text-2xl md:text-3xl font-bold glitch animate-pulse text-center mb-10 tracking-widest drop-shadow-[0_0_10px_#0ff]" data-text="PRESS SPACE TO INITIATE">
                  PRESS SPACE TO INITIATE
                </p>
                <button id="btn-start-protocol-touch" onClick={() => { setHasStarted(true); if(audioRef.current && !isPlaying) { audioRef.current.play().catch(()=>{}); setIsPlaying(true); } }} className="md:hidden px-8 py-4 mb-6 border-2 border-[#0ff] bg-[#0ff]/10 text-[#0ff] font-bold text-xl tracking-widest shadow-[0_0_15px_#0ff] cursor-pointer">
                  [ TAP TO START ]
                </button>
                <div className="text-[#0ff]/80 text-sm md:text-lg tracking-[0.2em] text-center font-bold px-4">
                  <p className="mb-2">&gt; USE W_A_S_D OR ARROWS</p>
                  <p>&gt; ASSIMILATE MAGENTA DATAPOINTS</p>
                </div>
              </div>
            )}

            {isGameOver && (
              <div id="overlay-game-over" className="absolute inset-0 bg-[#020205]/95 flex flex-col items-center justify-center backdrop-blur-md border-4 border-[#f0f] shadow-[inset_0_0_100px_rgba(255,0,255,0.4)] z-20">
                <Skull size={80} className="text-[#fff] mb-4 animate-pulse drop-shadow-[0_0_20px_#f0f]" />
                <p className="text-[#f0f] text-4xl md:text-5xl font-bold glitch mb-10 text-center tracking-[0.1em]" data-text="SYSTEM FATAL ERROR">SYSTEM FATAL ERROR</p>
                <button
                  id="btn-reboot-sequence"
                  onClick={resetGame}
                  className="px-10 py-5 min-w-[44px] min-h-[44px] border-[3px] border-[#0ff] bg-[#020205] text-[#0ff] font-bold text-2xl tracking-[0.2em] hover:bg-[#0ff] hover:text-black transition-all shadow-[0_0_20px_rgba(0,255,255,0.4)] cursor-pointer"
                >
                  &gt; EXE_REBOOT
                </button>
              </div>
            )}
          </div>
          
           <div id="mobile-dpad-controls" className="mt-8 grid grid-cols-3 gap-2 w-full max-w-[240px] md:hidden">
              <div className="col-start-2">
                 <button id="btn-dpad-up" onClick={() => handleKeyDown({key: 'ArrowUp', preventDefault: ()=>{}} as any)} className="w-full aspect-square border-2 border-[#0ff] bg-[#0ff]/10 text-[#0ff] flex items-center justify-center min-h-[44px] active:bg-[#0ff] active:text-black cursor-pointer">▲</button>
              </div>
              <div className="col-start-1 row-start-2">
                 <button id="btn-dpad-left" onClick={() => handleKeyDown({key: 'ArrowLeft', preventDefault: ()=>{}} as any)} className="w-full aspect-square border-2 border-[#0ff] bg-[#0ff]/10 text-[#0ff] flex items-center justify-center min-h-[44px] active:bg-[#0ff] active:text-black cursor-pointer">◀</button>
              </div>
              <div className="col-start-2 row-start-2">
                 <button id="btn-dpad-down" onClick={() => handleKeyDown({key: 'ArrowDown', preventDefault: ()=>{}} as any)} className="w-full aspect-square border-2 border-[#0ff] bg-[#0ff]/10 text-[#0ff] flex items-center justify-center min-h-[44px] active:bg-[#0ff] active:text-black cursor-pointer">▼</button>
              </div>
              <div className="col-start-3 row-start-2">
                 <button id="btn-dpad-right" onClick={() => handleKeyDown({key: 'ArrowRight', preventDefault: ()=>{}} as any)} className="w-full aspect-square border-2 border-[#0ff] bg-[#0ff]/10 text-[#0ff] flex items-center justify-center min-h-[44px] active:bg-[#0ff] active:text-black cursor-pointer">▶</button>
              </div>
           </div>

        </section>
      </main>

      <audio 
        id="bg-audio-stream"
        ref={audioRef} 
        src={TRACKS[currentTrackIndex].src} 
        onEnded={() => skipTrack(1)} 
        preload="auto" 
        loop={false}
      />
    </div>
  );
}
