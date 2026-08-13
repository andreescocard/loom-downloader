const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');

function loadPopup() {
  const button = {
    disabled: true,
    classList: { toggle() {} },
    querySelector: () => ({ textContent: '' }),
    addEventListener() {},
  };
  const elements = {
    '#download': button,
    '#status': { textContent: '', className: '' },
    '#video': { hidden: true },
    '#video-title': { textContent: '' },
  };
  const context = vm.createContext({
    URL,
    document: { querySelector: (selector) => elements[selector] },
    chrome: { tabs: { query: async () => [] }, runtime: {} },
  });

  vm.runInContext(fs.readFileSync(path.join(root, 'popup.js'), 'utf8'), context);
  return context;
}

function loadBackground(fetchImplementation = async () => ({ ok: false })) {
  const context = vm.createContext({
    AbortController,
    Error,
    URL,
    chrome: {
      downloads: { download: async () => 1 },
      runtime: { onMessage: { addListener() {} } },
    },
    clearTimeout,
    fetch: fetchImplementation,
    setTimeout,
  });

  vm.runInContext(fs.readFileSync(path.join(root, 'background.js'), 'utf8'), context);
  return context;
}

test('parseVideoId accepts Loom share and embed URLs', () => {
  const { parseVideoId } = loadPopup();
  const id = 'b8f21b6b822049d1bca5e9aa88423f41';

  assert.equal(parseVideoId(`https://www.loom.com/share/${id}?t=12`), id);
  assert.equal(parseVideoId(`https://www.loom.com/embed/${id}/extra`), id);
  assert.equal(parseVideoId(`https://www.loom.com/share/${id.toUpperCase()}`), id);
});

test('parseVideoId rejects malformed IDs and lookalike hosts', () => {
  const { parseVideoId } = loadPopup();
  const id = 'b8f21b6b822049d1bca5e9aa88423f41';

  assert.equal(parseVideoId('https://www.loom.com/'), null);
  assert.equal(parseVideoId(`https://notloom.com/share/${id}`), null);
  assert.equal(parseVideoId('not a url'), null);
});

test('sanitizeFilename removes Loom suffix and unsafe characters', () => {
  const { sanitizeFilename } = loadBackground();
  const id = 'b8f21b6b822049d1bca5e9aa88423f41';

  assert.equal(sanitizeFilename('  Demo: Q3 / Review | Loom  ', id), 'Demo- Q3 - Review.mp4');
  assert.equal(sanitizeFilename('', id), `${id}.mp4`);
  assert.equal(sanitizeFilename('x'.repeat(140), id), `${'x'.repeat(120)}.mp4`);
});

test('getMp4Url falls back until it finds an MP4 response', async () => {
  const calls = [];
  const responses = [
    { ok: true, json: async () => ({ url: 'https://cdn.loom.com/video.m3u8' }) },
    { ok: false },
    { ok: true, json: async () => ({ url: 'https://cdn.loom.com/video.mp4?signature=abc' }) },
  ];
  const context = loadBackground(async (url) => {
    calls.push(url);
    return responses.shift();
  });

  const result = await context.getMp4Url('b8f21b6b822049d1bca5e9aa88423f41');
  assert.equal(result, 'https://cdn.loom.com/video.mp4?signature=abc');
  assert.deepEqual(calls.map((url) => url.split('/').at(-1)), [
    'transcoded-url',
    'fetch-url',
    'raw-url',
  ]);
});
