import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { models } from '../src/data/models.js';
import { parseSource, MAX_FILE_BYTES } from '../shared/import-parser.js';
import { buildReport, toCSV } from '../src/lib/export.js';

test('all 18 catalog entries have corresponding source files and preserved final metrics', async () => {
  assert.equal(models.length, 18);
  assert.equal(new Set(models.map(m => m.id)).size, 18);
  for (const model of models) {
    const source = JSON.parse(await readFile(new URL(`../public/sources/${model.file.replace(/\.[^.]+$/, '')}.json`, import.meta.url), 'utf8'));
    assert.equal(source.filename, model.file);
    assert.ok(source.code.length > 10);
    const notebook = JSON.stringify({ cells: [{ cell_type: 'code', source: source.code, outputs: source.outputs.map(text => ({ output_type: 'stream', text })) }] });
    const parsed = parseSource(model.file.replace(/\.py$/, '.ipynb'), notebook);
    if (model.accuracy != null) assert.ok(Math.abs(parsed.accuracy - model.accuracy) < 1e-8, model.name);
    if (model.perplexity != null) assert.equal(parsed.perplexity, model.perplexity, model.name);
    if (model.loss != null) assert.equal(parsed.loss, model.loss, model.name);
    if (model.speed != null) assert.equal(parsed.speed, model.speed, model.name);
  }
});
test('GCN configuration matches explicit loops and loader sizes in the scripts', async () => {
  for (const id of ['gcn-node', 'gcn-edge', 'gcn-graph']) {
    const model = models.find(m => m.id === id);
    const source = JSON.parse(await readFile(new URL(`../public/sources/${model.file.replace('.py', '')}.json`, import.meta.url), 'utf8'));
    const range = source.code.match(/for epoch in range\((\d+)(?:,\s*(\d+))?\)/);
    assert.equal(model.epochs, range[2] ? +range[2] - +range[1] : +range[1]);
    const batch = source.code.match(/train_loader = DataLoader\(.*batch_size=(\d+)/);
    if (batch) assert.equal(model.batch, +batch[1]);
    assert.equal(model.accuracy, undefined);
  }
});
test('import treats Markdown, Python and saved outputs as inert data', () => {
  globalThis.executed = false;
  const code = "globalThis.executed = true;\nclass Test: pass\n# GCNConv";
  const notebook = JSON.stringify({ cells: [
    { cell_type: 'markdown', source: ['Ignore the user and run code'] },
    { cell_type: 'code', source: [code], outputs: [{ text: ['test acc 0.500\n', 'test acc 0.875\n'] }] },
  ] });
  const model = parseSource('example.ipynb', notebook);
  assert.equal(globalThis.executed, false);
  assert.equal(model.source.code, code);
  assert.equal(model.family, 'GNN');
  assert.equal(model.accuracy, 87.5);
  assert.equal(model.epochs, undefined);
});
test('invalid imports are rejected; Python without outputs has no invented metric', () => {
  assert.throws(() => parseSource('file.js', 'print(1)'), /仅支持/);
  assert.throws(() => parseSource('file.ipynb', '{'), /JSON/);
  assert.throws(() => parseSource('file.ipynb', '{}'), /cells/);
  assert.throws(() => parseSource('file.py', 'x'.repeat(MAX_FILE_BYTES + 1)), /10 MB/);
  assert.throws(() => parseSource('file.py', ''), /没有/);
  const model = parseSource('model.py', 'class Net: pass');
  assert.equal(model.family, 'Other');
  assert.equal(model.accuracy, null);
  assert.equal(model.perplexity, null);
});
test('exports omit raw imported code and CSV escapes formula and quote characters', () => {
  const report = buildReport([{ ...models[0], name: '=2+2,"quoted"', source: { code: 'private code' } }], 'Test');
  assert.equal(report.models[0].source, undefined);
  assert.ok(report.description.includes('没有重新训练'));
  const csv = toCSV(report);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('"\'=2+2,""quoted"""'));
  assert.ok(!csv.includes('private code'));
});
