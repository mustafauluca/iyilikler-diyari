import { QUESTIONS_PART_1, TAVAF_CATEGORIES } from './categoriesPart1';
import { QUESTIONS_PART_2 } from './categoriesPart2';
import { TavafCategoryId, TavafCategoryMeta, TavafQuestion } from '../types';

export { TAVAF_CATEGORIES };

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function nextRand(state: { s: number }): number {
  state.s = (Math.imul(state.s, 1664525) + 1013904223) >>> 0;
  return state.s / 4294967296;
}

/**
 * Balances correct answer positions (0, 1, 2, 3) evenly per category using a
 * deterministic shuffle so no category suffers from "always Option A".
 */
export function balanceQuestionOptions(questions: TavafQuestion[]): TavafQuestion[] {
  const categoryOrderMap = new Map<TavafCategoryId, number>();
  const categoryTargetPool = new Map<TavafCategoryId, Array<0 | 1 | 2 | 3>>();

  const nextTargetForCategory = (catId: TavafCategoryId, seedKey: string): 0 | 1 | 2 | 3 => {
    const idx = categoryOrderMap.get(catId) ?? 0;
    categoryOrderMap.set(catId, idx + 1);
    const blockStart = idx % 4 === 0;
    let pool = categoryTargetPool.get(catId);
    if (!pool || blockStart) {
      const rng = { s: hashSeed(`${catId}:${Math.floor(idx / 4)}:${seedKey}`) };
      const fresh: Array<0 | 1 | 2 | 3> = [0, 1, 2, 3];
      for (let i = fresh.length - 1; i > 0; i--) {
        const j = Math.floor(nextRand(rng) * (i + 1));
        [fresh[i], fresh[j]] = [fresh[j], fresh[i]];
      }
      pool = fresh;
      categoryTargetPool.set(catId, pool);
    }
    return pool[idx % 4];
  };

  return questions.map((q) => {
    const safeCorrectIdx = Math.max(0, Math.min(3, q.correctIndex)) as 0 | 1 | 2 | 3;
    const correctText = q.options[safeCorrectIdx];
    const distractors = q.options.filter((_, i) => i !== safeCorrectIdx);

    const rng = { s: hashSeed(q.id) };
    for (let i = distractors.length - 1; i > 0; i--) {
      const j = Math.floor(nextRand(rng) * (i + 1));
      [distractors[i], distractors[j]] = [distractors[j], distractors[i]];
    }

    const targetIdx = nextTargetForCategory(q.categoryId, q.id);
    const nextOptions: [string, string, string, string] = ['', '', '', ''];
    let dCursor = 0;
    for (let slot = 0; slot < 4; slot++) {
      if (slot === targetIdx) {
        nextOptions[slot] = correctText;
      } else {
        nextOptions[slot] = distractors[dCursor++] ?? '';
      }
    }

    return {
      ...q,
      options: nextOptions,
      correctIndex: targetIdx,
    };
  });
}

export const TAVAF_QUESTION_BANK: TavafQuestion[] = balanceQuestionOptions([
  ...QUESTIONS_PART_1,
  ...QUESTIONS_PART_2,
]);

export function getCategoryMeta(categoryId: TavafCategoryId): TavafCategoryMeta {
  return (
    TAVAF_CATEGORIES.find((c) => c.id === categoryId) || TAVAF_CATEGORIES[0]
  );
}

export function getQuestionsForCategory(categoryId: TavafCategoryId): TavafQuestion[] {
  return TAVAF_QUESTION_BANK.filter((q) => q.categoryId === categoryId);
}

export function pickNextQuestionForCategory(
  categoryId: TavafCategoryId,
  answeredIds: string[]
): TavafQuestion {
  const pool = getQuestionsForCategory(categoryId);
  const answeredSet = new Set(answeredIds);
  const unanswered = pool.filter((q) => !answeredSet.has(q.id));
  const candidates = unanswered.length > 0 ? unanswered : pool;
  return candidates[Math.floor(Math.random() * candidates.length)] || TAVAF_QUESTION_BANK[0];
}
