// Numeric inputs are limited to 0 to 1,000,000 unless a tighter range is stated.
export function clampNumber(value: number, min = 0, max = 1000000): number {
  const n = Number(value);
  return Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));
}
import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';

export function CountdownTimer({
  seconds,
  onExpire,
  paused = false,
}: {
  seconds: number;
  onExpire?: () => void;
  paused?: boolean;
}) {
  const [remaining, setRemaining] = useState(seconds);
  const expiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    expiredRef.current = false;
    setRemaining(seconds);
  }, [seconds]);

  useEffect(() => {
    if (paused || expiredRef.current) return;
    if (remaining <= 0) {
      expiredRef.current = true;
      onExpireRef.current?.();
      return;
    }
    const timer = window.setTimeout(() => setRemaining((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [remaining, paused]);

  const pct = Math.max(0, (remaining / seconds) * 100);
  const danger = remaining <= 5;

  return (
    <div className="flex items-center gap-3">
      <div className="relative h-12 w-12 shrink-0">
        <svg viewBox="0 0 36 36" className="h-12 w-12 -rotate-90">
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
          <circle
            cx="18" cy="18" r="15.5" fill="none"
            stroke={danger ? '#EF4444' : '#8B5CF6'}
            strokeWidth="3"
            strokeDasharray={`${(pct / 100) * 97.4} 97.4`}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-linear"
          />
        </svg>
        <span className={`absolute inset-0 flex items-center justify-center font-mono text-sm font-bold ${danger ? 'text-red-400' : 'text-white'}`}>
          {remaining}
        </span>
      </div>
      <span className="text-xs font-bold uppercase tracking-widest text-white/50">seconds left</span>
    </div>
  );
}

export function NeonSlider({
  label,
  value,
  onChange,
  color = '#8B5CF6',
  icon,
  disabled = false,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  color?: string;
  icon: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <div className={`rounded-lg border-[3px] border-black bg-midnight-light p-4 ${disabled ? 'opacity-70' : ''}`}>
      <div className="mb-3 flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-white/70">
          <span style={{ color }}>{icon}</span>
          {label}
        </span>
        <span className="font-mono text-lg font-bold" style={{ color }}>
          {value}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(clampNumber(Number(e.target.value), 0, 100))}
        className="w-full cursor-pointer appearance-none rounded-full bg-black/40"
        style={{
          height: 12,
          background: `linear-gradient(to right, ${color} 0%, ${color} ${value}%, rgba(255,255,255,0.1) ${value}%, rgba(255,255,255,0.1) 100%)`,
        }}
      />
      <div className="mt-1.5 flex justify-between text-[10px] font-bold uppercase tracking-wider text-white/30">
        <span>Calm</span>
        <span>Max</span>
      </div>
    </div>
  );
}

export function PhaseBadge({ phase, round }: { phase: string; round: number }) {
  const labels: Record<string, string> = {
    lobby: 'Lobby',
    bluff: 'Quantum Bluff',
    voting: 'Blind Voting',
    scoreboard: 'Scoreboard',
    finished: 'Game Over',
  };
  return (
    <div className="flex items-center gap-2">
      <span className="chip bg-neon-purple text-white">
        <Sparkles size={12} /> {labels[phase] ?? phase}
      </span>
      {round > 0 && <span className="chip border-black bg-midnight-light text-white/70">Round {round}/5</span>}
    </div>
  );
}

export function Confetti({ active }: { active: boolean }) {
  if (!active) return null;
  const colors = ['#8B5CF6', '#EC4899', '#06E6CF', '#C6FF3D', '#FFB020'];
  const pieces = Array.from({ length: 80 });
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((_, i) => {
        const left = Math.random() * 100;
        const delay = Math.random() * 2;
        const duration = 2.5 + Math.random() * 2;
        const size = 6 + Math.random() * 8;
        const color = colors[i % colors.length];
        return (
          <span
            key={i}
            className="absolute top-0 animate-confetti-fall"
            style={{
              left: `${left}%`,
              width: size,
              height: size * 0.6,
              background: color,
              animationDelay: `${delay}s`,
              animationDuration: `${duration}s`,
              borderRadius: Math.random() > 0.5 ? '2px' : '50%',
            }}
          />
        );
      })}
    </div>
  );
}
