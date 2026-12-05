# AI and health search

The **Search** tab is added in `src/App.jsx` and looks up MedlinePlus.

MedlinePlus does not allow direct browser requests, so `vite.config.js` relays them. Search works with `npm run dev` and `npm run preview`, **not on GitHub Pages**; there the tab shows an "unavailable" message.

`src/ai/` is a small in-browser text classifier. Use `run('notice-category', text)` or `run('condition-group', text)` from `src/ai/index.js`. No screen uses it yet.
