const test = require('node:test');
const assert = require('node:assert');
const { summarize } = require('../lib/summarize');
const { parseResults } = require('../lib/medline');
const sample = require('../data/sample.json');

test('sorts each sample notice into the right category', () => {
  assert.deepStrictEqual(
    sample.map((item) => summarize(item).category),
    ['Test result', 'Appointment', 'Prescription', 'Imaging', 'Message'],
  );
});

test('never passes the original text or result values through', () => {
  const output = summarize(sample[0]);
  assert.ok(!('text' in output));
  assert.doesNotMatch(JSON.stringify(output), /162|LDL|High/);
});

test('flags a request to call back', () => {
  assert.equal(summarize(sample[3]).needsCallback, true);
  assert.equal(summarize(sample[2]).needsCallback, false);
});

test('handles unknown notices', () => {
  assert.equal(summarize({ text: 'Hello there' }).category, 'Other');
});

test('turns MedlinePlus XML into plain text', () => {
  const xml = '<document rank="1" url="https://medlineplus.gov/asthma.html">'
    + '<content name="title">&lt;span class="qt0"&gt;Asthma&lt;/span&gt;</content>'
    + '<content name="FullSummary">What is it?&lt;p&gt;A lung disease.&lt;/p&gt;&lt;p&gt;It&amp;#39;s long-term.&lt;/p&gt;</content>'
    + '</document>';
  assert.deepStrictEqual(parseResults(xml), [{
    url: 'https://medlineplus.gov/asthma.html',
    title: 'Asthma',
    summary: "What is it? A lung disease. It's long-term.",
  }]);
});

test('lists AI tasks and rejects unknown ones', () => {
  const ai = require('../ai');
  assert.ok(ai.listTasks().includes('notice-category'));
  assert.throws(() => ai.run('../nope', 'text'), /Unknown AI task/);
});

test('hides billing and insurance notices only', () => {
  const { isBilling } = require('../lib/filter');
  for (const text of [
    'A new billing statement is available. Amount due: $45.00.',
    'Your payment is past due.',
    'Your insurance claim was processed.',
    'You owe a balance from your last stay.',
  ]) assert.equal(isBilling({ text }), true, text);
  for (const text of [
    'Your balance test results are ready.',
    'Your prescription is ready for pickup.',
    ...sample.map((item) => item.text),
  ]) assert.equal(isBilling({ text }), false, text);
});
