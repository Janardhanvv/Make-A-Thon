import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { calendarEntries, monthCells, parseWhen } from '../src/calendar/events.js'

const data = JSON.parse(readFileSync(new URL('../src/data.json', import.meta.url)))
const today = new Date(2026, 11, 5)
const empty = { arrived: {}, callbacks: {}, plans: [] }

test('reads dated wording and does not guess the rest', () => {
  const call = parseWhen('Tue, Dec 8 · 4:00 PM', today)
  assert.equal(call.date.getDate(), 8)
  assert.equal(call.time, '4:00 PM')
  assert.equal(parseWhen('This week', today), null)
  assert.equal(parseWhen('Jan 4', today).date.getFullYear(), 2027)
})

test('lists upcoming tests and calls from the chart', () => {
  const { dated, undated } = calendarEntries(data, empty, today)
  assert.deepEqual(dated.map(e => e.date.getDate()), [8, 10, 12])
  assert.equal(undated.length, 0)
  assert.doesNotMatch(JSON.stringify({ dated, undated }), /carcinoma|nodule is unchanged/)
})

test('drops arrived tests and finished plans', () => {
  const state = { ...empty, arrived: { 'thyroid-order': true }, plans: [{ id: 'a', who: 'X', why: 'Y', when: '', done: true }] }
  const { dated, undated } = calendarEntries(data, state, today)
  assert.ok(![...dated, ...undated].some(e => e.id === 'thyroid-order' || e.kind === 'plan'))
})

test('builds a month grid', () => {
  const cells = monthCells(2026, 11)
  assert.equal(cells.filter(Boolean).length, 31)
  assert.equal(cells.indexOf(null), 0)
})
