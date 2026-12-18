import React, { useEffect, useState } from 'react';
import { BookOpen, Check, ChevronDown, Copy, FileCode2, GitCompareArrows, Info, Layers3, LoaderCircle } from 'lucide-react';
import Architecture from './Architecture.jsx';
import { Modal } from './UI.jsx';
import { getSource } from '../lib/storage.js';
import { primaryMetric } from '../data/models.js';

export default function Detail({ model, onClose, selected, onSelect, toast }) {
  const [tab, setTab] = useState('structure');
  const [source, setSource] = useState(null);
  const [error, setError] = useState('');
  const [activeStage, setActiveStage] = useState(null);
  const metric = primaryMetric(model);
  useEffect(() => {
    let active = true;
    getSource(model).then(value => { if (active) setSource(value); }).catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [model]);
  async function copy() {
    try { await navigator.clipboard.writeText(source.code); toast('源代码已复制'); }
    catch { toast('无法访问剪贴板，请直接选择代码复制', 'error'); }
  }
  return <Modal title="模型结构详情" wide onClose={onClose}>
    <div className="detail-heading"><div><span className={`family-tag family-${model.family}`}>{model.family}</span><h2>{model.name}</h2><p>{model.caption}</p></div><button className={`button ${selected ? 'soft' : 'primary'}`} onClick={() => onSelect(model.id)}>{selected ? <Check size={16} /> : <GitCompareArrows size={16} />}{selected ? '已加入对比' : '加入对比'}</button></div>
    <div className="detail-tabs">{[['structure', Layers3, '结构解读'], ['training', BookOpen, '训练与结果'], ['source', FileCode2, '源代码']].map(([id, Icon, text]) => <button key={id} onClick={() => setTab(id)} className={tab === id ? 'active' : ''}><Icon size={16} />{text}</button>)}</div>
    <div className="detail-content">
      {tab === 'structure' && <><div className={`detail-visual family-bg-${model.family}`}><Architecture model={model} large /><span>结构概念示意 · 不按层数比例绘制</span></div><p className="detail-description">{model.description}</p><div className="innovation"><Layers3 size={19} /><div><small>核心思想</small><strong>{model.innovation || '请结合源代码探索网络结构'}</strong></div></div><h3 className="section-label">关键模块 <span>{model.stages.length} 个阶段</span></h3>{model.stages.length ? <div className="stage-list">{model.stages.map((stage, i) => <div key={i}><button className={activeStage === i ? 'expanded' : ''} onClick={() => setActiveStage(activeStage === i ? null : i)}><span className="stage-index">{String(i + 1).padStart(2, '0')}</span><strong>{stage}</strong><ChevronDown size={16} /></button>{activeStage === i && <p>第 {i + 1} 个结构阶段：{stage}。此列表概括关键计算模块，激活、池化及维度细节请查看“源代码”。</p>}</div>)}</div> : <div className="notice"><Info size={17} />导入的模型保留了源代码，请在“源代码”中查看具体层定义。</div>}<div className="notice"><Info size={17} /><span>{model.note}</span></div></>}
      {tab === 'training' && <><div className="detail-result"><span>{metric.label}</span><strong>{metric.value}</strong><small>附件保存的最终结果</small></div><div className="config-grid">{[['数据集', model.dataset], ['训练任务', model.task], ['输入', model.input], ['优化器', model.optimizer], ['训练轮数', model.epochs], ['批量大小', model.batch], ['学习率', model.lr], ['隐藏单元', model.hidden]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value ?? '未确定'}</strong></div>)}</div><div className="section-label">保存的文本输出<span>原始日志</span></div>{source ? <pre className="output-log">{source.outputs.join('\n') || '源文件没有保存运行输出。'}</pre> : <p>{error || '正在加载原始日志…'}</p>}<div className="notice"><Info size={17} /><span>这些数据来自原文件的历史运行，并未在本工作台重新训练。吞吐量取决于设备；不同配置的结果仅供学习参考。</span></div></>}
      {tab === 'source' && <><div className="code-header"><span><FileCode2 size={15} />{model.file}</span><button className="button small" onClick={copy} disabled={!source}><Copy size={14} />复制</button></div>{source ? <pre className="code-view" tabIndex={0}>{source.code.split('\n').map((line, i) => <div key={i}><span className="line-number" aria-hidden="true">{i + 1}</span><code>{line || ' '}</code></div>)}</pre> : <div className="loading-state">{error || <><LoaderCircle className="spin" size={20} />加载源代码…</>}</div>}<div className="notice"><Info size={17} />仅阅读源代码，不执行 Python 或 Notebook 中的任何内容。</div></>}
    </div>
  </Modal>;
}
