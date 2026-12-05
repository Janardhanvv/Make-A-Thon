# AI and health search: not yet connected

These files (`src/ai/`, `src/search/`) are not imported by the app, so there is no Search tab yet. To connect them:

1. In `src/App.jsx`, import `Search` from `./search/Search.jsx`, add a tab for it and show `<Search />` when that tab is selected.
2. MedlinePlus does not allow direct browser requests. Add this inside `defineConfig` in `vite.config.js`:

```js
server: {
  proxy: {
    '/medline': {
      target: 'https://wsearch.nlm.nih.gov',
      changeOrigin: true,
      rewrite: path => path.replace(/^\/medline/, ''),
    },
  },
},
```

The relay works with `npm run dev` and `npm run preview`, not on GitHub Pages.

`src/ai/` is a small in-browser text classifier. Use `run('notice-category', text)` or `run('condition-group', text)` from `src/ai/index.js`. The search screen does not use it.
