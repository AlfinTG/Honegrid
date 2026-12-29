// Local mock of the Gemini generateContent endpoint for offline tests of the AI coaching note.
// Usage: node tools/mock_gemini.mjs   (listens on 127.0.0.1:8799)
// POST /fail-on turns on failure mode, POST /fail-off turns it off. GET /last returns the last request.
import http from 'node:http';

let fail = false;
let last = null;
const server = http.createServer((req, res) => {
  if (req.url === '/fail-on') { fail = true; res.end('ok'); return; }
  if (req.url === '/fail-off') { fail = false; res.end('ok'); return; }
  if (req.url === '/last') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(last)); return; }
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    let parsed = null;
    try { parsed = JSON.parse(body || '{}'); } catch { parsed = null; }
    last = { url: req.url, method: req.method, hasKeyHeader: !!req.headers['x-goog-api-key'], body: parsed };
    if (fail) { res.statusCode = 500; res.end(JSON.stringify({ error: { message: 'mock failure' } })); return; }
    const raw = (parsed && parsed.contents && parsed.contents[0] && parsed.contents[0].parts[0].text) || '{}';
    let steps = [];
    try {
      const data = JSON.parse(raw.replace(/^Training data for this worker:\n/, ''));
      steps = data.finalRound.steps.map((s) => s.step);
    } catch (e) { console.error('mock parse error', e.message); }
    const text = [
      '- Supervise a repeat of the full order at the press: isolate, inspect, guard, gloves, then power.',
      `- Coach ${steps[2] || 'guard locking'} at the machine before the first shift run and sign it off.`,
      '- Run the adapted drill with hints on for the weak step before the worker starts the press.',
    ].join('\n');
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }] }));
  });
});
server.listen(8799, '127.0.0.1', () => console.log('mock gemini on http://127.0.0.1:8799'));
