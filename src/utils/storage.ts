import { ExamRecord, SkillKey } from '../data/colors';

const STORAGE_KEY = 'color_kids_lab_state_v1';

export interface PersistedLabState {
  slowSpeech: boolean;
  showThai: boolean;
  soundFx: boolean;
  scores: Record<SkillKey, number>;
  examHistory: ExamRecord[];
}

export const DEFAULT_PERSISTED_STATE: PersistedLabState = {
  slowSpeech: false,
  showThai: true,
  soundFx: true,
  scores: {
    listen: 0,
    speak: 0,
    read: 0,
    write: 0,
  },
  examHistory: [],
};

export function loadLabState(): PersistedLabState {
  if (typeof window === 'undefined') return DEFAULT_PERSISTED_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedLabState>;
    return {
      slowSpeech: Boolean(parsed.slowSpeech),
      showThai: parsed.showThai !== undefined ? Boolean(parsed.showThai) : true,
      soundFx: parsed.soundFx !== undefined ? Boolean(parsed.soundFx) : true,
      scores: {
        listen: Number(parsed.scores?.listen ?? 0),
        speak: Number(parsed.scores?.speak ?? 0),
        read: Number(parsed.scores?.read ?? 0),
        write: Number(parsed.scores?.write ?? 0),
      },
      examHistory: Array.isArray(parsed.examHistory)
        ? parsed.examHistory.slice(0, 10)
        : [],
    };
  } catch {
    return DEFAULT_PERSISTED_STATE;
  }
}

export function saveLabState(state: PersistedLabState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
