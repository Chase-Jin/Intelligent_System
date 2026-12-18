import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ArrowDownToLine, ArrowRight, ArrowUpRight, BookOpen, Box, Braces, Check, CheckCheck, ChevronDown, ChevronRight, CircleHelp, Command, FileCode2, FileText, FolderOpen, GitCompareArrows, Grid2X2, Heart, Info, Layers3, LayoutGrid, List, LoaderCircle, Menu, Network, Plus, Search, Settings2, SlidersHorizontal, Sparkles, Upload, X } from 'lucide-react';
import { models as builtins, families, primaryMetric } from './data/models.js';
import { ModelCard, Modal, EmptyState } from './components/UI.jsx';
import Compare, { PageTitle } from './components/Compare.jsx';
import Detail from './components/Detail.jsx';
import { loadLocal, saveLocal, getImports, putImport } from './lib/storage.js';
import { buildReport, exportReport } from './lib/export.js';
import { projectConfig } from './project.config.js';
import { MAX_FILE_BYTES } from '../shared/import-parser.js';

const pages = { library: '模型库', compare: '对比工作台', training: '训练记录', notes: '学习笔记', favorites: '我的收藏' };
const validPages = Object.keys(pages);
const safeArray = value => Array.isArray(value) ? value.filter(v => typeof v === 'string') : [];

function NetworkMark({ small = false }) {
  return <span className={`brand-mark ${small ? 'small' : ''}`}><svg viewBox="0 0 32 32" fill="none"><path d="M8 9 L23 7 L25 23 L8 25 L8 9 L25 23 M8 25 L23 7" stroke="currentColor" strokeWidth="1.7" />{[[8, 9], [23, 7], [25, 23], [8, 25], [16, 16]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="3" fill="currentColor" stroke="#1c644d" strokeWidth="1.5" />)}</svg></span>;
}

export default function App() {
  const [page, setPage] = useState(() => validPages.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'library');
  const [imports, setImports] = useState([]);
  const [selectedIds, setSelectedIds] = useState(() => safeArray(loadLocal('selected', ['lenet', 'resnet'])).slice(0, projectConfig.maxCompare));
  const [favoriteIds, setFavoriteIds] = useState(() => safeArray(loadLocal('favorites', [])));
  const [family, setFamily] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('default');
  const [layout, setLayout] = useState(() => loadLocal('layout', 'grid') === 'list' ? 'list' : 'grid');
  const [detail, setDetail] = useState(null);
  const [modal, setModal] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [toastState, setToastState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [importErrors, setImportErrors] = useState([]);
  const [projectName, setProjectName] = useState(() => { const name = loadLocal('projectName', projectConfig.projectName); return typeof name === 'string' ? name : projectConfig.projectName; });
  const [notes, setNotes] = useState(() => { const n = loadLocal('notes', []); return Array.isArray(n) ? n.filter(x => x && typeof x.title === 'string' && typeof x.body === 'string') : []; });
  const [editingNote, setEditingNote] = useState(null);
  const [draftName, setDraftName] = useState(projectName);
  const [pickerQuery, setPickerQuery] = useState('');
  const [readError, setReadError] = useState(false);
  const fileInput = useRef(null), searchInput = useRef(null), toastTimer = useRef(null), workerRef = useRef(null);
  const models = useMemo(() => [...builtins, ...imports], [imports]);
  const selected = useMemo(() => selectedIds.map(id => models.find(model => model.id === id)).filter(Boolean), [models, selectedIds]);
  const toast = useCallback((message, type = 'success') => {
    setToastState({ message, type }); clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastState(null), 4200);
  }, []);
  useEffect(() => {
    getImports().then(setImports).catch(() => { setReadError(true); toast('无法读取本地导入库，请检查浏览器存储权限', 'error'); });
    return () => { clearTimeout(toastTimer.current); workerRef.current?.terminate(); };
  }, [toast]);
  useEffect(() => { if (!saveLocal('selected', selectedIds)) toast('对比清单未能保存到本地', 'error'); }, [selectedIds, toast]);
  useEffect(() => { if (!saveLocal('favorites', favoriteIds)) toast('收藏未能保存到本地', 'error'); }, [favoriteIds, toast]);
  useEffect(() => { saveLocal('layout', layout); }, [layout]);
  useEffect(() => { document.title = `${projectName} · ${projectConfig.subtitle}`; }, [projectName]);
  const navigate = useCallback(next => {
    setPage(next); location.hash = next; setMobileNav(false); setQuery(''); setFamily('all');
    window.scrollTo({ top: 0 });
  }, []);
  useEffect(() => {
    const handler = () => { const value = location.hash.slice(1); if (validPages.includes(value)) { setPage(value); setMobileNav(false); } };
    window.addEventListener('hashchange', handler); return () => window.removeEventListener('hashchange', handler);
  }, []);
  useEffect(() => {
    const handler = event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); searchInput.current?.focus(); }
    };
    window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler);
  }, []);
  const toggleSelected = useCallback(id => {
    setSelectedIds(previous => {
      if (previous.includes(id)) return previous.filter(item => item !== id);
      if (previous.length >= projectConfig.maxCompare) { toast(`最多对比 ${projectConfig.maxCompare} 个模型，请先移除一个`, 'error'); return previous; }
      return [...previous, id];
    });
  }, [toast]);
  const toggleFavorite = useCallback(id => { setFavoriteIds(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]); }, []);
  const closeModal = useCallback(() => setModal(null), []);
  const closeDetail = useCallback(() => setDetail(null), []);
  const openPicker = () => { setPickerQuery(''); setModal('picker'); };

  const baseModels = page === 'favorites' ? models.filter(model => favoriteIds.includes(model.id)) : models;
  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    const result = baseModels.filter(model => (family === 'all' || model.family === family) && `${model.name} ${model.family} ${model.caption} ${model.file} ${model.tags.join(' ')}`.toLocaleLowerCase().includes(needle));
    if (sort === 'name') result.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'family') result.sort((a, b) => a.family.localeCompare(b.family));
    return result;
  }, [baseModels, family, query, sort]);

  async function parseFiles(files) {
    if (!files.length) return;
    if (files.length > 30) { toast('每次最多导入 30 个文件', 'error'); return; }
    setBusy(true); setImportErrors([]);
    try {
      const result = await new Promise((resolve, reject) => {
        const worker = new Worker(new URL('./lib/import.worker.js', import.meta.url), { type: 'module' }); workerRef.current = worker;
        worker.onmessage = event => { resolve(event.data); worker.terminate(); workerRef.current = null; };
        worker.onerror = () => { reject(new Error('解析文件失败，请检查文件内容')); worker.terminate(); workerRef.current = null; };
        worker.postMessage(files);
      });
      let added = 0, duplicates = 0; const errors = [...result.errors]; const addedFiles = new Set(models.map(model => model.file));
      const newModels = [];
      for (const model of result.models) {
        if (addedFiles.has(model.file)) { duplicates++; continue; }
        try { await putImport(model); newModels.push(model); addedFiles.add(model.file); added++; }
        catch { errors.push(`${model.file}：本地存储失败，可能空间不足`); }
      }
      setImports(previous => [...previous, ...newModels]); setImportErrors(errors);
      if (added) { navigate('library'); setModal(null); toast(`已导入 ${added} 个模型${duplicates ? `，跳过 ${duplicates} 个同名文件` : ''}`); }
      else if (!errors.length) toast('这些源文件已在模型库中，无需重复导入');
      if (errors.length) { setModal('import'); if (!added) toast('部分文件无法导入，请查看原因', 'error'); }
    } catch (error) { toast(error.message, 'error'); }
    finally { setBusy(false); }
  }
  async function browseFiles() {
    if (window.neuroscope) {
      try { await parseFiles(await window.neuroscope.openSources()); } catch (error) { toast(error.message, 'error'); }
    } else fileInput.current.click();
  }
  async function browserFiles(files) {
    const valid = [], errors = [];
    if (files.length > 30) { toast('每次最多导入 30 个文件', 'error'); return; }
    for (const file of files) {
      if (file.size > MAX_FILE_BYTES) { errors.push(`${file.name}：文件超过 10 MB`); continue; }
      try { valid.push({ name: file.name, text: await file.text() }); } catch { errors.push(`${file.name}：读取失败`); }
    }
    await parseFiles(valid);
    if (errors.length) { setImportErrors(previous => [...previous, ...errors]); setModal('import'); }
  }
  async function handleExport(format) {
    try { const result = await exportReport(buildReport(selected, projectName), format); if (!result.canceled) toast('对比报告已导出'); }
    catch { toast('导出失败，请检查保存位置和权限', 'error'); }
  }
  function saveNote() {
    if (!editingNote?.title.trim() || !editingNote.body.trim()) { toast('请填写笔记标题和内容', 'error'); return; }
    const note = { ...editingNote, title: editingNote.title.trim(), updatedAt: new Date().toISOString() };
    const updated = notes.some(n => n.id === note.id) ? notes.map(n => n.id === note.id ? note : n) : [note, ...notes];
    if (!saveLocal('notes', updated)) { toast('存储空间不足，笔记未能保存', 'error'); return; }
    setNotes(updated); setModal(null); toast('学习笔记已保存');
  }
  function editNote(note) { setEditingNote(note || { id: crypto.randomUUID(), title: '', body: '' }); setModal('note'); }

  const stats = [
    { label: '收录模型', value: models.length, unit: '个', icon: Box, hint: '从经典结构到前沿架构' },
    { label: '网络家族', value: new Set(models.map(m => m.family)).size, unit: '类', icon: Network, hint: '探索不同的信息流动方式' },
    { label: '训练记录', value: models.filter(m => m.accuracy != null || m.perplexity != null || m.loss != null).length, unit: '份', icon: Activity, hint: '保留真实运行的最终结果' },
    { label: '源代码文件', value: models.length, unit: '份', icon: FileCode2, hint: '结构与实现，一一对应' },
  ];

  return <div className="app-shell">
    {mobileNav && <div className="sidebar-shade" onClick={() => setMobileNav(false)} />}
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <a className="brand" href="#library" onClick={event => { event.preventDefault(); navigate('library'); }}><NetworkMark /><span><strong>{projectName}</strong><small>{projectConfig.subtitle}</small></span></a>
      <div className="workspace-label"><span className="workspace-dot" />个人工作空间<ChevronDown size={13} /></div>
      <span className="nav-caption">探索与分析</span>
      <nav aria-label="主导航">{[['library', LayoutGrid], ['compare', GitCompareArrows], ['training', Activity], ...(projectConfig.feature.notes ? [['notes', BookOpen]] : [])].map(([id, Icon]) => <button key={id} onClick={() => navigate(id)} className={`nav-item ${page === id ? 'active' : ''}`} aria-current={page === id ? 'page' : undefined}><Icon size={18} /><span>{pages[id]}</span>{id === 'library' && <small>{models.length}</small>}{id === 'compare' && selected.length > 0 && <small>{selected.length}</small>}</button>)}</nav>
      <div className="sidebar-divider" /><span className="nav-caption">我的空间</span><button className={`nav-item ${page === 'favorites' ? 'active' : ''}`} onClick={() => navigate('favorites')}><Heart size={18} /><span>我的收藏</span>{favoriteIds.length > 0 && <small>{favoriteIds.length}</small>}</button>
      <button className="nav-item" onClick={() => { setDraftName(projectName); setModal('settings'); }}><Settings2 size={18} /><span>工作空间设置</span></button>
      <div className="sidebar-bottom"><div className="learning-card"><span className="learning-icon"><Sparkles size={16} /></span><strong>连接结构与直觉</strong><p>从一行代码出发，<br />理解网络背后的设计。</p><button onClick={() => setModal('guide')}>开始探索<ArrowUpRight size={15} /></button><div className="learning-lines"><i /><i /><i /></div></div><button className="help-button" onClick={() => setModal('help')}><CircleHelp size={17} />使用帮助<ArrowUpRight size={14} /></button><div className="sidebar-user"><span className="avatar">N</span><div><strong>本地研究员</strong><small>所有探索，保存在此设备</small></div><span className="online-dot" /></div></div>
    </aside>

    <div className="main-shell"><header className="topbar"><div className="breadcrumb"><button className="mobile-menu icon-button" aria-label="打开导航" onClick={() => setMobileNav(!mobileNav)}><Menu size={20} /></button><span>工作空间</span><ChevronRight size={13} /><strong>{pages[page]}</strong></div><div className="topbar-right"><span className="local-status"><span />本地工作空间</span><div className="topbar-separator" /><button className="icon-button" onClick={() => setModal('help')} aria-label="使用帮助"><CircleHelp size={18} /></button><span className="top-avatar">N</span></div></header>
      <main className="workspace-main" id="main-content">
        {['library', 'favorites'].includes(page) && <>
          <PageTitle eyebrow={page === 'favorites' ? 'YOUR PERSONAL COLLECTION' : 'EXPLORE THE ARCHITECTURE'} title={page === 'favorites' ? '我的收藏' : <>每一种结构，都有它的<span className="title-emphasis">思考方式。</span></>} description={page === 'favorites' ? '保存值得反复研究的结构，建立自己的网络知识地图。' : '探索经典神经网络，读懂设计思路，在对比中建立直觉。'} actions={<>{projectConfig.feature.import && <button className="button" onClick={() => { setImportErrors([]); setModal('import'); }}><Upload size={16} />导入模型</button>}<button className="button primary" onClick={openPicker}><Plus size={17} />新建对比</button></>} />
          {page === 'library' && <><div className="stats-grid">{stats.map(({ label, value, unit, icon: Icon, hint }) => <div className="stat-card" key={label}><div><span>{label}</span><Icon size={17} /></div><strong>{String(value).padStart(2, '0')}<small>{unit}</small></strong><p>{hint}</p></div>)}</div><div className="library-heading"><div><h2>模型库</h2><span>从基础到进阶，找到你的下一个探索方向</span></div><span className="source-status"><CheckCheck size={14} />基于附件源代码整理</span></div></>}
          <div className="family-tabs" role="group" aria-label="网络类型">{[...families, ...(models.some(m => m.family === 'Other') ? [{ id: 'Other', name: '待分类', short: 'Other' }] : [])].map(item => { const count = item.id === 'all' ? baseModels.length : baseModels.filter(m => m.family === item.id).length; return <button key={item.id} className={family === item.id ? 'active' : ''} onClick={() => setFamily(item.id)}>{item.id !== 'all' && <span className={`tab-dot family-dot-${item.id}`} />}{item.name}<span className="tab-count">{count}</span></button>; })}</div>
          <div className="library-toolbar"><label className="search-box"><Search size={16} /><input placeholder="搜索模型、结构或关键词…" value={query} onChange={event => setQuery(event.target.value)} ref={searchInput} aria-label="搜索模型" />{query ? <button className="icon-button" onClick={() => setQuery('')} aria-label="清除搜索"><X size={14} /></button> : <kbd><Command size={10} />K</kbd>}</label><div className="toolbar-end"><label className="sort-select"><SlidersHorizontal size={14} /><select value={sort} onChange={event => setSort(event.target.value)} aria-label="模型排序"><option value="default">默认排序</option><option value="name">名称排序</option><option value="family">网络家族</option></select><ChevronDown size={12} /></label><div className="view-toggle"><button className={layout === 'grid' ? 'active' : ''} aria-label="卡片视图" aria-pressed={layout === 'grid'} onClick={() => setLayout('grid')}><Grid2X2 size={16} /></button><button className={layout === 'list' ? 'active' : ''} aria-label="列表视图" aria-pressed={layout === 'list'} onClick={() => setLayout('list')}><List size={17} /></button></div></div></div>
          <div className="result-caption"><span>共 <strong>{visible.length}</strong> 个模型{query && <> · 搜索“{query}”</>}</span><span>选择模型，开启并排对比 <GitCompareArrows size={13} /></span></div>
          {visible.length ? <div className={`model-grid ${layout === 'list' ? 'model-list' : ''}`}>{visible.map(model => <ModelCard key={model.id} model={model} selected={selectedIds.includes(model.id)} favorite={favoriteIds.includes(model.id)} onSelect={toggleSelected} onOpen={setDetail} onFavorite={toggleFavorite} list={layout === 'list'} />)}</div> : <EmptyState icon={page === 'favorites' ? Heart : Search} title={page === 'favorites' && !favoriteIds.length ? '把感兴趣的模型留在这里' : '没有找到匹配的模型'} description={page === 'favorites' && !favoriteIds.length ? '点击模型卡片上的爱心，即可加入收藏。' : '试试其他关键词，或切换网络类型。'}><button className="button" onClick={() => { setQuery(''); setFamily('all'); if (page === 'favorites') navigate('library'); }}>{page === 'favorites' ? '探索模型库' : '重置筛选'}<ArrowRight size={15} /></button></EmptyState>}
          <div className="catalog-footnote"><Info size={13} /><span>指标来自附件的历史训练输出 · 不同配置的结果仅供学习参考</span><span>保持好奇，持续探索。</span></div>
        </>}
        {page === 'compare' && <Compare selected={selected} onRemove={toggleSelected} onAdd={openPicker} onOpen={setDetail} onExport={handleExport} canExport={projectConfig.feature.export} maxCompare={projectConfig.maxCompare} />}
        {page === 'training' && <><PageTitle eyebrow="LEARN FROM THE RESULTS" title="训练记录" description="回到原始运行现场，观察每个网络留下的结果。" actions={<span className="pill"><span className="green-dot" />附件历史记录</span>} /><div className="notice"><Info size={17} /><span>展示源文件中已保存的最终文本指标。未启动训练任务；GNN 脚本的结果尚未记录。</span></div><div className="training-filters"><label className="search-box"><Search size={16} /><input placeholder="搜索训练记录…" value={query} onChange={event => setQuery(event.target.value)} ref={searchInput} aria-label="搜索训练记录" /></label><select className="standalone-select" aria-label="按网络家族筛选训练记录" value={family} onChange={event => setFamily(event.target.value)}>{families.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select></div><div className="table-scroll records-table"><table><thead><tr><th>模型</th><th>数据集</th><th>最终指标</th><th>轮数</th><th>记录状态</th><th /></tr></thead><tbody>{visible.map(model => { const metric = primaryMetric(model); return <tr key={model.id}><td><button className="table-model" onClick={() => setDetail(model)}><span className={`model-table-icon family-bg-${model.family}`}><Layers3 size={17} /></span><span>{model.name}<small>{model.family}</small></span></button></td><td>{model.dataset}</td><td><strong>{metric.value}</strong><small className="table-subtext">{metric.label}</small></td><td>{model.epochs ?? '—'}</td><td><span className={`record-status ${metric.value === '未记录' ? 'pending' : ''}`}><span />{metric.value === '未记录' ? '未保存输出' : '已有运行记录'}</span></td><td><button className="icon-button" onClick={() => setDetail(model)} aria-label={`查看 ${model.name} 记录`}><ArrowUpRight size={17} /></button></td></tr>; })}{!visible.length && <tr><td colSpan="6" className="table-empty">没有匹配的训练记录</td></tr>}</tbody></table></div></>}
        {page === 'notes' && <><PageTitle eyebrow="MAKE KNOWLEDGE YOUR OWN" title="学习笔记" description="留下一个问题，记录一次理解，让知识在连接中生长。" actions={<button className="button primary" onClick={() => editNote()}><Plus size={16} />新建笔记</button>} /><div className="notes-intro"><BookOpen size={34} strokeWidth={1.4} /><div><h2>好问题，是理解结构的第一步。</h2><p>从这些问题开始，在代码中找到自己的答案。</p></div></div><div className="prompt-grid">{[['为什么 ResNet 更容易训练？', '观察残差块中的 Y += X，思考恒等连接如何帮助信息与梯度传播。'], ['1×1 卷积做了什么？', '对比 NiN 与 GoogLeNet 中的 1×1 卷积，观察通道映射和非线性。'], ['GRU 和 LSTM 如何取舍？', '比较门控机制、状态数量和附件中的手写/API 实现。']].map(([title, body]) => <button key={title} onClick={() => editNote({ id: crypto.randomUUID(), title, body: body + '\n\n我的观察：\n' })}><Sparkles size={17} /><strong>{title}</strong><span>以此创建笔记<ArrowUpRight size={14} /></span></button>)}</div><div className="library-heading"><h2>我的笔记 <small>{notes.length}</small></h2><span className="source-status"><CheckCheck size={14} />保存在此设备</span></div>{notes.length ? <div className="notes-grid">{notes.map(note => <button key={note.id} className="note-card" onClick={() => editNote(note)}><FileText size={20} /><h3>{note.title}</h3><p>{note.body}</p><small>{new Date(note.updatedAt).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' })} · 点击编辑</small></button>)}</div> : <EmptyState icon={FileText} title="给第一次理解，留个位置" description="选择上方的问题，或创建一篇属于你的学习笔记。" />}</>}
        <footer className="workspace-footer"><Network size={13} /><span>{projectName} · 为理解而构建</span><span>React + Electron<span className="footer-dot">·</span>本地优先</span></footer>
      </main>
      {['library', 'favorites'].includes(page) && selected.length > 0 && <div className="compare-dock"><div className="dock-icon"><GitCompareArrows size={19} /></div><div className="dock-description"><strong>对比清单 <span>{selected.length} / {projectConfig.maxCompare}</span></strong><small>让不同结构的设计思路，一目了然</small></div><div className="dock-models">{selected.map(model => <span key={model.id}>{model.name}<button onClick={() => toggleSelected(model.id)} aria-label={`从清单移除 ${model.name}`}><X size={12} /></button></span>)}</div><button className="clear-selection" onClick={() => setSelectedIds([])}>清空</button><button className="button primary" onClick={() => navigate('compare')}>开始对比<ArrowRight size={16} /></button></div>}
    </div>

    <input type="file" hidden multiple accept=".ipynb,.py" ref={fileInput} onChange={event => { browserFiles([...event.target.files]); event.target.value = ''; }} />
    {detail && <Detail model={detail} onClose={closeDetail} selected={selectedIds.includes(detail.id)} onSelect={toggleSelected} toast={toast} />}
    {modal === 'picker' && <Modal title="选择要对比的模型" onClose={closeModal} wide><div className="picker-intro"><p>选择 2–{projectConfig.maxCompare} 个模型，探索结构与训练配置的差异。</p><span>已选 {selected.length} / {projectConfig.maxCompare}</span></div><label className="search-box picker-search"><Search size={16} /><input placeholder="搜索模型名称或家族…" value={pickerQuery} onChange={event => setPickerQuery(event.target.value)} aria-label="搜索可对比模型" autoFocus /></label><div className="picker-list">{models.filter(model => `${model.name} ${model.family}`.toLowerCase().includes(pickerQuery.toLowerCase())).map(model => <button key={model.id} className={selectedIds.includes(model.id) ? 'active' : ''} onClick={() => toggleSelected(model.id)} disabled={!selectedIds.includes(model.id) && selected.length >= projectConfig.maxCompare}><span className={`family-tag family-${model.family}`}>{model.family}</span><div><strong>{model.name}</strong><small>{model.caption}</small></div><span className={`select-check ${selectedIds.includes(model.id) ? 'checked' : ''}`}>{selectedIds.includes(model.id) && <Check size={12} />}</span></button>)}</div><div className="modal-actions"><button className="button" onClick={() => setSelectedIds([])}>清空选择</button><button className="button primary" disabled={selected.length < 2} onClick={() => { setModal(null); navigate('compare'); }}>开始对比 {selected.length > 0 && `(${selected.length})`}<ArrowRight size={16} /></button></div></Modal>}
    {modal === 'import' && <Modal title="导入本地模型" onClose={closeModal}><p className="modal-description">把源代码带进工作台，继续探索网络结构。</p><div className={`drop-zone ${busy ? 'is-busy' : ''}`} onDragOver={event => { event.preventDefault(); event.currentTarget.classList.add('drag-over'); }} onDragLeave={event => event.currentTarget.classList.remove('drag-over')} onDrop={event => { event.preventDefault(); event.currentTarget.classList.remove('drag-over'); if (!busy) browserFiles([...event.dataTransfer.files]); }}><span className="upload-icon">{busy ? <LoaderCircle size={28} className="spin" /> : <Upload size={28} />}</span><h3>{busy ? '正在解析源文件…' : '将文件拖到这里'}</h3><p>Jupyter Notebook (.ipynb) 或 Python (.py)</p><button className="button primary" onClick={browseFiles} disabled={busy}>{busy ? '解析中' : '选择本地文件'}<FolderOpen size={16} /></button><small>每个文件最大 10 MB · 每次最多 30 个</small></div><div className="notice"><Info size={17} /><span>在本地提取代码与保存的训练输出，不执行源文件。同名文件会自动跳过。</span></div>{readError && <p className="error-text">本地存储不可用，暂时无法保存新模型。</p>}{importErrors.length > 0 && <div className="import-errors"><strong>以下文件需要检查</strong>{importErrors.map((error, i) => <p key={i}>{error}</p>)}</div>}</Modal>}
    {modal === 'settings' && <Modal title="工作空间设置" onClose={closeModal}><label className="field-label">项目名称<input maxLength={24} value={draftName} onChange={event => setDraftName(event.target.value)} placeholder="NeuroScope" /></label><div className="settings-info"><Braces size={20} /><div><strong>React + Electron</strong><p>界面与桌面能力通过隔离的 IPC 连接。</p></div></div><div className="config-grid"><div><span>对比模型上限</span><strong>{projectConfig.maxCompare} 个</strong></div><div><span>存储方式</span><strong>设备本地存储</strong></div></div><div className="notice"><Info size={17} /><span>导入模型、收藏和笔记保存在当前设备。项目名称仅用于工作台显示与导出报告。</span></div><div className="modal-actions"><button className="button" onClick={closeModal}>取消</button><button className="button primary" onClick={() => { const name = draftName.trim(); if (!name) { toast('项目名称不能为空', 'error'); return; } if (!saveLocal('projectName', name)) { toast('无法保存项目设置', 'error'); return; } setProjectName(name); setModal(null); toast('工作空间设置已保存'); }}>保存设置</button></div></Modal>}
    {modal === 'note' && editingNote && <Modal title={notes.some(n => n.id === editingNote.id) ? '编辑学习笔记' : '新建学习笔记'} onClose={closeModal}><label className="field-label">标题<input maxLength={100} value={editingNote.title} onChange={event => setEditingNote({ ...editingNote, title: event.target.value })} placeholder="给这次思考起个名字…" /></label><label className="field-label">我的观察<textarea rows={10} maxLength={30000} value={editingNote.body} onChange={event => setEditingNote({ ...editingNote, body: event.target.value })} placeholder="从结构、代码或结果中，你发现了什么？" /></label><div className="modal-actions"><button className="button" onClick={closeModal}>取消</button><button className="button primary" onClick={saveNote}>保存笔记<Check size={16} /></button></div></Modal>}
    {modal === 'help' && <Modal title="让探索更顺手" onClose={closeModal}><div className="help-intro"><NetworkMark /><div><h3>欢迎来到 {projectName}</h3><p>一个连接神经网络结构、代码与实验结果的本地工作台。</p></div></div><div className="help-steps">{[['01', '发现结构', '按网络家族筛选，或搜索模型、模块和关键词。点击卡片查看关键模块、训练配置和完整源代码。'], ['02', '并排对比', '点击卡片右上角的勾选框，选择 2–4 个模型，再点击“开始对比”。可导出 JSON 或 CSV 报告。'], ['03', '保留理解', '收藏感兴趣的模型，记录学习笔记，或导入自己的 Python / Notebook 文件。']].map(([n, title, text]) => <div key={n}><span>{n}</span><div><h3>{title}</h3><p>{text}</p></div></div>)}</div><div className="notice"><Command size={17} /><span>⌘ / Ctrl + K 聚焦搜索；Esc 关闭弹窗。支持键盘 Tab 导航。</span></div></Modal>}
    {modal === 'guide' && <Modal title="从经典结构开始探索" onClose={closeModal}><p className="modal-description">用三个问题，连接代码与直觉。</p><div className="guide-list">{[['lenet', '01', '卷积网络如何理解一张图？', '从 LeNet 的卷积、池化与分类器开始。'], ['resnet', '02', '深度增加后，信息怎样流动？', '沿着 ResNet 的捷径连接追踪残差。'], ['transformer', '03', '如果不用循环，怎样理解序列？', '探索注意力与编码器—解码器结构。']].map(([id, n, title, desc]) => <button key={id} onClick={() => { setModal(null); setDetail(models.find(m => m.id === id)); }}><span>{n}</span><div><strong>{title}</strong><p>{desc}</p></div><ArrowUpRight size={19} /></button>)}</div></Modal>}
    {toastState && <div className={`toast ${toastState.type}`} role={toastState.type === 'error' ? 'alert' : 'status'}>{toastState.type === 'error' ? <Info size={17} /> : <Check size={17} />}<span>{toastState.message}</span><button onClick={() => setToastState(null)} aria-label="关闭提示"><X size={15} /></button></div>}
  </div>;
}
