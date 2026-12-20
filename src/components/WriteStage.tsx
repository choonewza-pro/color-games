import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eraser,
  Lightbulb,
  PenTool,
  RotateCcw,
  Type,
  Undo2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { PracticeQuestion, WriteSubMode } from '../data/colors';
import { playSfx, speakWord } from '../utils/audio';

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  color: string;
  width: number;
  points: Point[];
}

interface WriteStageProps {
  question: PracticeQuestion;
  subMode: WriteSubMode;
  onSubModeChange?: (mode: WriteSubMode) => void;
  slowSpeech: boolean;
  showThai: boolean;
  soundFx: boolean;
  score?: number;
  isExam?: boolean;
  examTitle?: string;
  onResult: (isCorrect: boolean) => void;
  onNext: () => void;
}

const CANVAS_WIDTH = 560;
const CANVAS_HEIGHT = 230;

export function WriteStage({
  question,
  subMode,
  onSubModeChange,
  slowSpeech,
  showThai,
  soundFx,
  score,
  isExam = false,
  examTitle,
  onResult,
  onNext,
}: WriteStageProps) {
  const effectiveMode: WriteSubMode = isExam ? 'spell' : subMode;

  // --- Trace Canvas State ---
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const [strokeCount, setStrokeCount] = useState(0);
  const [penColor, setPenColor] = useState<string>(question.target.inkHex);
  const [penWidth, setPenWidth] = useState<number>(10);
  const [uppercaseGuide, setUppercaseGuide] = useState<boolean>(false);
  const [traceStatus, setTraceStatus] = useState<'idle' | 'too-short' | 'done'>('idle');

  // --- Spell State ---
  const targetLetters = question.target.en.toUpperCase().split('');
  const [filledTileIds, setFilledTileIds] = useState<(string | null)[]>(() =>
    Array(targetLetters.length).fill(null)
  );
  const [spellStatus, setSpellStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  // Reset states when question changes
  useEffect(() => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    setPenColor(question.target.inkHex);
    setTraceStatus('idle');

    setFilledTileIds(Array(question.target.en.length).fill(null));
    setSpellStatus('idle');
  }, [question.id, question.target.en.length, question.target.inkHex]);

  // --- Canvas Rendering ---
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    if (
      canvas.width !== CANVAS_WIDTH * dpr ||
      canvas.height !== CANVAS_HEIGHT * dpr
    ) {
      canvas.width = CANVAS_WIDTH * dpr;
      canvas.height = CANVAS_HEIGHT * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Warm paper background
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Handwriting ruled lines
    const topY = 56;
    const midY = 118;
    const baseY = 178;

    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#e2e8f0';
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(24, topY);
    ctx.lineTo(CANVAS_WIDTH - 24, topY);
    ctx.moveTo(24, baseY);
    ctx.lineTo(CANVAS_WIDTH - 24, baseY);
    ctx.stroke();

    // Dashed midline
    ctx.strokeStyle = '#cbd5e1';
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(24, midY);
    ctx.lineTo(CANVAS_WIDTH - 24, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Ghosted guide letters
    const guideText = uppercaseGuide
      ? question.target.en.toUpperCase()
      : question.target.en;
    const fontSize = guideText.length >= 6 ? 106 : 122;
    ctx.font = `700 ${fontSize}px 'Outfit', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    // Soft fill + dashed outline
    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.fillText(guideText, CANVAS_WIDTH / 2, baseY - 2);

    ctx.strokeStyle = 'rgba(100, 116, 139, 0.42)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.strokeText(guideText, CANVAS_WIDTH / 2, baseY - 2);
    ctx.setLineDash([]);

    // Draw user strokes
    const allStrokes = activeStrokeRef.current
      ? [...strokesRef.current, activeStrokeRef.current]
      : strokesRef.current;

    for (const stroke of allStrokes) {
      if (stroke.points.length === 0) continue;
      ctx.strokeStyle = stroke.color;
      ctx.fillStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (stroke.points.length === 1) {
        ctx.beginPath();
        ctx.arc(
          stroke.points[0].x,
          stroke.points[0].y,
          stroke.width / 2,
          0,
          Math.PI * 2
        );
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
        for (let i = 1; i < stroke.points.length - 1; i += 1) {
          const midX = (stroke.points[i].x + stroke.points[i + 1].x) / 2;
          const midY = (stroke.points[i].y + stroke.points[i + 1].y) / 2;
          ctx.quadraticCurveTo(
            stroke.points[i].x,
            stroke.points[i].y,
            midX,
            midY
          );
        }
        const last = stroke.points[stroke.points.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      }
    }

    ctx.restore();
  }, [question.target.en, uppercaseGuide]);

  useEffect(() => {
    if (effectiveMode === 'trace') {
      redrawCanvas();
    }
  }, [effectiveMode, redrawCanvas, strokeCount, question.id]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (traceStatus === 'done') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    activeStrokeRef.current = {
      color: penColor,
      width: penWidth,
      points: [pt],
    };
    if (traceStatus === 'too-short') setTraceStatus('idle');
    redrawCanvas();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    const pt = getCanvasPoint(e);
    activeStrokeRef.current.points.push(pt);
    redrawCanvas();
  };

  const finishStroke = () => {
    if (!activeStrokeRef.current) return;
    strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
    activeStrokeRef.current = null;
    setStrokeCount(strokesRef.current.length);
  };

  const handleUndoStroke = () => {
    if (strokesRef.current.length === 0 || traceStatus === 'done') return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
  };

  const handleClearCanvas = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    setTraceStatus('idle');
    redrawCanvas();
  };

  const handleCompleteTrace = () => {
    if (traceStatus === 'done') return;
    // Calculate total stroke path length to verify genuine tracing effort
    let totalDist = 0;
    for (const s of strokesRef.current) {
      for (let i = 1; i < s.points.length; i += 1) {
        const dx = s.points[i].x - s.points[i - 1].x;
        const dy = s.points[i].y - s.points[i - 1].y;
        totalDist += Math.hypot(dx, dy);
      }
    }
    const minRequired = Math.max(140, question.target.en.length * 45);
    if (totalDist < minRequired) {
      playSfx('err', soundFx);
      setTraceStatus('too-short');
      return;
    }

    setTraceStatus('done');
    playSfx('ok', soundFx);
    speakWord(question.target.en, { slow: slowSpeech });
    onResult(true);
  };

  // --- Spell Mode Handlers ---
  const usedTileSet = new Set(filledTileIds.filter((id): id is string => Boolean(id)));
  const isAllFilled = filledTileIds.every((id) => id !== null);
  const currentSpelledWord = filledTileIds
    .map((id) => question.tiles.find((t) => t.id === id)?.char ?? '')
    .join('');

  const handlePickTile = (tileId: string) => {
    if (spellStatus === 'correct' || (isExam && spellStatus !== 'idle')) return;
    if (usedTileSet.has(tileId)) return;

    const emptyIdx = filledTileIds.findIndex((slot) => slot === null);
    if (emptyIdx === -1) return;

    playSfx('tap', soundFx);
    const nextSlots = [...filledTileIds];
    nextSlots[emptyIdx] = tileId;
    setFilledTileIds(nextSlots);

    if (spellStatus === 'wrong') {
      setSpellStatus('idle');
    }

    // Auto-check in Practice mode once all slots are filled
    if (!isExam && nextSlots.every((slot) => slot !== null)) {
      const formed = nextSlots
        .map((id) => question.tiles.find((t) => t.id === id)?.char ?? '')
        .join('');
      if (formed === question.target.en.toUpperCase()) {
        setSpellStatus('correct');
        playSfx('ok', soundFx);
        speakWord(question.target.en, { slow: slowSpeech });
        onResult(true);
      } else {
        setSpellStatus('wrong');
        playSfx('err', soundFx);
      }
    }
  };

  const handleRemoveSlot = (slotIdx: number) => {
    if (spellStatus === 'correct' || (isExam && spellStatus !== 'idle')) return;
    if (!filledTileIds[slotIdx]) return;

    playSfx('tap', soundFx);
    const nextSlots = [...filledTileIds];
    nextSlots[slotIdx] = null;
    setFilledTileIds(nextSlots);
    if (spellStatus === 'wrong') {
      setSpellStatus('idle');
    }
  };

  const handleResetSpell = () => {
    if (spellStatus === 'correct' || (isExam && spellStatus !== 'idle')) return;
    setFilledTileIds(Array(targetLetters.length).fill(null));
    setSpellStatus('idle');
  };

  const handleHint = () => {
    if (isExam || spellStatus === 'correct') return;
    // Find first slot that is empty or has the wrong letter
    const targetUpper = question.target.en.toUpperCase();
    const mismatchIdx = filledTileIds.findIndex((id, idx) => {
      if (!id) return true;
      const tile = question.tiles.find((t) => t.id === id);
      return tile?.char !== targetUpper[idx];
    });
    if (mismatchIdx === -1) return;

    const neededChar = targetUpper[mismatchIdx];
    // Find an unused tile with neededChar, or steal from a later wrong slot
    const currentlyUsed = new Set(filledTileIds.filter((id): id is string => Boolean(id)));
    let chosenTile = question.tiles.find(
      (t) => t.char === neededChar && !currentlyUsed.has(t.id)
    );

    const nextSlots = [...filledTileIds];
    if (!chosenTile) {
      // Find where a matching tile is sitting in a wrong position
      const donorIdx = nextSlots.findIndex((id, idx) => {
        if (!id || idx === mismatchIdx) return false;
        const t = question.tiles.find((tile) => tile.id === id);
        return t?.char === neededChar && targetUpper[idx] !== neededChar;
      });
      if (donorIdx !== -1) {
        const donorId = nextSlots[donorIdx];
        nextSlots[donorIdx] = null;
        chosenTile = question.tiles.find((t) => t.id === donorId);
      }
    }

    if (!chosenTile) return;
    nextSlots[mismatchIdx] = chosenTile.id;
    playSfx('tap', soundFx);
    setFilledTileIds(nextSlots);
    setSpellStatus('idle');

    if (nextSlots.every((slot) => slot !== null)) {
      const formed = nextSlots
        .map((id) => question.tiles.find((t) => t.id === id)?.char ?? '')
        .join('');
      if (formed === targetUpper) {
        setSpellStatus('correct');
        playSfx('ok', soundFx);
        speakWord(question.target.en, { slow: slowSpeech });
        onResult(true);
      }
    }
  };

  const handleSubmitExamSpell = () => {
    if (!isExam || spellStatus !== 'idle' || !isAllFilled) return;
    const isRight = currentSpelledWord === question.target.en.toUpperCase();
    setSpellStatus(isRight ? 'correct' : 'wrong');
    playSfx(isRight ? 'ok' : 'err', soundFx);
    if (isRight) {
      speakWord(question.target.en, { slow: slowSpeech });
    }
    onResult(isRight);
  };

  // Keyboard support for Spell mode
  useEffect(() => {
    if (effectiveMode !== 'spell') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (spellStatus === 'correct' || (isExam && spellStatus !== 'idle')) return;

      if (e.key === 'Backspace') {
        const lastFilled = [...filledTileIds]
          .map((val, idx) => (val ? idx : -1))
          .filter((idx) => idx !== -1)
          .pop();
        if (lastFilled !== undefined) {
          handleRemoveSlot(lastFilled);
        }
        return;
      }

      if (e.key === 'Enter' && isExam && isAllFilled) {
        handleSubmitExamSpell();
        return;
      }

      if (/^[a-zA-Z]$/.test(e.key)) {
        const upper = e.key.toUpperCase();
        const used = new Set(filledTileIds.filter((id): id is string => Boolean(id)));
        const availableTile = question.tiles.find(
          (t) => t.char === upper && !used.has(t.id)
        );
        if (availableTile) {
          handlePickTile(availableTile.id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const penSwatches = [
    { label: 'สีตามโจทย์', value: question.target.inkHex },
    { label: 'สีกรมท่า', value: '#1e293b' },
    { label: 'สีน้ำเงิน', value: '#2563eb' },
  ].filter(
    (item, idx, arr) => arr.findIndex((x) => x.value === item.value) === idx
  );

  return (
    <section aria-label="ฝึกเขียนและสะกดคำเรื่องสี">
      <div className="flex flex-wrap items-baseline justify-between gap-3 pb-5 mb-6 border-b border-slate-200">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {examTitle ||
              (effectiveMode === 'trace'
                ? 'ฝึกเขียน: คัดลายมือตามรอยประ'
                : 'ฝึกเขียน: เรียงตัวอักษรสะกดคำศัพท์สี')}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {effectiveMode === 'trace'
              ? 'ใช้นิ้วหรือเมาส์ลากเส้นตามรอยประเพื่อฝึกเขียนชื่อสีภาษาอังกฤษ'
              : 'แตะตัวอักษรด้านล่างเพื่อเรียงเป็นชื่อสีให้ถูกต้อง (กดที่ช่องคำตอบเพื่อนำตัวอักษรออก)'}
          </p>
        </div>
        {!isExam && typeof score === 'number' && (
          <div className="text-sm font-semibold text-slate-600 tabular-nums whitespace-nowrap">
            คะแนนสะสม <span className="text-blue-600 text-base font-bold ml-1">{score}</span>
          </div>
        )}
      </div>

      {/* Sub-mode switcher (Practice only) */}
      {!isExam && onSubModeChange && (
        <div className="flex justify-center mb-6">
          <div
            role="tablist"
            aria-label="เลือกรูปแบบการฝึกเขียน"
            className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200"
          >
            <button
              type="button"
              role="tab"
              aria-selected={effectiveMode === 'trace'}
              onClick={() => onSubModeChange('trace')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                effectiveMode === 'trace'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PenTool className="w-4 h-4" aria-hidden="true" />
              คัดลายมือ
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={effectiveMode === 'spell'}
              onClick={() => onSubModeChange('spell')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                effectiveMode === 'spell'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Type className="w-4 h-4" aria-hidden="true" />
              สะกดคำ
            </button>
          </div>
        </div>
      )}

      {/* Color Target Header */}
      <div className="flex flex-wrap items-center justify-center gap-4 mb-6">
        <div
          className={`w-20 h-20 rounded-full flex items-center justify-center text-3xl shrink-0 ${
            question.target.needsBorder
              ? 'border-2 border-slate-300 shadow-inner'
              : 'border border-black/10 shadow-sm'
          }`}
          style={{ backgroundColor: question.target.hex }}
        >
          <span role="img" aria-hidden="true">
            {question.target.emoji}
          </span>
        </div>

        <div className="text-left">
          {effectiveMode === 'trace' && (
            <div className="font-display text-2xl font-bold text-slate-900">
              {uppercaseGuide ? question.target.en.toUpperCase() : question.target.en}
            </div>
          )}
          {!isExam && showThai && (
            <div className="text-base font-semibold text-slate-700">
              {question.target.th}
              <span className="text-slate-400 mx-1.5">·</span>
              <span className="text-slate-500 text-sm">{question.target.phoneticTh}</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => speakWord(question.target.en, { slow: slowSpeech })}
            className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer whitespace-nowrap"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            ฟังเสียงคำนี้
          </button>
        </div>
      </div>

      {/* TRACE MODE */}
      {effectiveMode === 'trace' ? (
        <div className="max-w-2xl mx-auto">
          {/* Canvas Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3 px-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">สีปากกา:</span>
              {penSwatches.map((swatch) => (
                <button
                  key={swatch.value}
                  type="button"
                  title={swatch.label}
                  aria-label={swatch.label}
                  onClick={() => setPenColor(swatch.value)}
                  className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                    penColor === swatch.value
                      ? 'border-slate-900 scale-110'
                      : 'border-white ring-1 ring-slate-300'
                  }`}
                  style={{ backgroundColor: swatch.value }}
                />
              ))}

              <span className="text-slate-300 mx-1">|</span>

              <button
                type="button"
                onClick={() => setPenWidth((w) => (w === 10 ? 15 : 10))}
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                เส้น: {penWidth === 10 ? 'ปกติ' : 'หนา'}
              </button>

              <button
                type="button"
                onClick={() => setUppercaseGuide((u) => !u)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                {uppercaseGuide ? 'ตัวพิมพ์ใหญ่ (ABC)' : 'ตัวพิมพ์ปกติ (Abc)'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={strokeCount === 0 || traceStatus === 'done'}
                onClick={handleUndoStroke}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
              >
                <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                ย้อนกลับ
              </button>
              <button
                type="button"
                disabled={strokeCount === 0}
                onClick={handleClearCanvas}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
              >
                <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                ล้างกระดาน
              </button>
            </div>
          </div>

          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className="w-full max-w-[560px] mx-auto block rounded-2xl border-2 border-slate-300 bg-[#fffdf7] touch-none cursor-crosshair select-none"
            style={{ aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}` }}
          />

          <div className="mt-6 flex flex-col items-center gap-3 min-h-[76px]">
            {traceStatus === 'too-short' && (
              <p className="text-sm font-semibold text-amber-700">
                ลองลากเส้นตามรอยประให้ครบตัวอักษรก่อนนะ
              </p>
            )}

            {traceStatus === 'done' ? (
              <>
                <div
                  role="status"
                  className="inline-flex items-center gap-2 text-base font-bold text-emerald-700"
                >
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>
                    คัดสวยมาก! คำนี้คือ {question.target.en} ({question.target.th})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onNext}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  คำถัดไป
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleCompleteTrace}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                คัดเสร็จแล้ว ตรวจผลงาน
              </button>
            )}
          </div>
        </div>
      ) : (
        /* SPELL MODE */
        <div className="max-w-xl mx-auto text-center">
          {/* Answer Slots */}
          <div
            className="flex flex-wrap items-center justify-center gap-2.5 my-6"
            aria-label="ช่องคำตอบการสะกดคำ"
          >
            {filledTileIds.map((tileId, idx) => {
              const char = tileId
                ? question.tiles.find((t) => t.id === tileId)?.char ?? ''
                : '';

              let slotStyle = 'border-slate-300 bg-slate-50 text-slate-400';
              if (spellStatus === 'correct') {
                slotStyle = 'border-emerald-500 bg-emerald-50 text-emerald-800';
              } else if (spellStatus === 'wrong') {
                slotStyle = 'border-red-400 bg-red-50 text-red-700';
              } else if (tileId) {
                slotStyle =
                  'border-blue-500 bg-blue-50 text-blue-800 hover:border-blue-700';
              }

              return (
                <button
                  key={`slot-${idx}`}
                  type="button"
                  disabled={!tileId || spellStatus === 'correct' || (isExam && spellStatus !== 'idle')}
                  onClick={() => handleRemoveSlot(idx)}
                  aria-label={
                    char ? `นำตัวอักษร ${char} ออกจากช่องที่ ${idx + 1}` : `ช่องว่างที่ ${idx + 1}`
                  }
                  className={`w-13 h-15 sm:w-14 sm:h-16 rounded-xl border-2 font-display text-2xl sm:text-3xl font-bold flex items-center justify-center transition-all ${
                    tileId && spellStatus !== 'correct' && !(isExam && spellStatus !== 'idle')
                      ? 'cursor-pointer active:scale-95'
                      : 'cursor-default'
                  } ${slotStyle}`}
                >
                  {char}
                </button>
              );
            })}
          </div>

          {/* Letter Bank */}
          <div
            className="flex flex-wrap items-center justify-center gap-2.5 my-6"
            aria-label="ตัวอักษรสำหรับเลือกสะกด"
          >
            {question.tiles.map((tile) => {
              const isUsed = usedTileSet.has(tile.id);
              const disabled =
                isUsed ||
                spellStatus === 'correct' ||
                (isExam && spellStatus !== 'idle');

              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => handlePickTile(tile.id)}
                  className={`w-13 h-14 sm:w-14 sm:h-15 rounded-xl font-display text-2xl font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    isUsed
                      ? 'bg-slate-100 text-slate-300 border border-slate-200 cursor-default'
                      : 'bg-white text-slate-900 border-2 border-slate-300 hover:border-blue-500 hover:text-blue-700 hover:-translate-y-0.5 active:scale-95 cursor-pointer shadow-xs'
                  }`}
                >
                  {tile.char}
                </button>
              );
            })}
          </div>

          {/* Utility Buttons */}
          {spellStatus !== 'correct' && !(isExam && spellStatus !== 'idle') && (
            <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
              <button
                type="button"
                onClick={handleResetSpell}
                disabled={filledTileIds.every((id) => id === null)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-sm font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                ล้างตัวอักษร
              </button>

              {!isExam && (
                <button
                  type="button"
                  onClick={handleHint}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-sm font-semibold text-amber-800 cursor-pointer whitespace-nowrap"
                >
                  <Lightbulb className="w-4 h-4" aria-hidden="true" />
                  ขอคำใบ้ 1 ตัว
                </button>
              )}

              {isExam && (
                <button
                  type="button"
                  disabled={!isAllFilled}
                  onClick={handleSubmitExamSpell}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-sm font-bold transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  ส่งคำตอบ
                </button>
              )}
            </div>
          )}

          {/* Feedback & Next */}
          <div className="min-h-[84px] mt-6 flex flex-col items-center justify-center gap-3">
            {spellStatus === 'correct' && (
              <>
                <div
                  role="status"
                  className="inline-flex items-center gap-2 text-base font-bold text-emerald-700"
                >
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>
                    สะกดถูกต้อง! {question.target.en.toUpperCase()} ({question.target.th})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onNext}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  ข้อถัดไป
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </>
            )}

            {spellStatus === 'wrong' && (
              <>
                <div
                  role="status"
                  className="inline-flex items-center gap-2 text-base font-bold text-red-700"
                >
                  <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>
                    {isExam
                      ? `ยังไม่ถูกต้อง คำตอบที่ถูกคือ ${question.target.en.toUpperCase()} (${question.target.th})`
                      : 'ยังเรียงไม่ถูกนะ แตะที่ช่องตัวอักษรเพื่อแก้ หรือกดขอคำใบ้ได้เลย'}
                  </span>
                </div>
                {isExam && (
                  <button
                    type="button"
                    onClick={onNext}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
                  >
                    ข้อถัดไป
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
