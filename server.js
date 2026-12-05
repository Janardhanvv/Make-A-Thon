const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { summarize } = require('./lib/summarize');
const { isBilling } = require('./lib/filter');
const { search } = require('./lib/medline');
const sample = require('./data/sample.json');

const FILES = {
  '/': ['index.html', 'text/html'],
  '/app.js': ['app.js', 'text/javascript'],
  '/styles.css': ['styles.css', 'text/css'],
};

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8` });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
}

const server = http.createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');

  if (pathname === '/api/notifications') {
    return send(res, 200, sample.filter((item) => !isBilling(item)).map(summarize));
  }

  if (pathname === '/api/search') {
    const term = (searchParams.get('q') || '').trim().slice(0, 100);
    if (!term) return send(res, 400, { error: 'Enter a word to search for.' });
    try {
      return send(res, 200, await search(term));
    } catch (error) {
      console.error(error.message);
      return send(res, 502, { error: 'Health information is unavailable right now. Try again.' });
    }
  }

  if (Object.hasOwn(FILES, pathname)) {
    const [file, type] = FILES[pathname];
    return send(res, 200, fs.readFileSync(path.join(__dirname, 'public', file)), type);
  }

  send(res, 404, { error: 'Not found' });
});

const port = process.env.PORT || 3000;
server.listen(port, '127.0.0.1', () => console.log(`Open http://localhost:${port}`));
