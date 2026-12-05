import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { changeDemo, createDemoState, itemMode, practiceItem, readDemo } from '../src/demoState.js'

const data = JSON.parse(readFileSync(new URL('../src/data.json', import.meta.url)))
const state = () => createDemoState(data)
const apply = (s, action) => changeDemo(s, action, data)
const reload = value => readDemo(data, { getItem: () => JSON.stringify(value) })

test('a per-order choice survives reload and a group change, and can revert to its group', () => {
  const order = data.inbox.find(i => i.kind === 'upcoming')
  const other = data.inbox.find(i => i.group === order.group && i.id !== order.id)
  let s = apply(state(), { type: 'item-choice', id: order.id, mode: 'quiet' })
  s = reload(apply(s, { type: 'group-choice', group: order.group, patch: { mode: 'doctor' } }))
  assert.equal(itemMode(s, order), 'quiet')
  assert.equal(itemMode(s, other), 'doctor')
  s = apply(s, { type: 'item-choice', id: order.id, mode: null })
  assert.equal(itemMode(s, order), 'doctor')
})

test('manual reveal, notes and a single editable private follow-up survive refresh and clear together', () => {
  let s = apply(state(), { type: 'open', id: 'mri' })
  s = apply(s, { type: 'save-plan', plan: { id: 'mri-doctor', who: 'Provider', when: '', why: 'Discuss MRI', done: false } })
  s = apply(s, { type: 'save-plan', plan: { ...s.plans[0], when: 'Tuesday' } })
  s = apply(s, { type: 'toggle-plan', id: 'mri-doctor' })
  s = apply(s, { type: 'add-question', question: { id: 'one', itemId: 'mri', text: 'When is the next visit?', answer: '' } })
  s = reload(apply(s, { type: 'answer', id: 'one', answer: 'Tuesday.' }))
  assert.equal(s.opened.mri, true)
  assert.equal(s.plans.length, 1)
  assert.equal(s.plans[0].done, true)
  assert.equal(s.plans[0].when, 'Tuesday')
  assert.equal(s.questions[0].answer, 'Tuesday.')
  assert.deepEqual(apply(s, { type: 'reset', fresh: state() }), state())
})

test('saved entries only restore recognized chart IDs and valid choices', () => {
  const s = reload({ settings: { kidney: { mode: 'invalid', explain: false } }, opened: { unknown: true }, itemModes: { mri: 'invalid' },
    plans: [null], questions: [{ id: 'x', itemId: 'unknown', text: 'x', answer: '' }] })
  assert.deepEqual(s, state())
})


test('the simulated result arrives sealed with its per-test mode and keeps its report ID', () => {
  const order = data.inbox.find(i => i.sampleResult)
  let s = apply(state(), { type: 'item-choice', id: order.id, mode: 'doctor' })
  assert.equal(practiceItem(s, order).kind, 'upcoming')
  s = reload(apply(s, { type: 'sample-arrival', id: order.id }))
  const result = practiceItem(s, order)
  assert.equal(result.kind, 'result')
  assert.equal(result.id, order.id)
  assert.equal(result.original, order.sampleResult.original)
  assert.equal(itemMode(s, result), 'doctor')
  assert.equal(s.opened[result.id], undefined)
})
