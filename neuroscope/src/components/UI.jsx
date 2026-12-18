import React, { useEffect, useRef } from 'react';
import { X, Check, ArrowUpRight, GitCompareArrows, Heart, FileCode2 } from 'lucide-react';
import Architecture from './Architecture.jsx';
import { primaryMetric } from '../data/models.js';

export function Modal({ title, children, onClose, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current.focus();
    function keydown(event) {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); }
      if (event.key === 'Tab') {
        const items = [...ref.current.querySelectorAll('button:not(:disabled), input, textarea, select, [tabindex="0"]')].filter(el => el.offsetParent !== null);
        if (!items.length) { event.preventDefault(); return; }
        if (event.shiftKey && (document.activeElement === items[0] || document.activeElement === ref.current)) { items.at(-1).focus(); event.preventDefault(); }
        if (!event.shiftKey && document.activeElement === items.at(-1)) { items[0].focus(); event.preventDefault(); }
      }
    }
    document.addEventListener('keydown', keydown);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', keydown); if (previous?.isConnected) previous.focus(); };
  }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
      <div className="modal-header"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="关闭弹窗"><X size={20} /></button></div>
      {children}
    </section>
  </div>;
}

export function ModelCard({ model, selected, favorite, onSelect, onOpen, onFavorite, list = false }) {
  const metric = primaryMetric(model);
  return <article className={`model-card ${selected ? 'selected' : ''} ${list ? 'list-card' : ''}`}>
    <div className="card-top"><span className={`family-tag family-${model.family}`}>{model.family}</span><div className="card-top-actions"><button className={`favorite-button ${favorite ? 'is-favorite' : ''}`} onClick={() => onFavorite(model.id)} aria-label={`${favorite ? '取消收藏' : '收藏'} ${model.name}`} title={favorite ? '取消收藏' : '收藏模型'}><Heart size={15} fill={favorite ? 'currentColor' : 'none'} /></button><button className={`select-check ${selected ? 'checked' : ''}`} onClick={() => onSelect(model.id)} aria-label={`${selected ? '移出对比' : '加入对比'} ${model.name}`} aria-pressed={selected}>{selected && <Check size={12} strokeWidth={3} />}</button></div></div>
    <button className="card-open" onClick={() => onOpen(model)} aria-label={`查看 ${model.name} 详情`}><Architecture model={model} /><div className="card-title"><h3>{model.name}</h3><ArrowUpRight size={17} /></div><p>{model.caption}</p></button>
    <div className="card-tags">{model.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
    <div className="card-metrics"><div><span>{metric.label}</span><strong className={metric.value === '未记录' ? 'muted-value' : ''}>{metric.value}</strong></div><div><span>训练轮数</span><strong>{model.epochs ?? '—'}<small>{model.epochs ? ' epochs' : ''}</small></strong></div></div>
    <div className="card-footer"><span><FileCode2 size={12} />{model.imported ? '本地导入' : model.file.endsWith('.py') ? 'Python 脚本' : 'Jupyter Notebook'}</span><button onClick={() => onSelect(model.id)}><GitCompareArrows size={13} />{selected ? '已加入对比' : '加入对比'}</button></div>
  </article>;
}

export function EmptyState({ icon: Icon, title, description, children }) {
  return <div className="empty-state"><span className="empty-icon"><Icon size={28} /></span><h3>{title}</h3><p>{description}</p>{children}</div>;
}
