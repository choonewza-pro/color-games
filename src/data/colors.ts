export type TabId = 'learn' | 'listen' | 'speak' | 'read' | 'write' | 'exam';
export type SkillKey = 'listen' | 'speak' | 'read' | 'write';
export type WriteSubMode = 'trace' | 'spell';

export interface ColorItem {
  id: string;
  en: string;
  th: string;
  phoneticTh: string;
  hex: string;
  inkHex: string;
  needsBorder?: boolean;
  emoji: string;
  exampleEn: string;
  homophones: string[];
}

export interface LetterTile {
  id: string;
  char: string;
  used: boolean;
}

export interface PracticeQuestion {
  id: string;
  target: ColorItem;
  options: ColorItem[];
  tiles: LetterTile[];
}

export interface ExamItem {
  index: number;
  skill: SkillKey;
  question: PracticeQuestion;
}

export interface SkillResult {
  correct: number;
  total: number;
}

export interface ExamRecord {
  id: string;
  studentName: string;
  dateIso: string;
  totalCorrect: number;
  totalQuestions: number;
  results: Record<SkillKey, SkillResult>;
}

export const COLORS: ColorItem[] = [
  {
    id: 'red',
    en: 'Red',
    th: 'สีแดง',
    phoneticTh: 'เรด',
    hex: '#ef4444',
    inkHex: '#dc2626',
    emoji: '🍎',
    exampleEn: 'Red apple',
    homophones: ['red', 'read', 'led', 'bread', 'bed'],
  },
  {
    id: 'blue',
    en: 'Blue',
    th: 'สีน้ำเงิน',
    phoneticTh: 'บลู',
    hex: '#3b82f6',
    inkHex: '#2563eb',
    emoji: '🐳',
    exampleEn: 'Blue whale',
    homophones: ['blue', 'blew', 'flu', 'boo', 'brew'],
  },
  {
    id: 'yellow',
    en: 'Yellow',
    th: 'สีเหลือง',
    phoneticTh: 'เยล-โล',
    hex: '#facc15',
    inkHex: '#ca8a04',
    emoji: '🍌',
    exampleEn: 'Yellow banana',
    homophones: ['yellow', 'jello', 'hello', 'yell'],
  },
  {
    id: 'green',
    en: 'Green',
    th: 'สีเขียว',
    phoneticTh: 'กรีน',
    hex: '#22c55e',
    inkHex: '#16a34a',
    emoji: '🐸',
    exampleEn: 'Green frog',
    homophones: ['green', 'grin', 'clean', 'queen'],
  },
  {
    id: 'orange',
    en: 'Orange',
    th: 'สีส้ม',
    phoneticTh: 'ออ-เรนจ์',
    hex: '#f97316',
    inkHex: '#ea580c',
    emoji: '🍊',
    exampleEn: 'Orange fruit',
    homophones: ['orange', 'oranges', 'arrange'],
  },
  {
    id: 'purple',
    en: 'Purple',
    th: 'สีม่วง',
    phoneticTh: 'เพอ-เพิล',
    hex: '#a855f7',
    inkHex: '#9333ea',
    emoji: '🍇',
    exampleEn: 'Purple grapes',
    homophones: ['purple', 'people', 'pupil'],
  },
  {
    id: 'pink',
    en: 'Pink',
    th: 'สีชมพู',
    phoneticTh: 'พิงค์',
    hex: '#ec4899',
    inkHex: '#db2777',
    emoji: '🌸',
    exampleEn: 'Pink flower',
    homophones: ['pink', 'ping', 'think', 'wink'],
  },
  {
    id: 'black',
    en: 'Black',
    th: 'สีดำ',
    phoneticTh: 'แบล็ค',
    hex: '#1e293b',
    inkHex: '#0f172a',
    emoji: '🐈‍⬛',
    exampleEn: 'Black cat',
    homophones: ['black', 'back', 'block', 'pack'],
  },
  {
    id: 'white',
    en: 'White',
    th: 'สีขาว',
    phoneticTh: 'ไวท์',
    hex: '#ffffff',
    inkHex: '#334155',
    needsBorder: true,
    emoji: '☁️',
    exampleEn: 'White cloud',
    homophones: ['white', 'right', 'write', 'why', 'wide', 'light'],
  },
  {
    id: 'brown',
    en: 'Brown',
    th: 'สีน้ำตาล',
    phoneticTh: 'บราวน์',
    hex: '#92400e',
    inkHex: '#78350f',
    emoji: '🐻',
    exampleEn: 'Brown bear',
    homophones: ['brown', 'crown', 'round', 'ground', 'clown'],
  },
];

export const SKILL_META: Record<
  SkillKey,
  { labelTh: string; shortTh: string; labelEn: string }
> = {
  listen: { labelTh: 'ทักษะการฟัง', shortTh: 'ฝึกฟัง', labelEn: 'Listening' },
  speak: { labelTh: 'ทักษะการพูด', shortTh: 'ฝึกพูด', labelEn: 'Speaking' },
  read: { labelTh: 'ทักษะการอ่าน', shortTh: 'ฝึกอ่าน', labelEn: 'Reading' },
  write: { labelTh: 'ทักษะการเขียน', shortTh: 'ฝึกเขียน', labelEn: 'Writing' },
};

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildLetterTiles(word: string, seedPrefix: string): LetterTile[] {
  const letters = word.toUpperCase().split('');
  let scrambled = shuffle(letters);
  // Avoid giving the exact unscrambled order for words of length >= 3
  if (letters.length >= 3 && scrambled.join('') === letters.join('')) {
    scrambled = [...letters.slice(1), letters[0]];
  }
  return scrambled.map((char, idx) => ({
    id: `${seedPrefix}-${idx}-${char}`,
    char,
    used: false,
  }));
}

export function createColorQuestion(excludeId?: string): PracticeQuestion {
  const pool = excludeId ? COLORS.filter((c) => c.id !== excludeId) : COLORS;
  const target = pool[Math.floor(Math.random() * pool.length)];
  const distractors = shuffle(COLORS.filter((c) => c.id !== target.id)).slice(0, 3);
  const qId = `${target.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id: qId,
    target,
    options: shuffle([target, ...distractors]),
    tiles: buildLetterTiles(target.en, qId),
  };
}

export function createExamPlan(questionsPerSkill: 2 | 3): ExamItem[] {
  const skills: SkillKey[] = ['listen', 'speak', 'read', 'write'];
  const items: ExamItem[] = [];
  let runningIndex = 0;

  for (const skill of skills) {
    const pickedTargets = shuffle(COLORS).slice(0, questionsPerSkill);
    for (const target of pickedTargets) {
      const distractors = shuffle(COLORS.filter((c) => c.id !== target.id)).slice(0, 3);
      const qId = `exam-${skill}-${target.id}-${runningIndex}`;
      items.push({
        index: runningIndex,
        skill,
        question: {
          id: qId,
          target,
          options: shuffle([target, ...distractors]),
          tiles: buildLetterTiles(target.en, qId),
        },
      });
      runningIndex += 1;
    }
  }

  return items;
}

export function matchSpokenColor(transcript: string, target: ColorItem): boolean {
  const cleaned = transcript
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .trim();

  if (!cleaned) return false;
  const words = cleaned.split(/\s+/);
  const validList = new Set([
    target.id.toLowerCase(),
    target.en.toLowerCase(),
    ...target.homophones.map((h) => h.toLowerCase()),
  ]);

  if (words.some((w) => validList.has(w))) {
    return true;
  }

  // Also check substring containment for compound transcripts like "it is blue"
  for (const candidate of validList) {
    if (candidate.length >= 3 && cleaned.includes(candidate)) {
      return true;
    }
  }

  return false;
}
