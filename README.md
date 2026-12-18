# my-picker
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<meta name="theme-color" content="#0f0f12">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="manifest" href="./manifest.json">
<title>今晚冲哪个 · 我的AV库</title>
<style>
  :root {
    --bg: #0f0f12;
    --card: #1a1a22;
    --accent: #ff4d6d;
    --accent2: #7c5cff;
    --text: #f0f0f5;
    --muted: #8888a0;
    --s: #2ecc71;
    --a: #3498db;
    --b: #f39c12;
    --c: #95a5a6;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    background: var(--bg);
    color: var(--text);
    min-height: 100vh;
    padding: 20px 16px 60px;
  }
  .wrap { max-width: 480px; margin: 0 auto; }
  h1 {
    text-align: center;
    font-size: 1.4rem;
    margin-bottom: 4px;
    background: linear-gradient(90deg, var(--accent), var(--accent2));
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  .sub { text-align: center; color: var(--muted); font-size: 0.85rem; margin-bottom: 16px; }
  .toolbar { display: flex; gap: 8px; justify-content: center; margin-bottom: 14px; flex-wrap: wrap; }
  .toolbar button {
    border: 1px solid #333; background: var(--card); color: var(--text);
    padding: 6px 12px; border-radius: 10px; font-size: 0.8rem; cursor: pointer;
  }
  .filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; justify-content: center; }
  .filters button {
    border: 1px solid #333; background: var(--card); color: var(--text);
    padding: 6px 12px; border-radius: 20px; font-size: 0.8rem; cursor: pointer;
  }
  .filters button.active { background: var(--accent); border-color: var(--accent); color: #fff; }
  .count { text-align: center; color: var(--muted); font-size: 0.8rem; margin-bottom: 12px; }
  .draw-btn {
    display: block; width: 100%; padding: 18px; font-size: 1.15rem; font-weight: 700;
    border: none; border-radius: 14px;
    background: linear-gradient(135deg, var(--accent), var(--accent2));
    color: #fff; cursor: pointer; margin-bottom: 20px;
    box-shadow: 0 8px 24px rgba(255,77,109,0.35);
  }
  .result { background: var(--card); border-radius: 16px; padding: 24px 20px; min-height: 180px; display: none; }
  .result.show { display: block; animation: fadeIn 0.3s ease; }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  .rank-badge { display: inline-block; padding: 2px 10px; border-radius: 6px; font-weight: 700; font-size: 0.85rem; color: #fff; margin-bottom: 10px; }
  .rank-S { background: var(--s); } .rank-A { background: var(--a); } .rank-B { background: var(--b); } .rank-C { background: var(--c); }
  .code { font-size: 1.5rem; font-weight: 800; margin-bottom: 6px; }
  .actress { font-size: 1.1rem; margin-bottom: 12px; color: #ddd; }
  .meta { font-size: 0.9rem; color: var(--muted); line-height: 1.7; }
  .meta span { color: #bbb; }
  .actions { display: flex; gap: 10px; margin-top: 18px; }
  .actions a, .actions button { flex: 1; text-align: center; padding: 12px; border-radius: 10px; font-size: 0.95rem; font-weight: 600; text-decoration: none; border: none; cursor: pointer; }
  .btn-link { background: var(--accent); color: #fff; }
  .btn-again { background: #2a2a35; color: var(--text); }
  .history { margin-top: 28px; }
  .history h3 { font-size: 0.9rem; color: var(--muted); margin-bottom: 10px; }
  .history-list { display: flex; flex-direction: column; gap: 6px; }
  .history-item { background: var(--card); padding: 10px 12px; border-radius: 8px; font-size: 0.85rem; display: flex; justify-content: space-between; align-items: center; }
  .history-item a { color: var(--accent); text-decoration: none; }
  dialog {
    margin: auto; border: 1px solid #333; border-radius: 14px;
    background: var(--card); color: var(--text); padding: 18px; width: min(92vw, 420px);
  }
  dialog::backdrop { background: rgba(0,0,0,0.65); }
  dialog input, dialog select, dialog textarea {
    width: 100%; margin: 6px 0 12px; padding: 9px 10px; border-radius: 8px;
    border: 1px solid #3a3a4a; background: #121218; color: var(--text); font-size: 0.9rem;
  }
  .dlg-actions { display: flex; gap: 8px; justify-content: flex-end; }
  .dlg-actions button { padding: 8px 14px; border-radius: 8px; border: none; cursor: pointer; }
</style>
</head>
<body>
<div class="wrap">
  <h1>今晚冲哪个</h1>
  <p class="sub">支持 data.json 同步 + 本地增删改与导入导出</p>
  <div class="toolbar">
    <button id="addBtn">+ 添加番号</button>
    <button id="exportBtn">导出 JSON</button>
    <button id="importBtn">导入 JSON</button>
    <input type="file" id="importFile" accept="application/json" hidden>
  </div>
  <div class="filters">
    <button class="active" data-filter="all">全部</button>
    <button data-filter="S">只抽 S</button>
    <button data-filter="A">只抽 A</button>
    <button data-filter="SA">S+A</button>
    <button data-filter="pantyhose">黑丝/パンスト</button>
    <button data-filter="ol">OL/女上司</button>
  </div>
  <p class="count" id="poolCount"></p>
  <button class="draw-btn" id="drawBtn">立即开抽</button>
  <div class="result" id="result">
    <div class="rank-badge" id="rankBadge"></div>
    <div class="code" id="code"></div>
    <div class="actress" id="actress"></div>
    <div class="meta">
      <div>脸型：<span id="face"></span></div>
      <div>服装：<span id="clothing"></span></div>
      <div id="noteRow" style="display:none">备注：<span id="note"></span></div>
    </div>
    <div class="actions">
      <a class="btn-link" id="watchLink" href="#" target="_blank" rel="noopener">去看</a>
      <button class="btn-again" id="againBtn">再抽一次</button>
    </div>
  </div>
  <div class="history">
    <h3>最近抽取</h3>
    <div class="history-list" id="historyList"></div>
  </div>
</div>

<dialog id="addDialog">
  <form method="dialog" id="addForm">
    <h3 style="margin-bottom:10px">添加 / 更新番号</h3>
    <input id="fCode" placeholder="番号（如 IPZZ-999）" required>
    <input id="fActress" placeholder="演员（可选）">
    <select id="fRank">
      <option value="S">S 级</option>
      <option value="A" selected>A 级</option>
      <option value="B">B 级</option>
      <option value="C">C 级</option>
    </select>
    <input id="fClothing" placeholder="服装（如 黒パンスト、OL/女上司）" value="常规">
    <input id="fFace" placeholder="脸型（可选）">
    <input id="fNote" placeholder="备注（可选）">
    <div class="dlg-actions">
      <button type="button" id="cancelAdd">取消</button>
      <button type="submit" style="background:var(--accent);color:#fff">保存</button>
    </div>
  </form>
</dialog>

<script>
const FALLBACK_DATA = [
  {"code": "IPZZ-961", "actress": "楓カレン", "status": "已确认", "face": "精致甜美（甜美/精致）", "clothing": "OL/女上司", "rank": "S", "link": "https://missav.ws/search/IPZZ-961", "note": "D杯左右"},
  {"code": "IPX-917", "actress": "桃乃木かな", "status": "已确认", "face": "精致可爱（可爱/精致）", "clothing": "OL/女上司", "rank": "S", "link": "https://missav.ws/search/IPX-917", "note": "D杯左右"}
];
const KEY_CUSTOM = 'av_custom_items_v1';
const KEY_HISTORY = 'av_draw_history';

let LIBRARY = [...FALLBACK_DATA];
let filter = 'all';
let history = JSON.parse(localStorage.getItem(KEY_HISTORY) || '[]');

function mergeByCode(baseList, customList) {
  const map = new Map();
  for (const item of baseList || []) {
    if (item && item.code) map.set(String(item.code).trim().toUpperCase(), item);
  }
  for (const item of customList || []) {
    if (item && item.code) map.set(String(item.code).trim().toUpperCase(), item);
  }
  return Array.from(map.values());
}

async function initLibrary() {
  let base = FALLBACK_DATA;
  try {
    const res = await fetch('./data.json', { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json) && json.length) base = json;
    }
  } catch (_) {}
  const custom = JSON.parse(localStorage.getItem(KEY_CUSTOM) || '[]');
  LIBRARY = mergeByCode(base, custom);
  updateCount();
}

function getPool() {
  return LIBRARY.filter(item => {
    if (filter === 'all') return true;
    if (filter === 'S') return item.rank === 'S';
    if (filter === 'A') return item.rank === 'A';
    if (filter === 'SA') return item.rank === 'S' || item.rank === 'A';
    if (filter === 'pantyhose') return /パンスト|黒丝|黑丝|ニーハイ|丝袜/.test(item.clothing || '');
    if (filter === 'ol') return /OL|女上司|受付|秘书|不動産|先輩/.test(item.clothing || '');
    return true;
  });
}

function updateCount() {
  const n = getPool().length;
  document.getElementById('poolCount').textContent = `当前池子：${n} / 全部 ${LIBRARY.length} 部`;
}

function draw() {
  const pool = getPool();
  if (!pool.length) return alert('当前筛选下没有可抽的作品');
  const weighted = [];
  pool.forEach(item => {
    const w = item.rank === 'S' ? 3 : item.rank === 'A' ? 2 : 1;
    for (let i = 0; i < w; i++) weighted.push(item);
  });
  const item = weighted[Math.floor(Math.random() * weighted.length)];
  show(item);
  pushHistory(item);
}

function show(item) {
  const box = document.getElementById('result');
  box.classList.remove('show');
  void box.offsetWidth;
  const badge = document.getElementById('rankBadge');
  badge.textContent = item.rank || '-';
  badge.className = 'rank-badge rank-' + (item.rank || 'C');
  document.getElementById('code').textContent = item.code;
  document.getElementById('actress').textContent = item.actress || '待核实';
  document.getElementById('face').textContent = item.face || '-';
  document.getElementById('clothing').textContent = item.clothing || '-';
  const noteRow = document.getElementById('noteRow');
  if (item.note) {
    noteRow.style.display = 'block';
    document.getElementById('note').textContent = item.note;
  } else {
    noteRow.style.display = 'none';
  }
  document.getElementById('watchLink').href = item.link || `https://missav.ws/search/${encodeURIComponent(item.code)}`;
  box.classList.add('show');
}

function pushHistory(item) {
  history.unshift({ code: item.code, actress: item.actress, link: item.link, t: Date.now() });
  history = history.slice(0, 15);
  localStorage.setItem(KEY_HISTORY, JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  const el = document.getElementById('historyList');
  if (!history.length) {
    el.innerHTML = '<div style="color:#666;font-size:0.85rem">暂无记录</div>';
    return;
  }
  el.innerHTML = history.map(h =>
    `<div class="history-item"><span>${h.code} · ${h.actress || ''}</span><a href="${h.link}" target="_blank" rel="noopener">看</a></div>`
  ).join('');
}

const dlg = document.getElementById('addDialog');
document.getElementById('addBtn').onclick = () => dlg.showModal();
document.getElementById('cancelAdd').onclick = () => dlg.close();
document.getElementById('addForm').onsubmit = (e) => {
  e.preventDefault();
  const code = document.getElementById('fCode').value.trim().toUpperCase();
  if (!code) return;
  const entry = {
    code,
    actress: document.getElementById('fActress').value.trim() || '待核实',
    status: '已确认',
    face: document.getElementById('fFace').value.trim() || '待评估',
    clothing: document.getElementById('fClothing').value.trim() || '常规',
    rank: document.getElementById('fRank').value,
    link: `https://missav.ws/search/${encodeURIComponent(code)}`,
    note: document.getElementById('fNote').value.trim()
  };
  const custom = JSON.parse(localStorage.getItem(KEY_CUSTOM) || '[]');
  const idx = custom.findIndex(x => String(x.code).toUpperCase() === code);
  if (idx >= 0) custom[idx] = entry; else custom.unshift(entry);
  localStorage.setItem(KEY_CUSTOM, JSON.stringify(custom));
  LIBRARY = mergeByCode(LIBRARY, custom);
  updateCount();
  dlg.close();
  e.target.reset();
};

document.getElementById('exportBtn').onclick = () => {
  const blob = new Blob([JSON.stringify(LIBRARY, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `av-库-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
};

document.getElementById('importBtn').onclick = () => document.getElementById('importFile').click();
document.getElementById('importFile').onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const parsed = JSON.parse(await file.text());
  if (!Array.isArray(parsed)) return alert('JSON 必须是数组');
  const custom = JSON.parse(localStorage.getItem(KEY_CUSTOM) || '[]');
  const mergedCustom = mergeByCode(custom, parsed);
  localStorage.setItem(KEY_CUSTOM, JSON.stringify(mergedCustom));
  LIBRARY = mergeByCode(LIBRARY, mergedCustom);
  updateCount();
  alert(`已合并导入 ${parsed.length} 条`);
};

document.querySelectorAll('.filters button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filters button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    filter = btn.dataset.filter;
    updateCount();
  });
});
document.getElementById('drawBtn').addEventListener('click', draw);
document.getElementById('againBtn').addEventListener('click', draw);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
initLibrary();
renderHistory();
</script>
</body>
</html>
{
  "name": "今晚冲哪个 · 我的AV库",
  "short_name": "今晚冲哪个",
  "start_url": "./index.html",
  "display": "standalone",
  "background_color": "#0f0f12",
  "theme_color": "#0f0f12",
  "icons": []
}
const CACHE = 'av-picker-v2';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./index.html', './manifest.json'])));
});
self.addEventListener('fetch', (e) => {
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
{
  "appId": "com.local.avpicker",
  "appName": "今晚冲哪个",
  "webDir": "www",
  "server": { "androidScheme": "https" }
}
