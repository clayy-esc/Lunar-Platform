import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: fileURLToPath(new URL('../vite.config.ts', import.meta.url)),
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  logLevel: 'error',
});

after(async () => {
  await vite.close();
});

const { hasSurveyAnswerValue, parseSurveyDraft, updateOtherChoiceAnswer } =
  await vite.ssrLoadModule('/src/pages/public/surveyDraft.ts');
const questions = [
  { id: 'text', type: 'short_text', title: 'Name', required: false, options: [], order: 0 },
  { id: 'choice', type: 'multi_choice', title: 'Colors', required: false, options: [], order: 1 },
  { id: 'rating', type: 'rating', title: 'Rating', required: false, options: [], order: 2 },
  { id: 'badChoice', type: 'multi_choice', title: 'Other colors', required: false, options: [], order: 3 },
  { id: 'other', type: 'single_choice', title: 'Other', required: false, options: [], allowOther: true, order: 4 },
  { id: 'multiOther', type: 'multi_choice', title: 'Other colors', required: false, options: [], allowOther: true, order: 5 },
];

test('restores valid answers and navigation history while discarding stale or malformed entries', () => {
  const draft = parseSurveyDraft(JSON.stringify({
    answers: {
      text: 'Ada',
      choice: ['Blue', 4],
      rating: '5',
      removedQuestion: 'old answer',
      badChoice: { value: 'Blue' },
      other: 'Other: ',
      multiOther: ['Other: '],
    },
    currentQuestionIndex: 2,
    history: [0, 1.5, 9],
  }), questions);

  assert.deepEqual(draft, {
    answers: { text: 'Ada', choice: ['Blue'], rating: 5 },
    currentQuestionIndex: 2,
    history: [0],
  });
});

test('rejects malformed or empty drafts and safely defaults invalid navigation state', () => {
  assert.equal(parseSurveyDraft('{broken', questions), null);
  assert.equal(parseSurveyDraft(JSON.stringify({ answers: [] }), questions), null);
  assert.equal(parseSurveyDraft(JSON.stringify({ answers: { text: '' } }), questions), null);

  assert.deepEqual(parseSurveyDraft(JSON.stringify({
    answers: { text: 'Ada' },
    currentQuestionIndex: 1.5,
    history: ['0', -1],
  }), questions), {
    answers: { text: 'Ada' },
    currentQuestionIndex: 0,
    history: [],
  });
});

test('treats whitespace-only required answers as empty', () => {
  assert.equal(hasSurveyAnswerValue('   '), false);
  assert.equal(hasSurveyAnswerValue(['', ' \t']), false);
  assert.equal(hasSurveyAnswerValue(0), true);
});

test('clearing an Other answer removes it instead of leaving a submit-ready value', () => {
  assert.equal(updateOtherChoiceAnswer('Other: Blue', false, '  '), '');
  assert.deepEqual(updateOtherChoiceAnswer(['Red', 'Other: Blue'], true, '  '), ['Red']);
  assert.deepEqual(updateOtherChoiceAnswer(['Red'], true, ' Green '), ['Red', 'Other:  Green ']);
});
