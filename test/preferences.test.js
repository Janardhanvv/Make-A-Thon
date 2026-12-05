import assert from 'node:assert/strict'
import test from 'node:test'
import { PREFS_KEY, preferences, readPreferences } from '../src/preferences.js'

test('existing page order, hidden pages and appearance survive an upgrade', () => {
  const saved = {
    pages: [
      { id: 'search', on: true }, { id: 'settings', on: true },
      { id: 'team', on: false }, { id: 'inbox', on: false }, { id: 'calendar', on: false },
    ],
    theme: 'night', density: 'compact', textSize: 'large',
  }
  assert.equal(PREFS_KEY, 'waypoint-prefs-v2')
  assert.deepEqual(preferences(saved), saved)
})

test('a missing or damaged page list keeps settings reachable and restores current pages', () => {
  const saved = { pages: [null, { id: 'unknown' }, { id: 'settings', on: false }, { id: 'settings', on: true }], theme: 'invalid' }
  const clean = preferences(saved)
  assert.deepEqual(clean.pages, ['settings', 'inbox', 'team', 'calendar', 'search'].map(id => ({ id, on: true })))
  assert.equal(clean.theme, 'blue')
  assert.deepEqual(preferences().pages.map(p => p.id), ['inbox', 'team', 'calendar', 'search', 'settings'])
})

test('older palettes migrate and current choices take precedence', () => {
  const saved = new Map()
  const storage = { getItem: key => saved.get(key) ?? null }
  saved.set('waypoint-prefs', JSON.stringify({ theme: 'warm', density: 'compact', textSize: 'large' }))
  assert.deepEqual(readPreferences(storage), { ...preferences(), theme: 'sage', density: 'compact', textSize: 'large' })
  saved.set(PREFS_KEY, JSON.stringify({ theme: 'blue' }))
  assert.deepEqual(readPreferences(storage), preferences())
  saved.set(PREFS_KEY, 'broken')
  assert.equal(readPreferences(storage).theme, 'sage')
  assert.equal(preferences({ theme: 'calm' }).theme, 'blue')
  assert.equal(preferences({ theme: 'sage' }).theme, 'sage')
  assert.deepEqual(readPreferences({ getItem() { throw Error('disabled') } }), preferences())
})
