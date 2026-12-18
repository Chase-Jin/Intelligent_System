import React, { useState } from 'react';
import { ArrowDownToLine, ArrowRight, ChevronDown, GitCompareArrows, Info, Plus, X } from 'lucide-react';
import Architecture from './Architecture.jsx';
import { EmptyState } from './UI.jsx';

const rows = [
  ['网络家族', 'family'], ['数据集', 'dataset'], ['训练任务', 'task'], ['输入形状', 'input'], ['核心思想', 'innovation'], ['优化器', 'optimizer'], ['学习率', 'lr'], ['批量大小', 'batch'], ['训练轮数', 'epochs'],
];
const metricRows = [['测试准确率', 'accuracy', '%'], ['训练准确率', 'trainAcc', '%'], ['训练损失 ↓', 'loss'], ['困惑度 ↓', 'perplexity'], ['吞吐量 / 秒', 'speed']];
const valueOf = (model, key, suffix = '') => model[key] == null ? '—' : `${model[key]}${suffix}`;

export default function Compare({ selected, onRemove, onAdd, onOpen, onExport, canExport, maxCompare = 4 }) {
  const [tab, setTab] = useState('structure');
  const [difference, setDifference] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const visibleRows = (tab === 'structure' ? rows : metricRows).filter(([, key]) => !difference || new Set(selected.map(model => model[key])).size > 1);
  const groups = selected.reduce((acc, model) => {
    const key = model.accuracy != null ? `${model.dataset} · 测试准确率 (%) ↑` : model.perplexity != null ? `${model.dataset} · 困惑度 ↓` : null;
    if (key) (acc[key] ||= []).push(model);
    return acc;
  }, {});
  if (!selected.length) return <><PageTitle eyebrow="COMPARE & UNDERSTAND" title="对比工作台" description="并排观察结构与训练配置，让每一个差异都清晰可见。" /><EmptyState icon={GitCompareArrows} title="从两个网络开始" description={`选择最多 ${maxCompare} 个模型，从结构、训练配置和运行结果探索它们的差异。`}><button className="button primary" onClick={onAdd}><Plus size={16} />选择模型</button></EmptyState></>;
  return <>
    <PageTitle eyebrow="COMPARE & UNDERSTAND" title="对比工作台" description={`已选择 ${selected.length} 个模型 · 每一次连接，都有不同的设计思路。`} actions={<><button className="button" onClick={onAdd} disabled={selected.length >= maxCompare}><Plus size={16} />添加模型</button>{canExport && <div className="dropdown-wrap"><button className="button primary" onClick={() => setExportOpen(!exportOpen)} aria-expanded={exportOpen}><ArrowDownToLine size={16} />导出报告<ChevronDown size={14} /></button>{exportOpen && <div className="dropdown"><button onClick={() => { onExport('json'); setExportOpen(false); }}>JSON · 完整结构配置</button><button onClick={() => { onExport('csv'); setExportOpen(false); }}>CSV · 表格数据</button></div>}</div>}</>} />
    {selected.length < 2 && <div className="notice"><Info size={17} />再添加一个模型，即可开始并排对比。</div>}
    <div className="comparison-models" style={{ '--columns': selected.length }}>{selected.map(model => <article key={model.id}><button className="icon-button remove-model" onClick={() => onRemove(model.id)} aria-label={`移除 ${model.name}`}><X size={15} /></button><span className={`family-tag family-${model.family}`}>{model.family}</span><button className="compare-model-name" onClick={() => onOpen(model)}>{model.name}<ArrowRight size={17} /></button><Architecture model={model} /><p>{model.caption}</p></article>)}</div>
    <div className="comparison-toolbar"><div className="segmented"><button className={tab === 'structure' ? 'active' : ''} onClick={() => setTab('structure')}>结构与配置</button><button className={tab === 'metrics' ? 'active' : ''} onClick={() => setTab('metrics')}>运行指标</button></div><label className="toggle-label"><input type="checkbox" checked={difference} onChange={event => setDifference(event.target.checked)} /><span className="switch" />只看差异</label></div>
    <div className="table-scroll"><table className="compare-table"><thead><tr><th>对比维度</th>{selected.map(model => <th key={model.id}>{model.name}</th>)}</tr></thead><tbody>{visibleRows.map(([label, key, suffix]) => <tr key={key}><th>{label}</th>{selected.map(model => <td key={model.id}>{valueOf(model, key, suffix)}</td>)}</tr>)}{!visibleRows.length && <tr><td colSpan={selected.length + 1} className="table-empty">当前维度没有差异</td></tr>}</tbody></table></div>
    {tab === 'metrics' && <><div className="metric-charts">{Object.entries(groups).map(([label, group]) => <div className="chart-panel" key={label}><h3>{label}</h3>{group.map(model => { const val = model.accuracy ?? model.perplexity; const max = model.accuracy != null ? 100 : Math.max(...group.map(m => m.perplexity)) * 1.15; return <div className="chart-row" key={model.id}><span>{model.name}</span><div className="chart-track"><div style={{ width: `${val / max * 100}%` }} /></div><strong>{val}</strong></div>; })}</div>)}</div><div className="notice"><Info size={17} /><span>同一数据集的输入尺寸、实现、学习率和硬件仍可能不同，以上为已保存的最终指标，不能据此作公平的架构排名。缺失指标用“—”表示；吞吐量单位为 CNN 的样本/秒或序列模型的词元/秒。</span></div></>}
    {tab === 'structure' && <div className="structure-summary"><div><span className="eyebrow">FOLLOW THE CONNECTIONS</span><h3>相同的任务，不同的思考路径。</h3><p>从关键模块出发，观察信息如何流动。点击模型名称，继续探索完整结构与源代码。</p></div><GitCompareArrows size={52} strokeWidth={1} /></div>}
  </>;
}

export function PageTitle({ eyebrow, title, description, actions }) {
  return <div className="page-title"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{actions && <div className="page-actions">{actions}</div>}</div>;
}
