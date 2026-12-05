import test from 'node:test'
import assert from 'node:assert/strict'
import { changeCallbacks, restoreCallbacks } from '../src/callbacks.js'

const inbox = [{ id: 'a', kind: 'result' }, { id: 'b', kind: 'letter' }]
const change = (state, step, fields = {}) => changeCallbacks(state, { type: 'callback', id: 'a', step, ...fields }, inbox)

test('a new callback has no assigned owner or window, and repeated requests are idempotent', () => {
  const pending = change({}, 'request')
  assert.deepEqual(pending, { a: { stage: 'requested' } })
  assert.equal(change(pending, 'request'), pending)
  assert.equal(change(pending, 'complete'), pending)
  assert.equal(change(pending, 'acknowledge', { owner: 'clinician', windowId: 'unknown' }), pending)
})

test('the coordinator acknowledges, then completes the call; the patient sees the same persisted state', () => {
  const pending = change({}, 'request')
  const confirmed = change(pending, 'acknowledge', { owner: 'clinician', windowId: 'afternoon' })
  const restored = restoreCallbacks(inbox, JSON.parse(JSON.stringify(confirmed)))
  assert.deepEqual(restored, { a: { stage: 'acknowledged', owner: 'clinician', windowId: 'afternoon' } })
  const completed = change(restored, 'complete')
  assert.deepEqual(completed.a, { ...confirmed.a, stage: 'completed' })
  assert.equal(change(completed, 'request'), completed)
})

test('only structured fields for eligible practice records are restored', () => {
  assert.deepEqual(restoreCallbacks(inbox, {
    a: { stage: 'requested', note: 'extraneous' }, b: { stage: 'requested' }, foreign: { stage: 'requested' },
  }), { a: { stage: 'requested' } })
  assert.deepEqual(restoreCallbacks(inbox, { a: { stage: 'completed', owner: 'custom', windowId: 'unknown' } }), {})
  assert.deepEqual(change({}, 'request', { id: 'b' }), {})
  assert.deepEqual(restoreCallbacks(inbox, undefined), {})
})
