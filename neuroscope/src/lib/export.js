export function buildReport(models, projectName) {
  return {
    projectName,
    exportedAt: new Date().toISOString(),
    description: '附件保存的最终结果；没有重新训练。不同数据集、输入分辨率和训练设置不可直接排名。',
    models: models.map(({ source, ...model }) => model),
  };
}
export function toCSV(report) {
  const escape = value => {
    let text = String(value ?? '');
    if (/^[=+@\-\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const rows = [['模型', '网络类型', '数据集', '任务', '输入', '训练轮数', '批量大小', '学习率', '测试准确率 (%)', '困惑度', '训练损失', '吞吐量', '源文件', '备注'], ...report.models.map(m => [m.name, m.family, m.dataset, m.task, m.input, m.epochs, m.batch, m.lr, m.accuracy, m.perplexity, m.loss, m.speed, m.file, m.note])];
  return '\uFEFF' + rows.map(row => row.map(escape).join(',')).join('\r\n');
}
export async function exportReport(report, format = 'json') {
  const content = format === 'csv' ? toCSV(report) : JSON.stringify(report, null, 2);
  const filename = `neuroscope-comparison.${format}`;
  if (window.neuroscope) return window.neuroscope.saveReport({ content, filename, format });
  const url = URL.createObjectURL(new Blob([content], { type: format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json' }));
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { canceled: false };
}
