import type { Question } from '../../types';

export interface SurveyDraft {
  answers: Record<string, unknown>;
  currentQuestionIndex: number;
  history: number[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const otherAnswerPrefix = 'Other: ';
const isEmptyOtherAnswer = (question: Question, value: string) =>
  question.allowOther &&
  value.startsWith(otherAnswerPrefix) &&
  value.slice(otherAnswerPrefix.length).trim().length === 0;

export const hasSurveyAnswerValue = (value: unknown): boolean => {
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.some(hasSurveyAnswerValue);
  return value !== undefined && value !== null;
};

export function updateOtherChoiceAnswer(
  currentValue: unknown,
  isMultiChoice: boolean,
  text: string
): string | string[] {
  const otherAnswer = text.trim() ? `${otherAnswerPrefix}${text}` : null;
  if (!isMultiChoice) return otherAnswer || '';

  const selectedOptions = Array.isArray(currentValue)
    ? currentValue.filter(
        (value): value is string => typeof value === 'string' && !value.startsWith(otherAnswerPrefix)
      )
    : [];
  return otherAnswer ? [...selectedOptions, otherAnswer] : selectedOptions;
}

const normalizeAnswer = (question: Question, value: unknown): unknown => {
  if (question.type === 'multi_choice' || question.type === 'checkboxes') {
    if (!Array.isArray(value)) return undefined;
    const options = value.filter(
      (option): option is string =>
        typeof option === 'string' &&
        option.trim().length > 0 &&
        !isEmptyOtherAnswer(question, option)
    );
    return hasSurveyAnswerValue(options) ? options : undefined;
  }

  if (question.type === 'rating' || question.type === 'linear_scale' || question.type === 'nps') {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
      return Number(value);
    }
    return undefined;
  }

  if (typeof value === 'string') return isEmptyOtherAnswer(question, value) ? undefined : value;
  if (question.type === 'number' && typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return undefined;
};

export function parseSurveyDraft(raw: string, questions: Question[]): SurveyDraft | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(parsed) || !isRecord(parsed.answers)) return null;

  const questionsById = new Map(questions.map((question) => [question.id, question]));
  const answers: SurveyDraft['answers'] = {};

  for (const [questionId, value] of Object.entries(parsed.answers)) {
    const question = questionsById.get(questionId);
    if (!question) continue;

    const normalized = normalizeAnswer(question, value);
    if (hasSurveyAnswerValue(normalized)) answers[questionId] = normalized;
  }

  if (Object.keys(answers).length === 0) return null;

  const savedQuestionIndex = parsed.currentQuestionIndex;
  const currentQuestionIndex =
    typeof savedQuestionIndex === 'number' &&
    Number.isInteger(savedQuestionIndex) &&
    savedQuestionIndex >= 0 &&
    savedQuestionIndex < questions.length
      ? savedQuestionIndex
      : 0;
  const history = Array.isArray(parsed.history)
    ? parsed.history.filter(
        (index): index is number =>
          typeof index === 'number' &&
          Number.isInteger(index) &&
          index >= 0 &&
          index < questions.length
      )
    : [];

  return { answers, currentQuestionIndex, history };
}
