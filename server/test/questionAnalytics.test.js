const test = require('node:test');
const assert = require('node:assert/strict');
const { collectQuestionAnalytics } = require('../src/services/questionAnalytics');

test('collects choice, numeric, and text analytics in question order', async () => {
  const questions = [
    { id: 'choice', title: 'Color', type: 'multi_choice' },
    { id: 'score', title: 'Score', type: 'number' },
    { id: 'comment', title: 'Comment', type: 'short_text' },
    { id: 'date', title: 'Date', type: 'date' },
  ];
  const responses = [
    { answers: [
      { questionId: 'choice', value: ['Blue', 'Red'] },
      { questionId: 'score', value: 5 },
      { questionId: 'comment', value: 'First' },
      { questionId: 'date', value: '2026-01-01' },
    ] },
    { answers: [
      { questionId: 'choice', value: 'Blue' },
      { questionId: 'score', value: '7' },
      { questionId: 'comment', value: 'Second' },
    ] },
  ];

  const result = await collectQuestionAnalytics(questions, responses);

  assert.deepEqual(result, [
    {
      id: 'choice',
      title: 'Color',
      type: 'multi_choice',
      data: [
        { label: 'Blue', count: 2, percentage: 66.7 },
        { label: 'Red', count: 1, percentage: 33.3 },
      ],
      totalAnswers: 3,
    },
    {
      id: 'score',
      title: 'Score',
      type: 'number',
      data: { avg: 6, min: 5, max: 7, median: 6, count: 2 },
      distribution: [{ label: '5', count: 1 }, { label: '7', count: 1 }],
    },
    {
      id: 'comment',
      title: 'Comment',
      type: 'short_text',
      data: { responseCount: 2 },
      samples: ['First', 'Second'],
    },
    {
      id: 'date',
      title: 'Date',
      type: 'date',
      data: { responseCount: 1 },
    },
  ]);
});

test('computes weighted numeric medians and ignores invalid numeric values', async () => {
  const result = await collectQuestionAnalytics(
    [{ id: 'score', title: 'Score', type: 'linear_scale' }],
    [
      { answers: [{ questionId: 'score', value: 2 }] },
      { answers: [{ questionId: 'score', value: 2 }] },
      { answers: [{ questionId: 'score', value: 8 }] },
      { answers: [{ questionId: 'score', value: 'not a number' }] },
    ]
  );

  assert.deepEqual(result[0].data, { avg: 4, min: 2, max: 8, median: 2, count: 3 });
  assert.deepEqual(result[0].distribution, [{ label: '2', count: 2 }, { label: '8', count: 1 }]);
});
