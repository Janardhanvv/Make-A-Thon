# Search relay

Lets the published site search MedlinePlus. Host `worker.js` as a free Cloudflare Worker:

1. Sign in at https://dash.cloudflare.com and open **Workers & Pages**.
2. Create a Worker from the "Hello World" starter, name it `waypoint-search` and deploy it.
3. Choose **Edit code**, replace everything with the contents of `worker.js`, then **Deploy**.
4. Copy the Worker's address (it ends in `.workers.dev`).
5. Put that address in `RELAY_URL` at the top of `src/search/medline.js`.

Only the sites listed in `ALLOWED` in `worker.js` may use it from a browser. This is not a login: other programs can imitate those sites. Do not log search words.
