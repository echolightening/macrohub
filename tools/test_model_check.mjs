// node tools/test_model_check.mjs — daily model check. The fixture is each provider's real list on 2026-12-21 (public model names).
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const real = JSON.parse(readFileSync(new URL('./model_lists_2026-12-21.json', import.meta.url), 'utf8'));
const start = html.indexOf('// ── Daily model check'), end = html.indexOf('async function fetchModelIds');
assert.ok(start > 0 && end > start);
const c = {}; vm.runInNewContext(html.slice(start, end) + '\nObject.assign(this,{modelAlerts,MODEL_WATCH});', c);
const keys = l => [...c.modelAlerts(l)].map(a => a.key).sort();
const plus = (lane, ...ids) => ({ ...real, [lane]: [...real[lane], ...ids] });

// today's real lists: every model in use is present and nothing newer exists
assert.deepEqual(keys(real), []);
// newer versions of the models in use, incl. dated ids; only the newest is reported
assert.deepEqual(keys(plus('claude', 'claude-opus-5-7', 'claude-opus-6')), ['new:claude-opus-6']);
assert.deepEqual(keys(plus('claude', 'claude-fable-5-3-20270201')), ['new:claude-fable-5-3-20270201']);
assert.deepEqual(keys(plus('openai', 'gpt-6.4-astra', 'gpt-6.3-sol')), ['new:gpt-6.3-sol', 'new:gpt-6.4-astra']);
assert.deepEqual(keys(plus('openai', 'gpt-6.10-astra', 'gpt-6.9-astra')), ['new:gpt-6.10-astra']);
assert.deepEqual(keys(plus('gemini', 'gemini-4.5-carbon')), ['new:gemini-4.5-carbon']);
assert.deepEqual(keys(plus('grok', 'grok-5')), ['new:grok-5']);
// brand-new names
assert.deepEqual(keys(plus('openai', 'gpt-7')), ['name:gpt-7']);
assert.deepEqual(keys(plus('openai', 'gpt-7-nova')), ['name:gpt-7-nova']);
assert.deepEqual(keys(plus('gemini', 'gemini-5-pro')), ['name:gemini-5-pro']);
assert.deepEqual(keys(plus('claude', 'claude-saga-6')), ['name:claude-saga-6']);
// noise stays quiet: small tiers, media, previews, other lines, older versions
assert.deepEqual(keys(plus('openai', 'gpt-6.4-astra-healthcare', 'gpt-7-mini', 'gpt-image-3', 'gpt-realtime-3', 'gpt-6.4-luna', 'gpt-6.1-astra')), []);
assert.deepEqual(keys(plus('gemini', 'gemini-5-flash', 'gemini-5-carbon-preview', 'gemini-5-live')), []);
assert.deepEqual(keys(plus('claude', 'claude-sonnet-5-7', 'claude-haiku-6', 'claude-opus-4-20250514')), []);
assert.deepEqual(keys(plus('grok', 'grok-5-fast-0101', 'grok-imagine-image-3')), []);
// retired model; a lane with no list (no key, failed check) says nothing
assert.deepEqual(keys({ ...real, gemini: real.gemini.filter(i => i !== 'gemini-4-carbon') }), ['gone:gemini-4-carbon']);
assert.deepEqual(keys({ claude: real.claude }), []);
assert.deepEqual(keys({ claude: [], openai: undefined }), []);

// every model the app calls is watched, and every watched model is called
const code = (html.slice(0, start) + html.slice(html.indexOf('loadKeys();\nloadSyncSettings();'))).split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');
const called = new Set([...code.matchAll(/model\s*[:=]\s*'((?:claude|gpt|gemini|grok)-[^'→]+)'/g)].map(m => m[1]).concat([...code.matchAll(/models\/(gemini-[\w.-]+):generateContent/g)].map(m => m[1])));
assert.deepEqual([...called].sort(), [...c.MODEL_WATCH].map(w => w.id).sort());
for (const w of c.MODEL_WATCH) assert.ok(w.family.test(w.id), w.id);
console.log('model check: all checks passed');
