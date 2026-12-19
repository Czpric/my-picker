#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DRY = process.argv.includes('--dry-run');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36';
const BASE = 'https://javranking.cc/zh-hans';
const DATA_FILES = ['data.json', 'data-javranking.json', 'data-javdb.json', 'data-jable.json'];
const RANKINGS = [
  {
    name: 'JavRanking前250',
    targetFile: 'data-javranking.json',
    url: BASE + '/most-awarded-videos-data.json',
    parse(text) {
      const data = JSON.parse(text);
      return Array.isArray(data.videos) ? data.videos.slice(0, 250) : [];
    },
    note: (v) => `JavRanking ${v.score} 分${v.date ? ' · ' + v.date : ''}`,
    years: (v) => (v.year ? [v.year, '总榜'] : []),
  },
  {
    name: 'JAVDB FC2 TOP250',
    targetFile: 'data-javdb.json',
    url: BASE + '/rankings/javdb-fc2-top250/',
    parse(text) {
      return extractEmbeddedArray(text).slice(0, 250);
    },
    note: (v) => `JAVDB FC2 TOP250 · ${v.score} 分${v.date ? ' · ' + v.date : ''}`,
    years: (v) => (v.year ? [v.year] : []),
  },
];

function readJson(file) {
  return JSON.parse(readFileSync(path.join(ROOT, file), 'utf8'));
}
function writeJson(file, value) {
  writeFileSync(path.join(ROOT, file), JSON.stringify(value), 'utf8');
}
function extractEmbeddedArray(html) {
  const re = /<script[^>]*>([\s\S]*?)<\/script>/g;
  let best = null;
  let match;
  while ((match = re.exec(html))) {
    const body = match[1].trim();
    if (!body.startsWith('[') || !body.includes('"videoId"')) continue;
    try {
      const arr = JSON.parse(body);
      if (Array.isArray(arr) && (!best || arr.length > best.length)) best = arr;
    } catch {}
  }
  if (!best) throw new Error('未找到内嵌视频数据');
  return best;
}
async function fetchText(url) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json,text/html,*/*' },
        signal: AbortSignal.timeout(60000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      lastError = err;
      if (attempt < 3) await new Promise((r) => setTimeout(r, attempt * 1500));
    }
  }
  throw lastError;
}
function parseFilterIndex(data) {
  const cols = data.cols || [];
  const col = (name) => cols.indexOf(name);
  const categories = new Map((data.categories || []).map((c) => [c.id, c]));
  const rows = new Map();
  for (const row of data.videos || []) {
    const code = String(row[1] || '').trim().toUpperCase();
    if (code) rows.set(code, row);
  }
  return { rows, categories, catCol: col('cats'), actorCol: col('actors') };
}
function normalizeTarget(raw) {
  const code = String(raw.code || '').trim().toUpperCase();
  const date = String(raw.releaseDate || '');
  return {
    code,
    title: String(raw.title || ''),
    score: Number(raw.score) || 0,
    date,
    year: date.slice(0, 4),
    videoId: raw.videoId,
    actorLinks: Array.isArray(raw.actorLinks) ? raw.actorLinks : [],
  };
}

async function main() {
  const raw = {};
  for (const file of [...DATA_FILES, 'data-titles.json', 'data-meta.json']) {
    raw[file] = readFileSync(path.join(ROOT, file), 'utf8');
  }
  const files = Object.fromEntries(DATA_FILES.map((file) => [file, readJson(file)]));
  const titles = readJson('data-titles.json');
  const meta = readJson('data-meta.json');
  const html = readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  let jrTagNames = new Set();
  const jrLine = html.match(/^const JR_TAGS=(.+);$/m);
  if (jrLine) {
    try {
      const jr = JSON.parse(jrLine[1]);
      jrTagNames = new Set(Object.values(jr).flatMap((g) => g.tags || []));
    } catch {}
  }

  const tagIndex = new Map(meta.tags.map((name, i) => [name, i]));
  function ensureTag(name) {
    if (tagIndex.has(name)) return tagIndex.get(name);
    if (!jrTagNames.has(name)) return -1;
    const index = meta.tags.length;
    meta.tags.push(name);
    tagIndex.set(name, index);
    return index;
  }
  function ensureCollection(name) {
    let index = meta.collections.indexOf(name);
    if (index < 0) {
      index = meta.collections.length;
      meta.collections.push(name);
    }
    return index;
  }

  const filterRaw = await fetchText(BASE + '/filter-index.json');
  const filter = parseFilterIndex(JSON.parse(filterRaw));
  const rankingDefs = [];
  for (const def of RANKINGS) {
    const text = await fetchText(def.url);
    const targets = new Map();
    for (const item of def.parse(text)) {
      const target = normalizeTarget(item);
      if (target.code && !targets.has(target.code)) targets.set(target.code, target);
    }
    rankingDefs.push({ ...def, targets, collId: ensureCollection(def.name) });
  }

  const occurrences = new Map();
  for (const file of DATA_FILES) {
    files[file].forEach((item, index) => {
      const code = String(item && item.code || '').trim().toUpperCase();
      if (!code) return;
      if (!occurrences.has(code)) occurrences.set(code, []);
      occurrences.get(code).push({ file, index, item });
    });
  }

  function desiredTags(code) {
    const row = filter.rows.get(code);
    if (!row) return [];
    const ids = row[filter.catCol] || [];
    const out = [];
    for (const id of ids) {
      const category = filter.categories.get(id);
      if (!category) continue;
      const tagId = ensureTag(category.name);
      if (tagId >= 0) out.push(tagId);
    }
    return [...new Set(out)];
  }
  function actorFor(code, target) {
    const row = filter.rows.get(code);
    const actors = row && row[filter.actorCol];
    if (Array.isArray(actors) && actors.length && actors[0] && actors[0][1]) return String(actors[0][1]);
    const fromRanking = target && target.actorLinks && target.actorLinks[0];
    return fromRanking && fromRanking.name ? String(fromRanking.name) : '待核实';
  }

  const stats = { added: {}, updated: 0, removedMembership: 0, tagsAdded: 0, titlesUpdated: 0 };
  for (const def of rankingDefs) stats.added[def.name] = 0;

  // 先同步已有条目的合集、标签、视频 ID 和来源生成的分数/备注
  for (const def of rankingDefs) {
    for (const [code, occs] of occurrences) {
      const target = def.targets.get(code);
      for (const occ of occs) {
        const item = occ.item;
        if (!Array.isArray(item.collIds)) item.collIds = [];
        if (target) {
          if (!item.collIds.includes(def.collId)) {
            item.collIds.push(def.collId);
            stats.updated++;
          }
          const tags = desiredTags(code);
          const current = Array.isArray(item.tagIds) ? item.tagIds : [];
          const merged = [...current];
          for (const tagId of tags) if (!merged.includes(tagId)) merged.push(tagId);
          if (merged.length !== current.length || merged.some((v, i) => v !== current[i])) {
            item.tagIds = merged;
            stats.updated++;
          }
          if (target.videoId != null && item.vid !== target.videoId) {
            item.vid = target.videoId;
            stats.updated++;
          }
          if (def.name === 'JavRanking前250' && occ.file === 'data-javranking.json' &&
              (!item.note || String(item.note).startsWith('JavRanking '))) {
            const note = def.note(target);
            if (item.score !== target.score || item.note !== note) {
              item.score = target.score;
              item.note = note;
              stats.updated++;
            }
          }
          if (def.name === 'JAVDB FC2 TOP250' && occ.file === 'data-javdb.json' &&
              String(item.note || '').startsWith('JAVDB FC2 TOP250 ')) {
            const note = def.note(target);
            if (item.score !== target.score || item.note !== note) {
              item.score = target.score;
              item.note = note;
              stats.updated++;
            }
          }
        } else if (item.collIds.includes(def.collId)) {
          item.collIds = item.collIds.filter((id) => id !== def.collId);
          stats.removedMembership++;
          stats.updated++;
        }
      }
    }
  }

  // 再补充榜单里缺失的条目
  for (const def of rankingDefs) {
    for (const [code, target] of def.targets) {
      if (occurrences.has(code)) continue;
      const entry = {
        code,
        actress: actorFor(code, target),
        face: '待评估（待评估）',
        clothing: '常规',
        note: def.note(target),
        score: target.score,
        years: def.years(target),
        tagIds: desiredTags(code),
        collIds: [def.collId],
        vid: target.videoId,
      };
      const file = def.targetFile;
      files[file].push(entry);
      occurrences.set(code, [{ file, index: files[file].length - 1, item: entry }]);
      stats.added[def.name]++;
      stats.updated++;
    }
  }

  // 同一部片可能同时属于多个榜单，补齐新增条目的所有合集标记
  for (const def of rankingDefs) {
    for (const [code] of def.targets) {
      for (const occ of occurrences.get(code) || []) {
        const item = occ.item;
        if (!Array.isArray(item.collIds)) item.collIds = [];
        if (!item.collIds.includes(def.collId)) {
          item.collIds.push(def.collId);
          stats.updated++;
        }
      }
    }
  }

  // 标题跟随榜单更新
  for (const def of rankingDefs) {
    for (const [code, target] of def.targets) {
      if (!target.title) continue;
      if (titles[code] !== target.title) {
        titles[code] = target.title;
        stats.titlesUpdated++;
      }
    }
  }

  // 更新 meta 计数
  for (const file of DATA_FILES) meta.files[file] = files[file].length;
  meta.total = Object.values(meta.files).reduce((sum, n) => sum + (Number(n) || 0), 0);

  const serialized = {};
  let changed = false;
  for (const file of DATA_FILES) {
    serialized[file] = JSON.stringify(files[file]);
    if (serialized[file] !== raw[file]) changed = true;
  }
  const titlesSerialized = JSON.stringify(titles);
  if (titlesSerialized !== raw['data-titles.json']) changed = true;
  const metaSerializedBeforeStamp = JSON.stringify(meta);
  if (metaSerializedBeforeStamp !== raw['data-meta.json']) changed = true;

  if (changed) {
    meta.updatedAt = new Date().toISOString();
    serialized['data-meta.json'] = JSON.stringify(meta);
    serialized['data-titles.json'] = titlesSerialized;
  }

  console.log('更新摘要:', JSON.stringify(stats));
  if (!changed) {
    console.log('没有数据变化');
    return;
  }
  console.log('变更文件:', Object.keys(serialized).filter((file) => serialized[file] !== raw[file]).join(', '));
  if (DRY) {
    console.log('dry-run：未写入文件');
    return;
  }
  for (const [file, value] of Object.entries(serialized)) {
    if (value !== raw[file]) {
      writeFileSync(path.join(ROOT, file), value, 'utf8');
      console.log('已写入', file);
    }
  }
}

main().catch((err) => {
  console.error('更新失败:', err && err.stack || err);
  process.exit(1);
});
