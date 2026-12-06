/**
 * Client 半：左栏 arXiv 图标 + 主面板页面。
 * 抓取 = 按所选方向拉取并暂存；导出 = 写进笔记目录。
 */
window.__ModuleLoader__.load({
  id: 'dsh-arxiv-digest',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useCallback } = React;

    const API = '/arxiv-digest/api';

    const WINDOW_OPTIONS = [
      { value: 'today', label: '今天 00:00 起' },
      { value: 'last24h', label: '最近 24 小时' },
      { value: 'h48', label: '最近 48 小时' },
      { value: 'd7', label: '最近 7 天' },
    ];
    const SORT_OPTIONS = [
      { value: 'relevance', label: '按相关度' },
      { value: 'newest', label: '按时间最新' },
      { value: 'balanced', label: '相关度 × 新鲜度' },
    ];

    function windowValue(config) {
      const window = config?.window ?? { mode: 'today' };
      if (window.mode === 'hours') return `h${Number(window.hours) || 24}`;
      if (window.mode === 'days') return `d${Number(window.days) || 3}`;
      return window.mode === 'last24h' ? 'last24h' : 'today';
    }

    function windowFromValue(value) {
      if (value === 'last24h') return { mode: 'last24h' };
      if (value.startsWith('h')) return { mode: 'hours', hours: Number(value.slice(1)) || 24 };
      if (value.startsWith('d')) return { mode: 'days', days: Number(value.slice(1)) || 3 };
      return { mode: 'today' };
    }

    function windowLabel(value) {
      if (value === 'today') return '今天 00:00 起';
      if (value === 'last24h') return '最近 24 小时';
      if (value.startsWith('h')) return `最近 ${value.slice(1)} 小时`;
      if (value.startsWith('d')) return `最近 ${value.slice(1)} 天`;
      return value;
    }

    function windowOptions(config) {
      const options = WINDOW_OPTIONS.slice();
      const current = windowValue(config);
      if (!options.some((option) => option.value === current)) {
        options.push({ value: current, label: windowLabel(current) });
      }
      return options;
    }

    async function apiFetch(path, init) {
      const response = await fetch(API + path, {
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        ...init,
      });
      const text = await response.text();
      let payload = null;
      try {
        payload = text ? JSON.parse(text) : null;
      } catch {
        throw new Error(`接口返回了非 JSON 内容（HTTP ${response.status}）`);
      }
      if (!response.ok || payload?.ok === false) {
        throw new Error(payload?.error?.message || `请求失败（HTTP ${response.status}）`);
      }
      return payload;
    }

    const CSS = `
      .axd-page { display: flex; flex-direction: column; height: 100%; min-height: 0;
        background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); }
      .axd-head { display: flex; align-items: center; gap: 10px; padding: 18px 24px 12px;
        border-bottom: 1px solid var(--dsw-alias-border-l1); flex-wrap: wrap; }
      .axd-title { font-size: 17px; font-weight: 600; margin: 0 6px 0 0; }
      .axd-sub { color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .axd-spacer { flex: 1 1 auto; }
      .axd-btn { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 6px 12px; font-size: 13px;
        cursor: pointer; line-height: 1.4; white-space: nowrap; }
      .axd-btn:not(.axd-btn-primary):hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
      .axd-btn:disabled { opacity: .5; cursor: default; }
      .axd-btn-primary { background: var(--dsw-alias-label-primary);
        border-color: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-base); font-weight: 600; }
      .axd-btn-primary:hover:not(:disabled) { background: var(--dsw-alias-label-primary);
        border-color: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-base); opacity: .85; }
      .axd-query { margin: 12px 24px 0; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px;
        padding: 8px 12px; font-size: 12px; color: var(--dsw-alias-label-secondary);
        background: var(--dsw-alias-bg-layer-1); }
      .axd-query summary { cursor: pointer; color: var(--dsw-alias-label-primary); }
      .axd-query-body { margin-top: 8px; display: flex; flex-direction: column; gap: 4px; }
      .axd-query-code { font-family: ui-monospace, monospace; font-size: 11px; word-break: break-all;
        color: var(--dsw-alias-label-secondary); }
      .axd-btn[data-active='true'] { background: var(--dsw-alias-bg-layer-2);
        border-color: var(--dsw-alias-border-l2); }
      .axd-select { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 6px 8px; font-size: 13px; }
      .axd-meta { padding: 10px 24px 0; color: var(--dsw-alias-label-secondary); font-size: 12px;
        display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
      .axd-banner { margin: 10px 24px 0; padding: 10px 14px; border-radius: 8px; font-size: 13px;
        display: flex; gap: 12px; align-items: center; flex-wrap: wrap;
        border: 1px solid var(--dsw-alias-state-warn-primary); color: var(--dsw-alias-label-primary);
        background: var(--dsw-alias-bg-layer-1); }
      .axd-banner-ok { border-color: var(--dsw-alias-state-success-primary); }
      .axd-scroll { flex: 1 1 auto; overflow: auto; padding: 12px 24px 32px; min-height: 0; }
      .axd-card { border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; padding: 14px 16px;
        margin-bottom: 12px; background: var(--dsw-alias-bg-layer-1); }
      .axd-card h3 { margin: 0 0 6px; font-size: 14px; line-height: 1.45; font-weight: 600; }
      .axd-card h3 a { color: var(--dsw-alias-label-primary); text-decoration: none; }
      .axd-card h3 a:hover { color: var(--dsw-alias-brand-primary); }
      .axd-line { font-size: 12px; color: var(--dsw-alias-label-secondary); margin: 3px 0; }
      .axd-usum { font-size: 13px; line-height: 1.6; margin: 8px 0 0; color: var(--dsw-alias-label-primary); }
      .axd-more { background: none; border: none; color: var(--dsw-alias-brand-primary); cursor: pointer;
        font-size: 12px; padding: 0; margin-top: 4px; }
      .axd-links { display: flex; gap: 14px; margin-top: 8px; font-size: 12px; }
      .axd-links a { color: var(--dsw-alias-brand-primary); text-decoration: none; }
      .axd-empty { padding: 40px 8px; text-align: center; color: var(--dsw-alias-label-secondary); font-size: 13px;
        line-height: 1.9; }
      .axd-error { margin: 12px 24px 0; padding: 10px 14px; border-radius: 8px; font-size: 13px;
        border: 1px solid var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); }
      .axd-tag { display: inline-block; font-size: 11px; padding: 1px 7px; border-radius: 999px;
        background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); margin-right: 6px; }
      .axd-settings { flex: 1 1 auto; overflow: auto; padding: 16px 24px 32px; min-height: 0; }
      .axd-group { border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; margin-bottom: 8px; }
      .axd-group-head { padding: 9px 12px; font-size: 13px; font-weight: 600; cursor: pointer;
        display: flex; gap: 8px; justify-content: space-between; background: var(--dsw-alias-bg-layer-1);
        border-radius: 8px; }
      .axd-area { margin: 10px 0 4px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .axd-group-body { padding: 4px 12px 12px; }
      .axd-check { display: flex; gap: 8px; align-items: flex-start; font-size: 13px; padding: 4px 0; cursor: pointer; }
      .axd-check input { margin-top: 2px; }
      .axd-check-b { display: flex; flex-direction: column; gap: 1px; }
      .axd-intro { color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .axd-row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
      .axd-field { margin: 14px 0; }
      .axd-label { display: block; font-size: 12px; color: var(--dsw-alias-label-secondary); margin-bottom: 5px; }
      .axd-input { width: 100px; box-sizing: border-box; border: 1px solid var(--dsw-alias-border-l2);
        background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); border-radius: 8px;
        padding: 6px 9px; font-size: 13px; }
      .axd-foot { display: flex; gap: 8px; justify-content: flex-end; margin-top: 18px; }
      .axd-selected { margin: 0 0 12px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .axd-toolbar { display: flex; align-items: center; gap: 8px; padding: 10px 24px 0; flex-wrap: wrap; }
      .axd-card-head { display: flex; gap: 10px; align-items: flex-start; }
      .axd-card-head h3 { margin: 0; }
      .axd-card-head input { margin-top: 3px; }
      .axd-btn-sm { padding: 4px 10px; font-size: 12px; }
      .axd-search { width: 100%; box-sizing: border-box; border: 1px solid var(--dsw-alias-border-l2);
        background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); border-radius: 8px;
        padding: 7px 10px; font-size: 13px; margin-bottom: 12px; }
      .axd-tree { border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; overflow: hidden; }
      .axd-row-d { display: flex; align-items: center; gap: 8px; padding: 9px 12px; cursor: pointer;
        background: var(--dsw-alias-bg-layer-1); border-top: 1px solid var(--dsw-alias-border-l1);
        font-size: 13px; font-weight: 600; }
      .axd-row-a { display: flex; align-items: center; gap: 8px; padding: 7px 12px 7px 30px; cursor: pointer;
        font-size: 12px; color: var(--dsw-alias-label-secondary);
        border-top: 1px solid var(--dsw-alias-border-l1); }
      .axd-row-a:hover, .axd-row-d:hover { background: var(--dsw-alias-bg-layer-2); }
      .axd-row-g { display: flex; align-items: center; gap: 8px; padding: 6px 12px 6px 46px; cursor: pointer;
        font-size: 12px; color: var(--dsw-alias-label-secondary); border-top: 1px solid var(--dsw-alias-border-l1); }
      .axd-row-g:hover { background: var(--dsw-alias-bg-layer-2); }
      .axd-progress { margin: 10px 24px 0; display: flex; align-items: center; gap: 10px; font-size: 12px;
        color: var(--dsw-alias-label-secondary); }
      .axd-bar { flex: 1 1 auto; height: 4px; border-radius: 999px; overflow: hidden;
        background: var(--dsw-alias-bg-layer-2); }
      .axd-bar > i { display: block; height: 100%; width: 40%; background: var(--dsw-alias-label-primary);
        border-radius: 999px; animation: axd-slide 1.1s ease-in-out infinite; }
      @keyframes axd-slide { 0% { transform: translateX(-100%); } 100% { transform: translateX(250%); } }
      .axd-caret { width: 10px; display: inline-block; text-align: center; color: var(--dsw-alias-label-secondary); }
      .axd-grow { flex: 1 1 auto; }
      .axd-count { font-size: 11px; color: var(--dsw-alias-label-secondary); }
      .axd-facet { display: flex; gap: 8px; align-items: flex-start; padding: 6px 12px 6px 44px;
        font-size: 13px; cursor: pointer; }
      .axd-facet:hover { background: var(--dsw-alias-bg-layer-2); }
      .axd-kw { font-size: 11px; color: var(--dsw-alias-label-secondary); margin-top: 2px; line-height: 1.5; }
    `;

    function Icon({ size = 20, active = false }) {
      return h(
        'svg',
        {
          viewBox: '0 0 24 24',
          width: size,
          height: size,
          'aria-hidden': true,
          style: { display: 'block' },
          fill: 'none',
          stroke: active ? 'var(--dsw-alias-brand-primary)' : 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        },
        h('rect', { x: 3.5, y: 4.5, width: 17, height: 15, rx: 2.5 }),
        h('path', { d: 'M3.5 9.5h17' }),
        h('path', { d: 'M8 13.5h5' }),
        h('path', { d: 'M8 16.5h8' }),
      );
    }

    function formatLocal(iso) {
      if (!iso) return '—';
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return iso;
      const shifted = new Date(date.getTime() + 8 * 3600 * 1000);
      const pad = (value) => String(value).padStart(2, '0');
      return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(
        shifted.getUTCDate(),
      )} ${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`;
    }

    function PaperCard({ paper, checked, onToggle }) {
      const [expanded, setExpanded] = useState(false);
      const long = paper.summary.length > 220;
      const summary = expanded || !long ? paper.summary : `${paper.summary.slice(0, 220)}…`;
      const authors =
        paper.authors.length > 4
          ? `${paper.authors.slice(0, 4).join('、')} 等 ${paper.authors.length} 人`
          : paper.authors.join('、');
      const facets = (paper.facets ?? []).map((facet) => `${facet.name} ${facet.score}`).join(' · ');
      return h(
        'article',
        { className: 'axd-card' },
        h(
          'div',
          { className: 'axd-card-head' },
          h('input', { type: 'checkbox', checked, onChange: onToggle, 'aria-label': '选择这篇' }),
          h('h3', null, h('a', { href: paper.absUrl, target: '_blank', rel: 'noreferrer' }, paper.title)),
        ),
        h(
          'div',
          { className: 'axd-line' },
          h('span', { className: 'axd-tag' }, paper.primary || paper.categories[0] || '—'),
          (paper.score > 0 ? `得分 ${paper.score}` : '按分类命中') + ` · ${paper.published.slice(0, 10)}`,
          authors ? ` · ${authors}` : '',
        ),
        facets ? h('div', { className: 'axd-line' }, `命中：${facets}`) : null,
        h('p', { className: 'axd-usum' }, summary),
        long
          ? h(
              'button',
              { className: 'axd-more', onClick: () => setExpanded((value) => !value), type: 'button' },
              expanded ? '收起' : '展开摘要',
            )
          : null,
        h(
          'div',
          { className: 'axd-links' },
          h('a', { href: paper.absUrl, target: '_blank', rel: 'noreferrer' }, 'abs'),
          h('a', { href: paper.pdfUrl, target: '_blank', rel: 'noreferrer' }, 'pdf'),
          paper.hasCode ? h('span', { className: 'axd-tag' }, '有代码') : null,
        ),
      );
    }

    function Settings({ data, onClose, onSaved }) {
      const [draft, setDraft] = useState(() => JSON.parse(JSON.stringify(data.config)));
      const [baseline, setBaseline] = useState(() => JSON.stringify(data.config));
      const [open, setOpen] = useState(() => new Set());
      const [query, setQuery] = useState('');
      const [status, setStatus] = useState('');
      const [saving, setSaving] = useState(false);
      const [editId, setEditId] = useState('');
      const [kwText, setKwText] = useState({});

      const tree = data.tree ?? [];
      const q = query.trim().toLowerCase();

      const nodeIndex = new Map();
      for (const discipline of tree) {
        const ids = discipline.facets
          ? discipline.facets.map((facet) => facet.id)
          : discipline.areas.flatMap((area) => area.facets.map((facet) => facet.id));
        nodeIndex.set(discipline.id, { id: discipline.id, facetIds: ids });
        for (const area of discipline.areas) {
          nodeIndex.set(area.id, { id: area.id, facetIds: area.facets.map((facet) => facet.id) });
        }
      }

      const chosenNodes = draft.selection.nodes;
      const selectedFacetIds = new Set();
      for (const id of chosenNodes) {
        const node = nodeIndex.get(id);
        if (node) for (const facetId of node.facetIds) selectedFacetIds.add(facetId);
        else selectedFacetIds.add(id);
      }

      const nodeState = (id) => {
        const node = nodeIndex.get(id);
        if (!node) return { checked: false, partial: false, count: 0, total: 0 };
        const count = node.facetIds.filter((facetId) => selectedFacetIds.has(facetId)).length;
        const self = chosenNodes.includes(id);
        const all = node.facetIds.length > 0 && count === node.facetIds.length;
        return { checked: self || all, partial: !self && !all && count > 0, count, total: node.facetIds.length };
      };

      const facetMatches = (facet) =>
        !q ||
        facet.name.toLowerCase().includes(q) ||
        String(facet.intro ?? '').toLowerCase().includes(q) ||
        (facet.keywords ?? []).some((keyword) => keyword.toLowerCase().includes(q));
      const areaMatches = (area) => !q || area.name.toLowerCase().includes(q) || area.facets.some(facetMatches);
      const disciplineMatches = (discipline) =>
        !q || discipline.name.toLowerCase().includes(q) || discipline.areas.some(areaMatches);

      const emit = (nodes) => setDraft((current) => ({ ...current, selection: { ...current.selection, nodes } }));

      const toggleNode = (id) => {
        const node = nodeIndex.get(id);
        const covered = new Set(node.facetIds);
        const checked = nodeState(id).checked;
        let nodes = chosenNodes.filter((item) => {
          const other = nodeIndex.get(item);
          if (!other) return !covered.has(item);
          return !other.facetIds.some((facetId) => covered.has(facetId));
        });
        if (!checked) {
          nodes = [...nodes, id];
        } else {
          for (const item of chosenNodes) {
            if (item === id) continue;
            const other = nodeIndex.get(item);
            if (!other) continue;
            if (!other.facetIds.some((facetId) => covered.has(facetId))) continue;
            for (const facetId of other.facetIds) {
              if (!covered.has(facetId)) nodes.push(facetId);
            }
          }
        }
        emit([...new Set(nodes)]);
      };

      const toggleFacet = (facetId) => {
        const on = selectedFacetIds.has(facetId);
        let nodes = [...chosenNodes];
        const covering = nodes.find((id) => {
          const node = nodeIndex.get(id);
          return node && id !== facetId && node.facetIds.includes(facetId);
        });
        if (covering) {
          const node = nodeIndex.get(covering);
          nodes = nodes.filter((item) => item !== covering);
          for (const other of node.facetIds) {
            if (other === facetId) {
              if (on === false) nodes.push(other);
            } else {
              nodes.push(other);
            }
          }
          if (on) nodes = nodes.filter((item) => item !== facetId);
        } else if (on) {
          nodes = nodes.filter((item) => item !== facetId);
        } else {
          nodes = [...nodes, facetId];
        }
        emit([...new Set(nodes)]);
      };

      const toggleOpen = (id) =>
        setOpen((current) => {
          const next = new Set(current);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
        });

      const dirty = JSON.stringify(draft) !== baseline;

      const save = async () => {
        setSaving(true);
        setStatus('');
        try {
          const response = await apiFetch('/config', { method: 'POST', body: JSON.stringify({ config: draft }) });
          const saved = response?.config ?? draft;
          setDraft(saved);
          setBaseline(JSON.stringify(saved));
          await onSaved();
          setStatus('已保存');
        } catch (error) {
          setStatus(`保存失败：${error.message}`);
        } finally {
          setSaving(false);
        }
      };

      const checkbox = (id) => {
        const state = nodeState(id);
        return h('input', {
          type: 'checkbox',
          checked: state.checked,
          ref: (el) => {
            if (el) el.indeterminate = state.partial;
          },
          onClick: (event) => event.stopPropagation(),
          onChange: () => toggleNode(id),
        });
      };

      const facetRows = (facets) =>
        facets
          .filter(facetMatches)
          .map((facet) =>
            h(
              'label',
              { key: facet.id, className: 'axd-facet' },
              h('input', {
                type: 'checkbox',
                checked: selectedFacetIds.has(facet.id),
                onChange: () => toggleFacet(facet.id),
                style: { marginTop: 2 },
              }),
              h(
                'span',
                { className: 'axd-check-b' },
                h('span', null, facet.name),
                h('span', { className: 'axd-kw' }, facet.intro),
                h(
                  'span',
                  { className: 'axd-kw' },
                  `${Object.keys(facet.keywords ?? {}).slice(0, 6).join('、')} …`,
                ),
              ),
            ),
          );

      const treeView = h(
        'div',
        { className: 'axd-tree' },
        tree.filter(disciplineMatches).map((discipline) => {
          const state = nodeState(discipline.id);
          const dOpen = q ? true : open.has(discipline.id);
          return h(
            'div',
            { key: discipline.id },
            h(
              'div',
              { className: 'axd-row-d' },
              checkbox(discipline.id),
              h('span', { className: 'axd-caret', onClick: () => toggleOpen(discipline.id) }, dOpen ? '▾' : '▸'),
              h('span', { className: 'axd-grow', onClick: () => toggleOpen(discipline.id) }, discipline.name),
              h(
                'span',
                { className: 'axd-count', onClick: () => toggleOpen(discipline.id) },
                `${state.total} 个方向 · 已选 ${state.count}`,
              ),
            ),
            dOpen
              ? discipline.facets
                ? h('div', null, facetRows(discipline.facets))
                : discipline.areas.filter(areaMatches).map((area) => {
                    const areaState = nodeState(area.id);
                    const aOpen = q ? true : open.has(area.id);
                    return h(
                      'div',
                      { key: area.id },
                      h(
                        'div',
                        { className: 'axd-row-a' },
                        checkbox(area.id),
                        h('span', { className: 'axd-caret', onClick: () => toggleOpen(area.id) }, aOpen ? '▾' : '▸'),
                        h('span', { className: 'axd-grow', onClick: () => toggleOpen(area.id) }, area.name),
                        h(
                          'span',
                          { className: 'axd-count', onClick: () => toggleOpen(area.id) },
                          `${areaState.total} 个方向 · 已选 ${areaState.count}`,
                        ),
                      ),
                      aOpen ? h('div', null, facetRows(area.facets)) : null,
                    );
                  })
              : null,
          );
        }),
      );

      return h(
        'div',
        { className: 'axd-settings' },
        h(
          'div',
          { className: 'axd-banner', style: { margin: '0 0 14px' } },
          h(
            'span',
            null,
            dirty
              ? '这一页的改动还没保存——点最下面的「保存设置」才生效；返回会丢弃。'
              : '这一页的改动需要点最下面的「保存设置」才生效。',
          ),
        ),
        h('div', { className: 'axd-label' }, '抓取与展示'),
        h(
          'div',
          { className: 'axd-row', style: { marginBottom: 14, alignItems: 'flex-end' } },
          h(
            'div',
            null,
            h('label', { className: 'axd-label' }, '时间窗口（下次抓取生效）'),
            h(
              'select',
              {
                className: 'axd-select',
                value: windowValue(draft),
                onChange: (event) =>
                  setDraft((current) => ({ ...current, window: windowFromValue(event.target.value) })),
              },
              windowOptions(draft).map((option) =>
                h('option', { key: option.value, value: option.value }, option.label),
              ),
            ),
          ),
        ),
        h('div', { className: 'axd-label', style: { marginTop: 6 } }, '选择范围'),
        h(
          'div',
          { className: 'axd-field' },
          h(
            'div',
            { className: 'axd-row' },
            h(
              'button',
              {
                type: 'button',
                className: 'axd-btn',
                'data-active': String(draft.selection.mode === 'and'),
                onClick: () =>
                  setDraft((current) => ({ ...current, selection: { ...current.selection, mode: 'and' } })),
              },
              '都要满足（交集）',
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'axd-btn',
                'data-active': String(draft.selection.mode === 'or'),
                onClick: () =>
                  setDraft((current) => ({ ...current, selection: { ...current.selection, mode: 'or' } })),
              },
              '任一即可（并集）',
            ),
          ),
        ),
        h('input', {
          className: 'axd-search',
          placeholder: '搜方向或关键词，比如 多模态、EEG、对抗、持续学习',
          value: query,
          onChange: (event) => setQuery(event.target.value),
        }),
        treeView,
        (() => {
          const candidates = [];
          for (const discipline of tree) {
            const list = discipline.facets
              ? discipline.facets
              : discipline.areas.flatMap((area) => area.facets);
            for (const facet of list) if (selectedFacetIds.has(facet.id)) candidates.push(facet);
          }
          if (candidates.length === 0) {
            return h(
              'div',
              { className: 'axd-kw', style: { marginTop: 16 } },
              '关键词：先在上面勾选至少一个三级方向，才能改它的检索词。',
            );
          }
          const currentId = candidates.some((facet) => facet.id === editId) ? editId : candidates[0].id;
          const current = candidates.find((facet) => facet.id === currentId);
          const override = draft.keywordOverrides?.[currentId];
          const source = override && Object.keys(override).length > 0 ? override : current.keywords ?? {};
          const value =
            kwText[currentId] ??
            Object.entries(source)
              .map(([term, weight]) => `${term}:${weight}`)
              .join('\n');
          return h(
            'div',
            { style: { marginTop: 16 } },
            h('div', { className: 'axd-label' }, '关键词（可覆盖，每行 "词:权重"）'),
            h(
              'div',
              { className: 'axd-row', style: { marginBottom: 6 } },
              h(
                'select',
                {
                  className: 'axd-select',
                  value: currentId,
                  onChange: (event) => setEditId(event.target.value),
                },
                candidates.map((facet) =>
                  h(
                    'option',
                    { key: facet.id, value: facet.id },
                    facet.name + (draft.keywordOverrides?.[facet.id] ? '（已自定义）' : ''),
                  ),
                ),
              ),
              h(
                'button',
                {
                  className: 'axd-btn axd-btn-sm',
                  type: 'button',
                  disabled: !draft.keywordOverrides?.[currentId],
                  onClick: () => {
                    setDraft((now) => {
                      const next = { ...(now.keywordOverrides ?? {}) };
                      delete next[currentId];
                      return { ...now, keywordOverrides: next };
                    });
                    setKwText((now) => {
                      const next = { ...now };
                      delete next[currentId];
                      return next;
                    });
                  },
                },
                '恢复默认',
              ),
            ),
            h('textarea', {
              className: 'axd-textarea',
              value,
              onChange: (event) => {
                const text = event.target.value;
                setKwText((now) => ({ ...now, [currentId]: text }));
                const parsed = {};
                for (const line of text.split(/\r?\n/)) {
                  const t = line.trim();
                  if (!t) continue;
                  const m = t.match(/^(.*?)\s*[:：]\s*(\d+(?:\.\d+)?)$/);
                  if (m) parsed[m[1].trim()] = Number(m[2]);
                  else parsed[t] = 1;
                }
                setDraft((now) => {
                  const next = { ...(now.keywordOverrides ?? {}) };
                  if (Object.keys(parsed).length === 0) delete next[currentId];
                  else next[currentId] = parsed;
                  return { ...now, keywordOverrides: next };
                });
              },
            }),
            h(
              'div',
              { className: 'axd-kw', style: { marginTop: 4 } },
              '改完保存后，这个方向就用你写的词检索，不再用内置词。',
            ),
          );
        })(),
        h('div', { className: 'axd-label', style: { marginTop: 16 } }, '数量'),
        h(
          'div',
          { className: 'axd-row' },
          h(
            'div',
            null,
            h('label', { className: 'axd-label' }, '最多展示（0 = 不限）'),
            h('input', {
              className: 'axd-input',
              type: 'number',
              min: 0,
              value: draft.maxItems,
              onChange: (event) =>
                setDraft((current) => ({ ...current, maxItems: Math.max(0, Number(event.target.value) || 0) })),
            }),
          ),
          h(
            'div',
            null,
            h('label', { className: 'axd-label' }, '最低得分（0 = 不限）'),
            h('input', {
              className: 'axd-input',
              type: 'number',
              min: 0,
              value: draft.minScore,
              onChange: (event) =>
                setDraft((current) => ({ ...current, minScore: Math.max(0, Number(event.target.value) || 0) })),
            }),
          ),
          h(
            'div',
            null,
            h('label', { className: 'axd-label' }, '每次抓取上限（篇）'),
            h('input', {
              className: 'axd-input',
              type: 'number',
              min: 50,
              max: 2000,
              step: 50,
              value: draft.scanPerRequest,
              onChange: (event) =>
                setDraft((current) => ({
                  ...current,
                  scanPerRequest: Math.max(50, Math.min(2000, Number(event.target.value) || 400)),
                })),
            }),
          ),
          h(
            'div',
            null,
            h('label', { className: 'axd-label' }, '去重回看（天，0 = 不去重）'),
            h('input', {
              className: 'axd-input',
              type: 'number',
              min: 0,
              value: draft.dedupeDays,
              onChange: (event) =>
                setDraft((current) => ({ ...current, dedupeDays: Math.max(0, Number(event.target.value) || 0) })),
            }),
          ),
        ),
        h(
          'div',
          { className: 'axd-kw', style: { marginTop: 8 } },
          '规则：勾到二级 = 这个二级下的全部论文；勾到三级 = 只留这个三级相关的（按关键词判定）；一级同理，范围更大。多个选择之间用上面的交集/并集组合，每个选择各自查询后合并。',
        ),
        status ? h('div', { className: 'axd-sub', style: { marginTop: 10 } }, status) : null,
        h(
          'div',
          { className: 'axd-foot' },
          h(
            'button',
            { className: 'axd-btn axd-btn-primary', type: 'button', disabled: saving || !dirty, onClick: save },
            saving ? '保存中…' : dirty ? '保存设置' : '已保存',
          ),
        ),
      );
    }

    function QueryInfo({ data, staged }) {
      const [open, setOpen] = useState(false);
      if (!staged) return null;
      const chosen = staged.selection?.nodes ?? [];
      const index = new Map();
      const putFacet = (facet) => index.set(facet.id, { name: facet.name, level: '三级', kind: 'keyword' });
      for (const discipline of data?.tree ?? []) {
        index.set(discipline.id, { name: discipline.name, level: '一级', kind: 'category' });
        if (discipline.facets) for (const facet of discipline.facets) putFacet(facet);
        for (const area of discipline.areas) {
          index.set(area.id, { name: area.name, level: '二级', kind: 'category' });
          for (const facet of area.facets) putFacet(facet);
        }
      }
      const items = chosen.map((id) => index.get(id) ?? { name: id, level: '?', kind: 'category' });
      const mode = staged.selection?.mode === 'or' ? '任一即可（并集）' : '都要满足（交集）';

      return h(
        'details',
        { className: 'axd-query', open },
        h(
          'summary',
          { onClick: (event) => { event.preventDefault(); setOpen(!open); } },
          '这次是怎么检索的',
        ),
        h(
          'div',
          { className: 'axd-query-body' },
          h('div', null, `组合方式：${mode}`),
          ...items.map((item, i) =>
            h(
              'div',
              { key: `${item.name}-${i}` },
              `${i + 1}. ${item.name}（${item.level}）—— ${item.kind === 'keyword' ? '要求关键词命中' : '要求 arXiv 分类属于它'}`,
            ),
          ),
          h(
            'div',
            null,
            `请求数：${staged.stats?.queryCount ?? 0}｜关键词数：${staged.stats?.termCount ?? 0}｜本次抓取 ${staged.stats?.scanned ?? 0} 篇`,
          ),
          h('div', { className: 'axd-query-code' }, staged.stats?.query ?? ''),
        ),
      );
    }

    function Page() {
      const [data, setData] = useState(null);
      const [error, setError] = useState('');
      const [notice, setNotice] = useState('');
      const [booted, setBooted] = useState(false);
      const [exporting, setExporting] = useState(false);
      const [view, setView] = useState('list');
      const [picked, setPicked] = useState(null);
      const [cancelling, setCancelling] = useState(false);

      const load = useCallback(async () => {
        try {
          const next = await apiFetch('/state');
          setData(next);
          if (next.job?.state === 'error') setError(next.job.error || '抓取失败');
          if (next.job?.state === 'running') setError('');
        } catch (cause) {
          setError(cause.message);
        }
      }, []);

      useEffect(() => {
        load().finally(() => setBooted(true));
      }, [load]);

      const running = data?.job?.state === 'running';
      useEffect(() => {
        if (!running) return undefined;
        const timer = setInterval(load, 900);
        return () => clearInterval(timer);
      }, [running, load]);

      const staged = data?.staged ?? null;
      const papers = staged?.papers ?? [];
      const stagedId = staged?.id;
      const allIds = papers.map((paper) => paper.id);
      const [sortChoice, setSortChoice] = useState(null);
      const sortKey = sortChoice ?? data?.config?.sort ?? 'relevance';
      const ageHours = (paper) => Math.max(0, (Date.now() - new Date(paper.published).getTime()) / 3600000);
      const sorted = papers.slice().sort((a, b) => {
        const byDate = new Date(b.published) - new Date(a.published);
        if (sortKey === 'newest') return byDate || b.score - a.score;
        if (sortKey === 'balanced') {
          const ra = a.score * (1 + Math.max(0, 1 - ageHours(a) / 72));
          const rb = b.score * (1 + Math.max(0, 1 - ageHours(b) / 72));
          return rb - ra || byDate;
        }
        return b.score - a.score || byDate;
      });
      const changeSort = (value) => {
        setSortChoice(value);
        const config = { ...(data?.config ?? {}), sort: value };
        setData((current) => (current ? { ...current, config } : current));
        apiFetch('/config', { method: 'POST', body: JSON.stringify({ config }) }).catch(() => {});
      };

      useEffect(() => {
        setPicked(null);
      }, [stagedId]);

      const selected = picked === null ? new Set(allIds) : picked;
      const selectedCount = papers.filter((paper) => selected.has(paper.id)).length;

      const togglePaper = (id) => {
        const next = new Set(selected);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setPicked(next);
      };

      const refresh = useCallback(async () => {
        setError('');
        setNotice('');
        setPicked(null);
        try {
          setData(await apiFetch('/refresh', { method: 'POST', body: '{}' }));
        } catch (cause) {
          setError(cause.message);
        }
      }, []);

      const cancel = useCallback(async () => {
        setCancelling(true);
        try {
          setData(await apiFetch('/cancel', { method: 'POST', body: '{}' }));
        } catch (cause) {
          setError(cause.message);
        } finally {
          setCancelling(false);
        }
      }, []);

      const exportNow = useCallback(async () => {
        if (selectedCount === 0) return;
        setExporting(true);
        setError('');
        try {
          const ids = papers.filter((paper) => selected.has(paper.id)).map((paper) => paper.id);
          const payload = await apiFetch('/export', {
            method: 'POST',
            body: JSON.stringify({ ids }),
          });
          setData(payload);
          setNotice(
            `已写入 ${payload?.files?.dailyFile ?? '笔记目录'}${payload?.files?.added ? `（新增 ${payload.files.added} 篇）` : ''}`,
          );
        } catch (cause) {
          setError(cause.message);
        } finally {
          setExporting(false);
        }
      }, [papers, selected, selectedCount]);

      const stats = staged?.stats ?? null;
      const today = data?.today ?? null;

      if (view === 'settings' && data) {
        return h(
          'div',
          { className: 'axd-page' },
          h('style', null, CSS),
          h(
            'div',
            { className: 'axd-head' },
            h('h1', { className: 'axd-title' }, '设置'),
            h('div', { className: 'axd-spacer' }),
            h('button', { className: 'axd-btn', type: 'button', onClick: () => setView('list') }, '返回列表'),
          ),
          h(Settings, {
            data,
            onClose: () => setView('list'),
            onSaved: async () => {
              await load();
            },
          }),
        );
      }

      const head = h(
        'div',
        { className: 'axd-head' },
        h('h1', { className: 'axd-title' }, 'arXiv 日报'),
        h(
          'select',
          {
            className: 'axd-select',
            value: sortKey,
            onChange: (event) => changeSort(event.target.value),
            title: '对已抓取的结果立即重新排序',
            style: papers.length > 0 ? undefined : { display: 'none' },
          },
          SORT_OPTIONS.map((option) => h('option', { key: option.value, value: option.value }, option.label)),
        ),
        h('div', { className: 'axd-spacer' }),
        h(
          'button',
          { className: 'axd-btn', type: 'button', onClick: () => setView('settings') },
          '设置',
        ),
        running
          ? h(
              'button',
              { className: 'axd-btn', type: 'button', disabled: cancelling, onClick: cancel },
              cancelling ? '取消中…' : '取消抓取',
            )
          : h(
              'button',
              { className: 'axd-btn axd-btn-primary', type: 'button', disabled: !data, onClick: refresh },
              '抓取',
            ),
      );

      const progress = running
        ? h(
            'div',
            { className: 'axd-progress' },
            h('div', { className: 'axd-bar' }, h('i', null)),
            h('span', null, `${data.job.phase || '处理中'}… ${((data.job.elapsedMs || 0) / 1000).toFixed(1)}s`),
          )
        : null;

      const meta = h(
        'div',
        { className: 'axd-meta' },
        stats
          ? h(
              'span',
              null,
              `${stats.selectionLabel}（${staged?.selection?.mode === 'or' ? '任一' : '都要'}）｜抓取 ${stats.scanned} 篇 → 展示 ${stats.kept} 篇` +
                (stats.alreadyExported ? `（另有 ${stats.alreadyExported} 篇之前导出过，跳过）` : '') +
                `｜${stats.sortLabel}｜用时 ${(stats.durationMs / 1000).toFixed(1)}s`,
            )
          : h(
              'span',
              null,
              today
                ? `今天已导出 ${today.papers ?? 0} 篇（${formatLocal(today.exportedAt)}）——点「抓取」看看有什么新的。`
                : '还没有数据。先点「设置」选方向，再点「抓取」。抓取只暂存，导出才写笔记。',
            ),
      );

      const banner = staged
        ? h(
            'div',
            { className: 'axd-banner' },
            h(
              'span',
              null,
              staged.exportedAt
                ? `这份结果已经导出过（${formatLocal(staged.exportedAt)}）。`
                : `暂存了 ${papers.length} 篇，勾选要保留的再点「导出选中」。`,
            ),
          )
        : null;

      const toolbar =
        papers.length > 0
          ? h(
              'div',
              { className: 'axd-toolbar' },
              h('span', { className: 'axd-sub' }, `已选 ${selectedCount} / ${papers.length}`),
              h(
                'button',
                { className: 'axd-btn axd-btn-sm', type: 'button', onClick: () => setPicked(new Set(allIds)) },
                '全选',
              ),
              h(
                'button',
                { className: 'axd-btn axd-btn-sm', type: 'button', onClick: () => setPicked(new Set()) },
                '全不选',
              ),
              h('div', { className: 'axd-spacer' }),
              h(
                'button',
                {
                  className: 'axd-btn axd-btn-primary',
                  type: 'button',
                  disabled: exporting || selectedCount === 0,
                  onClick: exportNow,
                },
                exporting ? '导出中…' : `导出选中 ${selectedCount} 篇`,
              ),
            )
          : null;

      return h(
        'div',
        { className: 'axd-page' },
        h('style', null, CSS),
        head,
        progress,
        error ? h('div', { className: 'axd-error' }, error) : null,
        notice ? h('div', { className: 'axd-banner axd-banner-ok' }, notice) : null,
        banner,
        meta,
        toolbar,
        h(QueryInfo, { data, staged }),
        h(
          'div',
          { className: 'axd-scroll' },
          !booted ? h('div', { className: 'axd-empty' }, '加载中…') : null,
          booted && !running && data && papers.length === 0
            ? h(
                'div',
                { className: 'axd-empty' },
                stats?.latestPublished
                  ? `抓取了 ${stats.scanned} 篇，最新一篇发布于 ${formatLocal(stats.latestPublished)}；这个窗口内没有符合条件的论文。`
                  : '这个窗口内没有符合条件的论文。',
                h(
                  'div',
                  { style: { marginTop: 10, fontSize: 12 } },
                  'arXiv 在美东时间 20:00（北京时间次日 09:00）公布一批，周末不公布。',
                ),
              )
            : null,
          sorted.map((paper) =>
            h(PaperCard, {
              key: paper.id,
              paper,
              checked: selected.has(paper.id),
              onToggle: () => togglePaper(paper.id),
            }),
          ),
        ),
      );
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        const disposers = [];
        disposers.push(
          ctx.slots.inject('sidebar.panellist', () =>
            ctx.slots.register(
              { name: 'sidebar.panellist', id: 'arxiv-digest', order: 30, label: 'arXiv 日报' },
              Icon,
            ),
          ),
        );
        disposers.push(
          ctx.slots.inject('main', () =>
            ctx.slots.register({ name: 'main', key: 'arxiv-digest' }, Page),
          ),
        );
        return () => {
          for (const dispose of disposers) {
            try {
              dispose();
            } catch {
              /* 忽略重复释放 */
            }
          }
        };
      },
    };
  },
});
