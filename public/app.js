// All text is added with textContent so outside content is never run as HTML.
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

async function getJson(url) {
  const response = await fetch(url);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error);
  return body;
}

async function loadInbox() {
  const inbox = document.getElementById('inbox');
  try {
    for (const item of await getJson('/api/notifications')) {
      const card = el('li', '', 'card');
      const kind = item.source === 'voicemail' ? 'Voicemail' : 'MyChart';
      card.append(
        el('p', `${kind} · ${item.from} · ${item.date}`, 'meta'),
        el('h3', item.category),
        el('p', item.summary),
      );
      if (item.needsCallback) card.append(el('p', 'They asked you to call back.', 'callback'));
      inbox.append(card);
    }
  } catch {
    inbox.append(el('li', 'Could not load your notices.'));
  }
}

let latest = 0;

document.getElementById('search').addEventListener('submit', async (event) => {
  event.preventDefault();
  const term = document.getElementById('term').value.trim();
  const status = document.getElementById('status');
  const list = document.getElementById('results');
  const request = ++latest;
  list.replaceChildren();
  status.textContent = 'Searching…';
  try {
    const results = await getJson(`/api/search?q=${encodeURIComponent(term)}`);
    if (request !== latest) return; // a newer search replaced this one
    status.textContent = results.length ? '' : 'Nothing found. Try a different word.';
    for (const result of results) {
      const card = el('li', '', 'card');
      const title = el('h3');
      const link = el('a', result.title);
      link.href = result.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      title.append(link);
      card.append(title, el('p', result.summary));
      list.append(card);
    }
  } catch (error) {
    if (request === latest) status.textContent = error.message;
  }
});

loadInbox();
