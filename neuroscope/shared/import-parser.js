export const MAX_FILE_BYTES = 10 * 1024 * 1024;

// Treat all imported code and Markdown as data. Never execute notebooks or Python.
export function parseSource(filename, text) {
  if (!/\.(ipynb|py)$/i.test(filename)) throw new Error('仅支持 .ipynb 和 .py 文件');
  if (new TextEncoder().encode(text).length > MAX_FILE_BYTES) throw new Error('单个文件不能超过 10 MB');
  let code = text, outputs = [];
  if (/\.ipynb$/i.test(filename)) {
    let notebook;
    try { notebook = JSON.parse(text); } catch { throw new Error('Notebook JSON 格式无效'); }
    if (!Array.isArray(notebook.cells)) throw new Error('Notebook 缺少 cells 数组');
    const join = value => Array.isArray(value) ? value.join('') : typeof value === 'string' ? value : '';
    code = notebook.cells.filter(c => c.cell_type === 'code').map(c => join(c.source)).join('\n\n');
    outputs = notebook.cells.flatMap(c => Array.isArray(c.outputs) ? c.outputs.map(o => join(o.text)).filter(Boolean) : []);
  }
  if (!code.trim()) throw new Error('文件中没有可解析的代码');
  const name = filename.replace(/\.(ipynb|py)$/i, '').replace(/^ch\d+_train_/i, '').replace(/_/g, ' ');
  const family = /GCNConv|GATConv|torch_geometric/.test(code) ? 'GNN' : /Transformer|MultiHeadAttention/.test(code) ? 'Transformer' : /LSTM|GRU|RNN|def rnn\(/.test(code) ? 'RNN' : /Conv2d/.test(code) ? 'CNN' : 'Other';
  const logs = outputs.join('\n');
  const lastMatch = re => [...logs.matchAll(re)].at(-1);
  const acc = lastMatch(/test acc\s+([\d.]+)/gi);
  const ppl = lastMatch(/困惑度\s+([\d.]+)/g);
  const loss = lastMatch(/loss\s+([\d.]+)/gi);
  const speed = lastMatch(/([\d.]+)\s+(examples\/sec|tokens\/sec|词元\/秒)/g);
  const variant = { CNN: 'sequential', RNN: 'recurrent', Transformer: 'attention', GNN: 'graph' }[family] || 'sequential';
  const dataset = /load_data_fashion_mnist/.test(code) ? 'Fashion-MNIST' : /time_machine/.test(code) ? 'Time Machine' : /ENZYMES/.test(code) ? 'ENZYMES' : /Cora/.test(code) ? 'Cora' : /load_data_nmt/.test(code) ? '英法翻译 · d2l NMT' : '未标注';
  return {
    id: `import-${crypto.randomUUID()}`, name, file: filename, family, variant, dataset,
    caption: '从本地源文件导入', description: '已提取源代码与保存的文本输出。网络分类由静态规则识别，请结合源代码核对具体实现。',
    tags: ['本地导入', family === 'Other' ? '待分类' : family],
    accuracy: acc && Number.isFinite(+acc[1]) ? +acc[1] * 100 : null,
    perplexity: ppl && Number.isFinite(+ppl[1]) ? +ppl[1] : null,
    loss: loss && Number.isFinite(+loss[1]) ? +loss[1] : null,
    speed: speed && Number.isFinite(+speed[1]) ? +speed[1] : null,
    task: '以源代码为准', input: '以源代码为准', stages: [], imported: true,
    note: '静态导入不运行代码；未确定的配置留空。', source: { filename, code, outputs },
  };
}
