const choiceTypes = new Set(['single_choice', 'multi_choice', 'dropdown', 'rating']);
const numberTypes = new Set(['number', 'linear_scale']);

async function collectQuestionAnalytics(questions, responseCursor) {
  const choiceCounts = new Map();
  const numberCounts = new Map();
  const textCounts = new Map();
  const textSamples = new Map();

  for (const question of questions) {
    if (choiceTypes.has(question.type)) choiceCounts.set(question.id, new Map());
    else if (numberTypes.has(question.type)) numberCounts.set(question.id, new Map());
    else {
      textCounts.set(question.id, 0);
      if (['short_text', 'long_text'].includes(question.type)) textSamples.set(question.id, []);
    }
  }

  for await (const response of responseCursor) {
    for (const answer of response.answers || []) {
      const categories = choiceCounts.get(answer.questionId);
      if (categories) {
        const values = Array.isArray(answer.value) ? answer.value : [answer.value];
        for (const value of values) {
          const label = String(value);
          categories.set(label, (categories.get(label) || 0) + 1);
        }
        continue;
      }

      const numericValues = numberCounts.get(answer.questionId);
      if (numericValues) {
        const value = Number(answer.value);
        if (answer.value === null || answer.value === undefined || answer.value === '' || !Number.isFinite(value)) continue;
        numericValues.set(value, (numericValues.get(value) || 0) + 1);
        continue;
      }

      if (textCounts.has(answer.questionId)) {
        textCounts.set(answer.questionId, textCounts.get(answer.questionId) + 1);
        const samples = textSamples.get(answer.questionId);
        if (samples && samples.length < 20) samples.push(answer.value);
      }
    }
  }

  return questions.map((question) => {
    const analytics = { id: question.id, title: question.title, type: question.type };
    const categories = choiceCounts.get(question.id);
    if (categories) {
      const items = [...categories.entries()].sort((a, b) => b[1] - a[1]);
      const totalAnswers = items.reduce((total, [, count]) => total + count, 0);
      analytics.data = items.map(([label, count]) => ({
        label,
        count,
        percentage: totalAnswers > 0 ? Math.round((count / totalAnswers) * 1000) / 10 : 0,
      }));
      analytics.totalAnswers = totalAnswers;
      return analytics;
    }

    const numericValues = numberCounts.get(question.id);
    if (numericValues) {
      const items = [...numericValues.entries()].sort((a, b) => a[0] - b[0]);
      const count = items.reduce((total, [, occurrences]) => total + occurrences, 0);
      if (count === 0) {
        analytics.data = { avg: 0, min: 0, max: 0, median: 0, count: 0 };
        analytics.distribution = [];
        return analytics;
      }

      const valueAt = (index) => {
        let cumulative = 0;
        for (const [value, occurrences] of items) {
          cumulative += occurrences;
          if (index < cumulative) return value;
        }
        return 0;
      };
      const sum = items.reduce((total, [value, occurrences]) => total + value * occurrences, 0);
      const median = count % 2 === 1
        ? valueAt(Math.floor(count / 2))
        : (valueAt(count / 2 - 1) + valueAt(count / 2)) / 2;

      analytics.data = {
        avg: Math.round((sum / count) * 100) / 100,
        min: items[0][0],
        max: items[items.length - 1][0],
        median: Math.round(median * 100) / 100,
        count,
      };
      analytics.distribution = items.map(([value, occurrences]) => ({
        label: String(value),
        count: occurrences,
      }));
      return analytics;
    }

    analytics.data = { responseCount: textCounts.get(question.id) || 0 };
    if (textSamples.has(question.id)) analytics.samples = textSamples.get(question.id);
    return analytics;
  });
}

module.exports = { collectQuestionAnalytics };
