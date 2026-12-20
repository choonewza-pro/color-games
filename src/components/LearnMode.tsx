import { useEffect, useRef, useState } from 'react';
import { Play, Square, Volume2 } from 'lucide-react';
import { COLORS, ColorItem } from '../data/colors';
import { playSfx, speakWord, stopSpeaking } from '../utils/audio';

interface LearnModeProps {
  slowSpeech: boolean;
  showThai: boolean;
  soundFx: boolean;
}

export function LearnMode({ slowSpeech, showThai, soundFx }: LearnModeProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const autoPlayRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const stopAutoPlay = () => {
    autoPlayRef.current = false;
    setIsAutoPlaying(false);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    stopSpeaking();
    setActiveId(null);
  };

  useEffect(() => {
    return () => {
      autoPlayRef.current = false;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      stopSpeaking();
    };
  }, []);

  const handleCardClick = (color: ColorItem) => {
    if (isAutoPlaying) {
      stopAutoPlay();
    }
    playSfx('tap', soundFx);
    setActiveId(color.id);
    speakWord(color.en, {
      slow: slowSpeech,
      onEnd: () => {
        setActiveId((prev) => (prev === color.id ? null : prev));
      },
    });
  };

  const handlePlayAll = () => {
    if (isAutoPlaying) {
      stopAutoPlay();
      return;
    }

    autoPlayRef.current = true;
    setIsAutoPlaying(true);

    const step = (idx: number) => {
      if (!autoPlayRef.current || idx >= COLORS.length) {
        autoPlayRef.current = false;
        setIsAutoPlaying(false);
        setActiveId(null);
        return;
      }

      const color = COLORS[idx];
      setActiveId(color.id);

      const spoken = speakWord(color.en, {
        slow: slowSpeech,
        onEnd: () => {
          if (!autoPlayRef.current) return;
          timerRef.current = window.setTimeout(() => step(idx + 1), 650);
        },
      });

      if (!spoken) {
        timerRef.current = window.setTimeout(() => step(idx + 1), 1100);
      }
    };

    step(0);
  };

  return (
    <section aria-label="เรียนรู้คำศัพท์เรื่องสี">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-slate-200">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            เรียนรู้คำศัพท์เรื่องสี
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            กดที่การ์ดสีเพื่อฟังการออกเสียงภาษาอังกฤษ · ทั้งหมด{' '}
            <span className="tabular-nums font-medium text-slate-700">{COLORS.length}</span> สี
          </p>
        </div>

        <button
          type="button"
          onClick={handlePlayAll}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
            isAutoPlaying
              ? 'bg-slate-900 text-white hover:bg-slate-800'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {isAutoPlaying ? (
            <>
              <Square className="w-4 h-4 fill-current" aria-hidden="true" />
              หยุดเล่นอัตโนมัติ
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              ฟังครบทุกสี
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
        {COLORS.map((color) => {
          const isSpeaking = activeId === color.id;
          return (
            <button
              key={color.id}
              type="button"
              onClick={() => handleCardClick(color)}
              aria-label={`ฟังเสียงสี ${color.en} ${color.th}`}
              className={`group relative flex flex-col items-center text-center p-5 rounded-2xl border bg-white transition-all duration-150 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                isSpeaking
                  ? 'border-blue-500 ring-2 ring-blue-500/20 -translate-y-0.5'
                  : 'border-slate-200 hover:border-slate-300 hover:-translate-y-0.5'
              }`}
            >
              <div
                className={`w-20 h-20 rounded-full flex items-center justify-center text-3xl mb-3.5 transition-transform duration-150 group-hover:scale-105 ${
                  color.needsBorder
                    ? 'border-2 border-slate-300 shadow-inner'
                    : 'border border-black/10 shadow-sm'
                }`}
                style={{ backgroundColor: color.hex }}
              >
                <span role="img" aria-hidden="true" className="drop-shadow-xs">
                  {color.emoji}
                </span>
              </div>

              <span className="font-display text-xl font-bold text-slate-900 tracking-tight">
                {color.en}
              </span>

              {showThai && (
                <span className="text-sm text-slate-600 font-medium mt-0.5">
                  {color.th} · {color.phoneticTh}
                </span>
              )}

              <span
                className={`mt-3 inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                  isSpeaking ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                {isSpeaking ? 'กำลังออกเสียง...' : 'กดฟังเสียง'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
