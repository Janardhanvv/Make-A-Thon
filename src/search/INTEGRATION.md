# AI and health search

The **Search** tab looks up MedlinePlus. MedlinePlus does not allow direct browser requests, so searches go through the hosted relay in `relay/` (a Cloudflare Worker). This works on the published site and with `npm run dev` on port 5173.

`src/ai/` is a small in-browser text classifier. Use `run('notice-category', text)` or `run('condition-group', text)` from `src/ai/index.js`. No screen uses it yet.
