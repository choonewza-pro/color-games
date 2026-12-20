/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  Award,
  Gauge,
  Languages,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  createColorQuestion,
  ExamRecord,
  PracticeQuestion,
  SkillKey,
  TabId,
  WriteSubMode,
} from './data/colors';
import { ExamMode } from './components/ExamMode';
import { LearnMode } from './components/LearnMode';
import { ListenStage } from './components/ListenStage';
import { ReadStage } from './components/ReadStage';
import { SpeakStage } from './components/SpeakStage';
import { WriteStage } from './components/WriteStage';
import { stopSpeaking } from './utils/audio';
import { loadLabState, PersistedLabState, saveLabState } from './utils/storage';

const PRACTICE_NAV_ITEMS: { id: Exclude<TabId, 'exam'>; label: string }[] = [
  { id: 'learn', label: 'เรียนรู้' },
  { id: 'listen', label: 'ฝึกฟัง' },
  { id: 'speak', label: 'ฝึกพูด' },
  { id: 'read', label: 'ฝึกอ่าน' },
  { id: 'write', label: 'ฝึกเขียน' },
];

export default function App() {
  const [persisted, setPersisted] = useState<PersistedLabState>(() =>
    loadLabState()
  );
  const [activeTab, setActiveTab] = useState<TabId>('learn');
  const [writeMode, setWriteMode] = useState<WriteSubMode>('trace');
  const [currentQuestion, setCurrentQuestion] = useState<PracticeQuestion>(() =>
    createColorQuestion()
  );

  useEffect(() => {
    saveLabState(persisted);
  }, [persisted]);

  const handleTabChange = (tab: TabId) => {
    stopSpeaking();
    setActiveTab(tab);
    if (tab !== 'learn' && tab !== 'exam') {
      setCurrentQuestion((prev) => createColorQuestion(prev.target.id));
    }
  };

  const handleNextPracticeQuestion = () => {
    stopSpeaking();
    setCurrentQuestion((prev) => createColorQuestion(prev.target.id));
  };

  const handlePracticeResult = (skill: SkillKey, isCorrect: boolean) => {
    if (!isCorrect) return;
    setPersisted((prev) => ({
      ...prev,
      scores: {
        ...prev.scores,
        [skill]: prev.scores[skill] + 1,
      },
    }));
  };

  const handleSaveExamRecord = (record: ExamRecord) => {
    setPersisted((prev) => ({
      ...prev,
      examHistory: [record, ...prev.examHistory].slice(0, 10),
    }));
  };

  const handleClearExamHistory = () => {
    setPersisted((prev) => ({
      ...prev,
      examHistory: [],
    }));
  };

  const handleResetScores = () => {
    setPersisted((prev) => ({
      ...prev,
      scores: { listen: 0, speak: 0, read: 0, write: 0 },
    }));
  };

  const totalPracticeScore =
    persisted.scores.listen +
    persisted.scores.speak +
    persisted.scores.read +
    persisted.scores.write;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Top Bar: Clean 3-zone single-row header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => handleTabChange('learn')}
            className="font-display text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded-md"
          >
            Color Kids Lab
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="เมนูฝึกทักษะเรื่องสี"
            className="hidden md:flex items-center gap-6"
          >
            {PRACTICE_NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded-sm ${
                    isActive
                      ? 'text-blue-600'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[17px] h-0.5 bg-blue-600"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => handleTabChange('exam')}
              aria-current={activeTab === 'exam' ? 'page' : undefined}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
                activeTab === 'exam'
                  ? 'bg-amber-600 text-white'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              <Award className="w-4 h-4" aria-hidden="true" />
              โหมดสอบ
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Tabs */}
      <nav
        aria-label="เมนูฝึกทักษะเรื่องสีบนมือถือ"
        className="md:hidden bg-white border-b border-slate-200 px-4 py-2.5 overflow-x-auto no-print"
      >
        <div className="flex items-center gap-2 min-w-max">
          {PRACTICE_NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content Container */}
      <div className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Workspace Control Bar (Audio, Thai Hint, SFX & Unboxed Score Summary) */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5 no-print">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={persisted.slowSpeech}
              onClick={() =>
                setPersisted((prev) => ({
                  ...prev,
                  slowSpeech: !prev.slowSpeech,
                }))
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                persisted.slowSpeech
                  ? 'bg-blue-50 border-blue-300 text-blue-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              <Gauge className="w-4 h-4" aria-hidden="true" />
              เสียงช้า: {persisted.slowSpeech ? 'เปิด' : 'ปิด'}
            </button>

            <button
              type="button"
              aria-pressed={persisted.showThai}
              onClick={() =>
                setPersisted((prev) => ({
                  ...prev,
                  showThai: !prev.showThai,
                }))
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                persisted.showThai
                  ? 'bg-blue-50 border-blue-300 text-blue-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              <Languages className="w-4 h-4" aria-hidden="true" />
              คำแปลไทย: {persisted.showThai ? 'เปิด' : 'ปิด'}
            </button>

            <button
              type="button"
              aria-pressed={persisted.soundFx}
              onClick={() =>
                setPersisted((prev) => ({
                  ...prev,
                  soundFx: !prev.soundFx,
                }))
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                persisted.soundFx
                  ? 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  : 'bg-slate-100 border-slate-200 text-slate-500'
              }`}
            >
              {persisted.soundFx ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              )}
              เสียงเอฟเฟกต์: {persisted.soundFx ? 'เปิด' : 'ปิด'}
            </button>
          </div>

          {/* Unboxed Clean Practice Score Summary */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-500 tabular-nums">
            <span>
              ฟัง <strong className="text-slate-800">{persisted.scores.listen}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              พูด <strong className="text-slate-800">{persisted.scores.speak}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              อ่าน <strong className="text-slate-800">{persisted.scores.read}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              เขียน <strong className="text-slate-800">{persisted.scores.write}</strong>
            </span>
            {totalPracticeScore > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={handleResetScores}
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 font-medium cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  รีเซ็ตคะแนน
                </button>
              </>
            )}
          </div>
        </div>

        {/* Main Interactive Stage */}
        <main className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs min-h-[480px]">
          {activeTab === 'learn' && (
            <LearnMode
              slowSpeech={persisted.slowSpeech}
              showThai={persisted.showThai}
              soundFx={persisted.soundFx}
            />
          )}

          {activeTab === 'listen' && (
            <ListenStage
              question={currentQuestion}
              slowSpeech={persisted.slowSpeech}
              soundFx={persisted.soundFx}
              score={persisted.scores.listen}
              onResult={(ok) => handlePracticeResult('listen', ok)}
              onNext={handleNextPracticeQuestion}
            />
          )}

          {activeTab === 'speak' && (
            <SpeakStage
              question={currentQuestion}
              slowSpeech={persisted.slowSpeech}
              showThai={persisted.showThai}
              soundFx={persisted.soundFx}
              score={persisted.scores.speak}
              onResult={(ok) => handlePracticeResult('speak', ok)}
              onNext={handleNextPracticeQuestion}
            />
          )}

          {activeTab === 'read' && (
            <ReadStage
              question={currentQuestion}
              slowSpeech={persisted.slowSpeech}
              showThai={persisted.showThai}
              soundFx={persisted.soundFx}
              score={persisted.scores.read}
              onResult={(ok) => handlePracticeResult('read', ok)}
              onNext={handleNextPracticeQuestion}
            />
          )}

          {activeTab === 'write' && (
            <WriteStage
              question={currentQuestion}
              subMode={writeMode}
              onSubModeChange={setWriteMode}
              slowSpeech={persisted.slowSpeech}
              showThai={persisted.showThai}
              soundFx={persisted.soundFx}
              score={persisted.scores.write}
              onResult={(ok) => handlePracticeResult('write', ok)}
              onNext={handleNextPracticeQuestion}
            />
          )}

          {activeTab === 'exam' && (
            <ExamMode
              slowSpeech={persisted.slowSpeech}
              showThai={persisted.showThai}
              soundFx={persisted.soundFx}
              history={persisted.examHistory}
              onSaveRecord={handleSaveExamRecord}
              onClearHistory={handleClearExamHistory}
              onNavigateTab={handleTabChange}
            />
          )}
        </main>
      </div>

      {/* Quiet Footer */}
      <footer className="max-w-5xl w-full mx-auto px-4 sm:px-6 pb-8 pt-2 text-center text-xs text-slate-400 no-print">
        Color Kids Lab · สื่อการเรียนรู้และประเมินผลคำศัพท์เรื่องสีภาษาอังกฤษ ครบ 4 ทักษะ (ฟัง · พูด · อ่าน · เขียน)
      </footer>
    </div>
  );
}
