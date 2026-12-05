import assert from 'node:assert/strict'
import test from 'node:test'
import { PREFS_KEY, preferences } from '../src/preferences.js'

test('existing page order, hidden pages and appearance survive an upgrade', () => {
  const saved = {
    pages: [
      { id: 'search', on: true }, { id: 'settings', on: true },
      { id: 'team', on: false }, { id: 'inbox', on: false },
    ],
    theme: 'night', density: 'compact', textSize: 'large',
  }
  assert.equal(PREFS_KEY, 'waypoint-prefs')
  assert.deepEqual(preferences(saved), saved)
})

test('a missing or damaged page list keeps settings reachable and restores current pages', () => {
  const saved = { pages: [null, { id: 'unknown' }, { id: 'settings', on: false }, { id: 'settings', on: true }], theme: 'invalid' }
  const clean = preferences(saved)
  assert.deepEqual(clean.pages, ['settings', 'inbox', 'team', 'search'].map(id => ({ id, on: true })))
  assert.equal(clean.theme, 'calm')
  assert.deepEqual(preferences().pages.map(p => p.id), ['inbox', 'team', 'search', 'settings'])
})
