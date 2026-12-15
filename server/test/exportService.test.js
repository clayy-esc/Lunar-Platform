const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable, Writable } = require('node:stream');
const Response = require('../src/models/Response');
const { streamCSV } = require('../src/services/exportService');

test('CSV export neutralizes formula-like question labels and answers', async () => {
  const originalFind = Response.find;
  Response.find = () => ({
    sort() { return this; },
    lean() { return this; },
    cursor() {
      return Readable.from([{
        _id: { toString: () => 'response-1' },
        metadata: {},
        answers: [{ questionId: 'q1', value: '=SUM(1,1)' }],
      }]);
    },
  });

  const chunks = [];
  const output = new Writable({
    write(chunk, encoding, callback) {
      chunks.push(chunk.toString());
      callback();
    },
  });

  try {
    await streamCSV('survey-1', 'user-1', [{ id: 'q1', title: '=Question' }], output);
  } finally {
    Response.find = originalFind;
  }

  const csv = chunks.join('');
  assert.match(csv, /'=Question/);
  assert.match(csv, /"'=SUM\(1,1\)"/);
});
