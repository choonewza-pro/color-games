import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Mic,
  MicOff,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { matchSpokenColor, PracticeQuestion } from '../data/colors';
import {
  BrowserSpeechRecognition,
  getSpeechRecognitionCtor,
  playSfx,
  speakWord,
  stopSpeaking,
} from '../utils/audio';

interface SpeakStageProps {
  question: PracticeQuestion;
  slowSpeech: boolean;
  showThai: boolean;
  soundFx: boolean;
  score?: number;
  isExam?: boolean;
  examTitle?: string;
  onResult: (isCorrect: boolean) => void;
  onNext: () => void;
}

export function SpeakStage({
  question,
  slowSpeech,
  showThai,
  soundFx,
  score,
  isExam = false,
  examTitle,
  onResult,
  onNext,
}: SpeakStageProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState<string>('');
  const [micError, setMicError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const SpeechRecognitionCtor = getSpeechRecognitionCtor();
  const isMicSupported = Boolean(SpeechRecognitionCtor);
  const answered = outcome !== 'idle';

  const stopRecognition = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  useEffect(() => {
    stopRecognition();
    setTranscript('');
    setMicError(null);
    setOutcome('idle');
    return () => {
      stopRecognition();
      stopSpeaking();
    };
  }, [question.id]);

  const commitResult = (isCorrect: boolean) => {
    if (answered) return;
    stopRecognition();
    setOutcome(isCorrect ? 'correct' : 'wrong');
    playSfx(isCorrect ? 'ok' : 'err', soundFx);
    onResult(isCorrect);
  };

  const handleStartListening = () => {
    if (!SpeechRecognitionCtor || answered) return;

    if (isListening) {
      stopRecognition();
      return;
    }

    stopSpeaking();
    setMicError(null);
    setTranscript('');

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        const alternatives: string[] = [];
        const firstResult = event.results[0];
        if (firstResult) {
          for (let i = 0; i < 3; i += 1) {
            if (firstResult[i]?.transcript) {
              alternatives.push(firstResult[i].transcript);
            }
          }
        }

        const primaryText = alternatives[0] || '';
        setTranscript(primaryText);
        setIsListening(false);
        recognitionRef.current = null;

        const matched = alternatives.some((alt) =>
          matchSpokenColor(alt, question.target)
        );

        if (matched) {
          commitResult(true);
        } else if (isExam) {
          commitResult(false);
        } else {
          // In practice mode, let the child hear feedback and retry or advance
          playSfx('err', soundFx);
          setMicError(
            `ได้ยินว่า "${primaryText}" ลองออกเสียง "${question.target.en}" ชัดๆ อีกครั้ง หรือให้ครูกดให้คะแนนด้านล่างได้`
          );
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        recognitionRef.current = null;
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMicError(
            'ไม่ได้รับสิทธิ์ใช้งานไมโครโฟน กรุณาอนุญาตไมโครโฟน หรือใช้ปุ่มประเมินสำหรับครูด้านล่าง'
          );
        } else if (event.error === 'no-speech') {
          setMicError('ไม่ได้ยินเสียงพูด ลองกดปุ่มไมโครโฟนแล้วพูดใหม่อีกครั้ง');
        } else {
          setMicError(
            'ไม่สามารถรับเสียงจากไมโครโฟนได้ในขณะนี้ สามารถใช้ปุ่มประเมินสำหรับครูด้านล่างแทนได้'
          );
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setMicError('เบราว์เซอร์ไม่สามารถเปิดไมโครโฟนได้ ใช้ปุ่มประเมินสำหรับครูด้านล่างแทนได้');
    }
  };

  return (
    <section aria-label="ฝึกพูดเรื่องสี">
      <div className="flex flex-wrap items-baseline justify-between gap-3 pb-5 mb-6 border-b border-slate-200">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {examTitle || 'ฝึกพูด: ดูสีแล้วพูดชื่อสีเป็นภาษาอังกฤษ'}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            กดปุ่มไมโครโฟนแล้วออกเสียงชื่อสีเป็นภาษาอังกฤษให้ชัดเจน
          </p>
        </div>
        {!isExam && typeof score === 'number' && (
          <div className="text-sm font-semibold text-slate-600 tabular-nums whitespace-nowrap">
            คะแนนสะสม <span className="text-blue-600 text-base font-bold ml-1">{score}</span>
          </div>
        )}
      </div>

      <div className="max-w-xl mx-auto text-center">
        {/* Visual Color Prompt */}
        <div className="flex flex-col items-center mb-6">
          <div
            className={`w-36 h-36 sm:w-40 sm:h-40 rounded-full flex items-center justify-center text-5xl mb-4 ${
              question.target.needsBorder
                ? 'border-2 border-slate-300 shadow-inner'
                : 'border border-black/10 shadow-md'
            }`}
            style={{ backgroundColor: question.target.hex }}
          >
            <span role="img" aria-hidden="true">
              {question.target.emoji}
            </span>
          </div>

          {!isExam && showThai && (
            <div className="text-base font-semibold text-slate-600">
              {question.target.th}
              <span className="text-slate-400 mx-2">·</span>
              <span className="text-slate-500">ออกเสียงว่า &ldquo;{question.target.phoneticTh}&rdquo;</span>
            </div>
          )}

          {!isExam && (
            <button
              type="button"
              onClick={() => speakWord(question.target.en, { slow: slowSpeech })}
              className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-4 h-4" aria-hidden="true" />
              ฟังตัวอย่างการออกเสียง
            </button>
          )}
        </div>

        {/* Microphone Action */}
        <div className="flex flex-col items-center gap-3 my-6">
          {isMicSupported ? (
            <div className="relative inline-flex items-center justify-center">
              {isListening && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-2xl bg-red-500/30 animate-mic-ring pointer-events-none"
                />
              )}
              <button
                type="button"
                disabled={answered}
                onClick={handleStartListening}
                className={`relative inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl text-base font-bold text-white transition-transform active:scale-95 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  answered
                    ? 'bg-slate-300 cursor-default'
                    : isListening
                      ? 'bg-red-600 hover:bg-red-700 cursor-pointer'
                      : 'bg-blue-600 hover:bg-blue-700 cursor-pointer'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-5 h-5" aria-hidden="true" />
                    กำลังฟัง... (กดเพื่อหยุด)
                  </>
                ) : (
                  <>
                    <Mic className="w-5 h-5" aria-hidden="true" />
                    กดเพื่อพูดชื่อสี
                  </>
                )}
              </button>
            </div>
          ) : (
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 max-w-md">
              เบราว์เซอร์นี้ไม่รองรับการตรวจเสียงพูดอัตโนมัติ กรุณาให้ครูหรือผู้ปกครองกดให้คะแนนด้านล่าง
            </p>
          )}

          {transcript && (
            <p className="text-sm text-slate-600">
              เสียงที่ได้ยิน:{' '}
              <span className="font-display font-bold text-slate-900">
                &ldquo;{transcript}&rdquo;
              </span>
            </p>
          )}

          {micError && !answered && (
            <p className="text-sm text-amber-700 max-w-md">{micError}</p>
          )}
        </div>

        {/* Feedback & Next */}
        {answered && (
          <div className="my-6 flex flex-col items-center gap-3">
            <div
              role="status"
              className={`inline-flex items-center gap-2 text-base font-bold ${
                outcome === 'correct' ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {outcome === 'correct' ? (
                <>
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>
                    ยอดเยี่ยม! ออกเสียง {question.target.en} ({question.target.th}) ได้ถูกต้อง
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>
                    คำตอบที่ถูกต้องคือ {question.target.en} ({question.target.th})
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-3">
              {!isExam && outcome === 'wrong' && (
                <button
                  type="button"
                  onClick={() => {
                    setOutcome('idle');
                    setTranscript('');
                    setMicError(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  ลองพูดอีกครั้ง
                </button>
              )}

              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
              >
                ข้อถัดไป
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Teacher / Parent Manual Assessment Bar */}
        {!answered && (
          <div className="mt-8 pt-6 border-t border-dashed border-slate-200">
            <p className="text-xs font-semibold text-slate-500 mb-3">
              สำหรับครูหรือผู้ปกครองประเมินการพูดด้วยตนเอง (เฉลย: {question.target.en})
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => commitResult(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                พูดถูกต้อง (ผ่าน)
              </button>
              <button
                type="button"
                onClick={() => commitResult(false)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-red-50 hover:border-red-300 hover:text-red-700 text-slate-700 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <XCircle className="w-4 h-4" aria-hidden="true" />
                ยังไม่ถูกต้อง
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
