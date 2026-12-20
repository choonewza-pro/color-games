import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardList,
  Printer,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  createExamPlan,
  ExamItem,
  ExamRecord,
  SKILL_META,
  SkillKey,
  SkillResult,
  TabId,
} from '../data/colors';
import { playSfx } from '../utils/audio';
import { ListenStage } from './ListenStage';
import { ReadStage } from './ReadStage';
import { SpeakStage } from './SpeakStage';
import { WriteStage } from './WriteStage';

interface ExamModeProps {
  slowSpeech: boolean;
  showThai: boolean;
  soundFx: boolean;
  history: ExamRecord[];
  onSaveRecord: (record: ExamRecord) => void;
  onClearHistory: () => void;
  onNavigateTab: (tab: TabId) => void;
}

type ExamPhase = 'setup' | 'running' | 'summary';

const SKILLS_ORDER: SkillKey[] = ['listen', 'speak', 'read', 'write'];

function createEmptyResults(perSkill: number): Record<SkillKey, SkillResult> {
  return {
    listen: { correct: 0, total: perSkill },
    speak: { correct: 0, total: perSkill },
    read: { correct: 0, total: perSkill },
    write: { correct: 0, total: perSkill },
  };
}

function getEvaluationSummary(percent: number): {
  title: string;
  subtitle: string;
  toneClass: string;
} {
  if (percent >= 90) {
    return {
      title: 'ยอดเยี่ยมมาก! ผ่านระดับดีเยี่ยม',
      subtitle: 'จำคำศัพท์ ฟัง พูด อ่าน และสะกดเรื่องสีได้อย่างแม่นยำครบทั้ง 4 ทักษะ',
      toneClass: 'text-emerald-700',
    };
  }
  if (percent >= 70) {
    return {
      title: 'เก่งมาก! ผ่านเกณฑ์การประเมิน',
      subtitle: 'มีความเข้าใจเรื่องสีภาษาอังกฤษดีมาก ลองฝึกทบทวนส่วนที่พลาดอีกเล็กน้อย',
      toneClass: 'text-blue-700',
    };
  }
  if (percent >= 50) {
    return {
      title: 'ทำได้ดีมาก กำลังพัฒนาได้ดี',
      subtitle: 'ลองกลับไปฝึกในทักษะที่ได้คะแนนน้อย แล้วกลับมาทำแบบทดสอบใหม่อีกครั้ง',
      toneClass: 'text-amber-700',
    };
  }
  return {
    title: 'เริ่มต้นได้ดี มาฝึกทบทวนกันต่อนะ',
    subtitle: 'แนะนำให้เริ่มจากหน้าเรียนรู้และฝึกทีละทักษะก่อนกลับมาสอบใหม่',
    toneClass: 'text-slate-800',
  };
}

function formatThaiDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('th-TH', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function ExamMode({
  slowSpeech,
  showThai,
  soundFx,
  history,
  onSaveRecord,
  onClearHistory,
  onNavigateTab,
}: ExamModeProps) {
  const [phase, setPhase] = useState<ExamPhase>('setup');
  const [studentName, setStudentName] = useState('');
  const [questionsPerSkill, setQuestionsPerSkill] = useState<2 | 3>(2);
  const [items, setItems] = useState<ExamItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [results, setResults] = useState<Record<SkillKey, SkillResult>>(() =>
    createEmptyResults(2)
  );
  const [completedRecord, setCompletedRecord] = useState<ExamRecord | null>(null);

  const startExam = (perSkill: 2 | 3 = questionsPerSkill) => {
    const plan = createExamPlan(perSkill);
    setItems(plan);
    setCurrentIdx(0);
    setResults(createEmptyResults(perSkill));
    setCompletedRecord(null);
    setPhase('running');
  };

  const handleExamAnswer = (isCorrect: boolean) => {
    const currentItem = items[currentIdx];
    if (!currentItem) return;
    if (isCorrect) {
      setResults((prev) => ({
        ...prev,
        [currentItem.skill]: {
          ...prev[currentItem.skill],
          correct: prev[currentItem.skill].correct + 1,
        },
      }));
    }
  };

  const handleNextStep = () => {
    if (currentIdx + 1 < items.length) {
      setCurrentIdx((idx) => idx + 1);
      return;
    }

    // Finish exam and persist score record
    const totalCorrect = SKILLS_ORDER.reduce(
      (sum, key) => sum + results[key].correct,
      0
    );
    const totalQuestions = items.length;
    const record: ExamRecord = {
      id: `exam-${Date.now()}`,
      studentName: studentName.trim() || 'นักเรียน',
      dateIso: new Date().toISOString(),
      totalCorrect,
      totalQuestions,
      results,
    };
    setCompletedRecord(record);
    onSaveRecord(record);
    setPhase('summary');
    playSfx('fanfare', soundFx);
  };

  // 1. SETUP VIEW
  if (phase === 'setup') {
    return (
      <section aria-label="ตั้งค่าโหมดสอบ 4 ทักษะ">
        <div className="pb-5 mb-6 border-b border-slate-200">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            โหมดสอบวัดผลครบ 4 ทักษะ
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            ประเมินทักษะการฟัง พูด อ่าน และเขียนสะกดคำเรื่องสีภาษาอังกฤษ พร้อมสรุปผลคะแนนแยกตามทักษะ
          </p>
        </div>

        <div className="max-w-xl mx-auto">
          <div className="space-y-6">
            <div>
              <label
                htmlFor="studentNameInput"
                className="block text-sm font-semibold text-slate-700 mb-2"
              >
                ชื่อผู้เข้าสอบ (แสดงบนใบสรุปคะแนน)
              </label>
              <input
                id="studentNameInput"
                type="text"
                maxLength={40}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="เช่น ด.ญ. มะลิ หรือ ห้อง ป.1/2"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-base focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <span className="block text-sm font-semibold text-slate-700 mb-2">
                จำนวนข้อสอบ
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setQuestionsPerSkill(2)}
                  className={`p-4 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                    questionsPerSkill === 2
                      ? 'border-amber-500 bg-amber-50/70'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="font-bold text-slate-900 text-base tabular-nums">
                    ชุดมาตรฐาน · 8 ข้อ
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    ทักษะละ 2 ข้อ (ฟัง 2 · พูด 2 · อ่าน 2 · เขียน 2)
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setQuestionsPerSkill(3)}
                  className={`p-4 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                    questionsPerSkill === 3
                      ? 'border-amber-500 bg-amber-50/70'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="font-bold text-slate-900 text-base tabular-nums">
                    ชุดเต็ม · 12 ข้อ
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    ทักษะละ 3 ข้อ (ฟัง 3 · พูด 3 · อ่าน 3 · เขียน 3)
                  </div>
                </button>
              </div>
            </div>

            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => startExam(questionsPerSkill)}
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-base font-bold transition-transform active:scale-95 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
              >
                <ClipboardList className="w-5 h-5" aria-hidden="true" />
                เริ่มทำข้อสอบ ({questionsPerSkill * 4} ข้อ)
              </button>
            </div>
          </div>

          {/* Exam History */}
          {history.length > 0 && (
            <div className="mt-10 pt-6 border-t border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-800">
                  ประวัติการสอบล่าสุด ({history.length})
                </h3>
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-red-600 cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  ล้างประวัติ
                </button>
              </div>

              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-slate-50/50">
                {history.slice(0, 5).map((rec) => {
                  const pct = Math.round(
                    (rec.totalCorrect / Math.max(1, rec.totalQuestions)) * 100
                  );
                  return (
                    <div
                      key={rec.id}
                      className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
                    >
                      <div>
                        <span className="font-semibold text-slate-900">
                          {rec.studentName}
                        </span>
                        <span className="text-slate-400 mx-2">·</span>
                        <span className="text-xs text-slate-500">
                          {formatThaiDate(rec.dateIso)}
                        </span>
                      </div>
                      <div className="font-bold text-slate-800 tabular-nums">
                        {rec.totalCorrect}/{rec.totalQuestions}{' '}
                        <span className="text-xs font-semibold text-slate-500">
                          ({pct}%)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  // 2. RUNNING EXAM VIEW
  if (phase === 'running' && items[currentIdx]) {
    const currentItem = items[currentIdx];
    const progressPct = Math.round(((currentIdx + 1) / items.length) * 100);
    const meta = SKILL_META[currentItem.skill];
    const examTitle = `ข้อสอบข้อที่ ${currentIdx + 1}/${items.length}: ${meta.labelTh}`;

    return (
      <div>
        <div className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-slate-600 mb-2">
            <div className="tabular-nums">
              ข้อที่ {currentIdx + 1} จาก {items.length}
              <span className="text-slate-300 mx-2">·</span>
              <span className="text-amber-700">{meta.labelTh} ({meta.labelEn})</span>
            </div>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              ยกเลิกการสอบ
            </button>
          </div>
          <div
            className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-amber-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {currentItem.skill === 'listen' && (
          <ListenStage
            question={currentItem.question}
            slowSpeech={slowSpeech}
            soundFx={soundFx}
            isExam
            examTitle={examTitle}
            onResult={handleExamAnswer}
            onNext={handleNextStep}
          />
        )}

        {currentItem.skill === 'speak' && (
          <SpeakStage
            question={currentItem.question}
            slowSpeech={slowSpeech}
            showThai={false}
            soundFx={soundFx}
            isExam
            examTitle={examTitle}
            onResult={handleExamAnswer}
            onNext={handleNextStep}
          />
        )}

        {currentItem.skill === 'read' && (
          <ReadStage
            question={currentItem.question}
            slowSpeech={slowSpeech}
            showThai={false}
            soundFx={soundFx}
            isExam
            examTitle={examTitle}
            onResult={handleExamAnswer}
            onNext={handleNextStep}
          />
        )}

        {currentItem.skill === 'write' && (
          <WriteStage
            question={currentItem.question}
            subMode="spell"
            slowSpeech={slowSpeech}
            showThai={showThai}
            soundFx={soundFx}
            isExam
            examTitle={examTitle}
            onResult={handleExamAnswer}
            onNext={handleNextStep}
          />
        )}
      </div>
    );
  }

  // 3. SUMMARY / SCORE REPORT VIEW
  const record = completedRecord;
  if (!record) return null;

  const totalPct = Math.round(
    (record.totalCorrect / Math.max(1, record.totalQuestions)) * 100
  );
  const evaluation = getEvaluationSummary(totalPct);

  // Identify lowest skill(s) for targeted practice recommendation
  const weakestSkill = SKILLS_ORDER.reduce((lowest, key) => {
    const ratio = record.results[key].correct / Math.max(1, record.results[key].total);
    const lowestRatio =
      record.results[lowest].correct / Math.max(1, record.results[lowest].total);
    return ratio < lowestRatio ? key : lowest;
  }, SKILLS_ORDER[0]);

  const hasWeakSkill =
    record.results[weakestSkill].correct < record.results[weakestSkill].total;

  return (
    <section aria-label="ใบสรุปผลการสอบ">
      <div className="max-w-xl mx-auto">
        <div className="text-center pb-6 border-b border-slate-200">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 mb-3">
            <Award className="w-8 h-8" aria-hidden="true" />
          </div>

          <h2 className={`text-2xl font-bold tracking-tight ${evaluation.toneClass}`}>
            {evaluation.title}
          </h2>
          <p className="text-sm text-slate-600 mt-1">{evaluation.subtitle}</p>

          <div className="mt-5 flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1 text-slate-900">
            <span className="font-display text-5xl font-extrabold tabular-nums">
              {record.totalCorrect}/{record.totalQuestions}
            </span>
            <span className="text-lg font-bold text-slate-500 tabular-nums">
              ({totalPct}%)
            </span>
          </div>

          <div className="mt-2 text-xs text-slate-500">
            ผู้เข้าสอบ: <span className="font-semibold text-slate-700">{record.studentName}</span>
            <span className="mx-2">·</span>
            <span>{formatThaiDate(record.dateIso)}</span>
          </div>
        </div>

        {/* Per-skill breakdown */}
        <div className="my-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-800">สรุปคะแนนรายทักษะ</h3>
          {SKILLS_ORDER.map((skill) => {
            const r = record.results[skill];
            const pct = Math.round((r.correct / Math.max(1, r.total)) * 100);
            const passed = pct >= 50;

            return (
              <div key={skill} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <div className="font-semibold text-slate-800">
                    {SKILL_META[skill].labelTh}{' '}
                    <span className="text-slate-400 font-normal">
                      ({SKILL_META[skill].labelEn})
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-bold tabular-nums text-slate-900">
                    <span>
                      {r.correct} / {r.total}
                    </span>
                    <span className="text-xs font-medium text-slate-500 w-10 text-right">
                      {pct}%
                    </span>
                  </div>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      passed ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Targeted recommendation */}
        {hasWeakSkill ? (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 mb-6 no-print">
            <div className="text-sm text-slate-700">
              แนะนำให้ฝึกเพิ่มเติม:{' '}
              <span className="font-bold text-slate-900">
                {SKILL_META[weakestSkill].labelTh}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab(weakestSkill)}
              className="text-sm font-bold text-blue-600 hover:text-blue-700 cursor-pointer whitespace-nowrap"
            >
              ไปฝึกทักษะนี้ →
            </button>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-sm font-semibold text-emerald-800 mb-6">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>ทำคะแนนเต็มทุกทักษะ ยอดเยี่ยมมาก!</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 no-print">
          <button
            type="button"
            onClick={() => startExam(questionsPerSkill)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            สอบใหม่อีกครั้ง
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            พิมพ์ใบคะแนน
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('learn')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            กลับไปหน้าเรียนรู้
          </button>
        </div>
      </div>
    </section>
  );
}
