import React from 'react';

const palette = {
  CNN: ['#c5ddcd', '#acd0ba', '#8eb8a1', '#6b9b84', '#e7cc9d'],
  RNN: ['#eadbc3', '#d8bc8d', '#c4a06b', '#a88550', '#a8c9b8'],
  Transformer: ['#dedcf0', '#c1bcdf', '#a69dca', '#8c81b3', '#adc9d9'],
  GNN: ['#d3e6ee', '#b0d1df', '#8bb6c9', '#6398b0', '#abcab5'],
};

function Cuboid({ x, y = 41, w = 17, h = 52, depth = 7, fill }) {
  return <g stroke={fill} strokeWidth="1" strokeLinejoin="round">
    <path d={`M${x},${y} l${depth},-${depth} h${w} v${h} l-${depth},${depth} Z`} fill={fill} opacity=".55" />
    <path d={`M${x},${y} h${w} v${h} h-${w} Z`} fill={fill} />
    <path d={`M${x},${y} l${depth},-${depth} h${w} l-${depth},${depth} Z`} fill="white" opacity=".35" />
  </g>;
}
export default function Architecture({ model, large = false }) {
  const c = palette[model.family] || palette.CNN;
  const type = model.variant;
  const blockCount = type === 'vgg' ? 11 : type === 'deep' ? 8 : 6;
  return <svg className={`architecture ${large ? 'large' : ''}`} viewBox="0 0 360 142" role="img" aria-label={`${model.name} 结构概念图，具体层配置见详情`}>
    <defs><pattern id={`dots-${model.id}`} width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".65" fill="#bdc6bd" opacity=".36" /></pattern></defs>
    <rect width="360" height="142" fill={`url(#dots-${model.id})`} />
    {['sequential', 'deep', 'vgg', 'nin', 'bn'].includes(type) && <>
      <path d="M27 72 H327" stroke="#b8c5bb" strokeWidth="1.2" />
      <path d="M322 68 l6 4 -6 4" fill="none" stroke="#94a69a" />
      {Array.from({ length: blockCount }, (_, i) => {
        const x = 33 + i * (265 / (blockCount - 1));
        const h = Math.max(22, 68 - i * 6);
        return <g key={i}><Cuboid x={x} y={72 - h / 2} w={i > blockCount - 3 ? 9 : 15} h={h} fill={c[Math.min(Math.floor(i / 2), 4)]} />{type === 'bn' && i < 4 && <rect x={x + 23} y="51" width="5" height="40" rx="2" fill="#b9add4" />}</g>;
      })}
      <text x="33" y="125">INPUT</text><text x="155" y="125">{type === 'nin' ? '1×1 CONV' : 'FEATURE EXTRACTION'}</text><text x="290" y="125">OUTPUT</text>
    </>}
    {['residual', 'dense'].includes(type) && <>
      <path d="M27 78 H329" stroke="#b8c5bb" />
      {[35, 91, 147, 203, 259].map((x, i) => <Cuboid key={x} x={x} y={52 + i * 3} w={21} h={52 - i * 6} fill={c[Math.min(i, 3)]} />)}
      {[0, 1, 2].map(i => <path key={i} d={`M${61 + i * 56} 72 V${26 - (type === 'dense' ? i * 4 : 0)} H${type === 'dense' ? 283 : 147 + i * 56} V61`} fill="none" stroke={c[3]} strokeWidth="1.3" opacity=".75" />)}
      {[147, 203, 259].map(x => <g key={x}><circle cx={x - 9} cy="78" r="6" fill="#f4f8f4" stroke={c[3]} /><text className="plus-sign" x={x - 9} y="81" textAnchor="middle">{type === 'dense' ? '∥' : '+'}</text></g>)}
      <text x="35" y="126">INPUT</text><text x="134" y="126">{type === 'dense' ? 'DENSE CONNECTIONS' : 'SKIP CONNECTIONS'}</text><text x="285" y="126">OUTPUT</text>
    </>}
    {type === 'inception' && <>
      <path d="M34 73 H87 M87 73 V30 H120 M87 73 V58 H120 M87 73 V88 H120 M87 73 V116 H120 M231 30 H270 V73 H326 M231 58 H270 M231 88 H270 M231 116 H270" fill="none" stroke="#a8b8ac" />
      {[30, 58, 88, 116].map((y, i) => <g key={y}><rect x="120" y={y - 10} width="46" height="20" rx="4" fill={c[i]} /><text className="block-label" x="143" y={y + 3} textAnchor="middle">{['1×1', '1×1', '1×1', 'POOL'][i]}</text><path d={`M166 ${y} H188`} stroke="#a8b8ac" /><rect x="188" y={y - 10} width="43" height="20" rx="4" fill={c[i]} /><text className="block-label" x="209" y={y + 3} textAnchor="middle">{['1×1', '3×3', '5×5', '1×1'][i]}</text></g>)}
      <circle cx="287" cy="73" r="11" fill="#fff" stroke="#91ac9c" /><text x="287" y="76" textAnchor="middle" className="plus-sign">∥</text>
    </>}
    {['recurrent', 'gated', 'lstm', 'stacked'].includes(type) && <>
      {[55, 152, 249].map((x, i) => <g key={x}>
        <path d={`M${x + 27} 108 V88 M${x + 27} 52 V29 M${x + 55} 70 H${x + 95}`} stroke="#c2b08f" fill="none" />
        <rect x={x} y="52" width="55" height="36" rx="7" fill={c[i + 1]} /><text x={x + 27} y="74" textAnchor="middle" className="block-label">{type === 'recurrent' ? 'tanh' : type === 'gated' ? 'GRU' : 'LSTM'}</text>
        <circle cx={x + 27} cy="113" r="7" fill={c[0]} /><circle cx={x + 27} cy="24" r="7" fill={c[4]} />
        <text x={x + 27} y="137" textAnchor="middle">{['t − 1', 't', 't + 1'][i]}</text>
        {type === 'stacked' && <rect x={x} y="8" width="55" height="20" rx="4" fill={c[0]} />}
      </g>)}
      <path d="M71 52 V37 H106 V59" fill="none" stroke="#ac8b54" /><path d="M100 54 l6 6 3 -8" fill="none" stroke="#ac8b54" />
    </>}
    {type === 'attention' && <>
      <path d="M36 72 H326" stroke="#b8b4cd" />
      {[{ x: 37, label: 'EMBED', h: 38 }, { x: 113, label: 'ENCODER', h: 72 }, { x: 218, label: 'DECODER', h: 72 }, { x: 302, label: 'LINEAR', h: 38 }].map((b, i) => <g key={b.x}><rect x={b.x} y={72 - b.h / 2} width={i === 0 || i === 3 ? 35 : 62} height={b.h} rx="5" fill={c[i]} />{i > 0 && i < 3 && [0, 1, 2].map(n => <rect key={n} x={b.x + 8} y={47 + n * 18} width="46" height="11" rx="2" fill="#fff" opacity=".5" />)}<text x={b.x + (i === 0 || i === 3 ? 17 : 31)} y="128" textAnchor="middle">{b.label}</text></g>)}
      <path d="M145 36 V20 H249 V36" fill="none" stroke={c[3]} />
    </>}
    {type === 'graph' && <>
      {[[35, 62], [65, 30], [92, 82], [43, 110], [109, 40], [155, 70], [195, 33], [220, 100], [253, 60], [302, 70]].map(([x, y], i, a) => <g key={x}>{a.slice(i + 1).filter((_, j) => j < 2).map(([xx, yy]) => <path key={xx} d={`M${x} ${y} L${xx} ${yy}`} stroke={c[1]} />)}</g>)}
      {[[35, 62], [65, 30], [92, 82], [43, 110], [109, 40], [155, 70], [195, 33], [220, 100], [253, 60], [302, 70]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i > 4 ? 10 : 7} fill={c[i % 4]} stroke="white" strokeWidth="2" />)}
      <text x="41" y="137">NEIGHBORS</text><text x="149" y="137">AGGREGATE</text><text x="271" y="137">PREDICT</text>
    </>}
  </svg>;
}
