import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Volume2, XCircle } from 'lucide-react';
import { PracticeQuestion } from '../data/colors';
import { playSfx, speakWord, stopSpeaking } from '../utils/audio';

interface ListenStageProps {
  question: PracticeQuestion;
  slowSpeech: boolean;
  soundFx: boolean;
  score?: number;
  isExam?: boolean;
  examTitle?: string;
  onResult: (isCorrect: boolean) => void;
  onNext: () => void;
}

export function ListenStage({
  question,
  slowSpeech,
  soundFx,
  score,
  isExam = false,
  examTitle,
  onResult,
  onNext,
}: ListenStageProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const answered = selectedId !== null;
  const isRight = selectedId === question.target.id;

  const handleSpeak = () => {
    setIsSpeaking(true);
    speakWord(question.target.en, {
      slow: slowSpeech,
      onEnd: () => setIsSpeaking(false),
    });
  };

  useEffect(() => {
    setSelectedId(null);
    const timer = window.setTimeout(() => {
      setIsSpeaking(true);
      speakWord(question.target.en, {
        slow: slowSpeech,
        onEnd: () => setIsSpeaking(false),
      });
    }, 240);

    return () => {
      window.clearTimeout(timer);
      stopSpeaking();
    };
  }, [question.id, question.target.en, slowSpeech]);

  const handleChoice = (optionId: string) => {
    if (answered) return;
    setSelectedId(optionId);
    const correct = optionId === question.target.id;
    playSfx(correct ? 'ok' : 'err', soundFx);
    onResult(correct);
  };

  return (
    <section aria-label="ฝึกฟังเรื่องสี">
      <div className="flex flex-wrap items-baseline justify-between gap-3 pb-5 mb-6 border-b border-slate-200">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {examTitle || 'ฝึกฟัง: กดฟังเสียงแล้วเลือกสีที่ตรงกัน'}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            ฟังเสียงชื่อสีภาษาอังกฤษ แล้วแตะวงกลมสีที่ได้ยิน
          </p>
        </div>
        {!isExam && typeof score === 'number' && (
          <div className="text-sm font-semibold text-slate-600 tabular-nums whitespace-nowrap">
            คะแนนสะสม <span className="text-blue-600 text-base font-bold ml-1">{score}</span>
          </div>
        )}
      </div>

      <div className="max-w-xl mx-auto text-center">
        <div className="flex flex-col items-center gap-3 mb-8">
          <button
            type="button"
            onClick={handleSpeak}
            className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-base font-bold transition-transform active:scale-95 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Volume2
              className={`w-5 h-5 ${isSpeaking ? 'scale-110' : ''} transition-transform`}
              aria-hidden="true"
            />
            {isSpeaking ? 'กำลังออกเสียง...' : 'ฟังเสียงสีอีกครั้ง'}
          </button>
          <span className="text-xs text-slate-500">
            ความเร็วเสียง: {slowSpeech ? 'ช้า (0.62x)' : 'ปกติ (0.9x)'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {question.options.map((opt) => {
            const isSelected = selectedId === opt.id;
            const isTarget = opt.id === question.target.id;

            let cardStyle =
              'border-slate-200 bg-white hover:border-slate-400 hover:-translate-y-0.5';
            if (answered) {
              if (isTarget) {
                cardStyle = 'border-emerald-500 bg-emerald-50/70';
              } else if (isSelected && !isTarget) {
                cardStyle = 'border-red-500 bg-red-50/70';
              } else {
                cardStyle = 'border-slate-200 bg-slate-50/60 opacity-60';
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={answered}
                onClick={() => handleChoice(opt.id)}
                aria-label={answered ? `${opt.en} (${opt.th})` : 'เลือกสีนี้'}
                className={`flex flex-col items-center justify-center gap-3 p-6 rounded-2xl border-2 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  answered ? 'cursor-default' : 'cursor-pointer active:scale-95'
                } ${cardStyle}`}
              >
                <div
                  className={`w-22 h-22 sm:w-24 sm:h-24 rounded-full flex items-center justify-center text-2xl ${
                    opt.needsBorder
                      ? 'border-2 border-slate-300 shadow-inner'
                      : 'border border-black/10 shadow-sm'
                  }`}
                  style={{ backgroundColor: opt.hex }}
                >
                  {answered && isTarget && (
                    <span role="img" aria-hidden="true">
                      {opt.emoji}
                    </span>
                  )}
                </div>

                {answered && (
                  <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                    {isTarget && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                    )}
                    {isSelected && !isTarget && (
                      <XCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                    )}
                    <span className="font-display">{opt.en}</span>
                    <span className="text-slate-500 font-normal">({opt.th})</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="min-h-[84px] mt-6 flex flex-col items-center justify-center gap-3">
          {answered && (
            <>
              <div
                role="status"
                className={`inline-flex items-center gap-2 text-base font-bold ${
                  isRight ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {isRight ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>
                      เก่งมาก! สีนี้คือ {question.target.en} ({question.target.th})
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>
                      ยังไม่ถูกนะ คำตอบที่ถูกต้องคือ {question.target.en} ({question.target.th})
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-transform active:scale-95 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              >
                ข้อถัดไป
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
