# AI and health search

The **Search** tab shows MedlinePlus results inside Waypoint. The team’s GitHub Pages site uses its [hosted Cloudflare relay](../../relay/README.md). Vite development and localhost preview use the local proxy. Both forward the user's typed search to the [MedlinePlus health topics service](https://medlineplus.gov/about/developers/webservices/).

Other public hosts open the [official MedlinePlus search](https://medlineplus.gov/medlineplus-connect/web-application/#problem) in a new tab. Patients can also use that link when the relay is unavailable or finds no matching topics. The app sends only the user's search terms and the fixed search options.

`src/ai/` is a small in-browser text classifier. Use `run('notice-category', text)` or `run('condition-group', text)` from `src/ai/index.js`. No screen uses it yet.
